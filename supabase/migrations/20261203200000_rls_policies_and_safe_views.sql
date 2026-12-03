-- Migration 3: Role helper functions, RLS policies for all 13 tables,
-- phone-free safe candidate view, and append-only trigger for candidate_events.

-- 1. Security-definer role helper functions (bypass profiles RLS safely)
create or replace function public.get_my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.is_active = true
  limit 1;
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select public.get_my_role()) is not null;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select public.get_my_role()) = 'admin'::public.user_role;
$$;

create or replace function public.is_viewer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select public.get_my_role()) = 'viewer'::public.user_role;
$$;

create or replace function public.is_recruiter()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select public.get_my_role()) = 'recruiter'::public.user_role;
$$;

revoke all on function public.get_my_role() from public, anon;
revoke all on function public.is_active_user() from public, anon;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_viewer() from public, anon;
revoke all on function public.is_recruiter() from public, anon;

grant execute on function public.get_my_role() to authenticated, service_role;
grant execute on function public.is_active_user() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_viewer() to authenticated, service_role;
grant execute on function public.is_recruiter() to authenticated, service_role;

-- 2. Catalog tables: job_families, jobs, sources, settings
create policy job_families_select_active
  on public.job_families
  for select
  to authenticated
  using ((select public.is_active_user()));

create policy job_families_admin_insert
  on public.job_families
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy job_families_admin_update
  on public.job_families
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy job_families_admin_delete
  on public.job_families
  for delete
  to authenticated
  using ((select public.is_admin()));

create policy jobs_select_active
  on public.jobs
  for select
  to authenticated
  using ((select public.is_active_user()));

create policy jobs_admin_insert
  on public.jobs
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy jobs_admin_update
  on public.jobs
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy jobs_admin_delete
  on public.jobs
  for delete
  to authenticated
  using ((select public.is_admin()));

create policy sources_select_active
  on public.sources
  for select
  to authenticated
  using ((select public.is_active_user()));

create policy sources_admin_insert
  on public.sources
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy sources_admin_update
  on public.sources
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy sources_admin_delete
  on public.sources
  for delete
  to authenticated
  using ((select public.is_admin()));

create policy settings_select_active
  on public.settings
  for select
  to authenticated
  using ((select public.is_active_user()));

create policy settings_admin_insert
  on public.settings
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy settings_admin_update
  on public.settings
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy settings_admin_delete
  on public.settings
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 3. Profiles: active users can read; only admin can insert/update/delete
create policy profiles_select_active
  on public.profiles
  for select
  to authenticated
  using ((select public.is_active_user()));

create policy profiles_admin_insert
  on public.profiles
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy profiles_admin_update
  on public.profiles
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy profiles_admin_delete
  on public.profiles
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 4. Hiring requests
create policy hiring_requests_select_policy
  on public.hiring_requests
  for select
  to authenticated
  using (
    (select public.is_admin())
    or (select public.is_viewer())
    or (
      (select public.is_recruiter())
      and (
        status = 'open'::public.request_status
        or exists (
          select 1
          from public.candidates c
          where c.request_id = hiring_requests.id
            and c.owner_id = (select auth.uid())
        )
      )
    )
  );

create policy hiring_requests_admin_insert
  on public.hiring_requests
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy hiring_requests_admin_update
  on public.hiring_requests
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy hiring_requests_admin_delete
  on public.hiring_requests
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 5. Candidates: viewer has ZERO direct SELECT on public.candidates (phone protection)
create policy candidates_select_policy
  on public.candidates
  for select
  to authenticated
  using (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and owner_id = (select auth.uid())
    )
  );

create policy candidates_insert_policy
  on public.candidates
  for insert
  to authenticated
  with check (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and owner_id = (select auth.uid())
    )
  );

create policy candidates_update_policy
  on public.candidates
  for update
  to authenticated
  using (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and owner_id = (select auth.uid())
    )
  )
  with check (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and owner_id = (select auth.uid())
    )
  );

create policy candidates_delete_admin_only
  on public.candidates
  for delete
  to authenticated
  using ((select public.is_admin()));

