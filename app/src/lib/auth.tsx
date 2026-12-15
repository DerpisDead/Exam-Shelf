import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "./supabase";

type AuthState = { session: Session | null; ready: boolean };
const AuthContext = createContext<AuthState>({ session: null, ready: false });
// While the sign-in screen plays its "you're in" moment, the app keeps showing it even though
// the session already exists. hold() before verifying, release() when the moment is done.
type Hold = { held: boolean; hold: () => void; release: () => void };
const HoldContext = createContext<Hold>({ held: false, hold: () => {}, release: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, ready: false });
  const [held, setHeld] = useState(false);
  const hold = useCallback(() => setHeld(true), []);
  const release = useCallback(() => setHeld(false), []);
  const holdValue = useMemo(() => ({ held, hold, release }), [held, hold, release]);
  const qc = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, ready: true }));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setState({ session, ready: true });
      if (event === "SIGNED_OUT") qc.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  return (
    <AuthContext.Provider value={state}>
      <HoldContext.Provider value={holdValue}>{children}</HoldContext.Provider>
    </AuthContext.Provider>
  );
}

export function useSignInHold() {
  return useContext(HoldContext);
}

export function useAuth() {
  return useContext(AuthContext);
}

export function useUserId(): string {
  const { session } = useAuth();
  if (!session) throw new Error("Signed out");
  return session.user.id;
}
