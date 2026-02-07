import { z } from 'zod';
import { monthSchema } from './common';

export const surplusAllocationSchema = z.object({
  month: monthSchema,
  allocations: z.array(z.object({
    bucket: z.enum(['needs', 'wants', 'savings']),
    amount_cents: z.number().int().positive(),
    target_type: z.enum(['savings', 'special_budget']),
    target_special_budget_id: z.number().int().positive().nullable().optional(),
  })).min(1),
});

export const bucketOverrideSchema = z.object({
  month: monthSchema,
  needs_pct: z.number().int().min(0).max(100),
  wants_pct: z.number().int().min(0).max(100),
  savings_pct: z.number().int().min(0).max(100),
}).refine((data) => data.needs_pct + data.wants_pct + data.savings_pct === 100, {
  message: 'Percentages must sum to 100',
});

export type SurplusAllocationInput = z.infer<typeof surplusAllocationSchema>;
export type BucketOverrideInput = z.infer<typeof bucketOverrideSchema>;
