import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthenticatedProfile } from "../middleware/profileContext";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        email: string | undefined;
      };
      supabase?: SupabaseClient;
      profile?: AuthenticatedProfile;
    }
  }
}

export {};