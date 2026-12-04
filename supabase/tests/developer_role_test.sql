-- Developer role verification tests (run inside a rolled-back transaction via psql)
-- Usage: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/developer_role_test.sql

begin;

do $$
declare
  v_dev_id uuid := gen_random_uuid();
  v_inactive_dev_id uuid := gen_random_uuid();
  v_admin_id uuid := gen_random_uuid();
  v_recruiter_id uuid := gen_random_uuid();
  v_viewer_id uuid := gen_random_uuid();
  v_family_id uuid;
  v_job_manager_id uuid;
  v_source_id uuid;
  v_req_id uuid;
  v_dev_req_id uuid;
  v_cand_id uuid;
  v_res jsonb;
  v_count integer;
  v_rows integer;
  v_blocked boolean;
  v_month date := date_trunc('month', now())::date;
begin
  -- Seed test auth users and profiles across all roles
  insert into auth.users (id, aud, role, email)
  values
    (v_dev_id, 'authenticated', 'authenticated', 'dev_test@aqua-tracker.internal'),
    (v_inactive_dev_id, 'authenticated', 'authenticated', 'dev_inactive_test@aqua-tracker.internal'),
    (v_admin_id, 'authenticated', 'authenticated', 'admin_devtest@aqua-tracker.internal'),
    (v_recruiter_id, 'authenticated', 'authenticated', 'rec_devtest@aqua-tracker.internal'),
    (v_viewer_id, 'authenticated', 'authenticated', 'viewer_devtest@aqua-tracker.internal');

  insert into public.profiles (id, username, display_name, role, is_active)
  values
    (v_dev_id, 'dev_test', 'Developer Test', 'developer', true),
    (v_inactive_dev_id, 'dev_inactive_test', 'Inactive Developer', 'developer', false),
    (v_admin_id, 'admin_devtest', 'Admin Test', 'admin', true),
    (v_recruiter_id, 'rec_devtest', 'Recruiter Test', 'recruiter', true),
    (v_viewer_id, 'viewer_devtest', 'Viewer Test', 'viewer', true);

  -- Ensure a manager-track job and active source exist
  select id into v_job_manager_id
  from public.jobs
  where decision_track = 'manager' and is_active = true
  limit 1;

  if v_job_manager_id is null then
    insert into public.job_families (name_ar, name_en, sort_order)
    values ('عائلة اختبار المطور', 'Test Family Dev', 97)
    returning id into v_family_id;

    insert into public.jobs (title_ar, title_en, family_id, level, decision_track, volume_type)
    values ('وظيفة اختبار المطور', 'Test Manager Job Dev', v_family_id, 'employee', 'manager', 'single')
    returning id into v_job_manager_id;
  end if;

  select id into v_source_id from public.sources where is_active = true limit 1;
  if v_source_id is null then
    insert into public.sources (name_ar, name_en, is_active)
    values ('مصدر اختبار المطور', 'Test Source Dev', true)
    returning id into v_source_id;
  end if;

  insert into public.hiring_requests (job_id, department, headcount, status, created_by)
  values (v_job_manager_id, 'IT Dev Test', 3, 'open', v_admin_id)
  returning id into v_req_id;

  insert into public.audit_log (actor_id, action, entity, entity_id, before, after)
  values (
    v_admin_id,
    'test.seed',
    'hiring_requests',
    v_req_id,
    null,
    jsonb_build_object('department', 'IT Dev Test')
  );

  -- 1. Standard admin gets 0 rows on audit_log, while is_admin() = true and is_developer() = false
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_admin_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin_id, 'role', 'authenticated')::text,
    true
  );

  if public.is_admin() is not true then
    raise exception 'FAIL: is_admin() must be true for admin';
  end if;
  if public.is_developer() is not false then
    raise exception 'FAIL: is_developer() must be false for admin';
  end if;

  select count(*) into v_count from public.audit_log;
  if v_count <> 0 then
    raise exception 'FAIL: Standard admin must get 0 rows from audit_log (got %)', v_count;
  end if;

  -- 2. Recruiter and viewer also get 0 rows on audit_log
  perform set_config('request.jwt.claim.sub', v_recruiter_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_recruiter_id, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count from public.audit_log;
  if v_count <> 0 then
    raise exception 'FAIL: Recruiter must get 0 rows from audit_log (got %)', v_count;
  end if;

  perform set_config('request.jwt.claim.sub', v_viewer_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_viewer_id, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count from public.audit_log;
  if v_count <> 0 then
    raise exception 'FAIL: Viewer must get 0 rows from audit_log (got %)', v_count;
  end if;

  -- 3. Active developer: is_developer() = true, is_admin() = true, can read audit_log
  perform set_config('request.jwt.claim.sub', v_dev_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_dev_id, 'role', 'authenticated')::text,
    true
  );

  if public.is_developer() is not true then
    raise exception 'FAIL: is_developer() must be true for active developer';
  end if;
  if public.is_admin() is not true then
    raise exception 'FAIL: is_admin() must be true for active developer';
  end if;

  select count(*) into v_count from public.audit_log where entity_id = v_req_id;
  if v_count < 1 then
    raise exception 'FAIL: Developer must be able to read audit_log (got %)', v_count;
  end if;

  -- 4. Developer can manage admin-controlled tables (hiring_requests, behavior_ratings)
  insert into public.hiring_requests (job_id, department, headcount, status, created_by)
  values (v_job_manager_id, 'Dev Ops Test', 2, 'open', v_dev_id)
  returning id into v_dev_req_id;

  update public.hiring_requests
  set notes = 'Updated by developer'
  where id = v_dev_req_id;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'FAIL: Developer could not update hiring_requests (rows=%)', v_rows;
  end if;

  insert into public.behavior_ratings (recruiter_id, month, score, note, rated_by)
  values (v_recruiter_id, v_month, 95, 'Dev test rating', v_dev_id)
  on conflict (recruiter_id, month) do update
  set score = excluded.score, rated_by = excluded.rated_by;

  -- 5. Developer can call register_candidate & transition_candidate (including admin-only stages)
  v_res := public.register_candidate(
    v_dev_req_id,
    '+201099887766',
    '01099887766',
    v_source_id,
    'Dev Candidate'
  );
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL: Developer register_candidate failed: %', v_res;
  end if;
  v_cand_id := (v_res ->> 'candidate_id')::uuid;

  -- Developer can read direct candidates table (including phone columns)
  select count(*) into v_count
  from public.candidates
  where id = v_cand_id and phone_e164 = '+201099887766';
  if v_count <> 1 then
    raise exception 'FAIL: Developer must have full SELECT access on candidates (got %)', v_count;
  end if;

  -- Developer can transition manager-track candidate directly to accepted and contract_signed
  v_res := public.transition_candidate(v_cand_id, 'accepted', now(), 'PAPER-DEV-01', 'Approved by dev');
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL: Developer transition to accepted failed: %', v_res;
  end if;

  v_res := public.transition_candidate(v_cand_id, 'contract_signed', now(), null, 'Contract by dev');
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL: Developer transition to contract_signed failed: %', v_res;
  end if;

  -- Developer sees the audit_log entries generated by RPCs; admin sees 0
  select count(*) into v_count
  from public.audit_log
  where entity = 'candidates' and entity_id = v_cand_id;
  if v_count < 3 then
    raise exception 'FAIL: Developer expected >= 3 candidate audit rows, got %', v_count;
  end if;

  perform set_config('request.jwt.claim.sub', v_admin_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin_id, 'role', 'authenticated')::text,
    true
  );

  select count(*) into v_count
  from public.audit_log
  where entity = 'candidates' and entity_id = v_cand_id;
  if v_count <> 0 then
    raise exception 'FAIL: Admin must see 0 candidate audit rows, got %', v_count;
  end if;

  -- 6. Inactive developer is blocked everywhere
  perform set_config('request.jwt.claim.sub', v_inactive_dev_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_inactive_dev_id, 'role', 'authenticated')::text,
    true
  );

  if public.is_developer() is true or public.is_admin() is true then
    raise exception 'FAIL: Inactive developer must not pass is_developer() or is_admin()';
  end if;

  select count(*) into v_count from public.audit_log;
  if v_count <> 0 then
    raise exception 'FAIL: Inactive developer must get 0 rows from audit_log (got %)', v_count;
  end if;

  v_blocked := false;
  begin
    perform public.register_candidate(v_dev_req_id, '+201099887755', '01099887755', v_source_id, 'Blocked Dev');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Inactive developer was allowed to call register_candidate';
  end if;

  execute 'reset role';
  raise notice 'ALL DEVELOPER ROLE TESTS PASSED';
end $$;

rollback;
