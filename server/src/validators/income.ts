import { z } from 'zod';
import { monthSchema } from './common';

export const upsertIncomeSchema = z.object({
  month: monthSchema,
  amount_cents: z.number().int().min(0),
});

export type UpsertIncomeInput = z.infer<typeof upsertIncomeSchema>;
