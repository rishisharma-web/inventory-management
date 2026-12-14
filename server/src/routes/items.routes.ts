import { Router } from "express";
import { listItems, createItem, updateItem, deleteItem } from "../controllers/items.controller";
import { authenticate, requireAdmin, requirePasswordChanged } from "../middleware/auth";

const router = Router();

router.use(authenticate, requirePasswordChanged);

router.get("/", listItems);
router.post("/", requireAdmin, createItem);
router.patch("/:id", requireAdmin, updateItem);
router.delete("/:id", requireAdmin, deleteItem);

export default router;
