import type { RequestHandler } from "express";
import { Router } from "express";

import {
  AppError,
  AuthorizationError,
  ValidationError
} from "../errors";

import { requireAuth } from "../middleware/auth";
import { loadProfileContext } from "../middleware/profileContext";

export const listStaffHandler: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.supabase || !req.profile) {
      throw new AppError(
        "Authenticated profile context is unavailable."
      );
    }

    const profile = req.profile;
    const rawBranchId = req.query.branchId;

    let requestedBranchId: number | null = null;

    if (rawBranchId !== undefined) {
      if (
        typeof rawBranchId !== "string" ||
        !/^[1-9]\d*$/.test(rawBranchId)
      ) {
        throw new ValidationError("Invalid branch ID.");
      }

      requestedBranchId = Number(rawBranchId);

      if (!Number.isSafeInteger(requestedBranchId)) {
        throw new ValidationError("Invalid branch ID.");
      }
    }

    if (profile.role === "user") {
      throw new AuthorizationError(
        "Customers cannot access staff records."
      );
    }

    if (
      !["admin", "super_admin", "co_worker", "worker"].includes(
        profile.role
      )
    ) {
      throw new AuthorizationError();
    }

    if (
      profile.role === "co_worker" ||
      profile.role === "worker"
    ) {
      if (requestedBranchId !== null) {
        throw new AuthorizationError(
          "Staff can only view their own profile."
        );
      }
    }

    if (profile.role === "admin") {
      if (profile.branchId === null) {
        throw new AuthorizationError(
          "Branch assignment is required."
        );
      }

      if (
        requestedBranchId !== null &&
        requestedBranchId !== profile.branchId
      ) {
        throw new AuthorizationError(
          "You cannot view staff from another branch."
        );
      }
    }

    let query = req.supabase
      .from("profiles")
      .select("id, full_name, role, branch_id")
      .in("role", ["admin", "co_worker", "worker"]);

    if (profile.role === "super_admin") {
      if (requestedBranchId !== null) {
        query = query.eq("branch_id", requestedBranchId);
      }
    } else if (profile.role === "admin") {
      query = query.eq("branch_id", profile.branchId);
    } else {
      query = query.eq("id", profile.id);
    }

    const { data: staff, error } = await query.order(
      "full_name",
      { ascending: true }
    );

    if (error) {
      throw new AppError("Unable to retrieve staff records.");
    }

    res.status(200).json({
      success: true,
      staff: staff ?? []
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
  listStaffHandler
);

export default router;
