
import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { loadProfileContext } from "../middleware/profileContext";

const router = Router();

router.get(
  "/",
  requireAuth,
  loadProfileContext,
  (req, res) => {
    res.status(200).json({
      success: true,
      user: {
        id: req.auth?.userId,
        email: req.auth?.email
      },
      profile: {
        id: req.profile?.id,
        fullName: req.profile?.fullName,
        role: req.profile?.role,
        branchId: req.profile?.branchId
      }
    });
  }
);

export default router;
