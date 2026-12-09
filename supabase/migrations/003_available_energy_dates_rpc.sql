-- ============================================================================
-- ORION Migration 003: Distinct Historical Dates RPC (RLS-Enforced)
-- ============================================================================
-- Returns distinct UTC dates (YYYY-MM-DD, newest first) that have actual
-- nonzero electricity or solar readings for the given building_id.
-- Uses SECURITY INVOKER so Supabase RLS policies on energy_readings and
-- solar_readings are strictly enforced for the calling user.
-- ============================================================================

create or replace function public.get_available_energy_dates(target_building_id text)
returns table (reading_date date)
language sql
stable
security invoker
set search_path = public
as $$
  select distinct (timestamp_utc at time zone 'UTC')::date as reading_date
  from (
    select timestamp_utc
    from public.energy_readings
    where building_id = target_building_id
      and grid_import_interval_kwh > 0
    union all
    select timestamp_utc
    from public.solar_readings
    where building_id = target_building_id
      and (
        coalesce(pv_roof_interval_kwh, 0) > 0
        or coalesce(pv_facade_interval_kwh, 0) > 0
      )
  ) combined
  order by reading_date desc;
$$;

grant execute on function public.get_available_energy_dates(text) to authenticated;
