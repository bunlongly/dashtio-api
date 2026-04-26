import { prisma }        from "@/lib/prisma";
import { AppError }      from "@/lib/app-error";
import { uploadToS3, deleteFromS3, keyFromUrl } from "@/lib/s3-upload";
import type { CreateShopInput, UpdateShopInput, FeedQueryInput } from "./shops.schema";

const DEAL_INCLUDE = {
  deals: {
    where:   { isActive: true },
    orderBy: { createdAt: "desc" as const },
    take:    1,
  },
};

export const shopsService = {
  async getFeed(query: FeedQueryInput) {
    const { page, limit, category } = query;
    const where = {
      status:   "approved" as const,
      ...(category && { category }),
    };

    const [shops, total] = await prisma.$transaction([
      prisma.shop.findMany({
        where,
        include:  DEAL_INCLUDE,
        orderBy:  { createdAt: "desc" },
        skip:     (page - 1) * limit,
        take:     limit,
      }),
      prisma.shop.count({ where }),
    ]);

    return {
      shops,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  async getById(id: string) {
    const shop = await prisma.shop.findFirst({
      where:   { id, status: "approved" },
      include: {
        deals: { where: { isActive: true }, orderBy: { createdAt: "desc" } },
        owner: { select: { id: true, name: true } },
      },
    });
    if (!shop) throw new AppError("Shop not found", 404);
    return shop;
  },

  async getMyShop(ownerId: string) {
    const shop = await prisma.shop.findFirst({
      where:   { ownerId },
      include: { deals: { orderBy: { createdAt: "desc" } } },
    });
    if (!shop) throw new AppError("You have not created a shop yet", 404);
    return shop;
  },

  async create(ownerId: string, input: CreateShopInput) {
    const existing = await prisma.shop.findFirst({ where: { ownerId } });
    if (existing) throw new AppError("You already have a shop. Please edit it instead.", 409);

    return prisma.shop.create({
      data:    { ...input, ownerId },
      include: { deals: true },
    });
  },

  async update(id: string, ownerId: string, input: UpdateShopInput) {
    const shop = await prisma.shop.findUnique({ where: { id } });
    if (!shop)                throw new AppError("Shop not found", 404);
    if (shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    return prisma.shop.update({
      where:   { id },
      data:    input,
      include: { deals: true },
    });
  },

  async uploadImage(id: string, ownerId: string, file: Express.Multer.File) {
    const shop = await prisma.shop.findUnique({ where: { id } });
    if (!shop)                throw new AppError("Shop not found", 404);
    if (shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    // Delete old image from S3 (log error but don't block update)
    if (shop.imageUrl) {
      await deleteFromS3(keyFromUrl(shop.imageUrl)).catch((err) => {
        console.warn("[S3] Failed to delete old shop image:", err?.message);
      });
    }

    const ext = file.originalname.split(".").pop() ?? "jpg";
    const key = `shops/${id}/${Date.now()}.${ext}`;
    const url = await uploadToS3(file.buffer, key, file.mimetype);

    return prisma.shop.update({ where: { id }, data: { imageUrl: url } });
  },
};
