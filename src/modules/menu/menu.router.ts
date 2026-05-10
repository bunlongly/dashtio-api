import { Router }         from "express";
import { authenticate }   from "@/middleware/authenticate";
import { authorize }      from "@/middleware/authorize";
import { validate }       from "@/middleware/validate";
import { upload }         from "@/middleware/upload";
import { menuController } from "./menu.controller";
import {
  createCategorySchema,
  updateCategorySchema,
  createItemSchema,
  updateItemSchema,
} from "./menu.schema";

const router = Router({ mergeParams: true }); // inherits :shopId from parent

const shopOwner = [authenticate, authorize("owner", "dealer")];

// ─── Categories (public read, owner/dealer write) ─────────────────────────────
router.get   ("/categories",          menuController.getCategories);
router.post  ("/categories",          ...shopOwner, validate(createCategorySchema), menuController.createCategory);
router.patch ("/categories/:catId",   ...shopOwner, validate(updateCategorySchema), menuController.updateCategory);
router.delete("/categories/:catId",   ...shopOwner, menuController.deleteCategory);

// ─── Items (public read, owner/dealer write) ──────────────────────────────────
router.get   ("/items",               menuController.getItems);
router.post  ("/items",               ...shopOwner, validate(createItemSchema), menuController.createItem);
router.patch ("/items/:itemId",       ...shopOwner, validate(updateItemSchema), menuController.updateItem);
router.delete("/items/:itemId",       ...shopOwner, menuController.deleteItem);
router.post  ("/items/:itemId/image", ...shopOwner, upload.single("image"),    menuController.uploadItemImage);

export default router;
