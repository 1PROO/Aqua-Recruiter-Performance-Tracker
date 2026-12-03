-- RLS & security verification tests (run inside a rolled-back transaction via psql)
-- Usage: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql

begin;

do $$
declare
  v_admin_id uuid := gen_random_uuid();
  v_viewer_id uuid := gen_random_uuid();
  v_recruiter_a uuid := gen_random_uuid();
  v_recruiter_b uuid := gen_random_uuid();
  v_family_id uuid;
  v_job_id uuid;
  v_source_id uuid;
  v_req_id uuid;
  v_cand_a uuid;
  v_cand_b uuid;
  v_event_id uuid;
  v_count integer;
  v_rows integer;
  v_blocked boolean;
begin
  -- Seed minimal auth.users and profiles for test actors
  insert into auth.users (id, aud, role, email)
  values
    (v_admin_id, 'authenticated', 'authenticated', 'rls_admin@aqua-tracker.internal'),
    (v_viewer_id, 'authenticated', 'authenticated', 'rls_viewer@aqua-tracker.internal'),
    (v_recruiter_a, 'authenticated', 'authenticated', 'rls_rec_a@aqua-tracker.internal'),
    (v_recruiter_b, 'authenticated', 'authenticated', 'rls_rec_b@aqua-tracker.internal');

  insert into public.profiles (id, username, display_name, role, is_active)
  values
    (v_admin_id, 'rls_admin', 'RLS Admin', 'admin', true),
    (v_viewer_id, 'rls_viewer', 'RLS Viewer', 'viewer', true),
    (v_recruiter_a, 'rls_rec_a', 'Recruiter A', 'recruiter', true),
    (v_recruiter_b, 'rls_rec_b', 'Recruiter B', 'recruiter', true);

  -- Ensure a job and source exist even if seed.sql has not been run
  select id into v_job_id from public.jobs limit 1;
  if v_job_id is null then
    insert into public.job_families (name_ar, name_en, sort_order)
    values ('عائلة اختبار', 'Test Family RLS', 99)
    returning id into v_family_id;

    insert into public.jobs (title_ar, title_en, family_id, level, decision_track, volume_type)
    values ('وظيفة اختبار', 'Test Job RLS', v_family_id, 'employee', 'recruiter', 'bulk')
    returning id into v_job_id;
  end if;

  select id into v_source_id from public.sources limit 1;
  if v_source_id is null then
    insert into public.sources (name_ar, name_en)
    values ('مصدر اختبار', 'Test Source RLS')
    returning id into v_source_id;
  end if;

  insert into public.hiring_requests (job_id, department, headcount, created_by)
  values (v_job_id, 'Maintenance', 5, v_admin_id)
  returning id into v_req_id;

  insert into public.candidates (
    request_id, job_id, owner_id, full_name, phone_e164, phone_raw, source_id
  )
  values
    (v_req_id, v_job_id, v_recruiter_a, 'Candidate A', '+201000000001', '01000000001', v_source_id)
  returning id into v_cand_a;

  insert into public.candidates (
    request_id, job_id, owner_id, full_name, phone_e164, phone_raw, source_id
  )
  values
    (v_req_id, v_job_id, v_recruiter_b, 'Candidate B', '+201000000002', '01000000002', v_source_id)
  returning id into v_cand_b;

  insert into public.call_logs (candidate_id, recruiter_id, outcome, note)
  values
    (v_cand_a, v_recruiter_a, 'answered_interested', 'Call A'),
    (v_cand_b, v_recruiter_b, 'no_answer', 'Call B');

  insert into public.candidate_events (candidate_id, event_type, to_stage, actor_id, note)
  values (v_cand_a, 'registered', 'new', v_recruiter_a, 'Initial registration')
  returning id into v_event_id;

  insert into public.login_attempts (username, success)
  values ('rls_rec_a', false);

  -- 1. Recruiter A isolation: cannot read or update Recruiter B's candidates or call logs
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_recruiter_a::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_recruiter_a, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count from public.candidates where id = v_cand_b;
  if v_count <> 0 then
    raise exception 'FAIL: Recruiter A can read Recruiter B candidate';
  end if;

  select count(*) into v_count from public.candidates where id = v_cand_a;
  if v_count <> 1 then
    raise exception 'FAIL: Recruiter A cannot read own candidate';
  end if;

  update public.candidates set full_name = 'Hijacked' where id = v_cand_b;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'FAIL: Recruiter A updated Recruiter B candidate';
  end if;

  select count(*) into v_count from public.call_logs where candidate_id = v_cand_b;
  if v_count <> 0 then
    raise exception 'FAIL: Recruiter A can read Recruiter B call_logs';
  end if;

  update public.call_logs set note = 'Hijacked' where candidate_id = v_cand_b;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'FAIL: Recruiter A updated Recruiter B call_logs';
  end if;

  v_blocked := false;
  begin
    insert into public.call_logs (candidate_id, recruiter_id, outcome)
    values (v_cand_b, v_recruiter_a, 'no_answer');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Recruiter A inserted call_log on Recruiter B candidate';
  end if;

  -- 2. Viewer privacy & read-only enforcement
  perform set_config('request.jwt.claim.sub', v_viewer_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_viewer_id, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count from public.candidates;
  if v_count <> 0 then
    raise exception 'FAIL: Viewer must have zero direct SELECT access on public.candidates (got %)', v_count;
  end if;

  select count(*) into v_count
  from public.v_candidates_safe
  where id in (v_cand_a, v_cand_b);
  if v_count <> 2 then
    raise exception 'FAIL: Viewer should read candidates via v_candidates_safe (got %)', v_count;
  end if;

  select count(*) into v_count
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'v_candidates_safe'
    and column_name in ('phone_e164', 'phone_raw');
  if v_count <> 0 then
    raise exception 'FAIL: v_candidates_safe must not expose phone columns';
  end if;

  v_blocked := false;
  begin
    insert into public.hiring_requests (job_id, department, headcount, created_by)
    values (v_job_id, 'Viewer Attempt', 1, v_viewer_id);
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Viewer was able to insert hiring_requests';
  end if;

  update public.hiring_requests set notes = 'Viewer Edit' where id = v_req_id;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'FAIL: Viewer was able to update hiring_requests';
  end if;

  -- 3. candidate_events append-only check (even under privileged owner role)
  execute 'reset role';

  v_blocked := false;
  begin
    update public.candidate_events set note = 'Tampered' where id = v_event_id;
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: candidate_events allowed UPDATE';
  end if;

  v_blocked := false;
  begin
    delete from public.candidate_events where id = v_event_id;
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: candidate_events allowed DELETE';
  end if;

  -- 4. login_attempts unreadable/unwritable by authenticated (including admin) and anon
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_admin_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin_id, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count from public.login_attempts;
  if v_count <> 0 then
    raise exception 'FAIL: authenticated user read login_attempts';
  end if;

  v_blocked := false;
  begin
    insert into public.login_attempts (username, success) values ('test', true);
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: authenticated user inserted into login_attempts';
  end if;

  execute 'set local role anon';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{}', true);

  select count(*) into v_count from public.login_attempts;
  if v_count <> 0 then
    raise exception 'FAIL: anon user read login_attempts';
  end if;

  v_blocked := false;
  begin
    insert into public.login_attempts (username, success) values ('test', false);
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: anon user inserted into login_attempts';
  end if;

  execute 'reset role';
  raise notice 'ALL RLS TESTS PASSED';
end $$;

rollback;
