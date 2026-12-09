-- ============================================================================
-- ORION RBAC Migration 002:
--   1. Grant Security role tower-scoped access to:
--        - service_requests (Complaints / Service Requests)
--        - resident_notices (Notices / Announcements - read & manage in assigned towers)
--        - maintenance_equipment (Predictive Maintenance - new table, tower-scoped)
--        - energy_readings / solar_readings (Electricity & Solar - tower building_id scoped)
--   2. Prevent duplicate (user_id, tower_id) assignments when wing_id IS NULL
-- ============================================================================

-- 1. Partial unique index for tower-wide assignments (wing_id IS NULL)
create unique index if not exists idx_user_assignments_tower_null_wing
  on public.user_assignments (user_id, tower_id)
  where wing_id is null;

-- 2. Predictive Maintenance table (tower-scoped)
create table if not exists public.maintenance_equipment (
  id uuid primary key default gen_random_uuid(),
  tower_id uuid not null references public.towers(id) on delete cascade,
  name text not null,
  health integer not null default 100 check (health >= 0 and health <= 100),
  status text not null default 'Normal' check (status in ('Normal', 'Maintenance Recommended', 'High Risk')),
  predicted_failure_days integer not null default 30,
  last_maintained text not null default 'Recently',
  next_predicted_date text not null default 'TBD',
  reason text not null default '',
  vibration_level text not null default '0.3 mm/s',
  temp text not null default '32°C',
  updated_at timestamptz not null default now()
);

alter table public.maintenance_equipment enable row level security;

drop policy if exists "maintenance_select_staff_by_tower" on public.maintenance_equipment;
create policy "maintenance_select_staff_by_tower"
  on public.maintenance_equipment for select
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

drop policy if exists "maintenance_write_staff_by_tower" on public.maintenance_equipment;
create policy "maintenance_write_staff_by_tower"
  on public.maintenance_equipment for all
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  )
  with check (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

-- 3. Update resident_notices write policy to include Security within assigned towers
drop policy if exists "notices_write_admin_or_manager" on public.resident_notices;
drop policy if exists "notices_write_staff_by_tower" on public.resident_notices;
create policy "notices_write_staff_by_tower"
  on public.resident_notices for all
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  )
  with check (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

-- 4. Update service_requests policies to include Security within assigned towers
--    (Residents still ONLY see and create their own requests!)
drop policy if exists "service_requests_select_by_scope" on public.service_requests;
create policy "service_requests_select_by_scope"
  on public.service_requests for select
  to authenticated
  using (
    public.is_admin()
    or (
      public.current_user_role() in ('manager', 'security')
      and public.has_tower_access(tower_id)
    )
    or (
      public.current_user_role() = 'resident'
      and resident_user_id = auth.uid()
      and public.has_wing_access(tower_id, wing_id)
    )
  );

drop policy if exists "service_requests_update_admin_or_manager" on public.service_requests;
drop policy if exists "service_requests_update_staff_by_tower" on public.service_requests;
create policy "service_requests_update_staff_by_tower"
  on public.service_requests for update
  to authenticated
  using (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  )
  with check (
    public.current_user_role() in ('admin', 'manager', 'security')
    and public.has_tower_access(tower_id)
  );

drop policy if exists "service_requests_insert_resident_own" on public.service_requests;
drop policy if exists "service_requests_insert_by_scope" on public.service_requests;
create policy "service_requests_insert_by_scope"
  on public.service_requests for insert
  to authenticated
  with check (
    (
      public.current_user_role() = 'resident'
      and resident_user_id = auth.uid()
      and public.has_wing_access(tower_id, wing_id)
    )
    or (
      public.current_user_role() in ('admin', 'manager', 'security')
      and public.has_tower_access(tower_id)
    )
  );

-- 5. Scope energy_readings & solar_readings (if present) to assigned towers' building_id
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'energy_readings'
  ) then
    execute 'alter table public.energy_readings enable row level security';
    execute 'drop policy if exists "energy_select_by_assigned_tower" on public.energy_readings';
    execute $p$
      create policy "energy_select_by_assigned_tower"
        on public.energy_readings for select
        to authenticated
        using (
          public.is_admin()
          or (
            public.current_user_role() in ('manager', 'security')
            and exists (
              select 1
              from public.user_assignments ua
              join public.towers t on t.id = ua.tower_id
              where ua.user_id = auth.uid()
                and t.building_id = energy_readings.building_id
            )
          )
        )
    $p$;
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'solar_readings'
  ) then
    execute 'alter table public.solar_readings enable row level security';
    execute 'drop policy if exists "solar_select_by_assigned_tower" on public.solar_readings';
    execute $p$
      create policy "solar_select_by_assigned_tower"
        on public.solar_readings for select
        to authenticated
        using (
          public.is_admin()
          or (
            public.current_user_role() in ('manager', 'security')
            and exists (
              select 1
              from public.user_assignments ua
              join public.towers t on t.id = ua.tower_id
              where ua.user_id = auth.uid()
                and t.building_id = solar_readings.building_id
            )
          )
        )
    $p$;
  end if;
end $$;

-- 6. Seed sample predictive maintenance equipment for existing towers (Demo)
insert into public.maintenance_equipment (tower_id, name, health, status, predicted_failure_days, last_maintained, next_predicted_date, reason, vibration_level, temp)
select t.id, eq.name, eq.health, eq.status, eq.predicted_failure_days, eq.last_maintained, eq.next_predicted_date, eq.reason, eq.vibration_level, eq.temp
from public.towers t
cross join (
  values
    ('Elevator Lift 01', 87, 'Normal', 45, '15 Aug 2026', '31 Oct 2026', 'Vibration levels baseline normal (0.4 mm/s). Cable tension verified.', '0.4 mm/s', '34°C'),
    ('Primary Hydro Water Pump', 62, 'Maintenance Recommended', 14, '10 Jun 2026', '30 Sep 2026', 'Abnormal vibration spectral peak at 120Hz detected. Bearing wear predicted.', '2.8 mm/s', '48°C'),
    ('Diesel Emergency Generator', 91, 'Normal', 60, '01 Sep 2026', '15 Nov 2026', 'Fuel pressure steady. Battery load test passed.', '0.2 mm/s', '31°C'),
    ('Central Chiller AC Unit 02', 48, 'High Risk', 5, '20 Apr 2026', '21 Sep 2026', 'Refrigerant pressure drop (-15%) and thermal delta anomaly (+4°C above limit).', '3.6 mm/s', '59°C')
) as eq(name, health, status, predicted_failure_days, last_maintained, next_predicted_date, reason, vibration_level, temp)
where not exists (
  select 1 from public.maintenance_equipment me
  where me.tower_id = t.id and me.name = eq.name
);
