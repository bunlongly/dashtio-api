import { Router }          from "express";
import { authenticate }    from "@/middleware/authenticate";
import { authorize }       from "@/middleware/authorize";
import { validate }        from "@/middleware/validate";
import { upload }          from "@/middleware/upload";
import { dealsController } from "./deals.controller";
import { createDealSchema, updateDealSchema } from "./deals.schema";

const router = Router({ mergeParams: true });

// Public – GET /shops/:shopId/deals
router.get   ("/",           dealsController.getByShop);

// Owner / Dealer
router.get   ("/my",         authenticate, authorize("owner", "dealer"), dealsController.getMyDeals);
router.post  ("/",           authenticate, authorize("owner", "dealer"), validate(createDealSchema), dealsController.create);
router.patch ("/:id",        authenticate, authorize("owner", "dealer"), validate(updateDealSchema), dealsController.update);
router.delete("/:id",        authenticate, authorize("owner", "dealer"), dealsController.delete);
router.post  ("/:id/image",  authenticate, authorize("owner", "dealer"), upload.single("image"), dealsController.uploadImage);

export default router;
