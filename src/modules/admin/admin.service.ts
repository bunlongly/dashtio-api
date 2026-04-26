import { prisma }   from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import type { ShopStatus, UserRole } from "@prisma/client";

export const adminService = {
  async getShops(status?: ShopStatus, page = 1, limit = 20) {
    const where = status ? { status } : {};

    const [shops, total] = await prisma.$transaction([
      prisma.shop.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, email: true } },
          deals: { where: { isActive: true }, take: 1 },
        },
        orderBy: { createdAt: "desc" },
        skip:    (page - 1) * limit,
        take:    limit,
      }),
      prisma.shop.count({ where }),
    ]);

    return {
      shops,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  async setStatus(id: string, status: ShopStatus) {
    const shop = await prisma.shop.findUnique({ where: { id } });
    if (!shop) throw new AppError("Shop not found", 404);
    return prisma.shop.update({ where: { id }, data: { status } });
  },

  async getUsers(page = 1, limit = 20, search?: string) {
    const where = search
      ? {
          OR: [
            { name:  { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        select: {
          id:        true,
          name:      true,
          email:     true,
          role:      true,
          createdAt: true,
          shops:   { select: { id: true, name: true, status: true }, take: 1 },
          staffOf: { select: { id: true, staffRole: true, shop: { select: { id: true, name: true } } } },
        },
        orderBy: { createdAt: "desc" },
        skip:    (page - 1) * limit,
        take:    limit,
      }),
      prisma.user.count({ where }),
    ]);

    return { users, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  },

  async updateUserRole(id: string, role: UserRole) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError("User not found", 404);
    return prisma.user.update({
      where:  { id },
      data:   { role },
      select: { id: true, name: true, email: true, role: true },
    });
  },

  async deleteUser(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError("User not found", 404);
    if (user.role === "super_admin") throw new AppError("Cannot delete a super admin", 400);
    await prisma.user.delete({ where: { id } });
  },
};
