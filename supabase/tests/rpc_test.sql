-- RPC verification tests for register_candidate & transition_candidate
-- Usage: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rpc_test.sql

begin;

do $$
declare
  v_admin_id uuid := gen_random_uuid();
  v_viewer_id uuid := gen_random_uuid();
  v_recruiter_a uuid := gen_random_uuid();
  v_recruiter_b uuid := gen_random_uuid();
  v_family_id uuid;
  v_job_recruiter_id uuid;
  v_job_manager_id uuid;
  v_source_id uuid;
  v_req_recruiter_id uuid;
  v_req_manager_id uuid;
  v_res jsonb;
  v_cand_rec_id uuid;
  v_cand_mgr_id uuid;
  v_cand_expired_id uuid;
  v_interview_id uuid;
  v_blocked boolean;
  v_occurred_at timestamptz := '2026-11-15T10:00:00Z';
  v_emp record;
  v_iv record;
  v_ev record;
begin
  -- Seed test auth users & profiles
  insert into auth.users (id, aud, role, email)
  values
    (v_admin_id, 'authenticated', 'authenticated', 'rpc_admin@aqua-tracker.internal'),
    (v_viewer_id, 'authenticated', 'authenticated', 'rpc_viewer@aqua-tracker.internal'),
    (v_recruiter_a, 'authenticated', 'authenticated', 'rpc_rec_a@aqua-tracker.internal'),
    (v_recruiter_b, 'authenticated', 'authenticated', 'rpc_rec_b@aqua-tracker.internal');

  insert into public.profiles (id, username, display_name, role, is_active)
  values
    (v_admin_id, 'rpc_admin', 'RPC Admin', 'admin', true),
    (v_viewer_id, 'rpc_viewer', 'RPC Viewer', 'viewer', true),
    (v_recruiter_a, 'rpc_rec_a', 'RPC Recruiter A', 'recruiter', true),
    (v_recruiter_b, 'rpc_rec_b', 'RPC Recruiter B', 'recruiter', true);

  -- Resolve or create recruiter-track and manager-track jobs and active source
  select id into v_job_recruiter_id
  from public.jobs
  where decision_track = 'recruiter' and is_active = true
  limit 1;

  select id into v_job_manager_id
  from public.jobs
  where decision_track = 'manager' and is_active = true
  limit 1;

  if v_job_recruiter_id is null or v_job_manager_id is null then
    insert into public.job_families (name_ar, name_en, sort_order)
    values ('عائلة اختبار RPC', 'Test Family RPC', 98)
    returning id into v_family_id;

    if v_job_recruiter_id is null then
      insert into public.jobs (title_ar, title_en, family_id, level, decision_track, volume_type)
      values ('وظيفة ريكروتر اختبار', 'Test Recruiter Track Job', v_family_id, 'employee', 'recruiter', 'bulk')
      returning id into v_job_recruiter_id;
    end if;

    if v_job_manager_id is null then
      insert into public.jobs (title_ar, title_en, family_id, level, decision_track, volume_type)
      values ('وظيفة مدير اختبار', 'Test Manager Track Job', v_family_id, 'employee', 'manager', 'single')
      returning id into v_job_manager_id;
    end if;
  end if;

  select id into v_source_id from public.sources where is_active = true limit 1;
  if v_source_id is null then
    insert into public.sources (name_ar, name_en, is_active)
    values ('مصدر اختبار RPC', 'Test Source RPC', true)
    returning id into v_source_id;
  end if;

  insert into public.hiring_requests (job_id, department, headcount, status, created_by)
  values (v_job_recruiter_id, 'Maintenance', 5, 'open', v_admin_id)
  returning id into v_req_recruiter_id;

  insert into public.hiring_requests (job_id, department, headcount, status, created_by)
  values (v_job_manager_id, 'Sales', 2, 'open', v_admin_id)
  returning id into v_req_manager_id;

  -- 1. Recruiter A registers a recruiter-track candidate and a manager-track candidate
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_recruiter_a::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_recruiter_a, 'role', 'authenticated')::text,
    true
  );

  v_res := public.register_candidate(
    v_req_recruiter_id,
    '+201011112222',
    '01011112222',
    v_source_id,
    'Ahmed Hassan'
  );
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL: Recruiter A registration failed: %', v_res;
  end if;
  v_cand_rec_id := (v_res ->> 'candidate_id')::uuid;

  -- Same recruiter duplicate on same request returns duplicate_own
  v_res := public.register_candidate(
    v_req_recruiter_id,
    '+201011112222',
    '01011112222',
    v_source_id,
    'Ahmed Hassan'
  );
  if v_res ->> 'code' <> 'duplicate_own' then
    raise exception 'FAIL: Expected duplicate_own, got %', v_res;
  end if;

  -- Register manager-track candidate
  v_res := public.register_candidate(
    v_req_manager_id,
    '+201033334444',
    '01033334444',
    v_source_id,
    'Mona Ali'
  );
  v_cand_mgr_id := (v_res ->> 'candidate_id')::uuid;

  -- 2. Recruiter B blocked within claim window with zero owner/note leakage
  perform set_config('request.jwt.claim.sub', v_recruiter_b::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_recruiter_b, 'role', 'authenticated')::text,
    true
  );

  v_res := public.register_candidate(
    v_req_recruiter_id,
    '+201011112222',
    '01011112222',
    v_source_id,
    'Duplicate Attempt'
  );
  if v_res <> '{"ok": false, "code": "duplicate_claimed"}'::jsonb then
    raise exception 'FAIL: Expected strict duplicate_claimed payload, got %', v_res;
  end if;

  -- Backdate candidate A outside the 14-day claim window and verify Recruiter B can claim
  execute 'reset role';
  update public.candidates
  set created_at = now() - interval '20 days'
  where id = v_cand_rec_id;

  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_recruiter_b::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_recruiter_b, 'role', 'authenticated')::text,
    true
  );

  v_res := public.register_candidate(
    v_req_recruiter_id,
    '+201011112222',
    '01011112222',
    v_source_id,
    'After Window Expired'
  );
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL: Expected registration to succeed after claim window expired, got %', v_res;
  end if;
  v_cand_expired_id := (v_res ->> 'candidate_id')::uuid;
  if v_cand_expired_id is null then
    raise exception 'FAIL: Missing candidate_id after expired window';
  end if;

  -- 3. Recruiter transition permissions by track
  perform set_config('request.jwt.claim.sub', v_recruiter_a::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_recruiter_a, 'role', 'authenticated')::text,
    true
  );

  -- Allowed on recruiter track: accepted
  v_res := public.transition_candidate(v_cand_rec_id, 'accepted', now(), null, 'Passed interview');
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL: Recruiter should accept recruiter-track candidate: %', v_res;
  end if;

  -- Blocked for recruiter: contract_signed (admin only)
  v_blocked := false;
  begin
    perform public.transition_candidate(v_cand_rec_id, 'contract_signed');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Recruiter was allowed to transition to contract_signed';
  end if;

  -- Blocked on manager track: accepted / rejected
  v_blocked := false;
  begin
    perform public.transition_candidate(v_cand_mgr_id, 'accepted');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Recruiter was allowed to accept manager-track candidate';
  end if;

  v_blocked := false;
  begin
    perform public.transition_candidate(v_cand_mgr_id, 'rejected');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Recruiter was allowed to reject manager-track candidate';
  end if;

  -- Allowed on manager track: sent_to_manager + schedule dept_manager interview
  insert into public.interviews (candidate_id, scheduled_at, interviewer_type, manager_name)
  values (v_cand_mgr_id, v_occurred_at - interval '1 day', 'dept_manager', 'Eng. Tarek')
  returning id into v_interview_id;

  v_res := public.transition_candidate(v_cand_mgr_id, 'sent_to_manager');
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL: Recruiter should send manager-track candidate to manager: %', v_res;
  end if;

  -- 4. Admin records manager decision with paper_ref + occurred_at, then working sets retention_due_at
  perform set_config('request.jwt.claim.sub', v_admin_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin_id, 'role', 'authenticated')::text,
    true
  );

  v_res := public.transition_candidate(
    v_cand_mgr_id,
    'accepted',
    v_occurred_at,
    'PAPER-2026-007',
    'Approved by Eng. Tarek'
  );
  if coalesce((v_res ->> 'ok')::boolean, false) is not true then
    raise exception 'FAIL: Admin manager-decision transition failed: %', v_res;
  end if;

  select decision, decision_at, decided_recorded_by, attended
  into v_iv
  from public.interviews
  where id = v_interview_id;

  if v_iv.decision <> 'accepted' or v_iv.decision_at <> v_occurred_at or v_iv.decided_recorded_by <> v_admin_id or v_iv.attended is not true then
    raise exception 'FAIL: Interview row was not updated accurately: %', v_iv;
  end if;

  select occurred_at, paper_ref, to_stage
  into v_ev
  from public.candidate_events
  where candidate_id = v_cand_mgr_id and to_stage = 'accepted'
  order by recorded_at desc
  limit 1;

  if v_ev.occurred_at <> v_occurred_at or v_ev.paper_ref <> 'PAPER-2026-007' then
    raise exception 'FAIL: candidate_events did not store occurred_at/paper_ref: %', v_ev;
  end if;

  v_res := public.transition_candidate(v_cand_mgr_id, 'working', v_occurred_at);
  select work_started_at, retention_due_at, retention_status
  into v_emp
  from public.employments
  where candidate_id = v_cand_mgr_id;

  if v_emp.work_started_at <> v_occurred_at
    or v_emp.retention_due_at <> v_occurred_at + interval '30 days'
    or v_emp.retention_status <> 'pending' then
    raise exception 'FAIL: employments retention_due_at mismatch: %', v_emp;
  end if;

  -- 5. Viewer blocked from both RPCs
  perform set_config('request.jwt.claim.sub', v_viewer_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_viewer_id, 'role', 'authenticated')::text,
    true
  );

  v_blocked := false;
  begin
    perform public.register_candidate(v_req_recruiter_id, '+201055556666', '01055556666', v_source_id, 'Viewer Attempt');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Viewer was allowed to call register_candidate';
  end if;

  v_blocked := false;
  begin
    perform public.transition_candidate(v_cand_rec_id, 'contacted');
  exception
    when insufficient_privilege then
      v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Viewer was allowed to call transition_candidate';
  end if;

  execute 'reset role';
  raise notice 'ALL RPC TESTS PASSED';
end $$;

rollback;
