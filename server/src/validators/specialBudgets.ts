import { z } from 'zod';
import { monthSchema } from './common';

export const createSpecialBudgetSchema = z.object({
  name: z.string().min(1).max(100).trim(),
  description: z.string().max(500).trim().nullable().optional(),
  goal_cents: z.number().int().positive().nullable().optional(),
  is_ongoing: z.union([z.boolean(), z.number().int().min(0).max(1)]).default(false),
});

export const updateSpecialBudgetSchema = createSpecialBudgetSchema.partial();

export const createContributionSchema = z.object({
  amount_cents: z.number().int().positive(),
  source: z.enum(['surplus', 'manual']),
  month: monthSchema,
  note: z.string().max(500).trim().nullable().optional(),
});

export type CreateSpecialBudgetInput = z.infer<typeof createSpecialBudgetSchema>;
export type UpdateSpecialBudgetInput = z.infer<typeof updateSpecialBudgetSchema>;
export type CreateContributionInput = z.infer<typeof createContributionSchema>;
