import { prisma }        from "@/lib/prisma";
import { AppError }      from "@/lib/app-error";
import { uploadFile, deleteFile } from "@/lib/upload";
import type { CreateShopInput, UpdateShopInput, FeedQueryInput } from "./shops.schema";

// ─── Shared include shapes ────────────────────────────────────────────────────

const SHOP_PUBLIC_INCLUDE = {
  owner:   { select: { id: true, name: true } },
  deals:   { where: { isActive: true }, orderBy: { createdAt: "desc" as const } },
  gallery: { orderBy: { sortOrder: "asc" as const } },
  menuCategories: {
    where:   { isActive: true },
    orderBy: { sortOrder: "asc" as const },
    include: {
      items: {
        where:   { isAvailable: true },
        orderBy: { sortOrder: "asc" as const },
      },
    },
  },
} as const;

const SHOP_OWNER_INCLUDE = {
  deals:   { orderBy: { createdAt: "desc" as const } },
  gallery: { orderBy: { sortOrder: "asc" as const } },
  menuCategories: {
    orderBy: { sortOrder: "asc" as const },
    include: { items: { orderBy: { sortOrder: "asc" as const } } },
  },
} as const;

const FEED_INCLUDE = {
  deals: {
    where:   { isActive: true },
    orderBy: { createdAt: "desc" as const },
    take:    1,
  },
} as const;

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
        include:  FEED_INCLUDE,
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
      where:   { id },
      include: SHOP_PUBLIC_INCLUDE,
    });
    if (!shop) throw new AppError("Shop not found", 404);
    return shop;
  },

  async getMyShop(ownerId: string) {
    return prisma.shop.findFirst({
      where:   { ownerId },
      include: SHOP_OWNER_INCLUDE,
    }); // returns null (not an error) when owner has no shop yet
  },

  async create(ownerId: string, input: CreateShopInput) {
    const existing = await prisma.shop.findFirst({ where: { ownerId } });
    if (existing) throw new AppError("You already have a shop. Please edit it instead.", 409);

    return prisma.shop.create({
      data:    { ...input, ownerId },
      include: SHOP_OWNER_INCLUDE,
    });
  },

  async update(id: string, ownerId: string, input: UpdateShopInput) {
    const shop = await prisma.shop.findUnique({ where: { id } });
    if (!shop)                    throw new AppError("Shop not found", 404);
    if (shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    return prisma.shop.update({
      where:   { id },
      data:    input,
      include: SHOP_OWNER_INCLUDE,
    });
  },

  async uploadImage(id: string, ownerId: string, file: Express.Multer.File) {
    const shop = await prisma.shop.findUnique({ where: { id } });
    if (!shop)                    throw new AppError("Shop not found", 404);
    if (shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    if (shop.imageUrl) {
      await deleteFile(shop.imageUrl).catch((err) => {
        console.warn("[upload] Failed to delete old shop image:", err?.message);
      });
    }

    const ext = file.originalname.split(".").pop() ?? "jpg";
    const key = `shops/${id}/logo/${Date.now()}.${ext}`;
    const url = await uploadFile(file.buffer, key, file.mimetype);

    return prisma.shop.update({ where: { id }, data: { imageUrl: url } });
  },

  async uploadCover(id: string, ownerId: string, file: Express.Multer.File) {
    const shop = await prisma.shop.findUnique({ where: { id } });
    if (!shop)                    throw new AppError("Shop not found", 404);
    if (shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    if (shop.coverImageUrl) {
      await deleteFile(shop.coverImageUrl).catch((err) => {
        console.warn("[upload] Failed to delete old cover image:", err?.message);
      });
    }

    const ext = file.originalname.split(".").pop() ?? "jpg";
    const key = `shops/${id}/cover/${Date.now()}.${ext}`;
    const url = await uploadFile(file.buffer, key, file.mimetype);

    return prisma.shop.update({ where: { id }, data: { coverImageUrl: url } });
  },

  // ─── Gallery ──────────────────────────────────────────────────────────────

  async getGallery(shopId: string) {
    const shop = await prisma.shop.findUnique({ where: { id: shopId } });
    if (!shop) throw new AppError("Shop not found", 404);
    return prisma.shopGallery.findMany({
      where:   { shopId },
      orderBy: { sortOrder: "asc" },
    });
  },

  async addGalleryPhoto(shopId: string, ownerId: string, file: Express.Multer.File, caption?: string) {
    const shop = await prisma.shop.findUnique({ where: { id: shopId } });
    if (!shop)                    throw new AppError("Shop not found", 404);
    if (shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    const ext = file.originalname.split(".").pop() ?? "jpg";
    const key = `shops/${shopId}/gallery/${Date.now()}.${ext}`;
    const url = await uploadFile(file.buffer, key, file.mimetype);

    return prisma.shopGallery.create({ data: { shopId, imageUrl: url, caption } });
  },

  async deleteGalleryPhoto(photoId: string, shopId: string, ownerId: string) {
    const shop = await prisma.shop.findUnique({ where: { id: shopId } });
    if (!shop)                    throw new AppError("Shop not found", 404);
    if (shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    const photo = await prisma.shopGallery.findUnique({ where: { id: photoId } });
    if (!photo || photo.shopId !== shopId) throw new AppError("Photo not found", 404);

    await deleteFile(photo.imageUrl).catch((err) => {
      console.warn("[upload] Failed to delete gallery photo:", err?.message);
    });
    await prisma.shopGallery.delete({ where: { id: photoId } });
  },
};
