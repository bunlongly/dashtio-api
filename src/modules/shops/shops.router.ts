import { Router }          from "express";
import { authenticate }    from "@/middleware/authenticate";
import { authorize }       from "@/middleware/authorize";
import { validate }        from "@/middleware/validate";
import { upload }          from "@/middleware/upload";
import { shopsController } from "./shops.controller";
import { createShopSchema, updateShopSchema } from "./shops.schema";
import dealsRouter  from "@/modules/deals/deals.router";
import staffRouter  from "@/modules/staff/staff.router";

const router = Router();

// Public
router.get("/feed",       shopsController.getFeed);

// Owner — MUST be before /:id so "my" is not matched as a dynamic param
router.get   ("/my",      authenticate, authorize("owner"), shopsController.getMyShop);

// Public (after static routes)
router.get("/:id",        shopsController.getById);
router.post  ("/",        authenticate, authorize("owner"), validate(createShopSchema), shopsController.create);
router.patch ("/:id",     authenticate, authorize("owner"), validate(updateShopSchema), shopsController.update);
router.post  ("/:id/image", authenticate, authorize("owner"), upload.single("image"), shopsController.uploadImage);

// Nested sub-routers
router.use("/:shopId/deals", dealsRouter);
router.use("/:shopId/staff", staffRouter);

export default router;
