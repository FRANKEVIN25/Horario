import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";

/**
 * Sesión de Supabase.
 * `status` evita el parpadeo de login: "loading" mientras se resuelve la sesión
 * guardada, "signedIn" | "signedOut" después.
 */
export function useSession() {
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState(isSupabaseConfigured ? "loading" : "unconfigured");

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session ?? null);
      setStatus(data.session ? "signedIn" : "signedOut");
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!alive) return;
      setSession(next ?? null);
      setStatus(next ? "signedIn" : "signedOut");
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { session, status, user: session?.user ?? null };
}
