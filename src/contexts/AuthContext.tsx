
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export type UserRole =
  | "user"
  | "admin"
  | "super_admin"
  | "co_worker"
  | "worker";

interface AuthContextType {
  session: Session | null;
  role: UserRole | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

const getValidRole = (value: unknown): UserRole | null => {
  if (
    value === "user" ||
    value === "admin" ||
    value === "super_admin" ||
    value === "co_worker" ||
    value === "worker"
  ) {
    return value;
  }

  return null;
};

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const userId = session?.user?.id;

  const [sessionLoading, setSessionLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  const profileRequestId = useRef(0);

  // Get the current session and listen for authentication changes.
  useEffect(() => {
    let mounted = true;
    let authEventReceived = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      authEventReceived = true;

      if (!mounted) return;

      setSession(newSession);
      setSessionLoading(false);
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted || authEventReceived) return;

        if (error) {
          console.error("Session error:", error.message);
          setSession(null);
        } else {
          setSession(data.session);
        }

        setSessionLoading(false);
      })
      .catch((error: unknown) => {
        if (!mounted || authEventReceived) return;

        console.error("Session loading error:", error);
        setSession(null);
        setSessionLoading(false);
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load the role belonging to the authenticated account.
  useEffect(() => {
    let active = true;
    const requestId = ++profileRequestId.current;

    async function loadProfile() {
      if (!userId) {
        setRole(null);
        setProfileLoading(false);
        return;
      }

      setRole(null);
      setProfileLoading(true);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .single();

        if (!active || requestId !== profileRequestId.current) {
          return;
        }

        if (error) {
          console.error("Profile loading error:", error.message);
          setRole(null);
          return;
        }

        setRole(getValidRole(data?.role));
      } catch (error) {
        if (!active || requestId !== profileRequestId.current) {
          return;
        }

        console.error("Unexpected profile error:", error);
        setRole(null);
      } finally {
        if (active && requestId === profileRequestId.current) {
          setProfileLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [userId]);

  // Manually refresh the current user's profile role.
  const refreshProfile = useCallback(async () => {
    if (!userId) {
      setRole(null);
      setProfileLoading(false);
      return;
    }

    const requestId = ++profileRequestId.current;

    setProfileLoading(true);

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();

      if (requestId !== profileRequestId.current) return;

      if (error) {
        console.error("Profile refresh error:", error.message);
        setRole(null);
        return;
      }

      setRole(getValidRole(data?.role));
    } catch (error) {
      if (requestId !== profileRequestId.current) return;

      console.error("Unexpected profile refresh error:", error);
      setRole(null);
    } finally {
      if (requestId === profileRequestId.current) {
        setProfileLoading(false);
      }
    }
  }, [userId]);

  // Sign out the authenticated account.
  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }

    setSession(null);
    setRole(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      role,
      loading: sessionLoading || profileLoading,
      signOut,
      refreshProfile,
    }),
    [
      session,
      role,
      sessionLoading,
      profileLoading,
      signOut,
      refreshProfile,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
