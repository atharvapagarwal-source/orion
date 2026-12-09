import { supabase } from './supabase';

export const ENERGY_TARIFF_INR = 7.88;

export interface EnergyDayReading {
  timestamp: string;
  date: string; // YYYY-MM-DD (UTC)
  time: string; // HH:MM (UTC)
  gridUsage: number;
  solarYield: number;
}

export interface EnergyDaySummary {
  date: string;
  buildingId: string;
  hourlyReadings: EnergyDayReading[];
  weeklyComparison: Array<{ day: string; grid: number; solar: number }>;
  dailyGrid: number;
  dailySolar: number;
  dailyCost: number;
  dailySavings: number;
  peakSolar: number;
  hasRows: boolean;
  hasEnergyReadings: boolean;
  hasSolarReadings: boolean;
  hasNonzeroReadings: boolean;
}

function addUtcDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Fetches distinct UTC dates (newest first) that have actual nonzero electricity or solar readings.
 * - For real authenticated sessions: uses RLS-enforced get_available_energy_dates(buildingId).
 * - For public DEMO sessions: uses narrowly scoped get_demo_energy_dates() (hard-locked to 'industrial3').
 */
export async function fetchAvailableEnergyDates(
  buildingId: string,
  isDemoSession = false
): Promise<{ dates: string[]; usedFallback: boolean }> {
  if (isDemoSession) {
    const demoRpc = await supabase.rpc('get_demo_energy_dates');
    if (demoRpc.error) {
      throw new Error(
        `Demo dates query failed (${demoRpc.error.code || 'RPC'}): ${demoRpc.error.message}`
      );
    }
    const dates = ((demoRpc.data || []) as Array<{ reading_date: string }>)
      .map((r) => String(r.reading_date).slice(0, 10))
      .filter(Boolean);
    return {
      dates: Array.from(new Set(dates)).sort((a, b) => b.localeCompare(a)),
      usedFallback: false,
    };
  }

  const rpcResult = await supabase.rpc('get_available_energy_dates', {
    target_building_id: buildingId,
  });

  if (!rpcResult.error && Array.isArray(rpcResult.data)) {
    const dates = (rpcResult.data as Array<{ reading_date: string }>)
      .map((r) => String(r.reading_date).slice(0, 10))
      .filter(Boolean);
    return {
      dates: Array.from(new Set(dates)).sort((a, b) => b.localeCompare(a)),
      usedFallback: false,
    };
  }

  // Fallback if RPC 003_available_energy_dates_rpc.sql has not been applied yet:
  // Query nonzero rows from energy_readings and solar_readings (RLS still enforced).
  const [energyRes, solarRes] = await Promise.all([
    supabase
      .from('energy_readings')
      .select('timestamp_utc')
      .eq('building_id', buildingId)
      .gt('grid_import_interval_kwh', 0)
      .order('timestamp_utc', { ascending: false })
      .limit(1000),
    supabase
      .from('solar_readings')
      .select('timestamp_utc')
      .eq('building_id', buildingId)
      .or('pv_roof_interval_kwh.gt.0,pv_facade_interval_kwh.gt.0')
      .order('timestamp_utc', { ascending: false })
      .limit(1000),
  ]);

  if (energyRes.error) {
    throw new Error(`Energy dates lookup failed: ${energyRes.error.message}`);
  }
  if (solarRes.error) {
    throw new Error(`Solar dates lookup failed: ${solarRes.error.message}`);
  }

  const dateSet = new Set<string>();
  for (const row of energyRes.data || []) {
    if (row.timestamp_utc) dateSet.add(new Date(row.timestamp_utc).toISOString().slice(0, 10));
  }
  for (const row of solarRes.data || []) {
    if (row.timestamp_utc) dateSet.add(new Date(row.timestamp_utc).toISOString().slice(0, 10));
  }

  const dates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));
  return { dates, usedFallback: true };
}

