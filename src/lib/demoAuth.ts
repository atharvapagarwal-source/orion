import type {
  DbRole,
  ResidentNotice,
  SecurityIncident,
  ServiceRequest,
  TowerRecord,
  UserAssignment,
  UserProfile,
  UserSession,
  VisitorLog,
  WingRecord,
} from '../types';

export const DEMO_TOWERS: TowerRecord[] = [
  { id: 'demo-a1', code: 'A1', name: 'ORION Tower A1 (Demo)', cluster: 'A', building_id: 'industrial3', floors_count: 5, health_score: 92, status: 'Excellent' },
  { id: 'demo-a2', code: 'A2', name: 'ORION Tower A2 (Demo)', cluster: 'A', building_id: 'industrial3', floors_count: 5, health_score: 88, status: 'Good' },
  { id: 'demo-b1', code: 'B1', name: 'ORION Tower B1 (Demo)', cluster: 'B', building_id: 'industrial3', floors_count: 6, health_score: 85, status: 'Good' },
  { id: 'demo-b2', code: 'B2', name: 'ORION Tower B2 (Demo)', cluster: 'B', building_id: 'industrial3', floors_count: 6, health_score: 94, status: 'Excellent' },
];

export const DEMO_WINGS: WingRecord[] = [
  { id: 'demo-wing-a1-north', tower_id: 'demo-a1', code: 'North', name: 'North Wing' },
  { id: 'demo-wing-a1-south', tower_id: 'demo-a1', code: 'South', name: 'South Wing' },
  { id: 'demo-wing-a2-north', tower_id: 'demo-a2', code: 'North', name: 'North Wing' },
  { id: 'demo-wing-b1-south', tower_id: 'demo-b1', code: 'South', name: 'South Wing' },
  { id: 'demo-wing-b2-north', tower_id: 'demo-b2', code: 'North', name: 'North Wing' },
];

export const DEMO_PROFILES: UserProfile[] = [
  { id: 'demo-admin', email: 'demo.admin@orion.demo', full_name: 'Demo Admin', role: 'admin' },
  { id: 'demo-manager', email: 'demo.manager@orion.demo', full_name: 'Demo Manager', role: 'manager' },
  { id: 'demo-security', email: 'demo.security@orion.demo', full_name: 'Demo Security', role: 'security' },
  { id: 'demo-resident', email: 'demo.resident@orion.demo', full_name: 'Demo Resident', role: 'resident' },
];

export const DEMO_INCIDENTS: SecurityIncident[] = [
  {
    id: 'demo-inc-1',
    tower_id: 'demo-a1',
    title: 'Tailgating alert at Main Turnstile (Demo)',
    location: 'Tower A1 · Ground Lobby',
    severity: 'Warning',
    status: 'Investigating',
    reported_by: 'demo-security',
    created_at: '2026-12-09T09:15:00Z',
  },
  {
    id: 'demo-inc-2',
    tower_id: 'demo-a1',
    title: 'Visitor QR scanner calibration check (Demo)',
    location: 'Tower A1 · East Gate',
    severity: 'Info',
    status: 'Resolved',
    reported_by: 'demo-security',
    created_at: '2026-12-09T07:40:00Z',
  },
];

export const DEMO_VISITORS: VisitorLog[] = [
  {
    id: 'demo-vis-1',
    tower_id: 'demo-a1',
    visitor_name: 'Rohan Kulkarni (Demo)',
    purpose: 'HVAC Maintenance Vendor',
    host_unit: 'A1-North-302',
    badge_code: 'VIS-A1-108',
    status: 'Checked In',
    entry_time: '2026-12-09T08:30:00Z',
    exit_time: null,
  },
  {
    id: 'demo-vis-2',
    tower_id: 'demo-a1',
    visitor_name: 'Ananya Deshmukh (Demo)',
    purpose: 'Resident Guest',
    host_unit: 'A1-South-204',
    badge_code: 'VIS-A1-112',
    status: 'Checked Out',
    entry_time: '2026-12-09T06:45:00Z',
    exit_time: '2026-12-09T08:10:00Z',
  },
];

