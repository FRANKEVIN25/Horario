import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, Send, Sparkles, Square, Volume2, VolumeX } from "lucide-react";
import { askAssistant, buildContext } from "../../api/assistant.js";
import { useSpeechRecognition, useSpeechSynthesis } from "../../hooks/useSpeech.js";

const SUGGESTIONS = [
  "¿Qué horarios libres tengo esta semana?",
  "¿Cuándo trabajo mis tareas pendientes?",
  "¿Qué es lo más urgente ahora?",
  "¿Tengo algo que no me va a dar tiempo?",
];

/**
 * Asistente por voz y texto.
 *
 * El modelo no calcula nada: recibe los huecos y el plan ya resueltos por
 * lib/planner.js y solo los pone en palabras. Por eso las horas que dice existen
 * de verdad en el horario del usuario.
 */
export default function AssistantPanel({ profile, courses, tasks, slots, plan, onError }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(true);
  const scrollRef = useRef(null);

  const synthesis = useSpeechSynthesis({ lang: "es-PE" });

  const send = useCallback(
    async (text) => {
      const clean = text.trim();
      if (!clean || busy) return;

      const history = [...messages, { role: "user", text: clean }];
      setMessages(history);
      setDraft("");
      setBusy(true);
      synthesis.cancel();

      try {
        const context = buildContext({ profile, courses, tasks, slots, plan, now: new Date() });
        // Los avisos de error viven en el historial visible, pero no son turnos de
        // la conversación: enviarlos haría que el modelo los leyera como tuyos.
        const turns = history.filter((m) => m.role === "user" || m.role === "model");
        const reply = await askAssistant(turns, context);
        setMessages((prev) => [...prev, { role: "model", text: reply }]);
        if (voiceReplies) synthesis.speak(reply);
      } catch (err) {
        // El turno del usuario se queda en pantalla para que no tenga que reescribirlo.
        setMessages((prev) => [...prev, { role: "error", text: err.message }]);
        onError?.(err.message);
      } finally {
        setBusy(false);
      }
    },
    [messages, busy, profile, courses, tasks, slots, plan, voiceReplies, synthesis, onError],
  );

  const recognition = useSpeechRecognition({
    lang: "es-PE",
    onResult: send,
    onError: (message) => onError?.(message),
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const greeting = profile.displayName ? `Hola ${profile.displayName}` : "Hola";

  return (
    <section className="panel p-4 flex flex-col" style={{ maxHeight: "min(70vh, 640px)" }}>
      <header className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold flex items-center gap-1.5">
            <Sparkles size={14} style={{ color: "var(--accent)" }} />
            Asistente
          </h2>
          <p className="text-[11px] mt-0.5" style={{ color: "var(--ink-soft)" }}>
            Conoce tu horario y tus plazos
          </p>
        </div>

        <div className="flex gap-1 flex-shrink-0">
          {synthesis.supported && (
            <button
              type="button"
              onClick={() => {
                if (synthesis.speaking) synthesis.cancel();
                setVoiceReplies((v) => !v);
              }}
              className="btn btn-ghost !px-2 !py-1.5"
              aria-pressed={voiceReplies}
              title={voiceReplies ? "Silenciar respuestas" : "Leer respuestas en voz alta"}
              aria-label={voiceReplies ? "Silenciar respuestas" : "Leer respuestas en voz alta"}
            >
              {voiceReplies ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>
          )}
          {synthesis.speaking && (
            <button
              type="button"
              onClick={synthesis.cancel}
              className="btn btn-ghost !px-2 !py-1.5"
              title="Parar de hablar"
              aria-label="Parar de hablar"
            >
              <Square size={14} />
            </button>
          )}
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 scroll-area space-y-2.5 min-h-[8rem] pr-1">
        {messages.length === 0 ? (
          <div className="py-2">
            <p className="text-xs leading-relaxed mb-3" style={{ color: "var(--ink-soft)" }}>
              {greeting}. Pregúntame por tus huecos libres, tus plazos o cuándo conviene trabajar cada tarea.
            </p>
            <div className="flex flex-col gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="text-left text-[11px] px-2.5 py-2 rounded-lg transition-colors"
                  style={{ background: "var(--panel-soft)", border: "1px solid var(--border)", color: "var(--ink-soft)" }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => <Bubble key={i} message={m} />)
        )}

        {recognition.interim && (
          <Bubble message={{ role: "user", text: recognition.interim }} pending />
        )}

        {busy && (
          <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--ink-faint)" }}>
            <Loader2 size={13} className="animate-spin" />
            Pensando…
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="flex gap-1.5 pt-3 mt-3"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        {recognition.supported && (
          <button
            type="button"
            onClick={recognition.toggle}
            disabled={busy}
            className={`btn !px-2.5 ${recognition.listening ? "btn-danger" : "btn-soft"}`}
            aria-pressed={recognition.listening}
            title={recognition.listening ? "Dejar de escuchar" : "Hablar"}
            aria-label={recognition.listening ? "Dejar de escuchar" : "Hablar"}
          >
            {recognition.listening ? <MicOff size={15} className="animate-pulse" /> : <Mic size={15} />}
          </button>
        )}

        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={recognition.listening ? "Te escucho…" : "Escribe o pulsa el micrófono"}
          className="field field-sm flex-1 min-w-0"
          disabled={busy}
          aria-label="Mensaje para el asistente"
        />

        <button type="submit" className="btn btn-primary !px-2.5" disabled={busy || !draft.trim()} aria-label="Enviar">
          <Send size={15} />
        </button>
      </form>

      {!recognition.supported && (
        <p className="text-[10px] mt-2" style={{ color: "var(--ink-faint)" }}>
          Tu navegador no reconoce voz. En Chrome o Edge podrás hablarle; aquí puedes escribirle igual.
        </p>
      )}
    </section>
  );
}

function Bubble({ message, pending }) {
  const isUser = message.role === "user";
  const isError = message.role === "error";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <p
        className="text-xs leading-relaxed rounded-xl px-3 py-2 max-w-[85%] whitespace-pre-wrap break-words"
        style={{
          background: isError ? "var(--danger-soft)" : isUser ? "var(--primary-soft)" : "var(--panel-soft)",
          color: isError ? "var(--danger)" : isUser ? "var(--primary-soft-ink)" : "var(--ink)",
          border: isUser ? "none" : "1px solid var(--border)",
          opacity: pending ? 0.6 : 1,
        }}
      >
        {message.text}
      </p>
    </div>
  );
}
