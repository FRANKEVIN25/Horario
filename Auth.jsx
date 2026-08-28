import { useState } from "react";
import { supabase } from "./supabaseClient.js";

const UI = { panel: "#FFFFFF", ink: "#1C2333", inkSoft: "#6B7280", border: "#E4E6EE", primary: "#3B4278" };

export default function Auth() {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        setInfo("Cuenta creada. Revisa tu correo para confirmarla antes de iniciar sesión.");
      }
    } catch (err) {
      setError(traducirError(err.message));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ background: "#F5F6FA", minHeight: "100vh" }} className="w-full flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: UI.panel, border: `1px solid ${UI.border}` }}>
        <h1 className="font-display text-2xl font-semibold" style={{ color: UI.ink }}>Bitácora</h1>
        <p className="text-sm mb-5" style={{ color: UI.inkSoft }}>
          {mode === "signin" ? "Inicia sesión para ver tu horario y tareas." : "Crea una cuenta para empezar a organizarte."}
        </p>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="text-xs font-medium" style={{ color: UI.inkSoft }}>Correo</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-lg mt-1 outline-none"
              style={{ border: `1px solid ${UI.border}` }}
            />
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: UI.inkSoft }}>Contraseña</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-lg mt-1 outline-none"
              style={{ border: `1px solid ${UI.border}` }}
            />
          </div>

          {error && <p className="text-xs" style={{ color: "#B3261E" }}>{error}</p>}
          {info && <p className="text-xs" style={{ color: "#157347" }}>{info}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full text-sm font-medium py-2 rounded-lg disabled:opacity-60"
            style={{ background: UI.primary, color: "#fff" }}
          >
            {loading ? "Un momento…" : mode === "signin" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        </form>

        <button
          onClick={() => {
            setMode((m) => (m === "signin" ? "signup" : "signin"));
            setError("");
            setInfo("");
          }}
          className="w-full text-xs mt-4 text-center"
          style={{ color: UI.primary }}
        >
          {mode === "signin" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Inicia sesión"}
        </button>
      </div>
    </div>
  );
}

function traducirError(msg) {
  if (!msg) return "Ocurrió un error. Intenta de nuevo.";
  if (msg.includes("Invalid login credentials")) return "Correo o contraseña incorrectos.";
  if (msg.includes("User already registered")) return "Ya existe una cuenta con ese correo.";
  if (msg.includes("Password should be at least")) return "La contraseña debe tener al menos 6 caracteres.";
  if (msg.includes("Email not confirmed")) return "Confirma tu correo antes de iniciar sesión.";
  return msg;
}
