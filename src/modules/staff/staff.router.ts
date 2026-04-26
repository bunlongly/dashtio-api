import { Router }          from "express";
import { authenticate }    from "@/middleware/authenticate";
import { requireShopAccess, requireOwner } from "@/middleware/require-shop-access";
import { staffController } from "./staff.controller";

// Mounted at /api/shops/:shopId/staff (mergeParams: true on parent)
const router = Router({ mergeParams: true });

router.use(authenticate, requireShopAccess);

router.get   ("/",              staffController.list);
router.post  ("/",   requireOwner, staffController.add);
router.patch ("/:staffId", requireOwner, staffController.updateRole);
router.delete("/:staffId", requireOwner, staffController.remove);

export default router;
