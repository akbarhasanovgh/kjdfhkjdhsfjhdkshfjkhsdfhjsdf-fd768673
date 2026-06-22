import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST - this ensures we catch all auth events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, currentSession) => {
        // Synchronously update state - no async operations here
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setLoading(false);
        
        // Log auth events for debugging (non-blocking)
        if (event === 'SIGNED_IN') {
          console.log('User signed in, session persisted');
          // Apply landing-page onboarding answers (if any) to profile.
          // Defer to avoid running inside the auth callback.
          const uid = currentSession?.user?.id;
          if (uid) {
            setTimeout(() => {
              import('@/lib/pendingOnboarding')
                .then(m => m.applyPendingOnboarding(uid))
                .catch(() => { /* swallow — non-critical */ });
            }, 0);
          }
        } else if (event === 'TOKEN_REFRESHED') {
          console.log('Token refreshed successfully');
        } else if (event === 'SIGNED_OUT') {
          console.log('User signed out');
        }
      }
    );

    // THEN check for existing session from localStorage
    // This handles the "remember me" functionality automatically
    supabase.auth.getSession().then(({ data: { session: existingSession } }) => {
      setSession(existingSession);
      setUser(existingSession?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = useCallback(async () => {
    // Try a global sign-out first; if the server says the session is already
    // gone (403 / session_not_found), that's fine — we still want to clear
    // local state. Fall back to a local-only sign-out so the UI updates.
    try {
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) {
        console.warn("Global signOut failed, clearing local session:", error.message);
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      }
    } catch (err) {
      console.warn("signOut threw, clearing local session:", err);
      await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    }

    // Force-clear any lingering Supabase auth tokens from storage so the
    // client cannot rehydrate a dead session on the next page load.
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith("sb-") && key.includes("-auth-token")) {
          localStorage.removeItem(key);
        }
      });
    } catch {
      // ignore storage failures
    }

    // Defensive: ensure local React state reflects signed-out immediately,
    // even if onAuthStateChange didn't fire (e.g. session was already invalid).
    setSession(null);
    setUser(null);
  }, []);

  // Memoize the context value so consumers only re-render when auth state
  // actually changes (not on every parent render). Critical for scalability:
  // useAuth() is consumed by dozens of components across the app.
  const value = useMemo(
    () => ({ user, session, loading, signOut }),
    [user, session, loading, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}