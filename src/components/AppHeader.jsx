import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, LogOut, Moon, Settings, Sun } from "lucide-react";
import { fmtClock, fmtDateLong } from "../lib/time.js";

/** Cabecera: identidad, reloj, tema y menú de cuenta. */
export default function AppHeader({ now, user, displayName, theme, onToggleTheme, onSignOut, onOpenSettings }) {

  return (
    <header className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="flex items-center justify-center rounded-xl flex-shrink-0"
          style={{ width: 34, height: 34, background: "var(--primary)", color: "var(--primary-ink)" }}
        >
          <CalendarDays size={18} />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-semibold leading-tight">Bitácora</h1>
          <p className="text-xs truncate" style={{ color: "var(--ink-soft)" }}>
            {displayName ? `Hola, ${displayName}` : "tu semana, en orden"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <div className="text-right hidden sm:block">
          <div className="font-mono text-base leading-tight" style={{ color: "var(--primary)" }}>
            {fmtClock(now)}
          </div>
          <div className="text-[11px] capitalize" style={{ color: "var(--ink-faint)" }}>
            {fmtDateLong(now)}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="btn btn-ghost !px-2"
          aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
        >
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <AccountMenu email={user?.email} name={displayName} onSignOut={onSignOut} onOpenSettings={onOpenSettings} />
      </div>
    </header>
  );
}

function AccountMenu({ email, name, onSignOut, onOpenSettings }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initial = (name || email || "?").charAt(0).toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn btn-soft !px-1.5 !py-1.5 !gap-1"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menú de cuenta"
      >
        <span
          className="flex items-center justify-center rounded-lg font-semibold text-xs"
          style={{ width: 22, height: 22, background: "var(--primary)", color: "var(--primary-ink)" }}
        >
          {initial}
        </span>
        <ChevronDown size={13} />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-in absolute right-0 mt-2 w-60 p-1.5 rounded-xl z-40"
          style={{ background: "var(--panel)", border: "1px solid var(--border)", boxShadow: "var(--shadow-md)" }}
        >
          <div className="px-2.5 py-2">
            {name && <p className="text-xs font-medium truncate">{name}</p>}
            <p className="text-[11px] truncate" style={{ color: "var(--ink-faint)" }}>
              {email}
            </p>
            <p className="text-[10px] mt-1.5 leading-relaxed" style={{ color: "var(--ink-faint)" }}>
              Este espacio es privado: solo tu cuenta ve estos cursos y tareas.
            </p>
          </div>
          <div style={{ borderTop: "1px solid var(--border)" }} className="my-1" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenSettings();
            }}
            className="w-full flex items-center gap-2 text-xs px-2.5 py-2 rounded-lg hover:bg-[var(--panel-soft)]"
          >
            <Settings size={14} />
            Ajustes y preferencias
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={onSignOut}
            className="w-full flex items-center gap-2 text-xs px-2.5 py-2 rounded-lg hover:bg-[var(--panel-soft)]"
            style={{ color: "var(--danger)" }}
          >
            <LogOut size={14} />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