function buildSummaryFromRows(
  buildingId: string,
  dateStr: string,
  energyRows: Array<{ timestamp_utc: string; grid_import_interval_kwh: number | null }>,
  solarRows: Array<{
    timestamp_utc: string;
    pv_roof_interval_kwh: number | null;
    pv_facade_interval_kwh: number | null;
  }>
): EnergyDaySummary {
  const dayStart = `${dateStr}T00:00:00.000Z`;
  const nextDayStr = addUtcDays(dateStr, 1);
  const dayEnd = `${nextDayStr}T00:00:00.000Z`;

  const mergedMap = new Map<string, EnergyDayReading>();

  for (const row of energyRows) {
    const iso = new Date(row.timestamp_utc).toISOString();
    const grid = Number(row.grid_import_interval_kwh);
    const validGrid =
      row.grid_import_interval_kwh !== null && Number.isFinite(grid) && grid >= 0 ? grid : 0;

    mergedMap.set(iso, {
      timestamp: iso,
      date: iso.slice(0, 10),
      time: iso.slice(11, 16),
      gridUsage: validGrid,
      solarYield: 0,
    });
  }

  for (const row of solarRows) {
    const iso = new Date(row.timestamp_utc).toISOString();
    const roof = Number(row.pv_roof_interval_kwh);
    const facade = Number(row.pv_facade_interval_kwh);
    const validRoof =
      row.pv_roof_interval_kwh !== null && Number.isFinite(roof) && roof >= 0 ? roof : 0;
    const validFacade =
      row.pv_facade_interval_kwh !== null && Number.isFinite(facade) && facade >= 0 ? facade : 0;

    const existing = mergedMap.get(iso);
    if (existing) {
      existing.solarYield = validRoof + validFacade;
    } else {
      mergedMap.set(iso, {
        timestamp: iso,
        date: iso.slice(0, 10),
        time: iso.slice(11, 16),
        gridUsage: 0,
        solarYield: validRoof + validFacade,
      });
    }
  }

  const allWindowReadings = Array.from(mergedMap.values()).sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );

  const hourlyReadings = allWindowReadings.filter(
    (r) => r.timestamp >= dayStart && r.timestamp < dayEnd
  );

  const dailyGrid = hourlyReadings.reduce((sum, r) => sum + r.gridUsage, 0);
  const dailySolar = hourlyReadings.reduce((sum, r) => sum + r.solarYield, 0);
  const dailyCost = dailyGrid * ENERGY_TARIFF_INR;
  const dailySavings = dailySolar * ENERGY_TARIFF_INR;
  const peakSolar = hourlyReadings.reduce((peak, r) => Math.max(peak, r.solarYield), 0);

  const dayGroups = new Map<string, { grid: number; solar: number }>();
  for (const r of allWindowReadings) {
    const cur = dayGroups.get(r.date) || { grid: 0, solar: 0 };
    cur.grid += r.gridUsage;
    cur.solar += r.solarYield;
    dayGroups.set(r.date, cur);
  }

  const weeklyComparison = Array.from(dayGroups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, vals]) => ({
      day: day.slice(5),
      grid: Number(vals.grid.toFixed(2)),
      solar: Number(vals.solar.toFixed(2)),
    }));

  const hasEnergyReadings = dailyGrid > 0;
  const hasSolarReadings = dailySolar > 0;

  return {
    date: dateStr,
    buildingId,
    hourlyReadings,
    weeklyComparison,
    dailyGrid,
    dailySolar,
    dailyCost,
    dailySavings,
    peakSolar,
    hasRows: hourlyReadings.length > 0,
    hasEnergyReadings,
    hasSolarReadings,
    hasNonzeroReadings: hasEnergyReadings || hasSolarReadings,
  };
}

/**
 * Fetches historical electricity and solar readings for a specific UTC date (plus 7-day UTC window).
 * - For real authenticated sessions: queries RLS-protected energy_readings & solar_readings.
 * - For public DEMO sessions: queries narrowly scoped get_demo_energy_window(dateStr) for 'industrial3'.
 */
export async function fetchEnergyForDate(
  buildingId: string,
  dateStr: string,
  isDemoSession = false
): Promise<EnergyDaySummary> {
  if (isDemoSession) {
    const demoWindow = await supabase.rpc('get_demo_energy_window', {
      target_date: dateStr,
    });
    if (demoWindow.error) {
      throw new Error(
        `Demo energy query failed (${demoWindow.error.code || 'RPC'}): ${demoWindow.error.message}`
      );
    }
    const rows = (demoWindow.data || []) as Array<{
      timestamp_utc: string;
      grid_import_interval_kwh: number | null;
      pv_roof_interval_kwh: number | null;
      pv_facade_interval_kwh: number | null;
    }>;

    return buildSummaryFromRows(
      'industrial3',
      dateStr,
      rows.map((r) => ({
        timestamp_utc: r.timestamp_utc,
        grid_import_interval_kwh: r.grid_import_interval_kwh,
      })),
      rows.map((r) => ({
        timestamp_utc: r.timestamp_utc,
        pv_roof_interval_kwh: r.pv_roof_interval_kwh,
        pv_facade_interval_kwh: r.pv_facade_interval_kwh,
      }))
    );
  }

  const nextDayStr = addUtcDays(dateStr, 1);
  const dayEnd = `${nextDayStr}T00:00:00.000Z`;
  const windowStart = `${addUtcDays(dateStr, -6)}T00:00:00.000Z`;

  const [energyResult, solarResult] = await Promise.all([
    supabase
      .from('energy_readings')
      .select('timestamp_utc, grid_import_interval_kwh')
      .eq('building_id', buildingId)
      .gte('timestamp_utc', windowStart)
      .lt('timestamp_utc', dayEnd)
      .order('timestamp_utc', { ascending: true })
      .limit(500),
    supabase
      .from('solar_readings')
      .select('timestamp_utc, pv_roof_interval_kwh, pv_facade_interval_kwh')
      .eq('building_id', buildingId)
      .gte('timestamp_utc', windowStart)
      .lt('timestamp_utc', dayEnd)
      .order('timestamp_utc', { ascending: true })
      .limit(500),
  ]);

  if (energyResult.error) {
    throw new Error(`Energy query failed: ${energyResult.error.message}`);
  }
  if (solarResult.error) {
    throw new Error(`Solar query failed: ${solarResult.error.message}`);
  }

  return buildSummaryFromRows(
    buildingId,
    dateStr,
    (energyResult.data || []) as Array<{
      timestamp_utc: string;
      grid_import_interval_kwh: number | null;
    }>,
    (solarResult.data || []) as Array<{
      timestamp_utc: string;
      pv_roof_interval_kwh: number | null;
      pv_facade_interval_kwh: number | null;
    }>
  );
}
