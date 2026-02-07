import { z } from 'zod';
import { createExpenseSchema } from './expenses';

export const commitImportSchema = z.object({
  expenses: z.array(createExpenseSchema).min(1).max(500),
});

export type CommitImportInput = z.infer<typeof commitImportSchema>;
