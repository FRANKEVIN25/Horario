import { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const TONE = {
  error: { bg: "var(--danger-soft)", fg: "var(--danger)", Icon: AlertCircle },
  success: { bg: "var(--ok-soft)", fg: "var(--ok)", Icon: CheckCircle2 },
  info: { bg: "var(--primary-soft)", fg: "var(--primary-soft-ink)", Icon: Info },
};

export default function Toast({ toast, onDismiss, timeout = 6000 }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(onDismiss, timeout);
    return () => clearTimeout(id);
  }, [toast, onDismiss, timeout]);

  if (!toast) return null;
  const { bg, fg, Icon } = TONE[toast.tone] || TONE.info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-in fixed z-[60] bottom-4 left-1/2 -translate-x-1/2 sm:left-auto sm:right-5 sm:translate-x-0 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl text-xs max-w-[min(92vw,26rem)]"
      style={{ background: bg, color: fg, border: "1px solid currentColor", boxShadow: "var(--shadow-md)" }}
    >
      <Icon size={15} className="flex-shrink-0 mt-px" />
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button type="button" onClick={onDismiss} aria-label="Cerrar aviso" className="flex-shrink-0 opacity-70 hover:opacity-100">
        <X size={14} />
      </button>
    </div>
  );
}
