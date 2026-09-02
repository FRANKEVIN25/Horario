import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * Diálogo accesible: cierra con Escape, bloquea el scroll de fondo, atrapa el
 * foco dentro y devuelve el foco al elemento que lo abrió.
 */
export default function Modal({ title, subtitle, onClose, children, maxWidth = 460 }) {
  const panelRef = useRef(null);
  const openerRef = useRef(null);

  useEffect(() => {
    openerRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = panelRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables?.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    panelRef.current?.querySelector("input, select, textarea, button")?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = prevOverflow;
      openerRef.current?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgb(10 14 28 / 0.55)", backdropFilter: "blur(3px)" }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="animate-in w-full max-h-[92vh] overflow-y-auto scroll-area p-5 rounded-t-2xl sm:rounded-2xl"
        style={{ maxWidth, background: "var(--panel)", border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)" }}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold">{title}</h2>
            {subtitle && <p className="text-xs mt-0.5" style={{ color: "var(--ink-soft)" }}>{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="btn btn-ghost !p-1.5 !border-transparent">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
