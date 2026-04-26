import type { Request, Response, NextFunction } from "express";
import { prisma }    from "@/lib/prisma";
import { AppError }  from "@/lib/app-error";
import { catchAsync } from "@/lib/catch-async";

/**
 * Middleware that allows access to a shop route if the authenticated user is:
 *   - A super_admin (full access)
 *   - The owner of the shop
 *   - A staff member of the shop
 *
 * Reads shopId from req.params.shopId or req.params.id.
 * Attaches req.shopAccess = { role: "owner" | "manager" | "staff" }.
 */
export const requireShopAccess = catchAsync(
  async (req: Request, _res: Response, next: NextFunction) => {
    const shopId = (req.params.shopId ?? req.params.id) as string;
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    if (userRole === "super_admin") {
      req.shopAccess = { role: "owner" };
      return next();
    }

    const shop = await prisma.shop.findUnique({
      where:  { id: shopId },
      select: { ownerId: true },
    });
    if (!shop) return next(new AppError("Shop not found", 404));

    if (shop.ownerId === userId) {
      req.shopAccess = { role: "owner" };
      return next();
    }

    if (userRole === "staff") {
      const record = await prisma.shopStaff.findUnique({
        where: { shopId_userId: { shopId, userId } },
      });
      if (record) {
        req.shopAccess = { role: record.staffRole };
        return next();
      }
    }

    return next(new AppError("You do not have access to this shop", 403));
  }
);

/** Restricts to owner-only actions within a shop (after requireShopAccess). */
export const requireOwner = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (req.shopAccess?.role !== "owner") {
    return next(new AppError("Only the shop owner can perform this action", 403));
  }
  next();
};

/** Restricts to manager or owner (after requireShopAccess). */
export const requireManager = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const role = req.shopAccess?.role;
  if (role !== "owner" && role !== "manager") {
    return next(new AppError("Manager or owner access required", 403));
  }
  next();
};
