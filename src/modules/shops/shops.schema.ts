import { z } from "zod";

export const createShopSchema = z.object({
  name:        z.string().min(2,  "Shop name must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  category:    z.enum(["street_food", "cafe", "restaurant", "barber", "salon", "other"]),
  phone:       z.string().optional(),
  telegram:    z.string().optional(),
  address:     z.string().min(5,  "Address is required"),
  latitude:    z.number().optional(),
  longitude:   z.number().optional(),
});

export const updateShopSchema = createShopSchema.partial();

export const feedQuerySchema = z.object({
  page:     z.coerce.number().int().positive().default(1),
  limit:    z.coerce.number().int().positive().max(50).default(12),
  category: z.enum(["street_food", "cafe", "restaurant", "barber", "salon", "other"]).optional(),
});

export type CreateShopInput  = z.infer<typeof createShopSchema>;
export type UpdateShopInput  = z.infer<typeof updateShopSchema>;
export type FeedQueryInput   = z.infer<typeof feedQuerySchema>;
