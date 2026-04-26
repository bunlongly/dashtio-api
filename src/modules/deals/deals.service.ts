import { prisma }   from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import { uploadToS3, deleteFromS3, keyFromUrl } from "@/lib/s3-upload";
import type { CreateDealInput, UpdateDealInput } from "./deals.schema";

export const dealsService = {
  async getByShop(shopId: string) {
    const shop = await prisma.shop.findUnique({ where: { id: shopId, status: "approved" } });
    if (!shop) throw new AppError("Shop not found", 404);

    return prisma.deal.findMany({
      where:   { shopId, isActive: true },
      orderBy: { createdAt: "desc" },
    });
  },

  async getMyDeals(ownerId: string) {
    const shop = await prisma.shop.findFirst({ where: { ownerId } });
    if (!shop) throw new AppError("You do not have a shop yet", 404);

    return prisma.deal.findMany({
      where:   { shopId: shop.id },
      orderBy: { createdAt: "desc" },
    });
  },

  async create(ownerId: string, input: CreateDealInput) {
    const shop = await prisma.shop.findFirst({ where: { ownerId } });
    if (!shop) throw new AppError("Create a shop before adding deals", 400);
    if (shop.status !== "approved") throw new AppError("Your shop must be approved before adding deals", 403);

    return prisma.deal.create({
      data: { ...input, shopId: shop.id, expiresAt: input.expiresAt ? new Date(input.expiresAt) : null },
    });
  },

  async update(id: string, ownerId: string, input: UpdateDealInput) {
    const deal = await prisma.deal.findUnique({ where: { id }, include: { shop: true } });
    if (!deal)                        throw new AppError("Deal not found", 404);
    if (deal.shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    return prisma.deal.update({
      where: { id },
      data:  { ...input, expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined },
    });
  },

  async delete(id: string, ownerId: string) {
    const deal = await prisma.deal.findUnique({ where: { id }, include: { shop: true } });
    if (!deal)                        throw new AppError("Deal not found", 404);
    if (deal.shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    if (deal.imageUrl) {
      await deleteFromS3(keyFromUrl(deal.imageUrl)).catch((err) => {
        console.warn("[S3] Failed to delete deal image:", err?.message);
      });
    }
    await prisma.deal.delete({ where: { id } });
  },

  async uploadImage(id: string, ownerId: string, file: Express.Multer.File) {
    const deal = await prisma.deal.findUnique({ where: { id }, include: { shop: true } });
    if (!deal)                        throw new AppError("Deal not found", 404);
    if (deal.shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);

    if (deal.imageUrl) {
      await deleteFromS3(keyFromUrl(deal.imageUrl)).catch((err) => {
        console.warn("[S3] Failed to delete old deal image:", err?.message);
      });
    }

    const ext = file.originalname.split(".").pop() ?? "jpg";
    const key = `deals/${id}/${Date.now()}.${ext}`;
    const url = await uploadToS3(file.buffer, key, file.mimetype);

    await prisma.deal.update({ where: { id }, data: { imageUrl: url } });
    return { imageUrl: url };
  },
};
