import { useState } from "react";
import { CalendarDays, Loader2, Mail, Sparkles } from "lucide-react";
import { supabase, authRedirectUrl, humanError } from "../../lib/supabase.js";

const MODES = {
  signin: { title: "Inicia sesión", cta: "Entrar" },
  signup: { title: "Crea tu cuenta", cta: "Crear cuenta" },
  reset: { title: "Recuperar contraseña", cta: "Enviar enlace" },
};

const MIN_PASSWORD = 8;

export default function AuthPage() {
  const [mode, setMode] = useState("signin");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function switchMode(next) {
    setMode(next);
    setError("");
    setNotice("");
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (mode !== "reset" && form.password.length < MIN_PASSWORD) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
      return;
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (err) throw err;
      } else if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            emailRedirectTo: authRedirectUrl(),
            data: { display_name: form.name.trim() || form.email.split("@")[0] },
          },
        });
        if (err) throw err;
        // Con confirmación por correo no hay sesión hasta que el usuario confirme.
        if (!data.session) {
          setMode("signin");
          setError("");
          setNotice("Cuenta creada. Revisa tu correo y confirma la dirección para entrar.");
        }
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
          redirectTo: authRedirectUrl(),
        });
        if (err) throw err;
        setNotice("Si ese correo tiene cuenta, te llegará un enlace para cambiar la contraseña.");
      }
    } catch (err) {
      setError(humanError(err, "No pudimos completar la operación."));
    } finally {
      setBusy(false);
    }
  }

  const { title, cta } = MODES[mode];

  return (
    <div className="min-h-full w-full grid lg:grid-cols-2">
      {/* Panel de marca: se oculta en móvil para no empujar el formulario */}
      <aside
        className="hidden lg:flex flex-col justify-between p-10"
        style={{ background: "var(--panel)", borderRight: "1px solid var(--border)" }}
      >
        <Wordmark />

        <div className="max-w-sm">
          <h1 className="font-display text-3xl font-semibold leading-tight">
            Tu semana, ordenada y con un asistente que la entiende.
          </h1>
          <ul className="mt-6 space-y-3 text-sm" style={{ color: "var(--ink-soft)" }}>
            {[
              "Tu horario y tus tareas en un solo lugar, sincronizados en cualquier dispositivo.",
              "Cada cuenta tiene su propio espacio privado: nadie más ve tus datos.",
              "Un asistente que analiza tus huecos libres y te dice cuándo trabajar cada cosa.",
            ].map((line) => (
              <li key={line} className="flex gap-2.5">
                <Sparkles size={15} className="mt-0.5 flex-shrink-0" style={{ color: "var(--accent)" }} />
                <span className="leading-relaxed">{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
          Datos protegidos con Row Level Security de Supabase.
        </p>
      </aside>

      <main className="flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-7">
            <Wordmark />
          </div>

          <h2 className="font-display text-2xl font-semibold">{title}</h2>
          <p className="text-sm mt-1 mb-6" style={{ color: "var(--ink-soft)" }}>
            {mode === "signin" && "Entra para ver tu horario y tus tareas."}
            {mode === "signup" && "Tu espacio empieza vacío y es solo tuyo."}
            {mode === "reset" && "Te enviamos un enlace para crear una contraseña nueva."}
          </p>

          <form onSubmit={submit} className="space-y-3.5" noValidate>
            {mode === "signup" && (
              <Field label="¿Cómo te llamas?" hint="Así te saluda el asistente">
                <input
                  type="text"
                  autoComplete="given-name"
                  placeholder="Frank"
                  value={form.name}
                  onChange={set("name")}
                  className="field"
                />
              </Field>
            )}

            <Field label="Correo">
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="tucorreo@ejemplo.com"
                value={form.email}
                onChange={set("email")}
                className="field"
              />
            </Field>

            {mode !== "reset" && (
              <Field
                label="Contraseña"
                hint={mode === "signup" ? `Mínimo ${MIN_PASSWORD} caracteres` : undefined}
                action={
                  mode === "signin" ? (
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      className="text-xs font-medium"
                      style={{ color: "var(--primary)" }}
                    >
                      ¿La olvidaste?
                    </button>
                  ) : null
                }
              >
                <input
                  type="password"
                  required
                  minLength={MIN_PASSWORD}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={form.password}
                  onChange={set("password")}
                  className="field"
                />
              </Field>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs px-3 py-2 rounded-lg"
                style={{ background: "var(--danger-soft)", color: "var(--danger)" }}
              >
                {error}
              </p>
            )}
            {notice && (
              <p
                role="status"
                className="text-xs px-3 py-2 rounded-lg flex gap-2"
                style={{ background: "var(--ok-soft)", color: "var(--ok)" }}
              >
                <Mail size={14} className="flex-shrink-0 mt-px" />
                <span>{notice}</span>
              </p>
            )}

            <button type="submit" disabled={busy} className="btn btn-primary w-full !py-2.5">
              {busy && <Loader2 size={15} className="animate-spin" />}
              {busy ? "Un momento…" : cta}
            </button>
          </form>

          <div className="mt-5 text-center text-xs" style={{ color: "var(--ink-soft)" }}>
            {mode === "signin" && (
              <>
                ¿No tienes cuenta?{" "}
                <button onClick={() => switchMode("signup")} className="font-medium" style={{ color: "var(--primary)" }}>
                  Regístrate
                </button>
              </>
            )}
            {mode === "signup" && (
              <>
                ¿Ya tienes cuenta?{" "}
                <button onClick={() => switchMode("signin")} className="font-medium" style={{ color: "var(--primary)" }}>
                  Inicia sesión
                </button>
              </>
            )}
            {mode === "reset" && (
              <button onClick={() => switchMode("signin")} className="font-medium" style={{ color: "var(--primary)" }}>
                Volver a iniciar sesión
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Wordmark() {
  return (
    <div className="flex items-center gap-2">
      <div
        className="flex items-center justify-center rounded-xl"
        style={{ width: 32, height: 32, background: "var(--primary)", color: "var(--primary-ink)" }}
      >
        <CalendarDays size={17} />
      </div>
      <span className="font-display text-lg font-semibold">Bitácora</span>
    </div>
  );
}

function Field({ label, hint, action, children }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className="text-xs font-medium" style={{ color: "var(--ink-soft)" }}>
          {label}
        </span>
        {action}
        {!action && hint && (
          <span className="text-[11px]" style={{ color: "var(--ink-faint)" }}>
            {hint}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}
