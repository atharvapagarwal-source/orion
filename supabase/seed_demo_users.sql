-- ============================================================================
-- TEMPORARY DEMO USERS - ROLE & TOWER/WING ASSIGNMENTS (LOCAL TESTING ONLY)
-- ============================================================================
-- Prerequisites:
--   1. Run supabase/migrations/001_rbac_multi_tower.sql
--   2. Run supabase/seed.sql (creates demo towers A1, A2, B1, B2 and wings)
--   3. Create the 4 demo auth users in Supabase Dashboard -> Authentication -> Users
--      using the emails from your .env.local (with your chosen temporary passwords).
--      No passwords are stored in this SQL file.
--   4. Run this script to assign their roles and tower/wing scopes.
-- ============================================================================

-- 1) Assign trusted roles in public.profiles
update public.profiles set role = 'admin',    full_name = 'Demo Admin (Local)'    where email = 'demo.admin@orion.local';
update public.profiles set role = 'manager',  full_name = 'Demo Manager (Local)'  where email = 'demo.manager@orion.local';
update public.profiles set role = 'security', full_name = 'Demo Security (Local)' where email = 'demo.security@orion.local';
update public.profiles set role = 'resident', full_name = 'Demo Resident (Local)' where email = 'demo.resident@orion.local';

-- 2) Clear any previous demo assignments for these 4 accounts
delete from public.user_assignments
where user_id in (
  select id from public.profiles
  where email in (
    'demo.admin@orion.local',
    'demo.manager@orion.local',
    'demo.security@orion.local',
    'demo.resident@orion.local'
  )
);

-- 3) Manager: assigned to Towers A1 and A2 only
insert into public.user_assignments (user_id, tower_id, wing_id, unit_number)
select p.id, t.id, null, null
from public.profiles p
join public.towers t on t.code in ('A1', 'A2')
where p.email = 'demo.manager@orion.local';

-- 4) Security: assigned to Tower A1 only
insert into public.user_assignments (user_id, tower_id, wing_id, unit_number)
select p.id, t.id, null, null
from public.profiles p
join public.towers t on t.code = 'A1'
where p.email = 'demo.security@orion.local';

-- 5) Resident: assigned to Tower A1, North Wing, Unit A1-North-302 only
insert into public.user_assignments (user_id, tower_id, wing_id, unit_number)
select p.id, t.id, w.id, 'A1-North-302'
from public.profiles p
join public.towers t on t.code = 'A1'
join public.wings w on w.tower_id = t.id and w.code = 'North'
where p.email = 'demo.resident@orion.local';

-- ============================================================================
-- CLEANUP (Run when removing temporary demo accounts):
--   delete from auth.users where email in (
--     'demo.admin@orion.local',
--     'demo.manager@orion.local',
--     'demo.security@orion.local',
--     'demo.resident@orion.local'
--   );
-- ============================================================================
