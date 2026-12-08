import { supabase } from './supabase';
import { buildLocalDevDemoSession, isDemoLoginEnabled, matchDemoAccount } from './demoAuth';
import type {
  DbRole,
  TowerRecord,
  UserAssignment,
  UserProfile,
  UserRole,
  UserSession,
} from '../types';

export const DB_ROLE_TO_UI_ROLE: Record<DbRole, UserRole> = {
  admin: 'Administrator',
  manager: 'Facility Manager',
  security: 'Security',
  resident: 'Resident',
};

export const ROLE_ROUTE_MAP: Record<DbRole, string> = {
  admin: '/admin',
  manager: '/manager',
  security: '/security',
  resident: '/resident',
};

export function getRouteForRole(role: DbRole): string {
  return ROLE_ROUTE_MAP[role] || '/resident';
}

export function isMissingSchemaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  return (
    e.code === '42P01' ||
    e.code === 'PGRST205' ||
    (typeof e.message === 'string' &&
      (e.message.includes('does not exist') ||
        e.message.includes('Could not find the table')))
  );
}

export interface LoadSessionResult {
  session: UserSession | null;
  error?: string;
  schemaMissing?: boolean;
}

/**
 * Fetches the authenticated user's trusted profile, role, and RLS-filtered towers/assignments
 * directly from Supabase. Never trusts client-side role selection.
 */
export async function loadTrustedUserSession(userId: string, fallbackEmail?: string): Promise<LoadSessionResult> {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) {
    if (isMissingSchemaError(profileError)) {
      return {
        session: null,
        schemaMissing: true,
        error: 'Database RBAC tables (profiles, towers, user_assignments) are not configured yet. Apply supabase/migrations/001_rbac_multi_tower.sql in your Supabase SQL Editor.',
      };
    }
    return { session: null, error: profileError.message };
  }

  if (!profile) {
    return {
      session: null,
      error: 'No profile record found for this account. Ensure the auth trigger or an Administrator has created your profile.',
    };
  }

  const typedProfile = profile as UserProfile;

  // Query RLS-filtered towers & user_assignments
  const [towersResult, assignmentsResult] = await Promise.all([
    supabase
      .from('towers')
      .select('id, code, name, cluster, building_id, floors_count, health_score, status')
      .order('code', { ascending: true }),
    supabase
      .from('user_assignments')
      .select('id, user_id, tower_id, wing_id, unit_number, tower:towers(id, code, name, cluster, building_id, floors_count, health_score, status), wing:wings(id, tower_id, code, name)')
      .eq('user_id', userId),
  ]);

  if (towersResult.error) {
    if (isMissingSchemaError(towersResult.error)) {
      return {
        session: null,
        schemaMissing: true,
        error: 'Database RBAC tables (towers/wings) are missing. Apply supabase/migrations/001_rbac_multi_tower.sql.',
      };
    }
    return { session: null, error: towersResult.error.message };
  }

  const towers = (towersResult.data || []) as TowerRecord[];
  const rawAssignments = (assignmentsResult.data || []) as unknown as Array<
    Omit<UserAssignment, 'tower' | 'wing'> & {
      tower: TowerRecord | TowerRecord[] | null;
      wing: UserAssignment['wing'] | Array<UserAssignment['wing']> | null;
    }
  >;

  const assignments: UserAssignment[] = rawAssignments.map((a) => ({
    ...a,
    tower: Array.isArray(a.tower) ? a.tower[0] : a.tower || undefined,
    wing: Array.isArray(a.wing) ? a.wing[0] : a.wing || null,
  }));

  const firstTower = towers[0] || assignments[0]?.tower;
  const firstUnit = assignments.find((a) => a.unit_number)?.unit_number || undefined;

  return {
    session: {
      userId: typedProfile.id,
      dbRole: typedProfile.role,
      role: DB_ROLE_TO_UI_ROLE[typedProfile.role],
      name: typedProfile.full_name || typedProfile.email || fallbackEmail || 'User',
      email: typedProfile.email || fallbackEmail || '',
      towers,
      assignments,
      selectedTower: firstTower?.code || '',
      selectedTowerId: firstTower?.id || '',
      unitNumber: firstUnit,
    },
  };
}

export async function signInWithPortal(
  email: string,
  password: string,
  expectedRole?: DbRole
): Promise<{ session: UserSession | null; error?: string; schemaMissing?: boolean }> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      // Local dev-only demo fallback if Supabase is unreachable or demo user isn't seeded yet
      if (isDemoLoginEnabled()) {
        const matchedRole = matchDemoAccount(email, password);
        if (matchedRole) {
          if (expectedRole && matchedRole !== expectedRole) {
            return {
              session: null,
              error: `Access denied for the ${expectedRole.toUpperCase()} portal. This demo account is for "${matchedRole}". Please use the ${matchedRole} tab.`,
            };
          }
          return { session: buildLocalDevDemoSession(matchedRole, email.trim()) };
        }
      }
      return { session: null, error: error?.message || 'Authentication failed.' };
    }

    const loaded = await loadTrustedUserSession(data.user.id, data.user.email);
    if (!loaded.session) {
      await supabase.auth.signOut();
      return loaded;
    }

    // Enforce that UI-selected role cannot impersonate a different database role
    if (expectedRole && loaded.session.dbRole !== expectedRole) {
      const actualRole = loaded.session.dbRole;
      await supabase.auth.signOut();
      return {
        session: null,
        error: `Access denied for the ${expectedRole.toUpperCase()} portal. Your database account role is "${actualRole}". Please sign in using the ${actualRole} portal.`,
      };
    }

    return loaded;
  } catch (err) {
    if (isDemoLoginEnabled()) {
      const matchedRole = matchDemoAccount(email, password);
      if (matchedRole) {
        if (expectedRole && matchedRole !== expectedRole) {
          return {
            session: null,
            error: `Access denied for the ${expectedRole.toUpperCase()} portal. This demo account is for "${matchedRole}". Please use the ${matchedRole} tab.`,
          };
        }
        return { session: buildLocalDevDemoSession(matchedRole, email.trim()) };
      }
    }
    return {
      session: null,
      error: err instanceof Error ? err.message : 'Network error during sign in.',
    };
  }
}
