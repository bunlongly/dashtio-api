import { z } from "zod";

export const createDealSchema = z.object({
  title:         z.string().min(3,  "Title must be at least 3 characters"),
  description:   z.string().min(10, "Description must be at least 10 characters"),
  originalPrice: z.number().positive().optional(),
  dealPrice:     z.number().min(0,  "Deal price must be 0 or more"),
  isActive:      z.boolean().default(true),
  expiresAt:     z.string().datetime().optional(),
});

export const updateDealSchema = createDealSchema.partial();

export type CreateDealInput = z.infer<typeof createDealSchema>;
export type UpdateDealInput = z.infer<typeof updateDealSchema>;
