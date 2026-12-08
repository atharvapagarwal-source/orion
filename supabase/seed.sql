-- ============================================================================
-- DEMO / SAMPLE DATA SEED (Clearly Labeled Demo Data)
-- ============================================================================
-- Run AFTER 001_rbac_multi_tower.sql in your Supabase SQL Editor.
-- Populates sample towers (A1, A2, B1, B2), wings, notices, incidents, and visitors.
-- ============================================================================

insert into public.towers (code, name, cluster, building_id, floors_count, health_score, status)
values
  ('A1', 'ORION Tower A1 (Demo)', 'A', 'industrial3', 5, 92, 'Excellent'),
  ('A2', 'ORION Tower A2 (Demo)', 'A', 'industrial3', 5, 88, 'Good'),
  ('B1', 'ORION Tower B1 (Demo)', 'B', 'industrial3', 6, 85, 'Good'),
  ('B2', 'ORION Tower B2 (Demo)', 'B', 'industrial3', 6, 94, 'Excellent')
on conflict (code) do nothing;

-- Create North & South wings for each tower
insert into public.wings (tower_id, code, name)
select t.id, w.code, w.name
from public.towers t
cross join (
  values
    ('North', 'North Wing'),
    ('South', 'South Wing')
) as w(code, name)
on conflict (tower_id, code) do nothing;

-- Sample security incidents (scoped per tower)
insert into public.security_incidents (tower_id, title, location, severity, status)
select id, 'Tailgating alert at Main Turnstile (Demo)', 'Tower A1 · Ground Lobby', 'Warning', 'Investigating'
from public.towers where code = 'A1'
and not exists (select 1 from public.security_incidents where title = 'Tailgating alert at Main Turnstile (Demo)');

insert into public.security_incidents (tower_id, title, location, severity, status)
select id, 'Loading Bay Gate Sensor Offline (Demo)', 'Tower B1 · Basement Dock', 'Critical', 'Active'
from public.towers where code = 'B1'
and not exists (select 1 from public.security_incidents where title = 'Loading Bay Gate Sensor Offline (Demo)');

-- Sample visitor logs (scoped per tower)
insert into public.visitor_logs (tower_id, visitor_name, purpose, host_unit, badge_code, status)
select id, 'Rohan Kulkarni (Demo)', 'HVAC Maintenance Vendor', 'A1-North-302', 'VIS-A1-108', 'Checked In'
from public.towers where code = 'A1'
and not exists (select 1 from public.visitor_logs where badge_code = 'VIS-A1-108');

insert into public.visitor_logs (tower_id, visitor_name, purpose, host_unit, badge_code, status)
select id, 'Meera Joshi (Demo)', 'Guest Visit', 'B1-South-204', 'VIS-B1-214', 'Checked In'
from public.towers where code = 'B1'
and not exists (select 1 from public.visitor_logs where badge_code = 'VIS-B1-214');

-- Sample resident notices (tower-wide & wing-specific)
insert into public.resident_notices (tower_id, wing_id, title, body, category)
select t.id, w.id, 'Scheduled Water Tank Cleaning (Demo)', 'North Wing water supply will be paused Sunday 10:00 AM - 12:00 PM for sanitization.', 'Maintenance'
from public.towers t
join public.wings w on w.tower_id = t.id and w.code = 'North'
where t.code = 'A1'
and not exists (select 1 from public.resident_notices where title = 'Scheduled Water Tank Cleaning (Demo)');

insert into public.resident_notices (tower_id, wing_id, title, body, category)
select t.id, null, 'Tower A1 Fire Drill Notice (Demo)', 'Annual evacuation drill scheduled for Friday at 11:00 AM across all wings.', 'Safety'
from public.towers t
where t.code = 'A1'
and not exists (select 1 from public.resident_notices where title = 'Tower A1 Fire Drill Notice (Demo)');

-- ============================================================================
-- HOW TO ASSIGN AN EXISTING AUTH USER TO A ROLE AND TOWER/WING:
-- ============================================================================
-- 1. Create the user in Supabase Dashboard -> Authentication -> Users (or sign up).
-- 2. Set their trusted role in public.profiles:
--      update public.profiles set role = 'manager' where email = 'manager.a@example.com';
-- 3. Assign tower(s) / wing(s) in public.user_assignments:
--      insert into public.user_assignments (user_id, tower_id, wing_id, unit_number)
--      values (
--        (select id from public.profiles where email = 'manager.a@example.com'),
--        (select id from public.towers where code = 'A1'),
--        null,
--        null
--      );