-- Safe phone-free candidate view for viewer (and authorized users)
create or replace view public.v_candidates_safe as
select
  c.id,
  c.request_id,
  c.job_id,
  c.owner_id,
  c.full_name,
  c.source_id,
  c.stage,
  c.stage_changed_at,
  c.created_at
from public.candidates c
where (select public.is_admin())
   or (select public.is_viewer())
   or (
     (select public.is_recruiter())
     and c.owner_id = (select auth.uid())
   );

revoke all on public.v_candidates_safe from public, anon;
grant select on public.v_candidates_safe to authenticated, service_role;

-- 6. Call logs: admin full access; recruiter on own candidates; no viewer direct access
create policy call_logs_select_policy
  on public.call_logs
  for select
  to authenticated
  using (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and recruiter_id = (select auth.uid())
      and exists (
        select 1
        from public.candidates c
        where c.id = call_logs.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  );

create policy call_logs_insert_policy
  on public.call_logs
  for insert
  to authenticated
  with check (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and recruiter_id = (select auth.uid())
      and exists (
        select 1
        from public.candidates c
        where c.id = call_logs.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  );

create policy call_logs_update_policy
  on public.call_logs
  for update
  to authenticated
  using (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and recruiter_id = (select auth.uid())
      and exists (
        select 1
        from public.candidates c
        where c.id = call_logs.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  )
  with check (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and recruiter_id = (select auth.uid())
      and exists (
        select 1
        from public.candidates c
        where c.id = call_logs.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  );

create policy call_logs_delete_admin_only
  on public.call_logs
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 7. Candidate events (append-only; inserts happen via SECURITY DEFINER RPCs in A-04)
create policy candidate_events_select_policy
  on public.candidate_events
  for select
  to authenticated
  using (
    (select public.is_admin())
    or (select public.is_viewer())
    or (
      (select public.is_recruiter())
      and exists (
        select 1
        from public.candidates c
        where c.id = candidate_events.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  );

create or replace function public.prevent_candidate_events_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'candidate_events is append-only; updates and deletes are forbidden'
    using errcode = '42501';
end;
$$;

create trigger trg_prevent_candidate_events_mutation
  before update or delete on public.candidate_events
  for each row
  execute function public.prevent_candidate_events_mutation();

-- 8. Interviews
create policy interviews_select_policy
  on public.interviews
  for select
  to authenticated
  using (
    (select public.is_admin())
    or (select public.is_viewer())
    or (
      (select public.is_recruiter())
      and exists (
        select 1
        from public.candidates c
        where c.id = interviews.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  );

create policy interviews_insert_policy
  on public.interviews
  for insert
  to authenticated
  with check (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and (
        interviewer_type = 'recruiter'::public.interviewer_type
        or (
          decision = 'pending'::public.interview_decision
          and attended is null
        )
      )
      and exists (
        select 1
        from public.candidates c
        where c.id = interviews.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  );

create policy interviews_update_policy
  on public.interviews
  for update
  to authenticated
  using (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and interviewer_type = 'recruiter'::public.interviewer_type
      and exists (
        select 1
        from public.candidates c
        where c.id = interviews.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  )
  with check (
    (select public.is_admin())
    or (
      (select public.is_recruiter())
      and interviewer_type = 'recruiter'::public.interviewer_type
      and exists (
        select 1
        from public.candidates c
        where c.id = interviews.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  );

create policy interviews_delete_admin_only
  on public.interviews
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 9. Employments
create policy employments_select_policy
  on public.employments
  for select
  to authenticated
  using (
    (select public.is_admin())
    or (select public.is_viewer())
    or (
      (select public.is_recruiter())
      and exists (
        select 1
        from public.candidates c
        where c.id = employments.candidate_id
          and c.owner_id = (select auth.uid())
      )
    )
  );

create policy employments_admin_insert
  on public.employments
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy employments_admin_update
  on public.employments
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy employments_admin_delete
  on public.employments
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 10. Audit log: admin SELECT only; mutations via SECURITY DEFINER RPCs or service role
create policy audit_log_select_admin_only
  on public.audit_log
  for select
  to authenticated
  using ((select public.is_admin()));

-- 11. Login attempts: RLS enabled with zero anon/authenticated policies (service-role only)
