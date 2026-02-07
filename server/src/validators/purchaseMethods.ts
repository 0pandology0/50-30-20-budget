import { z } from 'zod';

export const createPurchaseMethodSchema = z.object({
  name: z.string().min(1).max(100).trim(),
  type: z.enum(['credit_card', 'checking', 'cash', 'other']),
});

export const updatePurchaseMethodSchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  type: z.enum(['credit_card', 'checking', 'cash', 'other']).optional(),
  is_active: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
});

export type CreatePurchaseMethodInput = z.infer<typeof createPurchaseMethodSchema>;
export type UpdatePurchaseMethodInput = z.infer<typeof updatePurchaseMethodSchema>;
