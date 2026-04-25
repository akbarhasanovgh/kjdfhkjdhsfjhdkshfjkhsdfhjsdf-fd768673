import { createContext, useContext, useEffect, useState, ReactNode } from "react";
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

  const signOut = async () => {
    await supabase.auth.signOut();
    // State will be updated via onAuthStateChange listener
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}