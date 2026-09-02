import { useEffect, useState } from "react";

/** Media query reactiva. Se usa para elegir entre la rejilla semanal y la
 *  agenda de un día, en vez de renderizar las dos y ocultar una con CSS. */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches,
  );

  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}
