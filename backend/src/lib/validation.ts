import { z } from 'zod';

// Note: 'admin' is intentionally excluded from self-registration.
export const registerSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[a-z]/, 'Password must include a lowercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
  name: z.string().trim().min(2).max(120),
  role: z.enum(['centre', 'shelter', 'volunteer']),
  location: z.string().trim().min(2).max(160).default('Ranchi'),
});

export const verifyEmailSchema = z.object({
  email: z.string().trim().email().max(160),
  code: z.string().trim().min(6).max(16),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().email().max(160),
});

export const resetConfirmSchema = z.object({
  email: z.string().trim().email().max(160),
  code: z.string().trim().min(6).max(16),
  newPassword: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/),
});

export const addInventorySchema = z.object({
  centreId: z.string().trim().min(3).max(40).optional(),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().max(240).optional(),
  quantity: z.coerce.number().int().positive().max(100000),
  condition: z.enum(['New', 'Like New', 'Good']),
});

export const updateInventorySchema = z.object({
  available: z.coerce.number().int().min(0).max(100000),
  description: z.string().trim().max(240).optional(),
  condition: z.enum(['New', 'Like New', 'Good']).optional(),
});

export const createRequestSchema = z.object({
  shelterName: z.string().trim().min(2).max(140).optional(),
  location: z.string().trim().min(2).max(200).default('Station Road Night Wing, Ranchi'),
  distanceKm: z.coerce.number().positive().max(500).default(3.8),
  peopleServed: z.coerce.number().int().positive().max(50000).default(100),
  category: z.string().trim().min(2).max(60),
  quantity: z.coerce.number().int().positive().max(100000),
  priority: z.enum(['Critical', 'High', 'Normal', 'Low']),
  requiredBy: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  notes: z.string().trim().max(400).optional(),
});

export const approveAllocationSchema = z
  .object({
    inventoryId: z.string().trim().min(3).max(40).optional(),
  })
  .optional();

export const progressTaskSchema = z.object({
  nextStatus: z.enum(['Picked Up', 'In Transit', 'Delivered']),
  proofObjectKey: z.string().trim().max(256).optional(),
});

export const proofUrlSchema = z.object({
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  fileSizeBytes: z.coerce.number().int().positive().max(5 * 1024 * 1024),
});

export const discrepancySchema = z.object({
  note: z.string().trim().min(4).max(400),
});

export const adminUpdateUserSchema = z.object({
  status: z.enum(['Active', 'Suspended']),
});

export const assistantQuerySchema = z.object({
  question: z.string().trim().max(300).optional(),
  maxDistanceKm: z.coerce.number().positive().max(200).optional(),
});

export const advisoryItemSchema = z.object({
  title: z.string().min(2).max(120),
  detail: z.string().min(4).max(360),
  priority: z.enum(['Critical', 'High', 'Normal']),
  category: z.string().max(60).optional(),
});

export const advisoryResponseSchema = z.object({
  summary: z.string().min(4).max(500),
  recommendations: z.array(advisoryItemSchema).max(5),
  mode: z.enum(['strands-remote', 'deterministic-advisor']),
  toolsUsed: z.array(z.string()),
  advisoryOnly: z.literal(true),
  disclaimer: z.string(),
  generatedAt: z.string(),
});
