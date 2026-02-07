import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().min(1).max(100).trim(),
  bucket: z.enum(['needs', 'wants', 'savings']),
});

export const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  bucket: z.enum(['needs', 'wants', 'savings']).optional(),
  is_active: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
