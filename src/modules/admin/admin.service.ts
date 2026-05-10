import { prisma }        from "@/lib/prisma";
import { AppError }      from "@/lib/app-error";
import { hashPassword }  from "@/lib/hash";
import type { ShopStatus, UserRole } from "@prisma/client";
import type { CreateDealerInput, CreateAdminDealInput, UpdateAdminDealInput, AssignUsersInput } from "./admin.schema";

// ─── Shared select shapes ─────────────────────────────────────────────────────

const dealAssignmentInclude = {
  assignments: {
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  },
} as const;

export const adminService = {
  // ─── Dealers ──────────────────────────────────────────────────────────────

  async createDealer(input: CreateDealerInput) {
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw new AppError("Email already in use", 409);

    const hashed = await hashPassword(input.password);
    return prisma.user.create({
      data:   { ...input, password: hashed, role: "dealer" },
      select: { id: true, name: true, email: true, phoneNumber: true, role: true, createdAt: true },
    });
  },

  // ─── Shops ────────────────────────────────────────────────────────────────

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

  // ─── Users ────────────────────────────────────────────────────────────────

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

  // ─── Admin deals ──────────────────────────────────────────────────────────

  async getDeals(page = 1, limit = 20) {
    const where = { createdByAdminId: { not: null } };

    const [deals, total] = await prisma.$transaction([
      prisma.deal.findMany({
        where,
        include: {
          shop:          { select: { id: true, name: true } },
          createdByAdmin: { select: { id: true, name: true } },
          ...dealAssignmentInclude,
          _count: { select: { assignments: true } },
        },
        orderBy: { createdAt: "desc" },
        skip:    (page - 1) * limit,
        take:    limit,
      }),
      prisma.deal.count({ where }),
    ]);

    return { deals, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  },

  async createDeal(adminId: string, input: CreateAdminDealInput) {
    const { userIds, ...dealData } = input;

    if (dealData.scope === "specific_users" && (!userIds || userIds.length === 0)) {
      throw new AppError("userIds is required when scope is specific_users", 400);
    }

    if (userIds && userIds.length > 0) {
      const found = await prisma.user.findMany({
        where:  { id: { in: userIds } },
        select: { id: true },
      });
      if (found.length !== userIds.length) {
        throw new AppError("One or more users not found", 404);
      }
    }

    return prisma.deal.create({
      data: {
        ...dealData,
        createdByAdminId: adminId,
        expiresAt: dealData.expiresAt ? new Date(dealData.expiresAt) : null,
        assignments: userIds?.length
          ? { create: userIds.map((userId) => ({ userId })) }
          : undefined,
      },
      include: {
        shop:          { select: { id: true, name: true } },
        createdByAdmin: { select: { id: true, name: true } },
        ...dealAssignmentInclude,
      },
    });
  },

  async updateDeal(id: string, input: UpdateAdminDealInput) {
    const deal = await prisma.deal.findUnique({ where: { id } });
    if (!deal)                  throw new AppError("Deal not found", 404);
    if (!deal.createdByAdminId) throw new AppError("Not an admin deal", 403);

    const { userIds: _userIds, ...dealData } = input;

    return prisma.deal.update({
      where: { id },
      data:  {
        ...dealData,
        expiresAt: dealData.expiresAt ? new Date(dealData.expiresAt) : undefined,
      },
      include: {
        shop:          { select: { id: true, name: true } },
        createdByAdmin: { select: { id: true, name: true } },
        ...dealAssignmentInclude,
      },
    });
  },

  async deleteDeal(id: string) {
    const deal = await prisma.deal.findUnique({ where: { id } });
    if (!deal)                  throw new AppError("Deal not found", 404);
    if (!deal.createdByAdminId) throw new AppError("Not an admin deal", 403);
    await prisma.deal.delete({ where: { id } });
  },

  async assignUsers(dealId: string, input: AssignUsersInput) {
    const deal = await prisma.deal.findUnique({ where: { id: dealId } });
    if (!deal)                  throw new AppError("Deal not found", 404);
    if (!deal.createdByAdminId) throw new AppError("Not an admin deal", 403);

    const found = await prisma.user.findMany({
      where:  { id: { in: input.userIds } },
      select: { id: true },
    });
    if (found.length !== input.userIds.length) {
      throw new AppError("One or more users not found", 404);
    }

    await prisma.$transaction(
      input.userIds.map((userId) =>
        prisma.dealUser.upsert({
          where:  { dealId_userId: { dealId, userId } },
          create: { dealId, userId },
          update: {},
        })
      )
    );

    return prisma.deal.findUnique({
      where:   { id: dealId },
      include: {
        ...dealAssignmentInclude,
        _count: { select: { assignments: true } },
      },
    });
  },

  async removeUser(dealId: string, userId: string) {
    const deal = await prisma.deal.findUnique({ where: { id: dealId } });
    if (!deal)                  throw new AppError("Deal not found", 404);
    if (!deal.createdByAdminId) throw new AppError("Not an admin deal", 403);

    const assignment = await prisma.dealUser.findUnique({
      where: { dealId_userId: { dealId, userId } },
    });
    if (!assignment) throw new AppError("User is not assigned to this deal", 404);

    await prisma.dealUser.delete({ where: { dealId_userId: { dealId, userId } } });
  },
};
