export type RoleId = 'centre' | 'shelter' | 'volunteer' | 'admin';

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  role: RoleId;
  orgId: string;
  verified: boolean;
  status: 'Active' | 'Suspended';
}

export interface HttpApiEvent {
  rawPath: string;
  rawQueryString?: string;
  queryStringParameters?: Record<string, string | undefined>;
  headers?: Record<string, string | undefined>;
  body?: string | null;
  requestContext: {
    http: {
      method: string;
      path: string;
    };
    authorizer?: {
      jwt?: {
        claims?: Record<string, unknown>;
      };
    };
  };
}

export interface HttpApiResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export interface InventoryRecord {
  PK: string;
  SK: string;
  GSI1PK: string;
  GSI1SK: string;
  entityType: 'INVENTORY';
  id: string;
  centreId: string;
  centreName: string;
  ownerUserId: string;
  category: string;
  description: string;
  total: number;
  available: number;
  reserved: number;
  distributed: number;
  condition: string;
  updatedAt: string;
}

export interface SupplyRequestRecord {
  PK: string;
  SK: string;
  GSI1PK: string;
  GSI1SK: string;
  entityType: 'REQUEST';
  id: string;
  shelterId: string;
  shelterName: string;
  ownerUserId: string;
  location: string;
  distanceKm: number;
  peopleServed: number;
  category: string;
  quantity: number;
  priority: string;
  requiredBy: string;
  notes: string;
  status: string;
  matchedCentreId: string | null;
  matchedCentreName: string | null;
  matchedInventoryId: string | null;
  discrepancyNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PickupTaskRecord {
  PK: string;
  SK: string;
  GSI1PK: string;
  GSI1SK: string;
  entityType: 'TASK';
  id: string;
  requestId: string;
  centreId: string;
  centreName: string;
  shelterId: string;
  shelterName: string;
  pickupAddress: string;
  deliveryAddress: string;
  distanceKm: number;
  category: string;
  quantity: number;
  priority: string;
  status: string;
  assignedVolunteerId: string | null;
  assignedVolunteer: string | null;
  photoProof: boolean;
  proofObjectKey?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  PK: string;
  SK: string;
  GSI1PK: string;
  GSI1SK: string;
  entityType: 'USER';
  id: string;
  email: string;
  name: string;
  role: RoleId;
  orgId: string;
  location: string;
  status: 'Active' | 'Suspended';
  verified: boolean;
  passwordHash?: string;
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface CentreRecord {
  PK: string;
  SK: string;
  entityType: 'CENTRE';
  id: string;
  name: string;
  address: string;
  coords: { lat: number; lng: number };
  contact: string;
  status: string;
}
