import { Router } from "express";
import { listUsers, createUser, updateUser, resetPassword } from "../controllers/users.controller";
import { authenticate, requireAdmin, requirePasswordChanged } from "../middleware/auth";

const router = Router();

router.use(authenticate, requirePasswordChanged, requireAdmin);

router.get("/", listUsers);
router.post("/", createUser);
router.patch("/:id", updateUser);
router.patch("/:id/reset-password", resetPassword);

export default router;
