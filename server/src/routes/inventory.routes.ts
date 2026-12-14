import { Router } from "express";
import { getInventory, correctInventory } from "../controllers/inventory.controller";
import { authenticate, requireAdmin, requirePasswordChanged } from "../middleware/auth";

const router = Router();

router.use(authenticate, requirePasswordChanged);

router.get("/", getInventory);
router.patch("/:id", requireAdmin, correctInventory);

export default router;
