-- Phase 2 scoring views & behavior_ratings verification tests
-- Usage: psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f supabase/tests/phase2_views_test.sql

begin;

do $$
declare
  v_admin_id uuid := gen_random_uuid();
  v_viewer_id uuid := gen_random_uuid();
  v_rec_a uuid := gen_random_uuid();
  v_rec_b uuid := gen_random_uuid();
  v_rec_inactive uuid := gen_random_uuid();
  v_family_id uuid;
  v_job_bulk uuid;
  v_job_single uuid;
  v_source_id uuid;
  v_req_bulk uuid;
  v_req_single uuid;
  v_cand_a1 uuid;
  v_cand_a2 uuid;
  v_cand_b1 uuid;
  v_rating_a uuid;
  v_count integer;
  v_rows integer;
  v_blocked boolean;
  v_funnel record;
  v_lb record;
begin
  -- Seed isolated test users in auth.users and public.profiles
  insert into auth.users (id, aud, role, email)
  values
    (v_admin_id, 'authenticated', 'authenticated', 'p2_admin@aqua-tracker.internal'),
    (v_viewer_id, 'authenticated', 'authenticated', 'p2_viewer@aqua-tracker.internal'),
    (v_rec_a, 'authenticated', 'authenticated', 'p2_rec_a@aqua-tracker.internal'),
    (v_rec_b, 'authenticated', 'authenticated', 'p2_rec_b@aqua-tracker.internal'),
    (v_rec_inactive, 'authenticated', 'authenticated', 'p2_rec_inactive@aqua-tracker.internal');

  insert into public.profiles (id, username, display_name, role, is_active)
  values
    (v_admin_id, 'p2_admin', 'Phase2 Admin', 'admin', true),
    (v_viewer_id, 'p2_viewer', 'Phase2 Viewer', 'viewer', true),
    (v_rec_a, 'p2_rec_a', 'Phase2 Recruiter A', 'recruiter', true),
    (v_rec_b, 'p2_rec_b', 'Phase2 Recruiter B', 'recruiter', true),
    (v_rec_inactive, 'p2_rec_inactive', 'Phase2 Inactive', 'recruiter', false);

  -- Create dedicated test family, jobs (bulk/recruiter + single/manager), source, and hiring requests
  insert into public.job_families (name_ar, name_en, sort_order)
  values ('عائلة اختبار مرحلة 2', 'Phase2 Test Family', 998)
  returning id into v_family_id;

  insert into public.jobs (title_ar, title_en, family_id, level, decision_track, volume_type)
  values
    ('وظيفة جملة اختبار', 'Phase2 Bulk Job', v_family_id, 'employee', 'recruiter', 'bulk')
  returning id into v_job_bulk;

  insert into public.jobs (title_ar, title_en, family_id, level, decision_track, volume_type)
  values
    ('وظيفة فردية اختبار', 'Phase2 Single Job', v_family_id, 'employee', 'manager', 'single')
  returning id into v_job_single;

  select id into v_source_id from public.sources limit 1;
  if v_source_id is null then
    insert into public.sources (name_ar, name_en)
    values ('مصدر اختبار 2', 'Phase2 Test Source')
    returning id into v_source_id;
  end if;

  insert into public.hiring_requests (job_id, department, headcount, created_by)
  values (v_job_bulk, 'Phase2 Dept Bulk', 5, v_admin_id)
  returning id into v_req_bulk;

  insert into public.hiring_requests (job_id, department, headcount, created_by)
  values (v_job_single, 'Phase2 Dept Single', 2, v_admin_id)
  returning id into v_req_single;

  -- Candidate A1: bulk/recruiter, created 2026-11-30 22:30Z (= 2026-12-01 00:30 Africa/Cairo),
  -- worked 5 days later (2026-12-05 22:30Z = 2026-12-06 Cairo) and matured/retained 30 days later
  insert into public.candidates (
    request_id, job_id, owner_id, full_name, phone_e164, phone_raw, source_id, stage, created_at
  )
  values (
    v_req_bulk, v_job_bulk, v_rec_a, 'P2 Cand A1', '+201099990001', '01099990001', v_source_id,
    'retained_30d', '2026-11-30T22:30:00Z'::timestamptz
  )
  returning id into v_cand_a1;

  insert into public.candidate_events (candidate_id, event_type, from_stage, to_stage, actor_id, occurred_at)
  values
    (v_cand_a1, 'registered', null, 'new', v_rec_a, '2026-11-30T22:30:00Z'::timestamptz),
    (v_cand_a1, 'stage_changed', 'interested', 'interview_scheduled', v_rec_a, '2026-12-01T10:00:00Z'::timestamptz),
    (v_cand_a1, 'stage_changed', 'interview_scheduled', 'interview_attended', v_rec_a, '2026-12-02T10:00:00Z'::timestamptz),
    (v_cand_a1, 'stage_changed', 'interview_attended', 'accepted', v_rec_a, '2026-12-02T12:00:00Z'::timestamptz),
    (v_cand_a1, 'stage_changed', 'accepted', 'contract_signed', v_admin_id, '2026-12-03T10:00:00Z'::timestamptz),
    (v_cand_a1, 'stage_changed', 'contract_signed', 'training_attended', v_admin_id, '2026-12-04T10:00:00Z'::timestamptz),
    (v_cand_a1, 'stage_changed', 'training_attended', 'working', v_admin_id, '2026-12-05T22:30:00Z'::timestamptz),
    (v_cand_a1, 'stage_changed', 'working', 'retained_30d', v_admin_id, '2027-01-04T22:30:00Z'::timestamptz);

  insert into public.employments (
    candidate_id, contract_signed_at, training_status, training_at, work_started_at, retention_due_at, retention_status
  )
  values (
    v_cand_a1,
    '2026-12-03T10:00:00Z'::timestamptz,
    'attended',
    '2026-12-04T10:00:00Z'::timestamptz,
    '2026-12-05T22:30:00Z'::timestamptz,
    '2027-01-04T22:30:00Z'::timestamptz,
    'retained'
  );

  insert into public.call_logs (candidate_id, recruiter_id, outcome, called_at, note)
  values
    (v_cand_a1, v_rec_a, 'answered_interested', '2026-11-30T23:00:00Z'::timestamptz, 'Private call note A1'),
    (v_cand_a1, v_rec_a, 'no_answer', '2026-12-01T11:00:00Z'::timestamptz, 'No answer note');

  -- Candidate A2: bulk/recruiter, started work today with retention due in +30d (NOT matured)
  insert into public.candidates (
    request_id, job_id, owner_id, full_name, phone_e164, phone_raw, source_id, stage, created_at
  )
  values (
    v_req_bulk, v_job_bulk, v_rec_a, 'P2 Cand A2', '+201099990002', '01099990002', v_source_id,
    'working', now() - interval '2 days'
  )
  returning id into v_cand_a2;

  insert into public.candidate_events (candidate_id, event_type, from_stage, to_stage, actor_id, occurred_at)
  values
    (v_cand_a2, 'registered', null, 'new', v_rec_a, now() - interval '2 days'),
    (v_cand_a2, 'stage_changed', 'training_attended', 'working', v_admin_id, now());

  insert into public.employments (
    candidate_id, work_started_at, retention_due_at, retention_status
  )
  values (
    v_cand_a2, now(), now() + interval '30 days', 'pending'
  );

  -- Candidate B1: single/manager, sent_to_manager + rejected by admin
  insert into public.candidates (
    request_id, job_id, owner_id, full_name, phone_e164, phone_raw, source_id, stage, created_at
  )
  values (
    v_req_single, v_job_single, v_rec_b, 'P2 Cand B1', '+201099990003', '01099990003', v_source_id,
    'rejected', '2026-12-02T09:00:00Z'::timestamptz
  )
  returning id into v_cand_b1;

  insert into public.candidate_events (candidate_id, event_type, from_stage, to_stage, actor_id, occurred_at)
  values
    (v_cand_b1, 'registered', null, 'new', v_rec_b, '2026-12-02T09:00:00Z'::timestamptz),
    (v_cand_b1, 'stage_changed', 'interested', 'interview_scheduled', v_rec_b, '2026-12-02T10:00:00Z'::timestamptz),
    (v_cand_b1, 'stage_changed', 'interview_scheduled', 'sent_to_manager', v_rec_b, '2026-12-03T10:00:00Z'::timestamptz),
    (v_cand_b1, 'stage_changed', 'sent_to_manager', 'rejected', v_admin_id, '2026-12-03T14:00:00Z'::timestamptz);

  -- 1. Check metadata: zero PII columns and security_invoker option
  select count(*) into v_count
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'v_recruiter_funnel'
    and column_name in ('phone_e164', 'phone_raw', 'full_name', 'note');
  if v_count <> 0 then
    raise exception 'FAIL: v_recruiter_funnel exposed PII columns';
  end if;

  select count(*) into v_count
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'v_team_leaderboard'
    and column_name in ('phone_e164', 'phone_raw', 'full_name', 'note', 'candidate_id', 'score');
  if v_count <> 0 then
    raise exception 'FAIL: v_team_leaderboard exposed candidate or behavior PII columns';
  end if;

  select count(*) into v_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = 'v_recruiter_funnel'
    and 'security_invoker=true' = any(c.reloptions);
  if v_count <> 1 then
    raise exception 'FAIL: v_recruiter_funnel must have security_invoker=true';
  end if;

  -- 2. Test behavior_ratings constraints
  v_blocked := false;
  begin
    insert into public.behavior_ratings (recruiter_id, month, score, rated_by)
    values (v_rec_a, '2026-12-15'::date, 80, v_admin_id);
  exception
    when check_violation then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: behavior_ratings allowed non-first-of-month date';
  end if;

  v_blocked := false;
  begin
    insert into public.behavior_ratings (recruiter_id, month, score, rated_by)
    values (v_rec_a, '2026-12-01'::date, 105, v_admin_id);
  exception
    when check_violation then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: behavior_ratings allowed score > 100';
  end if;

  -- 3. Admin role tests (behavior_ratings CRUD + full view access)
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_admin_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin_id, 'role', 'authenticated')::text,
    true
  );

  insert into public.behavior_ratings (recruiter_id, month, score, note, rated_by)
  values
    (v_rec_a, '2026-12-01'::date, 91, 'Excellent follow-up', v_admin_id),
    (v_rec_b, '2026-12-01'::date, 78, 'Needs faster callbacks', v_admin_id);

  select id into v_rating_a from public.behavior_ratings
  where recruiter_id = v_rec_a and month = '2026-12-01'::date;

  update public.behavior_ratings set score = 93 where id = v_rating_a;

  select
    coalesce(sum(registered_count), 0) as registered_count,
    coalesce(sum(calls_count), 0) as calls_count,
    coalesce(sum(answered_calls_count), 0) as answered_calls_count,
    coalesce(sum(interviews_scheduled_count), 0) as interviews_scheduled_count,
    coalesce(sum(interviews_attended_count), 0) as interviews_attended_count,
    coalesce(sum(accepted_count), 0) as accepted_count,
    coalesce(sum(contracts_signed_count), 0) as contracts_signed_count,
    coalesce(sum(training_attended_count), 0) as training_attended_count,
    coalesce(sum(work_started_count), 0) as work_started_count,
    coalesce(sum(retained_30d_count), 0) as retained_30d_count,
    coalesce(sum(retention_matured_count), 0) as retention_matured_count,
    coalesce(sum(speed_days_sum), 0) as speed_days_sum,
    coalesce(sum(speed_sample_count), 0) as speed_sample_count
  into v_funnel
  from public.v_recruiter_funnel
  where recruiter_id = v_rec_a and family_id = v_family_id;

  if v_funnel.registered_count <> 2
     or v_funnel.calls_count <> 2
     or v_funnel.answered_calls_count <> 1
     or v_funnel.interviews_scheduled_count <> 1
     or v_funnel.interviews_attended_count <> 1
     or v_funnel.accepted_count <> 1
     or v_funnel.contracts_signed_count <> 1
     or v_funnel.training_attended_count <> 1
     or v_funnel.work_started_count <> 2
     or v_funnel.retained_30d_count <> 1
     or v_funnel.retention_matured_count <> 1
     or v_funnel.speed_sample_count <> 2
     or abs(v_funnel.speed_days_sum - 7.0) > 0.05 then
    raise exception 'FAIL: unexpected admin v_recruiter_funnel totals for Recruiter A: %', v_funnel;
  end if;

  -- Check Cairo date boundary: 2026-11-30T22:30:00Z + 23:00:00Z must fall on 2026-12-01 Cairo
  select registered_count, calls_count, answered_calls_count
  into v_funnel
  from public.v_recruiter_funnel
  where recruiter_id = v_rec_a
    and family_id = v_family_id
    and period_date = '2026-12-01'::date;

  if v_funnel.registered_count <> 1 or v_funnel.calls_count <> 2 or v_funnel.answered_calls_count <> 1 then
    raise exception 'FAIL: Cairo date boundary mismatch on 2026-12-01: %', v_funnel;
  end if;

  -- 4. Recruiter A role tests: behavior_ratings isolation, v_recruiter_funnel isolation, v_team_leaderboard team access
  perform set_config('request.jwt.claim.sub', v_rec_a::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_rec_a, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count from public.behavior_ratings where recruiter_id = v_rec_b;
  if v_count <> 0 then
    raise exception 'FAIL: Recruiter A could read Recruiter B behavior_ratings';
  end if;

  select count(*) into v_count from public.behavior_ratings where recruiter_id = v_rec_a;
  if v_count <> 1 then
    raise exception 'FAIL: Recruiter A could not read own behavior_rating';
  end if;

  v_blocked := false;
  begin
    insert into public.behavior_ratings (recruiter_id, month, score, rated_by)
    values (v_rec_a, '2026-11-01'::date, 100, v_rec_a);
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Recruiter A inserted behavior_ratings';
  end if;

  update public.behavior_ratings set score = 100 where id = v_rating_a;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'FAIL: Recruiter A updated own behavior_ratings';
  end if;

  select count(*) into v_count from public.v_recruiter_funnel where recruiter_id = v_rec_b;
  if v_count <> 0 then
    raise exception 'FAIL: Recruiter A saw Recruiter B rows in v_recruiter_funnel';
  end if;

  select count(*) into v_count from public.v_recruiter_funnel where recruiter_id = v_rec_a;
  if v_count = 0 then
    raise exception 'FAIL: Recruiter A saw 0 own rows in v_recruiter_funnel';
  end if;

  -- Recruiter A CAN read active team rows in v_team_leaderboard (excluding inactive & admin/viewer)
  select count(*) into v_count
  from public.v_team_leaderboard
  where recruiter_id in (v_rec_a, v_rec_b)
    and month_cairo = '2026-12-01'::date;
  if v_count <> 4 then
    raise exception 'FAIL: Recruiter A expected 4 rows (2 recruiters x 2 volume_types) in v_team_leaderboard, got %', v_count;
  end if;

  -- Recruiter A cannot INSERT, UPDATE, or DELETE via v_call_logs_safe
  v_blocked := false;
  begin
    insert into public.v_call_logs_safe (candidate_id, recruiter_id, outcome)
    values (v_cand_a1, v_rec_a, 'no_answer');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Recruiter A inserted via v_call_logs_safe';
  end if;

  v_blocked := false;
  begin
    update public.v_call_logs_safe set outcome = 'busy' where candidate_id = v_cand_a1;
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Recruiter A updated via v_call_logs_safe';
  end if;

  v_blocked := false;
  begin
    delete from public.v_call_logs_safe where candidate_id = v_cand_a1;
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Recruiter A deleted via v_call_logs_safe';
  end if;

  select count(*) into v_count
  from public.v_team_leaderboard
  where recruiter_id in (v_rec_inactive, v_admin_id, v_viewer_id);
  if v_count <> 0 then
    raise exception 'FAIL: v_team_leaderboard exposed inactive or non-recruiter profiles';
  end if;

  select registered_count, calls_count, answered_calls_count, sent_to_manager_count
  into v_lb
  from public.v_team_leaderboard
  where recruiter_id = v_rec_b
    and month_cairo = '2026-12-01'::date
    and volume_type = 'single'::public.volume_type;
  if v_lb.registered_count <> 1 or v_lb.sent_to_manager_count <> 1 then
    raise exception 'FAIL: v_team_leaderboard Recruiter B Dec single counts mismatch: %', v_lb;
  end if;

  -- 5. Viewer role tests: read-only access to behavior_ratings, v_recruiter_funnel, v_team_leaderboard
  perform set_config('request.jwt.claim.sub', v_viewer_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_viewer_id, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count
  from public.behavior_ratings
  where recruiter_id in (v_rec_a, v_rec_b);
  if v_count <> 2 then
    raise exception 'FAIL: Viewer could not read behavior_ratings (got %)', v_count;
  end if;

  v_blocked := false;
  begin
    insert into public.behavior_ratings (recruiter_id, month, score, rated_by)
    values (v_rec_a, '2026-11-01'::date, 50, v_viewer_id);
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Viewer inserted behavior_ratings';
  end if;

  select count(*) into v_count
  from public.v_recruiter_funnel
  where recruiter_id = v_rec_b and family_id = v_family_id;
  if v_count = 0 then
    raise exception 'FAIL: Viewer could not read Recruiter B rows in v_recruiter_funnel';
  end if;

  select coalesce(sum(calls_count), 0) into v_count
  from public.v_recruiter_funnel
  where recruiter_id = v_rec_a and family_id = v_family_id;
  if v_count <> 2 then
    raise exception 'FAIL: Viewer expected 2 calls_count for Recruiter A in v_recruiter_funnel, got %', v_count;
  end if;

  select count(*) into v_count
  from public.v_team_leaderboard
  where recruiter_id in (v_rec_a, v_rec_b)
    and month_cairo = '2026-12-01'::date;
  if v_count <> 4 then
    raise exception 'FAIL: Viewer expected 4 rows in v_team_leaderboard, got %', v_count;
  end if;

  -- Viewer cannot INSERT, UPDATE, or DELETE via v_call_logs_safe
  v_blocked := false;
  begin
    insert into public.v_call_logs_safe (candidate_id, recruiter_id, outcome)
    values (v_cand_a1, v_rec_a, 'no_answer');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Viewer inserted via v_call_logs_safe';
  end if;

  v_blocked := false;
  begin
    update public.v_call_logs_safe set outcome = 'busy' where candidate_id = v_cand_a1;
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Viewer updated via v_call_logs_safe';
  end if;

  v_blocked := false;
  begin
    delete from public.v_call_logs_safe where candidate_id = v_cand_a1;
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Viewer deleted via v_call_logs_safe';
  end if;

  -- 6. Inactive authenticated user sees 0 rows everywhere
  perform set_config('request.jwt.claim.sub', v_rec_inactive::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_rec_inactive, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count from public.behavior_ratings;
  if v_count <> 0 then
    raise exception 'FAIL: Inactive user read behavior_ratings';
  end if;

  select count(*) into v_count from public.v_recruiter_funnel;
  if v_count <> 0 then
    raise exception 'FAIL: Inactive user read v_recruiter_funnel';
  end if;

  select count(*) into v_count from public.v_team_leaderboard;
  if v_count <> 0 then
    raise exception 'FAIL: Inactive user read v_team_leaderboard';
  end if;

  -- 7. Anon role blocked from views and behavior_ratings
  execute 'set local role anon';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{}', true);

  v_blocked := false;
  begin
    perform count(*) from public.v_recruiter_funnel;
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: anon could query v_recruiter_funnel';
  end if;

  v_blocked := false;
  begin
    perform count(*) from public.v_team_leaderboard;
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: anon could query v_team_leaderboard';
  end if;

  select count(*) into v_count from public.behavior_ratings;
  if v_count <> 0 then
    raise exception 'FAIL: anon user read behavior_ratings';
  end if;

  v_blocked := false;
  begin
    insert into public.behavior_ratings (recruiter_id, month, score, rated_by)
    values (v_rec_a, '2026-11-01'::date, 50, v_admin_id);
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: anon user inserted into behavior_ratings';
  end if;

  execute 'reset role';
  raise notice 'ALL PHASE 2 VIEWS & BEHAVIOR_RATINGS TESTS PASSED';
end $$;

rollback;
