import { useCallback, useState } from "react";

/** Avisos efímeros (error o confirmación) en una sola cola. */
export function useToast() {
  const [toast, setToast] = useState(null);

  const show = useCallback((message, tone = "info") => {
    if (!message) return;
    setToast({ message, tone, id: Date.now() });
  }, []);

  const showError = useCallback((message) => show(message, "error"), [show]);
  const dismiss = useCallback(() => setToast(null), []);

  return { toast, show, showError, dismiss };
}
