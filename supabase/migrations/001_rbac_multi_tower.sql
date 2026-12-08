-- ============================================================================
-- ORION Building Management Platform - RBAC & Multi-Tower Schema + RLS
-- ============================================================================
-- Run this migration in your Supabase SQL Editor (or via Supabase CLI).
-- It creates:
--   1. Building hierarchy: towers, wings
--   2. User profiles & trusted role storage: profiles
--   3. Scope assignments: user_assignments (tower + optional wing/unit)
--   4. Role-scoped operational tables:
--        - security_incidents
--        - visitor_logs
--        - resident_notices
--        - service_requests
--   5. Row Level Security (RLS) helper functions & strict policies
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. BUILDING HIERARCHY: TOWERS & WINGS
-- ----------------------------------------------------------------------------
create table if not exists public.towers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,              -- e.g. 'A1', 'A2', 'B1', 'B2'
  name text not null,                     -- e.g. 'ORION Tower A1'
  cluster text not null default 'A',      -- e.g. 'A', 'B'
  building_id text not null default 'industrial3', -- links to energy_readings / solar_readings
  floors_count integer not null default 5,
  health_score integer not null default 92,
  status text not null default 'Excellent' check (status in ('Excellent', 'Good', 'Fair', 'Critical')),
  created_at timestamptz not null default now()
);

create table if not exists public.wings (
  id uuid primary key default gen_random_uuid(),
  tower_id uuid not null references public.towers(id) on delete cascade,
  code text not null,                     -- e.g. 'North', 'South', 'East', 'West'
  name text not null,
  created_at timestamptz not null default now(),
  unique (tower_id, code)
);

-- ----------------------------------------------------------------------------
-- 2. PROFILES (Trusted Role Store Linked to auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'resident' check (role in ('admin', 'manager', 'security', 'resident')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically create a safe default 'resident' profile when a new auth user is created.
-- Never trust client signup metadata for elevated roles; promote roles via SQL or Admin UI.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'User'), '@', 1)),
    'resident'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. USER TOWER & WING ASSIGNMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.user_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tower_id uuid not null references public.towers(id) on delete cascade,
  wing_id uuid references public.wings(id) on delete set null,
  unit_number text,                       -- e.g. 'A1-North-302' for residents
  created_at timestamptz not null default now(),
  unique (user_id, tower_id, wing_id)
);

