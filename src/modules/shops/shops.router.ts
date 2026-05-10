import { Router }          from "express";
import { authenticate }    from "@/middleware/authenticate";
import { authorize }       from "@/middleware/authorize";
import { validate }        from "@/middleware/validate";
import { upload }          from "@/middleware/upload";
import { shopsController } from "./shops.controller";
import { createShopSchema, updateShopSchema } from "./shops.schema";
import dealsRouter from "@/modules/deals/deals.router";
import staffRouter from "@/modules/staff/staff.router";
import menuRouter  from "@/modules/menu/menu.router";

const router = Router();

const shopOwner = [authenticate, authorize("owner", "dealer")];

// ─── Public ───────────────────────────────────────────────────────────────────
router.get("/feed", shopsController.getFeed);

// ─── Owner / Dealer — static routes BEFORE /:id ───────────────────────────────
router.get   ("/my",               ...shopOwner, shopsController.getMyShop);
router.post  ("/",                 ...shopOwner, validate(createShopSchema), shopsController.create);

// ─── Public (after static routes) ────────────────────────────────────────────
router.get("/:id", shopsController.getById);

// ─── Owner / Dealer — dynamic routes ─────────────────────────────────────────
router.patch ("/:id",        ...shopOwner, validate(updateShopSchema), shopsController.update);
router.post  ("/:id/image",  ...shopOwner, upload.single("image"),     shopsController.uploadImage);
router.post  ("/:id/cover",  ...shopOwner, upload.single("image"),     shopsController.uploadCover);

// ─── Gallery ──────────────────────────────────────────────────────────────────
router.get   ("/:shopId/gallery",              shopsController.getGallery);
router.post  ("/:shopId/gallery",              ...shopOwner, upload.single("image"), shopsController.addGalleryPhoto);
router.delete("/:shopId/gallery/:photoId",     ...shopOwner, shopsController.deleteGalleryPhoto);

// ─── Nested sub-routers ───────────────────────────────────────────────────────
router.use("/:shopId/deals", dealsRouter);
router.use("/:shopId/staff", staffRouter);
router.use("/:shopId/menu",  menuRouter);

export default router;
