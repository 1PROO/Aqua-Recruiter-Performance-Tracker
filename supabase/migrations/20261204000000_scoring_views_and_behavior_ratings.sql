-- Migration 5 (A-06): Monthly behavior_ratings table + RLS,
-- phone/note-free call logs helper view, v_recruiter_funnel, and v_team_leaderboard.

-- 1. Monthly behavior_ratings table (0-100 admin-only monthly rating)
create table public.behavior_ratings (
  id uuid primary key default gen_random_uuid(),
  recruiter_id uuid not null references public.profiles(id) on delete cascade,
  month date not null check (month = date_trunc('month', month)::date),
  score integer not null check (score >= 0 and score <= 100),
  note text,
  rated_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (recruiter_id, month)
);

create index idx_behavior_ratings_recruiter_month
  on public.behavior_ratings (recruiter_id, month desc);

alter table public.behavior_ratings enable row level security;

create policy behavior_ratings_select_policy
  on public.behavior_ratings
  for select
  to authenticated
  using (
    (select public.is_admin())
    or (select public.is_viewer())
    or (
      (select public.is_recruiter())
      and recruiter_id = (select auth.uid())
    )
  );

create policy behavior_ratings_admin_insert
  on public.behavior_ratings
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy behavior_ratings_admin_update
  on public.behavior_ratings
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy behavior_ratings_admin_delete
  on public.behavior_ratings
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 2. Note-free safe call_logs view (mirrors v_candidates_safe for viewer analytics)
create or replace view public.v_call_logs_safe
with (security_barrier = true) as
select
  cl.id,
  cl.candidate_id,
  cl.recruiter_id,
  cl.outcome,
  cl.called_at
from public.call_logs cl
where (select public.is_admin())
   or (select public.is_viewer())
   or (
     (select public.is_recruiter())
     and cl.recruiter_id = (select auth.uid())
     and exists (
       select 1
       from public.candidates c
       where c.id = cl.candidate_id
         and c.owner_id = (select auth.uid())
     )
   );

revoke all on public.v_call_logs_safe from public, anon, authenticated;
grant select on public.v_call_logs_safe to authenticated, service_role;

