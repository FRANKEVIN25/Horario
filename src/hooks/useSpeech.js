import { useCallback, useEffect, useRef, useState } from "react";

// Web Speech API: reconocimiento y síntesis de voz del propio navegador.
// Es gratis y no manda audio a ningún servicio nuestro. El reconocimiento solo
// existe en navegadores basados en Chromium (Chrome, Edge) y en Safari; Firefox
// no lo trae, así que la app tiene que seguir funcionando escribiendo.

const SpeechRecognitionCtor =
  typeof window !== "undefined" ? window.SpeechRecognition ?? window.webkitSpeechRecognition : undefined;

export const speechSupport = {
  recognition: Boolean(SpeechRecognitionCtor),
  synthesis: typeof window !== "undefined" && "speechSynthesis" in window,
};

/** Escucha al usuario y devuelve lo que dijo. */
export function useSpeechRecognition({ lang = "es-PE", onResult, onError } = {}) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const recognitionRef = useRef(null);
  const callbacks = useRef({ onResult, onError });
  callbacks.current = { onResult, onError };

  useEffect(() => {
    if (!SpeechRecognitionCtor) return;

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let finalText = "";
      let partial = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else partial += result[0].transcript;
      }
      setInterim(partial);
      if (finalText.trim()) {
        setInterim("");
        callbacks.current.onResult?.(finalText.trim());
      }
    };

    recognition.onerror = (event) => {
      setListening(false);
      setInterim("");
      // "aborted" y "no-speech" son cancelaciones normales, no fallos que avisar.
      if (event.error === "aborted" || event.error === "no-speech") return;
      const messages = {
        "not-allowed": "No diste permiso al micrófono. Habilítalo en el candado de la barra de direcciones.",
        "service-not-allowed": "El navegador bloqueó el reconocimiento de voz.",
        network: "El reconocimiento de voz necesita conexión a internet.",
        "audio-capture": "No encontramos ningún micrófono.",
      };
      callbacks.current.onError?.(messages[event.error] ?? "No pudimos escucharte. Intenta de nuevo.");
    };

    recognition.onend = () => {
      setListening(false);
      setInterim("");
    };

    recognitionRef.current = recognition;
    return () => {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.abort();
      recognitionRef.current = null;
    };
  }, [lang]);

  const start = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition || listening) return;
    try {
      recognition.start();
      setListening(true);
    } catch {
      // start() lanza si ya estaba escuchando; el estado se corrige solo en onend
    }
  }, [listening]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const toggle = useCallback(() => (listening ? stop() : start()), [listening, start, stop]);

  return { supported: speechSupport.recognition, listening, interim, start, stop, toggle };
}

/** Lee texto en voz alta con la mejor voz en español disponible. */
export function useSpeechSynthesis({ lang = "es-PE" } = {}) {
  const [speaking, setSpeaking] = useState(false);
  const voiceRef = useRef(null);

  useEffect(() => {
    if (!speechSupport.synthesis) return;

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) return;
      const prefix = lang.split("-")[0];
      voiceRef.current =
        voices.find((v) => v.lang.replace("_", "-") === lang) ??
        voices.find((v) => v.lang.startsWith(prefix)) ??
        null;
    };

    pickVoice();
    // En Chrome la lista llega vacía al principio y se puebla de forma asíncrona.
    window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", pickVoice);
  }, [lang]);

  const cancel = useCallback(() => {
    if (!speechSupport.synthesis) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text) => {
      if (!speechSupport.synthesis || !text?.trim()) return;
      window.speechSynthesis.cancel(); // no encolar sobre lo que ya se estaba diciendo

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 1.02;
      utterance.pitch = 1;
      if (voiceRef.current) utterance.voice = voiceRef.current;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);

      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [lang],
  );

  // Si el componente se desmonta a media frase, callar.
  useEffect(() => cancel, [cancel]);

  return { supported: speechSupport.synthesis, speaking, speak, cancel };
}
