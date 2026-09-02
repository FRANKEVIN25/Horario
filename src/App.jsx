import AuthPage from "./features/auth/AuthPage.jsx";
import Workspace from "./Workspace.jsx";
import Spinner from "./components/Spinner.jsx";
import Toast from "./components/Toast.jsx";
import { useSession } from "./hooks/useSession.js";
import { useTheme } from "./hooks/useTheme.js";
import { useToast } from "./hooks/useToast.js";

export default function App() {
  const { status, user } = useSession();
  const { theme, toggle } = useTheme();
  const { toast, showError, dismiss } = useToast();

  if (status === "unconfigured") return <MissingConfig />;

  if (status === "loading") {
    return (
      <div className="min-h-full w-full flex items-center justify-center">
        <Spinner size={20} label="Comprobando tu sesión…" />
      </div>
    );
  }

  return (
    <>
      {status === "signedIn" && user ? (
        // La key reinicia todo el estado al cambiar de cuenta: sin restos del usuario anterior.
        <Workspace key={user.id} user={user} theme={theme} onToggleTheme={toggle} onError={showError} />
      ) : (
        <AuthPage />
      )}
      <Toast toast={toast} onDismiss={dismiss} />
    </>
  );
}

function MissingConfig() {
  return (
    <div className="min-h-full w-full flex items-center justify-center p-6">
      <div className="panel p-6 max-w-md">
        <h1 className="font-display text-lg font-semibold mb-2">Falta configurar Supabase</h1>
        <p className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
          Copia <code className="font-mono text-xs">.env.example</code> a{" "}
          <code className="font-mono text-xs">.env.local</code> y completa{" "}
          <code className="font-mono text-xs">VITE_SUPABASE_URL</code> y{" "}
          <code className="font-mono text-xs">VITE_SUPABASE_ANON_KEY</code> con los valores de tu proyecto
          (Supabase → Settings → API). Luego reinicia <code className="font-mono text-xs">npm run dev</code>.
        </p>
      </div>
    </div>
  );
}
