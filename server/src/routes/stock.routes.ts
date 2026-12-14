import { Router } from "express";
import { stockInward, stockOutward, stockTransfer } from "../controllers/stock.controller";
import { getTransactions } from "../controllers/transactions.controller";
import { authenticate, requireAdmin, requirePasswordChanged } from "../middleware/auth";

const router = Router();

router.use(authenticate, requirePasswordChanged);

router.post("/inward", requireAdmin, stockInward);
router.post("/outward", requireAdmin, stockOutward);
router.post("/transfer", requireAdmin, stockTransfer);
router.get("/transactions", getTransactions);

export default router;
