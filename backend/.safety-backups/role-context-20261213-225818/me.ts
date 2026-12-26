import { Router } from "express";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", requireAuth, (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.auth?.userId,
      email: req.auth?.email
    }
  });
});

export default router;
