import type { RequestHandler } from "express";
import { createUserSupabaseClient } from "../lib/supabase";

export const requireAuth: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication token is required."
      });
      return;
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token."
      });
      return;
    }

    const supabase = createUserSupabaseClient(token);

    const {
      data: { user },
      error
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token."
      });
      return;
    }

    req.auth = {
      userId: user.id,
      email: user.email
    };

    req.supabase = supabase;

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Authentication could not be verified."
    });
  }
};
