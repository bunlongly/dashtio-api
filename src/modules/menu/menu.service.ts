import { prisma }   from "@/lib/prisma";
import { AppError } from "@/lib/app-error";
import { uploadFile, deleteFile } from "@/lib/upload";
import type { CreateCategoryInput, UpdateCategoryInput, CreateItemInput, UpdateItemInput } from "./menu.schema";

const ITEM_INCLUDE = {
  category: { select: { id: true, name: true } },
} as const;

async function verifyShopOwner(shopId: string, ownerId: string) {
  const shop = await prisma.shop.findUnique({ where: { id: shopId } });
  if (!shop)                    throw new AppError("Shop not found", 404);
  if (shop.ownerId !== ownerId) throw new AppError("Forbidden", 403);
  return shop;
}

export const menuService = {
  // ─── Categories ───────────────────────────────────────────────────────────

  async getCategories(shopId: string) {
    const shop = await prisma.shop.findUnique({ where: { id: shopId } });
    if (!shop) throw new AppError("Shop not found", 404);

    return prisma.menuCategory.findMany({
      where:   { shopId, isActive: true },
      include: { items: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } } },
      orderBy: { sortOrder: "asc" },
    });
  },

  async createCategory(shopId: string, ownerId: string, input: CreateCategoryInput) {
    await verifyShopOwner(shopId, ownerId);
    return prisma.menuCategory.create({ data: { ...input, shopId } });
  },

  async updateCategory(catId: string, shopId: string, ownerId: string, input: UpdateCategoryInput) {
    await verifyShopOwner(shopId, ownerId);
    const cat = await prisma.menuCategory.findUnique({ where: { id: catId } });
    if (!cat || cat.shopId !== shopId) throw new AppError("Category not found", 404);

    return prisma.menuCategory.update({ where: { id: catId }, data: input });
  },

  async deleteCategory(catId: string, shopId: string, ownerId: string) {
    await verifyShopOwner(shopId, ownerId);
    const cat = await prisma.menuCategory.findUnique({ where: { id: catId } });
    if (!cat || cat.shopId !== shopId) throw new AppError("Category not found", 404);

    await prisma.menuCategory.delete({ where: { id: catId } });
  },

  // ─── Items ────────────────────────────────────────────────────────────────

  async getItems(shopId: string) {
    const shop = await prisma.shop.findUnique({ where: { id: shopId } });
    if (!shop) throw new AppError("Shop not found", 404);

    return prisma.menuItem.findMany({
      where:   { shopId },
      include: ITEM_INCLUDE,
      orderBy: [{ categoryId: "asc" }, { sortOrder: "asc" }],
    });
  },

  async createItem(shopId: string, ownerId: string, input: CreateItemInput) {
    await verifyShopOwner(shopId, ownerId);

    if (input.categoryId) {
      const cat = await prisma.menuCategory.findUnique({ where: { id: input.categoryId } });
      if (!cat || cat.shopId !== shopId) throw new AppError("Category not found", 404);
    }

    return prisma.menuItem.create({
      data:    { ...input, shopId },
      include: ITEM_INCLUDE,
    });
  },

  async updateItem(itemId: string, shopId: string, ownerId: string, input: UpdateItemInput) {
    await verifyShopOwner(shopId, ownerId);
    const item = await prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item || item.shopId !== shopId) throw new AppError("Menu item not found", 404);

    if (input.categoryId) {
      const cat = await prisma.menuCategory.findUnique({ where: { id: input.categoryId } });
      if (!cat || cat.shopId !== shopId) throw new AppError("Category not found", 404);
    }

    return prisma.menuItem.update({
      where:   { id: itemId },
      data:    input,
      include: ITEM_INCLUDE,
    });
  },

  async deleteItem(itemId: string, shopId: string, ownerId: string) {
    await verifyShopOwner(shopId, ownerId);
    const item = await prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item || item.shopId !== shopId) throw new AppError("Menu item not found", 404);

    if (item.imageUrl) {
      await deleteFile(item.imageUrl).catch((err) => {
        console.warn("[upload] Failed to delete menu item image:", err?.message);
      });
    }
    await prisma.menuItem.delete({ where: { id: itemId } });
  },

  async uploadItemImage(itemId: string, shopId: string, ownerId: string, file: Express.Multer.File) {
    await verifyShopOwner(shopId, ownerId);
    const item = await prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item || item.shopId !== shopId) throw new AppError("Menu item not found", 404);

    if (item.imageUrl) {
      await deleteFile(item.imageUrl).catch((err) => {
        console.warn("[upload] Failed to delete old item image:", err?.message);
      });
    }

    const ext = file.originalname.split(".").pop() ?? "jpg";
    const key = `menu/${shopId}/items/${itemId}/${Date.now()}.${ext}`;
    const url = await uploadFile(file.buffer, key, file.mimetype);

    return prisma.menuItem.update({ where: { id: itemId }, data: { imageUrl: url } });
  },
};