-- ----------------------------------------------------------------------------
-- 4. ROLE-SCOPED OPERATIONAL TABLES
-- ----------------------------------------------------------------------------
create table if not exists public.security_incidents (
  id uuid primary key default gen_random_uuid(),
  tower_id uuid not null references public.towers(id) on delete cascade,
  title text not null,
  location text not null,
  severity text not null default 'Warning' check (severity in ('Info', 'Warning', 'Critical')),
  status text not null default 'Active' check (status in ('Active', 'Investigating', 'Resolved')),
  reported_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.visitor_logs (
  id uuid primary key default gen_random_uuid(),
  tower_id uuid not null references public.towers(id) on delete cascade,
  visitor_name text not null,
  purpose text not null,
  host_unit text not null,
  badge_code text not null,
  status text not null default 'Checked In' check (status in ('Checked In', 'Checked Out')),
  entry_time timestamptz not null default now(),
  exit_time timestamptz,
  logged_by uuid references public.profiles(id) on delete set null
);

create table if not exists public.resident_notices (
  id uuid primary key default gen_random_uuid(),
  tower_id uuid not null references public.towers(id) on delete cascade,
  wing_id uuid references public.wings(id) on delete cascade, -- NULL = all wings in that tower
  title text not null,
  body text not null,
  category text not null default 'General' check (category in ('General', 'Maintenance', 'Safety', 'Utility')),
  published_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz not null default now()
);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  tower_id uuid not null references public.towers(id) on delete cascade,
  wing_id uuid references public.wings(id) on delete set null,
  resident_user_id uuid not null references public.profiles(id) on delete cascade,
  unit_number text not null,
  category text not null default 'Other' check (category in ('Electrical', 'Plumbing', 'Cleaning', 'Security', 'Parking', 'Lift', 'Other')),
  description text not null,
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Critical')),
  status text not null default 'Registered' check (status in ('Registered', 'In Progress', 'Resolved')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. SECURITY HELPER FUNCTIONS (Used by RLS Policies)
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.has_tower_access(target_tower_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_admin()
    or exists (
      select 1
      from public.user_assignments ua
      where ua.user_id = auth.uid()
        and ua.tower_id = target_tower_id
    );
$$;

create or replace function public.has_wing_access(target_tower_id uuid, target_wing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_admin()
    or exists (
      select 1
      from public.user_assignments ua
      where ua.user_id = auth.uid()
        and ua.tower_id = target_tower_id
        and (
          ua.wing_id is null
          or target_wing_id is null
          or ua.wing_id = target_wing_id
        )
    );
$$;

-- ----------------------------------------------------------------------------
-- 6. ENABLE ROW LEVEL SECURITY & DEFINE POLICIES
-- ----------------------------------------------------------------------------
alter table public.towers enable row level security;
alter table public.wings enable row level security;
alter table public.profiles enable row level security;
alter table public.user_assignments enable row level security;
alter table public.security_incidents enable row level security;
alter table public.visitor_logs enable row level security;
alter table public.resident_notices enable row level security;
alter table public.service_requests enable row level security;

-- PROFILES:
-- Users can read their own profile; Admins can read and update all profiles.
-- Non-admins cannot change their own role.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_admin_only" on public.profiles;
create policy "profiles_update_admin_only"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- TOWERS:
-- Admin sees all towers; other roles see only towers assigned to them.
drop policy if exists "towers_select_by_scope" on public.towers;
create policy "towers_select_by_scope"
  on public.towers for select
  to authenticated
  using (public.has_tower_access(id));

drop policy if exists "towers_admin_write" on public.towers;
create policy "towers_admin_write"
  on public.towers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- WINGS:
-- Admin sees all wings; Manager/Security see wings in assigned towers;
-- Resident sees only their assigned wing (or all wings in their tower if wing_id is null).
drop policy if exists "wings_select_by_scope" on public.wings;
create policy "wings_select_by_scope"
  on public.wings for select
  to authenticated
  using (
    public.is_admin()
    or (
      public.current_user_role() in ('manager', 'security')
      and public.has_tower_access(tower_id)
    )
    or (
      public.current_user_role() = 'resident'
      and public.has_wing_access(tower_id, id)
    )
  );

drop policy if exists "wings_admin_write" on public.wings;
create policy "wings_admin_write"
  on public.wings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- USER ASSIGNMENTS:
-- Users can read their own assignments; Admins can read and manage all assignments.
drop policy if exists "assignments_select_own_or_admin" on public.user_assignments;
create policy "assignments_select_own_or_admin"
  on public.user_assignments for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "assignments_admin_write" on public.user_assignments;
create policy "assignments_admin_write"
  on public.user_assignments for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- SECURITY INCIDENTS:
-- Admin, Manager, and Security can read/manage incidents only for their assigned towers.
-- Residents cannot access internal security incident logs.
drop policy if exists "incidents_select_staff_by_tower" on public.security_incidents;
create policy "incidents_select_staff_by_tower"
  on public.security_incidents for select
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

drop policy if exists "incidents_write_staff_by_tower" on public.security_incidents;
create policy "incidents_write_staff_by_tower"
  on public.security_incidents for insert
  to authenticated
  with check (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

drop policy if exists "incidents_update_staff_by_tower" on public.security_incidents;
create policy "incidents_update_staff_by_tower"
  on public.security_incidents for update
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  )
  with check (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

-- VISITOR LOGS:
-- Admin, Manager, and Security can read/write visitor logs only for assigned towers.
drop policy if exists "visitors_select_staff_by_tower" on public.visitor_logs;
create policy "visitors_select_staff_by_tower"
  on public.visitor_logs for select
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

drop policy if exists "visitors_insert_staff_by_tower" on public.visitor_logs;
create policy "visitors_insert_staff_by_tower"
  on public.visitor_logs for insert
  to authenticated
  with check (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

drop policy if exists "visitors_update_staff_by_tower" on public.visitor_logs;
create policy "visitors_update_staff_by_tower"
  on public.visitor_logs for update
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  )
  with check (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

-- RESIDENT NOTICES:
-- Admin & Manager can publish notices for their assigned towers.
-- Residents can read notices only for their assigned tower & wing (or tower-wide wing_id IS NULL).
drop policy if exists "notices_select_by_scope" on public.resident_notices;
create policy "notices_select_by_scope"
  on public.resident_notices for select
  to authenticated
  using (
    public.is_admin()
    or (
      public.current_user_role() in ('manager', 'security')
      and public.has_tower_access(tower_id)
    )
    or (
      public.current_user_role() = 'resident'
      and public.has_wing_access(tower_id, wing_id)
    )
  );

drop policy if exists "notices_write_admin_or_manager" on public.resident_notices;
create policy "notices_write_admin_or_manager"
  on public.resident_notices for all
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager')
    and public.has_tower_access(tower_id)
  )
  with check (
    public.current_user_role() in ('admin', 'manager')
    and public.has_tower_access(tower_id)
  );

-- SERVICE REQUESTS:
-- Residents can ONLY read and create their OWN service requests in their assigned tower/wing.
-- Residents CANNOT view other residents' private service requests.
-- Admins & Managers can view/update requests in their assigned towers.
drop policy if exists "service_requests_select_by_scope" on public.service_requests;
create policy "service_requests_select_by_scope"
  on public.service_requests for select
  to authenticated
  using (
    public.is_admin()
    or (
      public.current_user_role() = 'manager'
      and public.has_tower_access(tower_id)
    )
    or (
      public.current_user_role() = 'resident'
      and resident_user_id = auth.uid()
      and public.has_wing_access(tower_id, wing_id)
    )
  );

drop policy if exists "service_requests_insert_resident_own" on public.service_requests;
create policy "service_requests_insert_resident_own"
  on public.service_requests for insert
  to authenticated
  with check (
    (
      public.current_user_role() = 'resident'
      and resident_user_id = auth.uid()
      and public.has_wing_access(tower_id, wing_id)
    )
    or public.is_admin()
  );

drop policy if exists "service_requests_update_admin_or_manager" on public.service_requests;
create policy "service_requests_update_admin_or_manager"
  on public.service_requests for update
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager')
    and public.has_tower_access(tower_id)
  )
  with check (
    public.current_user_role() in ('admin', 'manager')
    and public.has_tower_access(tower_id)
  );
