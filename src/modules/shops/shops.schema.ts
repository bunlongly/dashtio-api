import { z } from "zod";

const dayHoursSchema = z.object({
  isOpen:    z.boolean(),
  openTime:  z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:MM format").nullish(),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:MM format").nullish(),
});

const openingHoursSchema = z.object({
  monday:    dayHoursSchema,
  tuesday:   dayHoursSchema,
  wednesday: dayHoursSchema,
  thursday:  dayHoursSchema,
  friday:    dayHoursSchema,
  saturday:  dayHoursSchema,
  sunday:    dayHoursSchema,
});

export const createShopSchema = z.object({
  name:         z.string().min(2,  "Shop name must be at least 2 characters"),
  description:  z.string().min(10, "Description must be at least 10 characters"),
  category:     z.enum(["street_food", "cafe", "restaurant", "barber", "salon", "other"]),
  phone:        z.string().optional(),
  telegram:     z.string().optional(),
  address:      z.string().min(5,  "Address is required"),
  latitude:     z.number().optional(),
  longitude:    z.number().optional(),
  website:      z.string().url("Invalid website URL").optional(),
  facebook:     z.string().optional(),
  instagram:    z.string().optional(),
  tiktok:       z.string().optional(),
  openingHours: openingHoursSchema.optional(),
  tags:         z.array(z.string()).optional(),
});

export const updateShopSchema = createShopSchema.partial();

export const feedQuerySchema = z.object({
  page:     z.coerce.number().int().positive().default(1),
  limit:    z.coerce.number().int().positive().max(50).default(12),
  category: z.enum(["street_food", "cafe", "restaurant", "barber", "salon", "other"]).optional(),
});

export const addGallerySchema = z.object({
  caption: z.string().optional(),
});

export type CreateShopInput   = z.infer<typeof createShopSchema>;
export type UpdateShopInput   = z.infer<typeof updateShopSchema>;
export type FeedQueryInput    = z.infer<typeof feedQuerySchema>;
export type AddGalleryInput   = z.infer<typeof addGallerySchema>;
