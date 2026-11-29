import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";

import { transcribeRecordedVoice } from "@/lib/consultation.functions";
import { getLanguageOption, type LanguageCode } from "@/lib/languages";

export type VoiceInputStatus = "idle" | "listening" | "transcribing" | "error";
export type VoiceInputErrorCode =
  | "permission-denied"
  | "not-supported"
  | "no-speech"
  | "network"
  | "unknown"
  | null;

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as Record<string, unknown>;
  const ctor = win["SpeechRecognition"] ?? win["webkitSpeechRecognition"];
  return typeof ctor === "function" ? (ctor as SpeechRecognitionCtor) : null;
}

function canUseMediaRecorder(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export interface UseVoiceInputOptions {
  language: LanguageCode;
  onTranscript: (text: string) => void;
}

export interface UseVoiceInputResult {
  status: VoiceInputStatus;
  errorCode: VoiceInputErrorCode;
  errorMessage: string | null;
  interimTranscript: string;
  browserSpeechSupported: boolean;
  anyVoiceCaptureSupported: boolean;
  startListening: () => void;
  stopListening: () => void;
  cancelListening: () => void;
  clearError: () => void;
}

export function useVoiceInput({
  language,
  onTranscript,
}: UseVoiceInputOptions): UseVoiceInputResult {
  const [status, setStatus] = useState<VoiceInputStatus>("idle");
  const [errorCode, setErrorCode] = useState<VoiceInputErrorCode>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [browserSpeechSupported, setBrowserSpeechSupported] = useState(false);
  const [anyVoiceCaptureSupported, setAnyVoiceCaptureSupported] = useState(false);

  const transcribeFn = useServerFn(transcribeRecordedVoice);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);
  const latestTranscriptRef = useRef("");
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    const hasSpeech = getSpeechRecognitionCtor() !== null;
    const hasRecorder = canUseMediaRecorder();
    setBrowserSpeechSupported(hasSpeech);
    setAnyVoiceCaptureSupported(hasSpeech || hasRecorder);
  }, []);

  const releaseStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const cancelListening = useCallback(() => {
    cancelledRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort race
      }
      recognitionRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop race
      }
    }
    recorderRef.current = null;
    chunksRef.current = [];
    releaseStream();
    setInterimTranscript("");
    setStatus("idle");
  }, [releaseStream]);

  useEffect(() => {
    return () => {
      cancelListening();
    };
  }, [cancelListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setStatus("idle");
      }
      return;
    }
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
  }, []);

  const startMediaRecorderFallback = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        releaseStream();
        recorderRef.current = null;
        if (cancelledRef.current) {
          setStatus("idle");
          return;
        }
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        chunksRef.current = [];
        if (blob.size < 256) {
          setStatus("error");
          setErrorCode("no-speech");
          setErrorMessage("No audio recorded.");
          return;
        }
        setStatus("transcribing");
        try {
          const base64Audio = await blobToBase64(blob);
          const result = await transcribeFn({
            data: { base64Audio, mimeType: blob.type || "audio/webm", language },
          });
          if (result.text) {
            setStatus("idle");
            onTranscriptRef.current(result.text);
          } else {
            setStatus("error");
            setErrorCode("no-speech");
            setErrorMessage(result.error ?? "No speech recognized.");
          }
        } catch {
          setStatus("error");
          setErrorCode("network");
          setErrorMessage("Voice transcription failed.");
        }
      };

      recorder.start();
      setStatus("listening");
    } catch (err) {
      releaseStream();
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setErrorCode("permission-denied");
        setErrorMessage("Microphone permission denied.");
      } else {
        setErrorCode("unknown");
        setErrorMessage("Could not access microphone.");
      }
      setStatus("error");
    }
  }, [language, releaseStream, transcribeFn]);

  const startListening = useCallback(() => {
    setErrorCode(null);
    setErrorMessage(null);
    setInterimTranscript("");
    latestTranscriptRef.current = "";
    cancelledRef.current = false;

    const Ctor = getSpeechRecognitionCtor();
    if (Ctor) {
      try {
        const recognition = new Ctor();
        recognition.lang = getLanguageOption(language).speechLocale;
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setStatus("listening");
        };

        recognition.onresult = (event) => {
          let combined = "";
          for (let i = 0; i < event.results.length; i += 1) {
            const item = event.results[i];
            const alt = item?.[0];
            if (alt?.transcript) {
              combined += `${alt.transcript} `;
            }
          }
          const cleaned = combined.trim();
          latestTranscriptRef.current = cleaned;
          setInterimTranscript(cleaned);
        };

        recognition.onerror = (event) => {
          recognitionRef.current = null;
          if (cancelledRef.current) {
            setStatus("idle");
            return;
          }
          if (event.error === "not-allowed" || event.error === "service-not-allowed") {
            setErrorCode("permission-denied");
            setErrorMessage("Microphone permission denied.");
          } else if (event.error === "no-speech" || event.error === "audio-capture") {
            setErrorCode("no-speech");
            setErrorMessage("No speech detected.");
          } else if (event.error === "network") {
            setErrorCode("network");
            setErrorMessage("Speech recognition network error.");
          } else {
            setErrorCode("unknown");
            setErrorMessage(`Speech recognition error: ${event.error}`);
          }
          setStatus("error");
        };

        recognition.onend = () => {
          recognitionRef.current = null;
          if (cancelledRef.current) {
            setStatus("idle");
            return;
          }
          const finalTranscript = latestTranscriptRef.current.trim();
          setInterimTranscript("");
          if (finalTranscript) {
            setStatus("idle");
            onTranscriptRef.current(finalTranscript);
          } else {
            setStatus((prev) => (prev === "error" ? prev : "idle"));
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
        return;
      } catch {
        recognitionRef.current = null;
      }
    }

    if (canUseMediaRecorder()) {
      void startMediaRecorderFallback();
      return;
    }

    setErrorCode("not-supported");
    setErrorMessage("Speech input is not supported in this browser.");
    setStatus("error");
  }, [language, startMediaRecorderFallback]);

  const clearError = useCallback(() => {
    setErrorCode(null);
    setErrorMessage(null);
    if (status === "error") {
      setStatus("idle");
    }
  }, [status]);

  return {
    status,
    errorCode,
    errorMessage,
    interimTranscript,
    browserSpeechSupported,
    anyVoiceCaptureSupported,
    startListening,
    stopListening,
    cancelListening,
    clearError,
  };
}