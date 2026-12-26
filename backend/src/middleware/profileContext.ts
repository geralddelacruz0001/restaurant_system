
import type { RequestHandler } from "express";
import {
  AuthenticationError,
  AuthorizationError
} from "../errors";

const allowedRoles = [
  "user",
  "admin",
  "super_admin",
  "co_worker",
  "worker"
] as const;

export type ProfileRole = typeof allowedRoles[number];

export interface AuthenticatedProfile {
  id: string;
  fullName: string | null;
  role: ProfileRole;
  branchId: number | null;
}

export const loadProfileContext: RequestHandler = async (
  req,
  _res,
  next
) => {
  try {
    if (!req.auth || !req.supabase) {
      throw new AuthenticationError(
        "Authentication is required."
      );
    }

    const { data: profile, error } = await req.supabase
      .from("profiles")
      .select("id, full_name, role, branch_id")
      .eq("id", req.auth.userId)
      .maybeSingle();

    if (error) {
      throw new Error("Unable to load authenticated profile.");
    }

    if (!profile) {
      throw new AuthenticationError(
        "Authenticated user profile was not found."
      );
    }

    if (
      !allowedRoles.includes(profile.role as ProfileRole)
    ) {
      throw new AuthorizationError(
        "Your account has an unsupported role."
      );
    }

    const role = profile.role as ProfileRole;
    const rawBranchId = profile.branch_id;

    const branchId =
      rawBranchId === null
        ? null
        : Number(rawBranchId);

    if (
      branchId !== null &&
      (!Number.isSafeInteger(branchId) || branchId <= 0)
    ) {
      throw new AuthorizationError(
        "Your account has an invalid branch assignment."
      );
    }

    if (
      role !== "super_admin" &&
      role !== "user" &&
      branchId === null
    ) {
      throw new AuthorizationError(
        "Staff account has no branch assignment."
      );
    }

    req.profile = {
      id: profile.id,
      fullName: profile.full_name,
      role,
      branchId
    };

    next();
  } catch (error) {
    next(error);
  }
};
