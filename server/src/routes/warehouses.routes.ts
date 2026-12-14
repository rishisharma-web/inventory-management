import { Router } from "express";
import { listWarehouses, createWarehouse, updateWarehouse } from "../controllers/warehouses.controller";
import { authenticate, requireAdmin, requirePasswordChanged } from "../middleware/auth";

const router = Router();

router.use(authenticate, requirePasswordChanged);

router.get("/", listWarehouses);
router.post("/", requireAdmin, createWarehouse);
router.patch("/:id", requireAdmin, updateWarehouse);

export default router;
