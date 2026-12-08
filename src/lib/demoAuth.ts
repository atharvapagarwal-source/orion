import type { DbRole, TowerRecord, UserAssignment, UserSession, WingRecord } from '../types';

export interface DemoCredentials {
  email: string;
  password: string;
}

/**
 * Demo login is strictly gated to Vite development mode AND an explicit env flag.
 * In production builds (import.meta.env.PROD === true or DEV === false), this
 * always fails closed and returns false.
 */
export function isDemoLoginEnabled(): boolean {
  if (import.meta.env.PROD || !import.meta.env.DEV) {
    return false;
  }
  return import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';
}

export function getDemoCredentialsForRole(role: DbRole): DemoCredentials | null {
  if (!isDemoLoginEnabled()) {
    return null;
  }

  const map: Record<DbRole, { email?: string; password?: string }> = {
    admin: {
      email: import.meta.env.VITE_DEMO_ADMIN_EMAIL,
      password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD,
    },
    manager: {
      email: import.meta.env.VITE_DEMO_MANAGER_EMAIL,
      password: import.meta.env.VITE_DEMO_MANAGER_PASSWORD,
    },
    security: {
      email: import.meta.env.VITE_DEMO_SECURITY_EMAIL,
      password: import.meta.env.VITE_DEMO_SECURITY_PASSWORD,
    },
    resident: {
      email: import.meta.env.VITE_DEMO_RESIDENT_EMAIL,
      password: import.meta.env.VITE_DEMO_RESIDENT_PASSWORD,
    },
  };

  const entry = map[role];
  if (!entry?.email || !entry?.password) {
    return null;
  }

  return {
    email: entry.email.trim(),
    password: entry.password,
  };
}

export function matchDemoAccount(email: string, password: string): DbRole | null {
  if (!isDemoLoginEnabled()) return null;
  const normalized = email.trim().toLowerCase();
  const roles: DbRole[] = ['admin', 'manager', 'security', 'resident'];
  for (const r of roles) {
    const creds = getDemoCredentialsForRole(r);
    if (creds && creds.email.toLowerCase() === normalized && creds.password === password) {
      return r;
    }
  }
  return null;
}

const LOCAL_DEMO_TOWERS: TowerRecord[] = [
  { id: 'demo-a1', code: 'A1', name: 'ORION Tower A1 (Demo)', cluster: 'A', building_id: 'industrial3', floors_count: 5, health_score: 92, status: 'Excellent' },
  { id: 'demo-a2', code: 'A2', name: 'ORION Tower A2 (Demo)', cluster: 'A', building_id: 'industrial3', floors_count: 5, health_score: 88, status: 'Good' },
  { id: 'demo-b1', code: 'B1', name: 'ORION Tower B1 (Demo)', cluster: 'B', building_id: 'industrial3', floors_count: 6, health_score: 85, status: 'Good' },
  { id: 'demo-b2', code: 'B2', name: 'ORION Tower B2 (Demo)', cluster: 'B', building_id: 'industrial3', floors_count: 6, health_score: 94, status: 'Excellent' },
];

const LOCAL_DEMO_NORTH_WING: WingRecord = {
  id: 'demo-wing-a1-north',
  tower_id: 'demo-a1',
  code: 'North',
  name: 'North Wing',
};

export function buildLocalDevDemoSession(role: DbRole, email: string): UserSession {
  if (!isDemoLoginEnabled()) {
    throw new Error('Demo login is disabled outside local development.');
  }

  if (role === 'admin') {
    return {
      userId: 'demo-admin-local',
      dbRole: 'admin',
      role: 'Administrator',
      name: 'Demo Admin (Local)',
      email,
      towers: LOCAL_DEMO_TOWERS,
      assignments: [],
      selectedTower: 'A1',
      selectedTowerId: 'demo-a1',
      isLocalDemo: true,
    };
  }

  if (role === 'manager') {
    const assigned = LOCAL_DEMO_TOWERS.filter((t) => t.code === 'A1' || t.code === 'A2');
    const assignments: UserAssignment[] = assigned.map((t) => ({
      id: `demo-assign-${t.code}`,
      user_id: 'demo-manager-local',
      tower_id: t.id,
      wing_id: null,
      unit_number: null,
      tower: t,
      wing: null,
    }));
    return {
      userId: 'demo-manager-local',
      dbRole: 'manager',
      role: 'Facility Manager',
      name: 'Demo Manager (Local)',
      email,
      towers: assigned,
      assignments,
      selectedTower: 'A1',
      selectedTowerId: 'demo-a1',
      isLocalDemo: true,
    };
  }

  if (role === 'security') {
    const towerA1 = LOCAL_DEMO_TOWERS[0];
    return {
      userId: 'demo-security-local',
      dbRole: 'security',
      role: 'Security',
      name: 'Demo Security (Local)',
      email,
      towers: [towerA1],
      assignments: [
        {
          id: 'demo-assign-sec-a1',
          user_id: 'demo-security-local',
          tower_id: towerA1.id,
          wing_id: null,
          unit_number: null,
          tower: towerA1,
          wing: null,
        },
      ],
      selectedTower: 'A1',
      selectedTowerId: 'demo-a1',
      isLocalDemo: true,
    };
  }

  const towerA1 = LOCAL_DEMO_TOWERS[0];
  return {
    userId: 'demo-resident-local',
    dbRole: 'resident',
    role: 'Resident',
    name: 'Demo Resident (Local)',
    email,
    towers: [towerA1],
    assignments: [
      {
        id: 'demo-assign-res-a1',
        user_id: 'demo-resident-local',
        tower_id: towerA1.id,
        wing_id: LOCAL_DEMO_NORTH_WING.id,
        unit_number: 'A1-North-302',
        tower: towerA1,
        wing: LOCAL_DEMO_NORTH_WING,
      },
    ],
    selectedTower: 'A1',
    selectedTowerId: 'demo-a1',
    unitNumber: 'A1-North-302',
    isLocalDemo: true,
  };
}
