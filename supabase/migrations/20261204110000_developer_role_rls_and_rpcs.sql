-- Migration 7: Developer role helper, RLS updates, audit_log restriction, and RPC role support.

-- 1. Exclusive developer check helper (SECURITY DEFINER)
create or replace function public.is_developer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select public.get_my_role())::text = 'developer';
$$;

revoke all on function public.is_developer() from public, anon;
grant execute on function public.is_developer() to authenticated, service_role;

-- 2. Grant developer full admin access across every policy/view governed by is_admin()
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select public.get_my_role())::text in ('admin', 'developer');
$$;

-- 3. Restrict audit_log SELECT exclusively to developer (standard admin gets 0 rows)
drop policy if exists audit_log_select_admin_only on public.audit_log;
create policy audit_log_select_developer_only
  on public.audit_log
  for select
  to authenticated
  using ((select public.is_developer()));

-- 4. Update candidate RPCs to accept 'developer' alongside 'recruiter' and 'admin'
create or replace function public.register_candidate(
  p_request_id uuid,
  p_phone_e164 text,
  p_phone_raw text,
  p_source_id uuid,
  p_full_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_role public.user_role := (select public.get_my_role());
  v_job_id uuid;
  v_source_ok boolean;
  v_claim_days integer;
  v_existing_id uuid;
  v_candidate_id uuid;
  v_trimmed_raw text := btrim(coalesce(p_phone_raw, ''));
begin
  if v_caller_id is null or v_role is null or v_role::text not in ('recruiter', 'admin', 'developer') then
    raise exception 'Unauthorized: only active recruiters, admins, or developers can register candidates'
      using errcode = '42501';
  end if;

  if p_phone_e164 is null or p_phone_e164 !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'Invalid E.164 phone number'
      using errcode = '22023';
  end if;

  if v_trimmed_raw = '' then
    raise exception 'Raw phone number is required'
      using errcode = '22023';
  end if;

  select hr.job_id
  into v_job_id
  from public.hiring_requests hr
  where hr.id = p_request_id
    and hr.status = 'open'::public.request_status;

  if v_job_id is null then
    return jsonb_build_object('ok', false, 'code', 'request_not_open');
  end if;

  select exists (
    select 1
    from public.sources s
    where s.id = p_source_id
      and s.is_active = true
  )
  into v_source_ok;

  if not v_source_ok then
    return jsonb_build_object('ok', false, 'code', 'source_inactive');
  end if;

  select greatest(
    coalesce(
      (select (s.value #>> '{}')::integer from public.settings s where s.key = 'claim_window_days'),
      14
    ),
    0
  )
  into v_claim_days;

  -- Serialize concurrent duplicate checks per normalized phone number
  perform pg_advisory_xact_lock(hashtext('register_candidate:' || p_phone_e164));

  -- Check active claim by another recruiter within claim window (never expose owner/notes)
  select c.id
  into v_existing_id
  from public.candidates c
  where c.phone_e164 = p_phone_e164
    and c.owner_id <> v_caller_id
    and c.created_at >= now() - make_interval(days => v_claim_days)
    and c.stage not in (
      'not_interested'::public.candidate_stage,
      'unreachable'::public.candidate_stage,
      'wrong_number'::public.candidate_stage,
      'no_show'::public.candidate_stage,
      'rejected'::public.candidate_stage,
      'did_not_start'::public.candidate_stage,
      'left_before_30d'::public.candidate_stage
    )
  limit 1;

  if v_existing_id is not null then
    return jsonb_build_object('ok', false, 'code', 'duplicate_claimed');
  end if;

  -- Check active duplicate owned by the same recruiter on the same hiring request
  select c.id
  into v_existing_id
  from public.candidates c
  where c.phone_e164 = p_phone_e164
    and c.owner_id = v_caller_id
    and c.request_id = p_request_id
    and c.stage not in (
      'not_interested'::public.candidate_stage,
      'unreachable'::public.candidate_stage,
      'wrong_number'::public.candidate_stage,
      'no_show'::public.candidate_stage,
      'rejected'::public.candidate_stage,
      'did_not_start'::public.candidate_stage,
      'left_before_30d'::public.candidate_stage
    )
  limit 1;

  if v_existing_id is not null then
    return jsonb_build_object(
      'ok', false,
      'code', 'duplicate_own',
      'candidate_id', v_existing_id
    );
  end if;

  insert into public.candidates (
    request_id,
    job_id,
    owner_id,
    full_name,
    phone_e164,
    phone_raw,
    source_id,
    stage,
    stage_changed_at
  )
  values (
    p_request_id,
    v_job_id,
    v_caller_id,
    nullif(btrim(p_full_name), ''),
    p_phone_e164,
    v_trimmed_raw,
    p_source_id,
    'new'::public.candidate_stage,
    now()
  )
  returning id into v_candidate_id;

  insert into public.candidate_events (
    candidate_id,
    event_type,
    from_stage,
    to_stage,
    actor_id,
    occurred_at,
    recorded_at
  )
  values (
    v_candidate_id,
    'registered',
    null,
    'new'::public.candidate_stage,
    v_caller_id,
    now(),
    now()
  );

  insert into public.audit_log (
    actor_id,
    action,
    entity,
    entity_id,
    before,
    after
  )
  values (
    v_caller_id,
    'candidate.register',
    'candidates',
    v_candidate_id,
    null,
    jsonb_build_object(
      'request_id', p_request_id,
      'job_id', v_job_id,
      'owner_id', v_caller_id,
      'source_id', p_source_id,
      'stage', 'new'
    )
  );

  return jsonb_build_object('ok', true, 'candidate_id', v_candidate_id);
end;
$$;

create or replace function public.transition_candidate(
  p_candidate_id uuid,
  p_to_stage public.candidate_stage,
  p_occurred_at timestamptz default now(),
  p_paper_ref text default null,
  p_note text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_role public.user_role := (select public.get_my_role());
  v_candidate record;
  v_from_stage public.candidate_stage;
  v_occurred_at timestamptz := coalesce(p_occurred_at, now());
  v_pending_interview_id uuid;
  v_retention_days integer;
  v_training_not_attended boolean := false;
begin
  if v_caller_id is null or v_role is null or v_role::text not in ('recruiter', 'admin', 'developer') then
    raise exception 'Unauthorized: only active recruiters, admins, or developers can transition candidates'
      using errcode = '42501';
  end if;

  select
    c.id,
    c.owner_id,
    c.stage,
    j.decision_track
  into v_candidate
  from public.candidates c
  join public.jobs j on j.id = c.job_id
  where c.id = p_candidate_id
  for update of c;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;

  v_from_stage := v_candidate.stage;

  if p_to_stage = 'new'::public.candidate_stage then
    raise exception 'Cannot transition a candidate back to new'
      using errcode = '22023';
  end if;

  if v_role = 'recruiter'::public.user_role then
    if v_candidate.owner_id <> v_caller_id then
      raise exception 'Forbidden: recruiters can only transition their own candidates'
        using errcode = '42501';
    end if;

    if p_to_stage in (
      'contacted'::public.candidate_stage,
      'interested'::public.candidate_stage,
      'interview_scheduled'::public.candidate_stage,
      'not_interested'::public.candidate_stage,
      'unreachable'::public.candidate_stage,
      'wrong_number'::public.candidate_stage,
      'no_show'::public.candidate_stage
    ) then
      null;
    elsif p_to_stage in (
      'interview_attended'::public.candidate_stage,
      'accepted'::public.candidate_stage,
      'rejected'::public.candidate_stage
    ) and v_candidate.decision_track = 'recruiter'::public.decision_track then
      null;
    elsif p_to_stage = 'sent_to_manager'::public.candidate_stage
      and v_candidate.decision_track = 'manager'::public.decision_track then
      null;
    else
      raise exception 'Forbidden: stage % is not permitted for recruiter on % track', p_to_stage, v_candidate.decision_track
        using errcode = '42501';
    end if;
  end if;

  update public.candidates
  set
    stage = p_to_stage,
    stage_changed_at = now()
  where id = p_candidate_id;

  if p_to_stage in ('accepted'::public.candidate_stage, 'rejected'::public.candidate_stage) then
    select i.id
    into v_pending_interview_id
    from public.interviews i
    where i.candidate_id = p_candidate_id
      and i.decision = 'pending'::public.interview_decision
    order by i.scheduled_at desc, i.created_at desc
    limit 1;

    if v_pending_interview_id is not null then
      update public.interviews
      set
        decision = (p_to_stage::text)::public.interview_decision,
        decision_at = v_occurred_at,
        decided_recorded_by = v_caller_id,
        attended = coalesce(attended, true)
      where id = v_pending_interview_id;
    end if;
  end if;

  if p_to_stage in (
    'contract_signed'::public.candidate_stage,
    'training_attended'::public.candidate_stage,
    'working'::public.candidate_stage,
    'retained_30d'::public.candidate_stage,
    'left_before_30d'::public.candidate_stage,
    'did_not_start'::public.candidate_stage
  ) then
    if p_to_stage = 'contract_signed'::public.candidate_stage then
      insert into public.employments (candidate_id, contract_signed_at)
      values (p_candidate_id, v_occurred_at)
      on conflict (candidate_id) do update
      set contract_signed_at = excluded.contract_signed_at;

    elsif p_to_stage = 'training_attended'::public.candidate_stage then
      insert into public.employments (candidate_id, training_status, training_at)
      values (p_candidate_id, 'attended'::public.training_status, v_occurred_at)
      on conflict (candidate_id) do update
      set
        training_status = 'attended'::public.training_status,
        training_at = excluded.training_at;

    elsif p_to_stage = 'working'::public.candidate_stage then
      select greatest(
        coalesce(
          (select (s.value #>> '{}')::integer from public.settings s where s.key = 'retention_days'),
          30
        ),
        1
      )
      into v_retention_days;

      insert into public.employments (
        candidate_id,
        work_started_at,
        retention_due_at,
        retention_status
      )
      values (
        p_candidate_id,
        v_occurred_at,
        v_occurred_at + make_interval(days => v_retention_days),
        'pending'::public.retention_status
      )
      on conflict (candidate_id) do update
      set
        work_started_at = excluded.work_started_at,
        retention_due_at = excluded.retention_due_at,
        retention_status = 'pending'::public.retention_status;

    elsif p_to_stage = 'retained_30d'::public.candidate_stage then
      insert into public.employments (candidate_id, retention_status)
      values (p_candidate_id, 'retained'::public.retention_status)
      on conflict (candidate_id) do update
      set retention_status = 'retained'::public.retention_status;

    elsif p_to_stage = 'left_before_30d'::public.candidate_stage then
      insert into public.employments (candidate_id, retention_status, left_at)
      values (p_candidate_id, 'left'::public.retention_status, v_occurred_at)
      on conflict (candidate_id) do update
      set
        retention_status = 'left'::public.retention_status,
        left_at = excluded.left_at;

    elsif p_to_stage = 'did_not_start'::public.candidate_stage then
      v_training_not_attended := lower(coalesce(p_metadata ->> 'training_not_attended', 'false')) = 'true';
      if v_training_not_attended then
        insert into public.employments (candidate_id, training_status, training_at)
        values (p_candidate_id, 'not_attended'::public.training_status, v_occurred_at)
        on conflict (candidate_id) do update
        set
          training_status = 'not_attended'::public.training_status,
          training_at = excluded.training_at;
      else
        insert into public.employments (candidate_id)
        values (p_candidate_id)
        on conflict (candidate_id) do nothing;
      end if;
    end if;
  end if;

  insert into public.candidate_events (
    candidate_id,
    event_type,
    from_stage,
    to_stage,
    actor_id,
    occurred_at,
    recorded_at,
    paper_ref,
    note
  )
  values (
    p_candidate_id,
    'stage_changed',
    v_from_stage,
    p_to_stage,
    v_caller_id,
    v_occurred_at,
    now(),
    nullif(btrim(p_paper_ref), ''),
    nullif(btrim(p_note), '')
  );

  insert into public.audit_log (
    actor_id,
    action,
    entity,
    entity_id,
    before,
    after
  )
  values (
    v_caller_id,
    'candidate.transition',
    'candidates',
    p_candidate_id,
    jsonb_build_object('stage', v_from_stage),
    jsonb_build_object(
      'stage', p_to_stage,
      'occurred_at', v_occurred_at,
      'paper_ref', nullif(btrim(p_paper_ref), '')
    )
  );

  return jsonb_build_object(
    'ok', true,
    'candidate_id', p_candidate_id,
    'from_stage', v_from_stage,
    'to_stage', p_to_stage
  );
end;
$$;

revoke all on function public.register_candidate(uuid, text, text, uuid, text) from public, anon;
grant execute on function public.register_candidate(uuid, text, text, uuid, text) to authenticated, service_role;

revoke all on function public.transition_candidate(uuid, public.candidate_stage, timestamptz, text, text, jsonb) from public, anon;
grant execute on function public.transition_candidate(uuid, public.candidate_stage, timestamptz, text, text, jsonb) to authenticated, service_role;
