
// import { Router } from "express";
// import {
//     requireAuth
// } from "../middleware/auth";
// import {
//     loadProfileContext
// } from "../middleware/profileContext";

// const router = Router();

// router.get(
//   "/",
//   requireAuth,
//   loadProfileContext,
//   async (req, res, next) => {
//     try {
//       if (!req.supabase || !req.profile) {
//         res.status(401).json({
//           success: false,
//           message: "Authentication is required."
//         });
//         return;
//       }

//       const {
//         data: branches,
//         error
//       } = await req.supabase
//         .from("branches")
//         .select("id, name, address, is_active, created_at")
//         .order("name", { ascending: true });

//       if (error) {
//         throw new Error("Unable to retrieve branches.");
//       }

//       res.status(200).json({
//         success: true,
//         branches: branches ?? []
//       });
//     } catch (error) {
//       next(error);
//     }
//   }
// );

// export default router;



import type { RequestHandler } from "express";
import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { loadProfileContext } from "../middleware/profileContext";

export const listBranchesHandler: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.supabase || !req.profile) {
      res.status(401).json({
        success: false,
        message: "Authentication is required."
      });
      return;
    }

    const { data: branches, error } = await req.supabase
      .from("branches")
      .select("id, name, address, is_active, created_at")
      .order("name", { ascending: true });

    if (error) {
      throw new Error("Unable to retrieve branches.");
    }

    res.status(200).json({
      success: true,
      branches: branches ?? []
    });
  } catch (error) {
    next(error);
  }
};

const router = Router();

router.get(
  "/",
  requireAuth,
  loadProfileContext,
  listBranchesHandler
);

export default router;
