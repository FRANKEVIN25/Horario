// Asistente de Bitácora — proxy hacia la API de Google Gemini.
//
// Por qué existe esta función en vez de llamar a Gemini desde el navegador:
// la app es un sitio estático en GitHub Pages, así que cualquier clave que
// viajara en el bundle sería pública. Aquí la clave vive como secreto del
// proyecto Supabase y el navegador solo habla con esta función, que además
// exige una sesión válida (Supabase verifica el JWT antes de invocarla).
//
// Desplegar:
//   npx supabase secrets set GEMINI_API_KEY=tu_clave
//   npx supabase functions deploy ai-coach

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.5-flash";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

// Topes defensivos: el cuerpo lo controla el cliente, y un cliente puede mentir.
const MAX_BODY_BYTES = 64 * 1024;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 2000;

const SYSTEM_PROMPT = `Eres el asistente de "Bitácora", una app de horarios y tareas para estudiantes.
Hablas español peruano, en segunda persona, cercano pero directo.

REGLA MÁS IMPORTANTE: los datos del horario, los huecos libres y el plan te llegan
ya calculados en el bloque CONTEXTO. Nunca inventes ni estimes horas, fechas ni
duraciones que no estén ahí. Si te preguntan algo que el contexto no cubre, dilo
claramente en vez de suponer.

Cómo responder:
- Vas a ser leído en voz alta. Frases cortas, sin markdown, sin listas con
  guiones, sin emojis, sin negritas. Escribe las horas como "de tres a cinco de
  la tarde" solo si suena natural; si no, "15:00" está bien.
- Menos de 90 palabras salvo que te pidan detalle.
- Saluda por su nombre solo la primera vez de la conversación.
- Cuando propongas cuándo trabajar algo, cita el día y la hora exactos del plan
  o de los huecos libres del contexto.
- Si hay tareas en la lista "enRiesgo", menciónalas: son las que no caben antes
  de su fecha límite.
- Si no hay huecos ni tareas, sugiere qué configurar (agregar cursos, agregar
  tareas o ampliar la jornada en Ajustes).`;

interface ClientMessage {
  role: "user" | "model";
  text: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Método no permitido." }, 405);

  if (!GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY no está configurada en los secretos del proyecto");
    return jsonResponse(
      { error: "El asistente todavía no está configurado. Falta la clave de Gemini en el servidor." },
      503,
    );
  }

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return jsonResponse({ error: "No pudimos leer la petición." }, 400);
  }
  if (raw.length > MAX_BODY_BYTES) {
    return jsonResponse({ error: "La petición es demasiado grande." }, 413);
  }

  let payload: { messages?: ClientMessage[]; context?: unknown };
  try {
    payload = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: "La petición no es JSON válido." }, 400);
  }

  const messages = Array.isArray(payload.messages) ? payload.messages.slice(-MAX_MESSAGES) : [];
  if (messages.length === 0) {
    return jsonResponse({ error: "No hay ningún mensaje que responder." }, 400);
  }

  const contents = messages
    .filter((m) => m && typeof m.text === "string" && m.text.trim().length > 0)
    .map((m) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: m.text.slice(0, MAX_MESSAGE_CHARS) }],
    }));

  if (contents.length === 0 || contents[contents.length - 1].role !== "user") {
    return jsonResponse({ error: "El último mensaje debe ser tuyo." }, 400);
  }

  // El contexto se inyecta como instrucción de sistema, no como turno del
  // usuario: así el modelo no lo confunde con algo que la persona escribió.
  const systemInstruction = {
    parts: [
      { text: SYSTEM_PROMPT },
      { text: `CONTEXTO (datos reales, calculados por la app):\n${JSON.stringify(payload.context ?? {})}` },
    ],
  };

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent` +
    `?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction,
        contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 600,
          topP: 0.95,
        },
        safetySettings: [],
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (err) {
    console.error("Fallo al contactar con Gemini:", err);
    return jsonResponse({ error: "El asistente no responde ahora mismo. Intenta de nuevo." }, 502);
  }

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    // El detalle puede contener la clave en el eco de la URL: solo va al log.
    console.error(`Gemini devolvió ${upstream.status}:`, detail.slice(0, 500));
    if (upstream.status === 429) {
      return jsonResponse({ error: "Se agotó la cuota gratuita de Gemini por ahora. Prueba en unos minutos." }, 429);
    }
    return jsonResponse({ error: "El asistente tuvo un problema al responder." }, 502);
  }

  const data = await upstream.json().catch(() => null);
  const candidate = data?.candidates?.[0];
  const text = candidate?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim();

  if (!text) {
    const reason = candidate?.finishReason ?? data?.promptFeedback?.blockReason;
    console.error("Respuesta vacía de Gemini. Motivo:", reason);
    return jsonResponse(
      { error: reason === "MAX_TOKENS" ? "La respuesta se cortó. Prueba con una pregunta más concreta." : "El asistente no pudo responder a eso." },
      502,
    );
  }

  return jsonResponse({ text });
});
