-- Migration 1: Foundation enums, profiles, job catalog, sources, and settings.
-- RLS policies are added in Migration 3 (A-03) once all tables exist.

create type public.user_role as enum ('admin', 'viewer', 'recruiter');
create type public.job_level as enum ('employee', 'team_lead', 'manager');
create type public.decision_track as enum ('recruiter', 'manager');
create type public.volume_type as enum ('bulk', 'single');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  role public.user_role not null,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.job_families (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null unique,
  name_en text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null unique,
  title_en text not null,
  family_id uuid not null references public.job_families(id) on delete restrict,
  level public.job_level not null,
  decision_track public.decision_track not null,
  volume_type public.volume_type not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null unique,
  name_en text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Indexes for role/activity filters and foreign key lookups
create index idx_profiles_role on public.profiles (role);
create index idx_profiles_is_active on public.profiles (is_active);
create index idx_jobs_family_id on public.jobs (family_id);
create index idx_jobs_is_active on public.jobs (is_active);

-- Enable Row Level Security on every table
alter table public.profiles enable row level security;
alter table public.job_families enable row level security;
alter table public.jobs enable row level security;
alter table public.sources enable row level security;
alter table public.settings enable row level security;
