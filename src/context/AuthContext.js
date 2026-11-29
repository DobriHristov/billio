import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { readStoredSession, supabase } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const manualSignOut = useRef(false);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(async ({ data }) => data.session ?? (await readStoredSession()))
      .catch(() => readStoredSession())
      .then((s) => {
        setSession(s);
        setInitializing(false);
      });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, s) => {
      if (s) return setSession(s);
      if (manualSignOut.current) {
        manualSignOut.current = false;
        return setSession(null);
      }

      setSession(await readStoredSession());
    });
    const appSub = AppState.addEventListener("change", (state) => {
      if (state === "active") supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
    return () => {
      sub.subscription.unsubscribe();
      appSub.remove();
    };
  }, []);

  const value = {
    session,
    user: session?.user ?? null,
    initializing,
    signIn: (email, password) =>
      supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password, fullName) =>
      supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      }),
    signOut: async () => {
      manualSignOut.current = true;
      const r = await supabase.auth.signOut({ scope: "local" });
      setSession(null);
      return r;
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
