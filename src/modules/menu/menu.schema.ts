import { z } from "zod";

export const createCategorySchema = z.object({
  name:        z.string().min(1, "Category name is required"),
  description: z.string().optional(),
  sortOrder:   z.number().int().min(0).default(0),
  isActive:    z.boolean().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createItemSchema = z.object({
  name:          z.string().min(1, "Item name is required"),
  description:   z.string().optional(),
  price:         z.number().min(0, "Price must be 0 or more"),
  discountPrice: z.number().min(0).optional(),
  categoryId:    z.string().optional(),
  isAvailable:   z.boolean().default(true),
  sortOrder:     z.number().int().min(0).default(0),
});

export const updateItemSchema = createItemSchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateItemInput     = z.infer<typeof createItemSchema>;
export type UpdateItemInput     = z.infer<typeof updateItemSchema>;
