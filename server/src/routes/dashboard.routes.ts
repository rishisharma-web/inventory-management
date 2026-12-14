import { Router } from "express";
import { getDashboard } from "../controllers/dashboard.controller";
import { authenticate, requirePasswordChanged } from "../middleware/auth";

const router = Router();

router.get("/", authenticate, requirePasswordChanged, getDashboard);

export default router;
