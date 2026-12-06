-- GeoScope private workspace. Apply in the Supabase SQL editor.
-- Users can read and write only their own rows. The service-role key is never used by the app.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.saved_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now(),
  constraint saved_locations_latitude check (latitude between -90 and 90),
  constraint saved_locations_longitude check (longitude between -180 and 180)
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  location_name text not null,
  latitude double precision not null,
  longitude double precision not null,
  radius_meters integer not null,
  purpose text not null,
  business_category text,
  analysis_result jsonb not null,
  source_metadata jsonb not null default '[]'::jsonb,
  methodology_version text not null,
  created_at timestamptz not null default now(),
  constraint assessments_radius check (radius_meters in (500, 1000, 2000, 3000, 5000)),
  constraint assessments_purpose check (purpose in ('living', 'business', 'property', 'community'))
);

create table if not exists public.comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  first_assessment_id uuid not null references public.assessments (id) on delete cascade,
  second_assessment_id uuid not null references public.assessments (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists saved_locations_user_idx on public.saved_locations (user_id, created_at desc);
create index if not exists assessments_user_idx on public.assessments (user_id, created_at desc);
create index if not exists comparisons_user_idx on public.comparisons (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.saved_locations enable row level security;
alter table public.assessments enable row level security;
alter table public.comparisons enable row level security;

revoke all on public.profiles from anon;
revoke all on public.saved_locations from anon;
revoke all on public.assessments from anon;
revoke all on public.comparisons from anon;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.saved_locations to authenticated;
grant select, insert, update, delete on public.assessments to authenticated;
grant select, insert, update, delete on public.comparisons to authenticated;

drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_insert on public.profiles;
drop policy if exists profiles_update on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profiles_insert on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy profiles_update on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists saved_locations_all on public.saved_locations;
create policy saved_locations_all on public.saved_locations for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists assessments_all on public.assessments;
create policy assessments_all on public.assessments for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists comparisons_all on public.comparisons;
create policy comparisons_all on public.comparisons for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
