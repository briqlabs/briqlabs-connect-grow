-- Job agent profiles, discovered opportunities, and application audit trail.

create table if not exists public.job_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_role text not null,
  preferred_location text not null default '',
  resume_path text,
  approved_sources text[] not null default array['Workday', 'Greenhouse', 'Naukri'],
  auto_apply boolean not null default false,
  schedule_time time not null default time '09:00',
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);

create table if not exists public.job_opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null,
  external_id text,
  company text not null,
  role text not null,
  location text,
  job_url text not null,
  match_score integer check (match_score between 0 and 100),
  raw_data jsonb not null default '{}'::jsonb,
  discovered_at timestamptz not null default now(),
  unique(user_id, source, external_id)
);

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.job_opportunities(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued', 'prepared', 'submitted', 'failed', 'blocked')),
  consent_confirmed_at timestamptz,
  submitted_at timestamptz,
  response_snapshot jsonb not null default '{}'::jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(opportunity_id)
);

alter table public.job_profiles enable row level security;
alter table public.job_opportunities enable row level security;
alter table public.job_applications enable row level security;

create policy "Users can manage own job profiles"
  on public.job_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can view own opportunities"
  on public.job_opportunities for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can view own applications"
  on public.job_applications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger job_profiles_updated_at
  before update on public.job_profiles
  for each row execute function public.set_updated_at();

create trigger job_applications_updated_at
  before update on public.job_applications
  for each row execute function public.set_updated_at();

create index if not exists job_opportunities_user_discovered_idx
  on public.job_opportunities(user_id, discovered_at desc);
create index if not exists job_applications_user_status_idx
  on public.job_applications(user_id, status);
