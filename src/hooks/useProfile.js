import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_PREFS, getProfile, updateProfile } from "../api/profile.js";
import { humanError } from "../lib/supabase.js";

/**
 * Perfil y preferencias del usuario actual.
 *
 * Mientras carga se devuelven los valores por defecto para que la UI no
 * parpadee ni tenga que comprobar null en cada uso.
 */
export function useProfile(user, onError) {
  const [profile, setProfile] = useState({ id: user.id, ...DEFAULT_PREFS });
  const [loading, setLoading] = useState(true);
  const alive = useRef(true);

  // El objeto de usuario cambia de identidad cada vez que Supabase refresca el
  // token. El efecto depende solo del id para no recargar el perfil (y pisar
  // ediciones optimistas) en cada refresco.
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    alive.current = true;
    setLoading(true);
    getProfile(userRef.current)
      .then((p) => alive.current && setProfile(p))
      .catch((err) => onError?.(humanError(err, "No pudimos cargar tu perfil.")))
      .finally(() => alive.current && setLoading(false));
    return () => {
      alive.current = false;
    };
  }, [user.id, onError]);

  const save = useCallback(
    async (patch) => {
      const snapshot = profile;
      setProfile((p) => ({ ...p, ...patch })); // optimista: los ajustes se sienten inmediatos
      try {
        const saved = await updateProfile(user.id, patch);
        if (alive.current) setProfile(saved);
        return true;
      } catch (err) {
        if (alive.current) setProfile(snapshot);
        onError?.(humanError(err, "No pudimos guardar tus preferencias."));
        return false;
      }
    },
    [user.id, profile, onError],
  );

  return { profile, loading, save };
}
