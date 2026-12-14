import { Router } from "express";
import { getWarehouseReport } from "../controllers/reports.controller";
import { authenticate, requirePasswordChanged } from "../middleware/auth";

const router = Router();

router.get("/warehouses", authenticate, requirePasswordChanged, getWarehouseReport);

export default router;