-- 3. v_recruiter_funnel (security_invoker = true)
-- Aggregate daily funnel counts per (recruiter_id, family_id, decision_track, volume_type, period_date)
-- in Africa/Cairo timezone. Exposes ZERO phone columns.
create or replace view public.v_recruiter_funnel
with (security_invoker = true) as
with raw_metrics as (
  select
    c.owner_id as recruiter_id,
    j.family_id,
    j.decision_track,
    j.volume_type,
    (ce.occurred_at at time zone 'Africa/Cairo')::date as period_date,
    case when ce.event_type = 'registered' then 1 else 0 end as registered_count,
    0 as calls_count,
    0 as answered_calls_count,
    case when ce.to_stage = 'interview_scheduled'::public.candidate_stage then 1 else 0 end as interviews_scheduled_count,
    case when ce.to_stage = 'interview_attended'::public.candidate_stage then 1 else 0 end as interviews_attended_count,
    case when ce.to_stage = 'no_show'::public.candidate_stage then 1 else 0 end as no_show_count,
    case when ce.to_stage = 'sent_to_manager'::public.candidate_stage then 1 else 0 end as sent_to_manager_count,
    case when ce.to_stage = 'accepted'::public.candidate_stage then 1 else 0 end as accepted_count,
    case when ce.to_stage = 'rejected'::public.candidate_stage then 1 else 0 end as rejected_count,
    case when ce.to_stage = 'contract_signed'::public.candidate_stage then 1 else 0 end as contracts_signed_count,
    case when ce.to_stage = 'training_attended'::public.candidate_stage then 1 else 0 end as training_attended_count,
    case when ce.to_stage = 'working'::public.candidate_stage then 1 else 0 end as work_started_count,
    case when ce.to_stage = 'did_not_start'::public.candidate_stage then 1 else 0 end as did_not_start_count,
    case when ce.to_stage = 'retained_30d'::public.candidate_stage then 1 else 0 end as retained_30d_count,
    case when ce.to_stage = 'left_before_30d'::public.candidate_stage then 1 else 0 end as left_before_30d_count,
    0 as retention_matured_count,
    case
      when ce.to_stage = 'working'::public.candidate_stage
        then greatest(extract(epoch from (ce.occurred_at - c.created_at)) / 86400.0, 0.0)::double precision
      else 0.0::double precision
    end as speed_days_sum,
    case when ce.to_stage = 'working'::public.candidate_stage then 1 else 0 end as speed_sample_count
  from public.candidate_events ce
  join public.v_candidates_safe c on c.id = ce.candidate_id
  join public.hiring_requests hr on hr.id = c.request_id
  join public.jobs j on j.id = c.job_id

  union all

  select
    cl.recruiter_id,
    j.family_id,
    j.decision_track,
    j.volume_type,
    (cl.called_at at time zone 'Africa/Cairo')::date as period_date,
    0 as registered_count,
    1 as calls_count,
    case
      when cl.outcome in (
        'answered_interested'::public.call_outcome,
        'answered_not_interested'::public.call_outcome
      ) then 1
      else 0
    end as answered_calls_count,
    0 as interviews_scheduled_count,
    0 as interviews_attended_count,
    0 as no_show_count,
    0 as sent_to_manager_count,
    0 as accepted_count,
    0 as rejected_count,
    0 as contracts_signed_count,
    0 as training_attended_count,
    0 as work_started_count,
    0 as did_not_start_count,
    0 as retained_30d_count,
    0 as left_before_30d_count,
    0 as retention_matured_count,
    0.0::double precision as speed_days_sum,
    0 as speed_sample_count
  from public.v_call_logs_safe cl
  join public.v_candidates_safe c on c.id = cl.candidate_id
  join public.hiring_requests hr on hr.id = c.request_id
  join public.jobs j on j.id = c.job_id

  union all

  select
    c.owner_id as recruiter_id,
    j.family_id,
    j.decision_track,
    j.volume_type,
    (coalesce(e.left_at, e.retention_due_at, e.work_started_at) at time zone 'Africa/Cairo')::date as period_date,
    0 as registered_count,
    0 as calls_count,
    0 as answered_calls_count,
    0 as interviews_scheduled_count,
    0 as interviews_attended_count,
    0 as no_show_count,
    0 as sent_to_manager_count,
    0 as accepted_count,
    0 as rejected_count,
    0 as contracts_signed_count,
    0 as training_attended_count,
    0 as work_started_count,
    0 as did_not_start_count,
    0 as retained_30d_count,
    0 as left_before_30d_count,
    1 as retention_matured_count,
    0.0::double precision as speed_days_sum,
    0 as speed_sample_count
  from public.employments e
  join public.v_candidates_safe c on c.id = e.candidate_id
  join public.hiring_requests hr on hr.id = c.request_id
  join public.jobs j on j.id = c.job_id
  where e.work_started_at is not null
    and (
      e.retention_status in ('retained'::public.retention_status, 'left'::public.retention_status)
      or (e.retention_due_at is not null and e.retention_due_at <= now())
    )
)
select
  recruiter_id,
  family_id,
  decision_track,
  volume_type,
  period_date,
  sum(registered_count)::integer as registered_count,
  sum(calls_count)::integer as calls_count,
  sum(answered_calls_count)::integer as answered_calls_count,
  sum(interviews_scheduled_count)::integer as interviews_scheduled_count,
  sum(interviews_attended_count)::integer as interviews_attended_count,
  sum(no_show_count)::integer as no_show_count,
  sum(sent_to_manager_count)::integer as sent_to_manager_count,
  sum(accepted_count)::integer as accepted_count,
  sum(rejected_count)::integer as rejected_count,
  sum(contracts_signed_count)::integer as contracts_signed_count,
  sum(training_attended_count)::integer as training_attended_count,
  sum(work_started_count)::integer as work_started_count,
  sum(did_not_start_count)::integer as did_not_start_count,
  sum(retained_30d_count)::integer as retained_30d_count,
  sum(left_before_30d_count)::integer as left_before_30d_count,
  sum(retention_matured_count)::integer as retention_matured_count,
  sum(speed_days_sum)::double precision as speed_days_sum,
  sum(speed_sample_count)::integer as speed_sample_count
