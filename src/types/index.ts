export type UserRole = 'Administrator' | 'Facility Manager' | 'Security' | 'Resident';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface BuildingFloor {
  id: string;
  floorNumber: number;
  name: string;
  temperature: number; // °C
  humidity: number; // %
  electricityUsage: number; // kWh
  occupancy: number;
  cctvStatus: 'Operational' | 'Warning' | 'Offline';
  complaintsCount: number;
  equipmentAlerts: number;
  status: 'normal' | 'warning' | 'critical';
}

export interface Building {
  id: string;
  name: string;
  healthScore: number;
  healthStatus: 'Excellent' | 'Good' | 'Fair' | 'Critical';
  floors: BuildingFloor[];
}

export interface AIInsight {
  id: string;
  severity: 'warning' | 'info' | 'critical' | 'success';
  message: string;
  timestamp: string;
  module: string;
  details: string;
}

export interface CCTVCamera {
  id: string;
  name: string;
  location: string;
  status: 'LIVE' | 'OFFLINE' | 'RECORDING';
  detectedObjects: {
    people: number;
    cars: number;
    motorcycles: number;
    trucks?: number;
    bicycles?: number;
  };
  streamUrl?: string;
}

export interface DetectionEvent {
  id: string;
  cameraId: string;
  cameraName: string;
  objectType: string;
  confidence: number;
  timestamp: string;
}

export interface EmergencyAlert {
  id: string;
  type: string;
  location: string;
  severity: 'Warning' | 'Critical' | 'Info';
  timestamp: string;
  status: 'Active' | 'Resolved' | 'Investigating';
}

export interface EmergencyEquipment {
  id: string;
  name: string;
  location: string;
  status: 'Available' | 'Operational' | 'Inspection Due' | 'Maintenance Required';
  lastInspection: string;
  nextInspection: string;
}

export interface EnergyReading {
  time: string;
  gridUsage: number; // kWh
  solarYield: number; // kWh
  cost: number; // ₹
}

export interface Worker {
  id: string;
  workerId: string;
  name: string;
  department: string;
  entryTime: string;
  exitTime: string;
  status: 'Present' | 'Absent' | 'On Leave';
  attendanceRate: number; // %
}

export interface ParkingSlot {
  id: string;
  slotNumber: string;
  floor: string;
  status: 'Available' | 'Occupied' | 'Reserved';
  vehicleNumber?: string;
  entryTime?: string;
}

export interface VehicleActivity {
  id: string;
  vehicleNumber: string;
  vehicleType: 'Car' | 'Motorcycle' | 'SUV' | 'EV';
  entryTime: string;
  exitTime?: string;
  parkingSlot: string;
  duration: string;
}

export interface Complaint {
  id: string;
  complaintId: string;
  category: 'Electrical' | 'Plumbing' | 'Cleaning' | 'Security' | 'Parking' | 'Lift' | 'Other';
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  assignedTo: string;
  status: 'Registered' | 'In Progress' | 'Solved' | 'Overlooked';
  date: string;
}

export interface WasteBin {
  id: string;
  binId: string;
  location: string;
  fillPercentage: number;
  status: 'Normal' | 'Warning' | 'Full';
  lastEmptied: string;
}

export interface WasteClassificationResult {
  detectedItem: string;
  category: 'Recyclable' | 'Organic' | 'General' | 'Hazardous';
  confidence: number;
}

export interface MaintenanceEquipment {
  id: string;
  name: string;
  health: number; // 0-100%
  status: 'Normal' | 'Maintenance Recommended' | 'High Risk';
  predictedFailureDays: number;
  lastMaintained: string;
  nextPredictedDate: string;
  reason: string;
  vibrationLevel: string;
  temp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  severity: 'warning' | 'info' | 'success' | 'danger';
  module: string;
  read: boolean;
  towerId?: string;
  serviceRequestId?: string;
}

export interface DbNotificationRow {
  id: string;
  recipient_user_id: string;
  tower_id: string;
  service_request_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export type DbRole = 'admin' | 'manager' | 'security' | 'resident';

export interface TowerRecord {
  id: string;
  code: string;
  name: string;
  cluster: string;
  building_id: string;
  floors_count: number;
  health_score: number;
  status: 'Excellent' | 'Good' | 'Fair' | 'Critical';
}

export interface WingRecord {
  id: string;
  tower_id: string;
  code: string;
  name: string;
}

export interface UserAssignment {
  id: string;
  user_id: string;
  tower_id: string;
  wing_id: string | null;
  unit_number: string | null;
  tower?: TowerRecord;
  wing?: WingRecord | null;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: DbRole;
}

export interface SecurityIncident {
  id: string;
  tower_id: string;
  title: string;
  location: string;
  severity: 'Info' | 'Warning' | 'Critical';
  status: 'Active' | 'Investigating' | 'Resolved';
  reported_by: string | null;
  created_at: string;
}

export interface VisitorLog {
  id: string;
  tower_id: string;
  visitor_name: string;
  purpose: string;
  host_unit: string;
  badge_code: string;
  status: 'Checked In' | 'Checked Out';
  entry_time: string;
  exit_time: string | null;
}

export interface ResidentNotice {
  id: string;
  tower_id: string;
  wing_id: string | null;
  title: string;
  body: string;
  category: 'General' | 'Maintenance' | 'Safety' | 'Utility';
  published_at: string;
}

export interface ServiceRequest {
  id: string;
  tower_id: string;
  wing_id: string | null;
  resident_user_id: string;
  unit_number: string;
  category: 'Electrical' | 'Plumbing' | 'Cleaning' | 'Security' | 'Parking' | 'Lift' | 'Other';
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Registered' | 'In Progress' | 'Resolved';
  created_at: string;
}

export interface MaintenanceEquipmentRecord {
  id: string;
  tower_id: string;
  name: string;
  health: number;
  status: 'Normal' | 'Maintenance Recommended' | 'High Risk';
  predicted_failure_days: number;
  last_maintained: string;
  next_predicted_date: string;
  reason: string;
  vibration_level: string;
  temp: string;
  updated_at?: string;
}

export interface CCTVRecordingRecord {
  id: string;
  tower_id: string;
  camera_id: string;
  camera_name: string;
  location: string;
  recording_date: string;
  recorded_at: string;
  duration_seconds: number | null;
  storage_path: string;
  is_demo: boolean;
  verification_status: 'unverified' | 'verified';
  notes: string | null;
}

export interface TowerInfo {
  id: string;
  cluster: 'A' | 'B';
  name: string;
  floorsCount: number;
  healthScore: number;
  status: 'Excellent' | 'Good' | 'Fair';
  occupancy: number;
  energyKwh: number;
  solarKwh: number;
  activeAlerts: number;
  securityStatus: 'Secured' | 'Alert';
}

export interface UserSession {
  userId: string;
  dbRole: DbRole;
  role: UserRole;
  name: string;
  email: string;
  towers: TowerRecord[];
  assignments: UserAssignment[];
  selectedTower: string; // tower code, e.g. 'A1'
  selectedTowerId: string; // tower uuid
  unitNumber?: string;
  isLocalDemo?: boolean;
}
