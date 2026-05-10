import { z } from "zod";

export const createDealerSchema = z.object({
  name:        z.string().min(2,  "Name must be at least 2 characters"),
  email:       z.string().email("Invalid email address"),
  password:    z.string().min(8,  "Password must be at least 8 characters"),
  phoneNumber: z.string().optional(),
});

export type CreateDealerInput = z.infer<typeof createDealerSchema>;

export const createAdminDealSchema = z.object({
  title:         z.string().min(3,  "Title must be at least 3 characters"),
  description:   z.string().min(10, "Description must be at least 10 characters"),
  originalPrice: z.number().positive().optional(),
  dealPrice:     z.number().min(0,  "Deal price must be 0 or more"),
  isActive:      z.boolean().default(true),
  scope:         z.enum(["all", "specific_users"]).default("all"),
  expiresAt:     z.string().datetime().optional(),
  shopId:        z.string().optional(),
  userIds:       z.array(z.string()).optional(),
});

export const updateAdminDealSchema = createAdminDealSchema.partial();

export const assignUsersSchema = z.object({
  userIds: z.array(z.string()).min(1, "At least one user ID is required"),
});

export type CreateAdminDealInput = z.infer<typeof createAdminDealSchema>;
export type UpdateAdminDealInput = z.infer<typeof updateAdminDealSchema>;
export type AssignUsersInput     = z.infer<typeof assignUsersSchema>;
