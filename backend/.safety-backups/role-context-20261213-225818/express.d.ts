import type { SupabaseClient } from "@supabase/supabase-js";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        email: string | undefined;
      };
      supabase?: SupabaseClient;
    }
  }
}

export {};