export const DEMO_NOTICES: ResidentNotice[] = [
  {
    id: 'demo-not-1',
    tower_id: 'demo-a1',
    wing_id: 'demo-wing-a1-north',
    title: 'Scheduled Water Tank Cleaning (Demo)',
    body: 'North Wing water supply will be paused Sunday 10:00 AM - 12:00 PM for sanitization.',
    category: 'Maintenance',
    published_at: '2026-12-09T06:00:00Z',
  },
  {
    id: 'demo-not-2',
    tower_id: 'demo-a1',
    wing_id: null,
    title: 'Tower A1 Fire Drill Notice (Demo)',
    body: 'Annual evacuation drill scheduled for Friday at 11:00 AM across all wings.',
    category: 'Safety',
    published_at: '2026-12-08T14:00:00Z',
  },
  {
    id: 'demo-not-3',
    tower_id: 'demo-a2',
    wing_id: null,
    title: 'Tower A2 Elevator Inspection (Demo)',
    body: 'Service lift 02 will undergo routine inspection tomorrow morning.',
    category: 'Maintenance',
    published_at: '2026-12-08T11:00:00Z',
  },
];

export const DEMO_SERVICE_REQUESTS: ServiceRequest[] = [
  {
    id: 'demo-req-1',
    tower_id: 'demo-a1',
    wing_id: 'demo-wing-a1-north',
    resident_user_id: 'demo-resident',
    unit_number: 'A1-North-302',
    category: 'Plumbing',
    description: 'Kitchen sink pressure valve check (Demo)',
    priority: 'Medium',
    status: 'In Progress',
    created_at: '2026-12-09T08:00:00Z',
  },
  {
    id: 'demo-req-2',
    tower_id: 'demo-a2',
    wing_id: 'demo-wing-a2-north',
    resident_user_id: 'demo-other-resident',
    unit_number: 'A2-North-104',
    category: 'Electrical',
    description: 'Corridor sensor light replacement (Demo)',
    priority: 'Low',
    status: 'Registered',
    created_at: '2026-12-08T16:20:00Z',
  },
];

/**
 * Builds an isolated, read-only demo session backed strictly by mock data.
 * Never authenticates against Supabase or grants access to real user data.
 */
export function buildReadOnlyDemoSession(role: DbRole): UserSession {
  if (role === 'admin') {
    return {
      userId: 'demo-admin',
      dbRole: 'admin',
      role: 'Administrator',
      name: 'Demo Admin (Read-Only)',
      email: 'demo.admin@orion.demo',
      towers: DEMO_TOWERS,
      assignments: [],
      selectedTower: 'A1',
      selectedTowerId: 'demo-a1',
      isLocalDemo: true,
    };
  }

  if (role === 'manager') {
    const assigned = DEMO_TOWERS.filter((t) => t.code === 'A1' || t.code === 'A2');
    const assignments: UserAssignment[] = assigned.map((t) => ({
      id: `demo-assign-${t.code}`,
      user_id: 'demo-manager',
      tower_id: t.id,
      wing_id: null,
      unit_number: null,
      tower: t,
      wing: null,
    }));
    return {
      userId: 'demo-manager',
      dbRole: 'manager',
      role: 'Facility Manager',
      name: 'Demo Manager (Read-Only)',
      email: 'demo.manager@orion.demo',
      towers: assigned,
      assignments,
      selectedTower: 'A1',
      selectedTowerId: 'demo-a1',
      isLocalDemo: true,
    };
  }

  if (role === 'security') {
    const towerA1 = DEMO_TOWERS[0];
    return {
      userId: 'demo-security',
      dbRole: 'security',
      role: 'Security',
      name: 'Demo Security (Read-Only)',
      email: 'demo.security@orion.demo',
      towers: [towerA1],
      assignments: [
        {
          id: 'demo-assign-sec-a1',
          user_id: 'demo-security',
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

  const towerA1 = DEMO_TOWERS[0];
  const northWing = DEMO_WINGS[0];
  return {
    userId: 'demo-resident',
    dbRole: 'resident',
    role: 'Resident',
    name: 'Demo Resident (Read-Only)',
    email: 'demo.resident@orion.demo',
    towers: [towerA1],
    assignments: [
      {
        id: 'demo-assign-res-a1',
        user_id: 'demo-resident',
        tower_id: towerA1.id,
        wing_id: northWing.id,
        unit_number: 'A1-North-302',
        tower: towerA1,
        wing: northWing,
      },
    ],
    selectedTower: 'A1',
    selectedTowerId: 'demo-a1',
    unitNumber: 'A1-North-302',
    isLocalDemo: true,
  };
}
