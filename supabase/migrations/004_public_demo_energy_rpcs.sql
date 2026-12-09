-- ============================================================================
-- ORION Migration 004: Narrowly Scoped Read-Only Demo Energy/Solar RPCs
-- ============================================================================
-- Purpose:
--   Allow password-free DEMO mode (anon role) to read ONLY the public
--   historical electricity & solar dataset for building_id = 'industrial3'
--   (required columns only), without weakening RLS on any real tables or
--   exposing profiles, assignments, resident, or security data.
-- ============================================================================

create or replace function public.get_demo_energy_dates()
returns table (reading_date date)
language sql
stable
security definer
set search_path = public
as $$
  select distinct (timestamp_utc at time zone 'UTC')::date as reading_date
  from (
    select timestamp_utc
    from public.energy_readings
    where building_id = 'industrial3'
      and grid_import_interval_kwh > 0
    union all
    select timestamp_utc
    from public.solar_readings
    where building_id = 'industrial3'
      and (
        coalesce(pv_roof_interval_kwh, 0) > 0
        or coalesce(pv_facade_interval_kwh, 0) > 0
      )
  ) combined
  order by reading_date desc;
$$;

create or replace function public.get_demo_energy_window(target_date date)
returns table (
  timestamp_utc timestamptz,
  grid_import_interval_kwh double precision,
  pv_roof_interval_kwh double precision,
  pv_facade_interval_kwh double precision
)
language sql
stable
security definer
set search_path = public
as $$
  with bounds as (
    select
      ((target_date - interval '6 days')::timestamp at time zone 'UTC') as start_ts,
      ((target_date + interval '1 day')::timestamp at time zone 'UTC') as end_ts
  ),
  e as (
    select er.timestamp_utc, er.grid_import_interval_kwh::double precision as grid_kwh
    from public.energy_readings er, bounds b
    where er.building_id = 'industrial3'
      and er.timestamp_utc >= b.start_ts
      and er.timestamp_utc < b.end_ts
  ),
  s as (
    select
      sr.timestamp_utc,
      sr.pv_roof_interval_kwh::double precision as roof_kwh,
      sr.pv_facade_interval_kwh::double precision as facade_kwh
    from public.solar_readings sr, bounds b
    where sr.building_id = 'industrial3'
      and sr.timestamp_utc >= b.start_ts
      and sr.timestamp_utc < b.end_ts
  )
  select
    coalesce(e.timestamp_utc, s.timestamp_utc) as timestamp_utc,
    e.grid_kwh as grid_import_interval_kwh,
    s.roof_kwh as pv_roof_interval_kwh,
    s.facade_kwh as pv_facade_interval_kwh
  from e
  full outer join s on e.timestamp_utc = s.timestamp_utc
  order by timestamp_utc asc;
$$;

grant execute on function public.get_demo_energy_dates() to anon, authenticated;
grant execute on function public.get_demo_energy_window(date) to anon, authenticated;
