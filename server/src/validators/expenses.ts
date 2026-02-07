import { z } from 'zod';
import { dateSchema, monthSchema } from './common';

export const createExpenseSchema = z.object({
  date: dateSchema,
  vendor: z.string().min(1).max(200).trim(),
  amount_cents: z.number().int().positive(),
  category_id: z.number().int().positive(),
  purchase_method_id: z.number().int().positive(),
  special_budget_id: z.number().int().positive().nullable().optional(),
  note: z.string().max(500).trim().nullable().optional(),
});

export const updateExpenseSchema = createExpenseSchema.partial();

export const expenseFilterSchema = z.object({
  month: monthSchema.optional(),
  category_id: z.coerce.number().int().positive().optional(),
  purchase_method_id: z.coerce.number().int().positive().optional(),
  special_budget_id: z.coerce.number().int().positive().optional(),
  vendor: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type ExpenseFilter = z.infer<typeof expenseFilterSchema>;