from raw_metrics
group by
  recruiter_id,
  family_id,
  decision_track,
  volume_type,
  period_date;

revoke all on public.v_recruiter_funnel from public, anon, authenticated;
grant select on public.v_recruiter_funnel to authenticated, service_role;

-- 4. v_team_leaderboard (aggregate-only, security_invoker = false owned by postgres)
-- Active recruiters, admins, and viewers see team funnel totals; anon and inactive users see 0 rows.
-- Exposes ZERO phone columns, ZERO candidate IDs/names/notes, and ZERO behavior scores.
create or replace view public.v_team_leaderboard
with (security_invoker = false, security_barrier = true) as
with raw_metrics as (
  select
    c.owner_id as recruiter_id,
    date_trunc('month', (ce.occurred_at at time zone 'Africa/Cairo'))::date as month_cairo,
    j.volume_type,
    case when ce.event_type = 'registered' then 1 else 0 end as registered_count,
    0 as calls_count,
    0 as answered_calls_count,
    case when ce.to_stage = 'interview_scheduled'::public.candidate_stage then 1 else 0 end as interviews_scheduled_count,
    case when ce.to_stage = 'interview_attended'::public.candidate_stage then 1 else 0 end as interviews_attended_count,
    case when ce.to_stage = 'sent_to_manager'::public.candidate_stage then 1 else 0 end as sent_to_manager_count,
    case when ce.to_stage = 'accepted'::public.candidate_stage then 1 else 0 end as accepted_count,
    case when ce.to_stage = 'contract_signed'::public.candidate_stage then 1 else 0 end as contracts_signed_count,
    case when ce.to_stage = 'working'::public.candidate_stage then 1 else 0 end as work_started_count,
    case when ce.to_stage = 'retained_30d'::public.candidate_stage then 1 else 0 end as retained_30d_count,
    0 as retention_matured_count,
    case
      when ce.to_stage = 'working'::public.candidate_stage
        then greatest(extract(epoch from (ce.occurred_at - c.created_at)) / 86400.0, 0.0)::double precision
      else 0.0::double precision
    end as speed_days_sum,
    case when ce.to_stage = 'working'::public.candidate_stage then 1 else 0 end as speed_sample_count
  from public.candidate_events ce
  join public.candidates c on c.id = ce.candidate_id
  join public.jobs j on j.id = c.job_id

  union all

  select
    cl.recruiter_id,
    date_trunc('month', (cl.called_at at time zone 'Africa/Cairo'))::date as month_cairo,
    j.volume_type,
    0 as registered_count,
    1 as calls_count,
    case
      when cl.outcome in (
        'answered_interested'::public.call_outcome,
        'answered_not_interested'::public.call_outcome
      ) then 1
      else 0
    end as answered_calls_count,
    0 as interviews_scheduled_count,
    0 as interviews_attended_count,
    0 as sent_to_manager_count,
    0 as accepted_count,
    0 as contracts_signed_count,
    0 as work_started_count,
    0 as retained_30d_count,
    0 as retention_matured_count,
    0.0::double precision as speed_days_sum,
    0 as speed_sample_count
  from public.call_logs cl
  join public.candidates c on c.id = cl.candidate_id
  join public.jobs j on j.id = c.job_id

  union all

  select
    c.owner_id as recruiter_id,
    date_trunc('month', (coalesce(e.left_at, e.retention_due_at, e.work_started_at) at time zone 'Africa/Cairo'))::date as month_cairo,
    j.volume_type,
    0 as registered_count,
    0 as calls_count,
    0 as answered_calls_count,
    0 as interviews_scheduled_count,
    0 as interviews_attended_count,
    0 as sent_to_manager_count,
    0 as accepted_count,
    0 as contracts_signed_count,
    0 as work_started_count,
    0 as retained_30d_count,
    1 as retention_matured_count,
    0.0::double precision as speed_days_sum,
    0 as speed_sample_count
  from public.employments e
  join public.candidates c on c.id = e.candidate_id
  join public.jobs j on j.id = c.job_id
  where e.work_started_at is not null
    and (
      e.retention_status in ('retained'::public.retention_status, 'left'::public.retention_status)
      or (e.retention_due_at is not null and e.retention_due_at <= now())
    )
),
months as (
  select date_trunc('month', (now() at time zone 'Africa/Cairo'))::date as month_cairo
  union
  select distinct month_cairo from raw_metrics
),
volume_types as (
  select 'bulk'::public.volume_type as volume_type
  union all
  select 'single'::public.volume_type as volume_type
),
agg_metrics as (
  select
    recruiter_id,
    month_cairo,
    volume_type,
    sum(registered_count)::integer as registered_count,
    sum(calls_count)::integer as calls_count,
    sum(answered_calls_count)::integer as answered_calls_count,
    sum(interviews_scheduled_count)::integer as interviews_scheduled_count,
    sum(interviews_attended_count)::integer as interviews_attended_count,
    sum(sent_to_manager_count)::integer as sent_to_manager_count,
    sum(accepted_count)::integer as accepted_count,
    sum(contracts_signed_count)::integer as contracts_signed_count,
    sum(work_started_count)::integer as work_started_count,
    sum(retained_30d_count)::integer as retained_30d_count,
    sum(retention_matured_count)::integer as retention_matured_count,
    sum(speed_days_sum)::double precision as speed_days_sum,
    sum(speed_sample_count)::integer as speed_sample_count
  from raw_metrics
  group by recruiter_id, month_cairo, volume_type
)
select
  p.id as recruiter_id,
  p.display_name,
  p.avatar_url,
  m.month_cairo,
  vt.volume_type,
  coalesce(a.registered_count, 0)::integer as registered_count,
  coalesce(a.calls_count, 0)::integer as calls_count,
  coalesce(a.answered_calls_count, 0)::integer as answered_calls_count,
  coalesce(a.interviews_scheduled_count, 0)::integer as interviews_scheduled_count,
  coalesce(a.interviews_attended_count, 0)::integer as interviews_attended_count,
  coalesce(a.sent_to_manager_count, 0)::integer as sent_to_manager_count,
  coalesce(a.accepted_count, 0)::integer as accepted_count,
  coalesce(a.contracts_signed_count, 0)::integer as contracts_signed_count,
  coalesce(a.work_started_count, 0)::integer as work_started_count,
  coalesce(a.retained_30d_count, 0)::integer as retained_30d_count,
  coalesce(a.retention_matured_count, 0)::integer as retention_matured_count,
  coalesce(a.speed_days_sum, 0.0)::double precision as speed_days_sum,
  coalesce(a.speed_sample_count, 0)::integer as speed_sample_count
from public.profiles p
cross join months m
cross join volume_types vt
left join agg_metrics a
  on a.recruiter_id = p.id
 and a.month_cairo = m.month_cairo
 and a.volume_type = vt.volume_type
where p.role = 'recruiter'::public.user_role
  and p.is_active = true
  and (select public.is_active_user());

revoke all on public.v_team_leaderboard from public, anon, authenticated;
grant select on public.v_team_leaderboard to authenticated, service_role;
