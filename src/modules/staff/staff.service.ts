import { randomBytes }   from "crypto";
import { prisma }        from "@/lib/prisma";
import { hashPassword }   from "@/lib/hash";
import { AppError }       from "@/lib/app-error";
import type { AddStaffInput, UpdateStaffRoleInput } from "./staff.schema";
import type { StaffRole } from "@prisma/client";

const STAFF_SELECT = {
  id:        true,
  staffRole: true,
  createdAt: true,
  user: {
    select: { id: true, name: true, email: true, role: true },
  },
} as const;

export const staffService = {
  async list(shopId: string) {
    return prisma.shopStaff.findMany({
      where:   { shopId },
      select:  STAFF_SELECT,
      orderBy: { createdAt: "asc" },
    });
  },

  async add(shopId: string, input: AddStaffInput) {
    let user = await prisma.user.findUnique({ where: { email: input.email } });

    let tempPassword: string | null = null;

    if (!user) {
      // Create new staff account with a generated temp password
      tempPassword = randomBytes(8).toString("hex");
      const hashed = await hashPassword(tempPassword);
      user = await prisma.user.create({
        data: {
          name:     input.name ?? input.email.split("@")[0],
          email:    input.email,
          password: hashed,
          role:     "staff",
        },
      });
    } else if (user.role === "super_admin") {
      throw new AppError("Cannot add a super admin as shop staff", 400);
    }

    const existing = await prisma.shopStaff.findUnique({
      where: { shopId_userId: { shopId, userId: user.id } },
    });
    if (existing) throw new AppError("This user is already a staff member of this shop", 409);

    const record = await prisma.shopStaff.create({
      data:   { shopId, userId: user.id, staffRole: input.staffRole as StaffRole },
      select: STAFF_SELECT,
    });

    return { ...record, tempPassword };
  },

  async updateRole(shopId: string, staffId: string, input: UpdateStaffRoleInput) {
    const record = await prisma.shopStaff.findUnique({
      where: { id: staffId },
    });
    if (!record || record.shopId !== shopId) {
      throw new AppError("Staff member not found", 404);
    }

    return prisma.shopStaff.update({
      where:  { id: staffId },
      data:   { staffRole: input.staffRole as StaffRole },
      select: STAFF_SELECT,
    });
  },

  async remove(shopId: string, staffId: string) {
    const record = await prisma.shopStaff.findUnique({
      where: { id: staffId },
    });
    if (!record || record.shopId !== shopId) {
      throw new AppError("Staff member not found", 404);
    }

    await prisma.shopStaff.delete({ where: { id: staffId } });
  },
};
