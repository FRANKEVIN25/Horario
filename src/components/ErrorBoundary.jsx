import { Component } from "react";

/**
 * Red de seguridad para errores de render.
 *
 * Sin esto, cualquier excepción en un componente desmonta el árbol entero y deja
 * la pantalla en negro, sin una sola pista de qué pasó salvo abrir la consola.
 * Aquí el error se muestra en pantalla, con su traza, y se puede copiar de un
 * clic para pegarlo donde haga falta.
 */
export default class ErrorBoundary extends Component {
  state = { error: null, info: null, copied: false };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    this.setState({ info });
    console.error("Bitácora — error de render:", error, info);
  }

  report() {
    const { error, info } = this.state;
    return [
      `Error: ${error?.message ?? error}`,
      "",
      "Stack:",
      error?.stack ?? "(sin stack)",
      "",
      "Componentes:",
      info?.componentStack ?? "(sin traza de componentes)",
    ].join("\n");
  }

  copy = async () => {
    try {
      await navigator.clipboard.writeText(this.report());
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2500);
    } catch {
      // Sin permiso de portapapeles: el texto ya está visible para copiarlo a mano.
    }
  };

  render() {
    const { error, copied } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="min-h-full w-full flex items-start justify-center p-6 overflow-auto">
        <div className="panel p-6 max-w-2xl w-full my-8">
          <h1 className="font-display text-lg font-semibold mb-1" style={{ color: "var(--danger)" }}>
            La aplicación se rompió al dibujar la pantalla
          </h1>
          <p className="text-sm leading-relaxed mb-4" style={{ color: "var(--ink-soft)" }}>
            No es culpa de tus datos: es un fallo en el código. Copia este informe y pásalo para
            arreglarlo.
          </p>

          <div className="flex gap-2 mb-4">
            <button type="button" onClick={this.copy} className="btn btn-primary">
              {copied ? "Copiado" : "Copiar informe"}
            </button>
            <button type="button" onClick={() => window.location.reload()} className="btn btn-ghost">
              Recargar
            </button>
          </div>

          <pre
            className="text-[11px] leading-relaxed p-3 rounded-lg overflow-auto scroll-area whitespace-pre-wrap break-words"
            style={{
              background: "var(--panel-soft)",
              border: "1px solid var(--border)",
              color: "var(--ink-soft)",
              maxHeight: "26rem",
            }}
          >
            {this.report()}
          </pre>
        </div>
      </div>
    );
  }
}
