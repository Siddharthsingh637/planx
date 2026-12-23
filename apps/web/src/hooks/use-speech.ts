"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionResultItem {
  readonly transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly [index: number]: SpeechRecognitionResultItem | undefined;
}

interface SpeechRecognitionEventLike {
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

export interface UseSpeechOptions {
  onFinalTranscript: (transcript: string) => void;
  rate?: number;
  voiceName?: string | null;
}

export interface UseSpeechResult {
  sttSupported: boolean;
  ttsSupported: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  interimTranscript: string;
  errorMessage: string | null;
  availableVoices: string[];
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string, enabled?: boolean) => void;
  stopSpeaking: () => void;
  clearError: () => void;
}

export function useSpeech({
  onFinalTranscript,
  rate = 1,
  voiceName = null,
}: UseSpeechOptions): UseSpeechResult {
  const [sttSupported, setSttSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<string[]>([]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  useEffect(() => {
    const win = window as WindowWithSpeech;
    const hasStt = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
    const hasTts = "speechSynthesis" in window;
    setSttSupported(hasStt);
    setTtsSupported(hasTts);

    if (hasTts) {
      const loadVoices = () => {
        const names = window.speechSynthesis
          .getVoices()
          .map((v) => v.name)
          .filter(Boolean);
        setAvailableVoices(Array.from(new Set(names)));
      };
      loadVoices();
      window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const startListening = useCallback(() => {
    setErrorMessage(null);
    const win = window as WindowWithSpeech;
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!Ctor) {
      setErrorMessage(
        "Voice input is not supported in this browser. Type your message below instead.",
      );
      return;
    }

    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }

      const recognition = new Ctor();
      recognition.lang = "en-IN";
      recognition.interimResults = true;
      recognition.continuous = false;

      let latestFinal = "";

      recognition.onresult = (event) => {
        let interim = "";
        let finalChunk = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result?.[0]?.transcript ?? "";
          if (result?.isFinal) {
            finalChunk += `${text} `;
          } else {
            interim += text;
          }
        }
        setInterimTranscript(interim.trim());
        if (finalChunk.trim()) {
          latestFinal = finalChunk.trim();
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        setInterimTranscript("");
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setErrorMessage(
            "Microphone permission was denied. Enable mic access in your browser or use text input.",
          );
        } else if (event.error === "no-speech") {
          setErrorMessage("No speech detected. Tap the mic to try again or type below.");
        } else {
          setErrorMessage(
            "Speech recognition stopped unexpectedly. Use text input or tap the mic again.",
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript("");
        if (latestFinal) {
          const captured = latestFinal;
          latestFinal = "";
          onFinalRef.current(captured);
        }
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setErrorMessage("Could not start microphone input. Use text input instead.");
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string, enabled = true) => {
      if (!enabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "en-IN";
        utterance.rate = Math.max(0.7, Math.min(1.5, rate));
        if (voiceName) {
          const match = window.speechSynthesis
            .getVoices()
            .find((v) => v.name === voiceName);
          if (match) utterance.voice = match;
        }
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [rate, voiceName],
  );

  return {
    sttSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    interimTranscript,
    errorMessage,
    availableVoices,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    clearError: () => setErrorMessage(null),
  };
}
