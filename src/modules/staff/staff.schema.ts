import { z } from "zod";

export const addStaffSchema = z.object({
  email:     z.string().email("Invalid email"),
  name:      z.string().min(2, "Name must be at least 2 characters").optional(),
  staffRole: z.enum(["manager", "staff"]).default("staff"),
});

export const updateStaffRoleSchema = z.object({
  staffRole: z.enum(["manager", "staff"]),
});

export type AddStaffInput        = z.infer<typeof addStaffSchema>;
export type UpdateStaffRoleInput = z.infer<typeof updateStaffRoleSchema>;
