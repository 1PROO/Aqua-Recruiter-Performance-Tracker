-- Migration 2: Core operational tables, enums, and indexes.
-- RLS policies and append-only triggers are added in Migration 3 (A-03).

create type public.request_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.request_status as enum ('open', 'closed', 'cancelled');
create type public.call_outcome as enum (
  'answered_interested',
  'answered_not_interested',
  'no_answer',
  'wrong_number',
  'call_back_later',
  'busy'
);
create type public.candidate_stage as enum (
  'new',
  'contacted',
  'interested',
  'interview_scheduled',
  'interview_attended',
  'sent_to_manager',
  'accepted',
  'contract_signed',
  'training_attended',
  'working',
  'retained_30d',
  'not_interested',
  'unreachable',
  'wrong_number',
  'no_show',
  'rejected',
  'did_not_start',
  'left_before_30d'
);
create type public.interviewer_type as enum ('recruiter', 'dept_manager');
create type public.interview_decision as enum ('pending', 'accepted', 'rejected');
create type public.training_status as enum ('pending', 'attended', 'not_attended');
create type public.retention_status as enum ('pending', 'retained', 'left');

create table public.hiring_requests (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete restrict,
  department text not null,
  headcount integer not null check (headcount > 0),
  priority public.request_priority not null default 'normal',
  target_date date,
  status public.request_status not null default 'open',
  notes text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  closed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.hiring_requests(id) on delete restrict,
  job_id uuid not null references public.jobs(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  full_name text,
  phone_e164 text not null,
  phone_raw text not null,
  source_id uuid not null references public.sources(id) on delete restrict,
  stage public.candidate_stage not null default 'new',
  stage_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.call_logs (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  recruiter_id uuid not null references public.profiles(id) on delete restrict,
  outcome public.call_outcome not null,
  note text,
  called_at timestamptz not null default now(),
  next_followup_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.candidate_events (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  event_type text not null,
  from_stage public.candidate_stage,
  to_stage public.candidate_stage,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  occurred_at timestamptz not null default now(),
  recorded_at timestamptz not null default now(),
  paper_ref text,
  note text,
  created_at timestamptz not null default now()
);

create table public.interviews (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  scheduled_at timestamptz not null,
  interviewer_type public.interviewer_type not null,
  manager_name text,
  attended boolean,
  decision public.interview_decision not null default 'pending',
  decision_at timestamptz,
  decided_recorded_by uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.employments (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null unique references public.candidates(id) on delete cascade,
  contract_signed_at timestamptz,
  training_status public.training_status not null default 'pending',
  training_at timestamptz,
  work_started_at timestamptz,
  retention_due_at timestamptz,
  retention_status public.retention_status not null default 'pending',
  left_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create table public.login_attempts (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  attempted_at timestamptz not null default now(),
  success boolean not null,
  created_at timestamptz not null default now()
);

-- Operational indexes (STACK.md §6)
create index idx_hiring_requests_status_job on public.hiring_requests (status, job_id);
create index idx_candidates_owner_stage on public.candidates (owner_id, stage);
create index idx_candidates_phone_e164 on public.candidates (phone_e164);
create index idx_candidates_request_stage on public.candidates (request_id, stage);
create index idx_call_logs_candidate_called on public.call_logs (candidate_id, called_at desc);
create index idx_call_logs_recruiter_followup
  on public.call_logs (recruiter_id, next_followup_at)
  where next_followup_at is not null;
create index idx_candidate_events_candidate_occurred on public.candidate_events (candidate_id, occurred_at);
create index idx_interviews_candidate_scheduled on public.interviews (candidate_id, scheduled_at desc);
create index idx_employments_retention_due
  on public.employments (retention_due_at)
  where retention_due_at is not null;
create index idx_audit_log_created_at on public.audit_log (created_at desc);
create index idx_audit_log_entity on public.audit_log (entity, entity_id);
create index idx_login_attempts_username_attempted on public.login_attempts (username, attempted_at desc);

-- Enable Row Level Security on every table
alter table public.hiring_requests enable row level security;
alter table public.candidates enable row level security;
alter table public.call_logs enable row level security;
alter table public.candidate_events enable row level security;
alter table public.interviews enable row level security;
alter table public.employments enable row level security;
alter table public.audit_log enable row level security;
alter table public.login_attempts enable row level security;
