export type ViewId = 'overview' | 'login' | 'dashboard' | 'analytics';
export type RoleId = 'centre' | 'shelter' | 'volunteer' | 'admin';
export type PriorityLevel = 'Critical' | 'High' | 'Normal' | 'Low';
export type ItemCondition = 'New' | 'Like New' | 'Good';

export interface Centre {
  id: string;
  name: string;
  address: string;
  coords: { lat: number; lng: number };
  contact: string;
  status: string;
}

export interface InventoryItem {
  id: string;
  centreId: string;
  centreName: string;
  category: string;
  description: string;
  total: number;
  available: number;
  reserved: number;
  distributed: number;
  condition: ItemCondition | string;
  updatedAt: string;
}

export interface SupplyRequest {
  id: string;
  shelterId: string;
  shelterName: string;
  location: string;
  distanceKm: number;
  peopleServed: number;
  category: string;
  quantity: number;
  priority: PriorityLevel | string;
  requiredBy: string;
  notes: string;
  status: string;
  matchedCentreId: string | null;
  matchedCentreName: string | null;
  matchedInventoryId?: string | null;
  discrepancyNote?: string | null;
  createdAt: string;
}

export interface PickupTask {
  id: string;
  requestId: string;
  centreId: string;
  centreName: string;
  shelterName: string;
  pickupAddress: string;
  deliveryAddress: string;
  distanceKm: number;
  category: string;
  quantity: number;
  priority: PriorityLevel | string;
  status: string;
  assignedVolunteerId?: string | null;
  assignedVolunteer: string | null;
  photoProof: boolean;
  createdAt: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  role: string;
  email: string;
  location: string;
  status: 'Active' | 'Suspended';
  verified: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  operation: string;
  detail: string;
  txId: string;
  status: string;
}

export interface StepFunctionsStage {
  step: number;
  name: string;
  aws: string;
  invariant: string;
  recovery: string;
}

export interface HeroPhrase {
  text: string;
  accent: string;
  note: string;
}

export interface EnvelopeStat {
  label: string;
  value: string;
}

export interface EnvelopeCardData {
  id?: string;
  kicker?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  tagColor?: string;
  tape?: string;
  letterBg?: string;
  envelopeBg?: string;
  pocketBg?: string;
  description: string;
  stats?: EnvelopeStat[];
  actionLabel?: string;
  targetView?: ViewId;
  targetRole?: RoleId | null;
}

export interface ToastItem {
  id: number;
  title: string;
  message: string;
  type: 'success' | 'warning' | 'error';
}

export interface CurrentUser {
  id?: string;
  name: string;
  email?: string;
  role: RoleId;
  roleLabel: string;
  orgId?: string;
  verified: boolean;
}

export interface TearState {
  active: boolean;
  color: string;
  label: string;
}

export interface LiveMetrics {
  totalStock: number;
  totalReserved: number;
  totalDistributed: number;
  activeRequests: number;
  verifiedVolunteers: number;
  totalUsers: number;
  fulfillmentRate: number;
}

export interface MatchResult {
  item: InventoryItem;
  totalScore: number;
  factors: {
    stockScore: number;
    distScore: number;
    priorityScore: number;
    condScore: number;
  };
  canFullyCover: boolean;
}

export interface Race1State {
  running: boolean;
  done: boolean;
  stock: number;
  reserved: number;
  logA: string;
  logB: string;
  step: number;
}

export interface Race2State {
  running: boolean;
  done: boolean;
  owner: string | null;
  logPriya: string;
  logRohan: string;
  step: number;
}
