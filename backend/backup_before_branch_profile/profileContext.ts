import type { RequestHandler } from "express";
import { AuthenticationError, AuthorizationError } from "../errors";

const allowedRoles = [
  "user",
  "admin",
  "super_admin"
] as const;

export type ProfileRole = typeof allowedRoles[number];

export interface AuthenticatedProfile {
  id: string;
  fullName: string | null;
  role: ProfileRole;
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
      .select("id, full_name, role")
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
      !allowedRoles.includes(
        profile.role as ProfileRole
      )
    ) {
      throw new AuthorizationError(
        "Your account has an unsupported role."
      );
    }

    req.profile = {
      id: profile.id,
      fullName: profile.full_name,
      role: profile.role as ProfileRole
    };

    next();
  } catch (error) {
    next(error);
  }
};