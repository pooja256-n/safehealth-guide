import { useCallback, useEffect, useRef, useState } from "react";

import { getLanguageOption, type LanguageCode } from "@/lib/languages";

export interface SpeechQueueItem {
  text: string;
  lang: LanguageCode;
}

export type SpeechRate = 0.75 | 0.9 | 1 | 1.15;

export interface UseSpeechOutputResult {
  isSupported: boolean;
  isSpeaking: boolean;
  rate: SpeechRate;
  setRate: (rate: SpeechRate) => void;
  autoplayBlocked: boolean;
  hasVoiceForLanguage: (lang: LanguageCode) => boolean;
  hasAnyVoiceLoaded: boolean;
  speak: (text: string, lang: LanguageCode) => void;
  speakSequence: (items: SpeechQueueItem[]) => void;
  repeat: () => void;
  stop: () => void;
  hasReplayableSpeech: boolean;
}

function findBestVoice(voices: SpeechSynthesisVoice[], langCode: LanguageCode): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const locale = getLanguageOption(langCode).speechLocale.toLowerCase();
  const prefix = langCode.toLowerCase();

  const exact = voices.find((v) => v.lang.toLowerCase() === locale);
  if (exact) return exact;

  const byPrefix = voices.find((v) => v.lang.toLowerCase().startsWith(`${prefix}-`) || v.lang.toLowerCase() === prefix);
  if (byPrefix) return byPrefix;

  return null;
}

export function useSpeechOutput(): UseSpeechOutputResult {
  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [rate, setRateState] = useState<SpeechRate>(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [hasReplayableSpeech, setHasReplayableSpeech] = useState(false);

  const lastItemsRef = useRef<SpeechQueueItem[]>([]);
  const runIdRef = useRef(0);
  const rateRef = useRef<SpeechRate>(1);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSupported(false);
      return;
    }
    setIsSupported(true);

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        setVoices(list);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    runIdRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakSequence = useCallback((items: SpeechQueueItem[]) => {
    const cleaned = items.filter((item) => item.text.trim().length > 0);
    if (cleaned.length === 0) return;

    lastItemsRef.current = cleaned;
    setHasReplayableSpeech(true);
    setAutoplayBlocked(false);

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSpeaking(false);
      return;
    }

    const currentRunId = ++runIdRef.current;
    window.speechSynthesis.cancel();

    const availableVoices = window.speechSynthesis.getVoices();
    const speakAt = (index: number) => {
      if (runIdRef.current !== currentRunId) return;
      const item = cleaned[index];
      if (!item) {
        setIsSpeaking(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(item.text);
      const locale = getLanguageOption(item.lang).speechLocale;
      utterance.lang = locale;
      utterance.rate = rateRef.current;
      utterance.pitch = 1;

      const matchedVoice = findBestVoice(availableVoices, item.lang);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => {
        if (runIdRef.current === currentRunId) {
          setIsSpeaking(true);
          setAutoplayBlocked(false);
        }
      };

      utterance.onend = () => {
        if (runIdRef.current === currentRunId) {
          speakAt(index + 1);
        }
      };

      utterance.onerror = (event) => {
        if (runIdRef.current !== currentRunId) return;
        if (event.error === "not-allowed") {
          setAutoplayBlocked(true);
        }
        setIsSpeaking(false);
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    };

    speakAt(0);
  }, []);

  const speak = useCallback(
    (text: string, lang: LanguageCode) => {
      speakSequence([{ text, lang }]);
    },
    [speakSequence],
  );

  const repeat = useCallback(() => {
    if (lastItemsRef.current.length > 0) {
      speakSequence(lastItemsRef.current);
    }
  }, [speakSequence]);

  const setRate = useCallback((nextRate: SpeechRate) => {
    setRateState(nextRate);
    rateRef.current = nextRate;
  }, []);

  const hasVoiceForLanguage = useCallback(
    (lang: LanguageCode) => {
      if (!isSupported) return false;
      if (voices.length === 0) return true; // Voices still loading or platform default
      return findBestVoice(voices, lang) !== null;
    },
    [isSupported, voices],
  );

  return {
    isSupported,
    isSpeaking,
    rate,
    setRate,
    autoplayBlocked,
    hasVoiceForLanguage,
    hasAnyVoiceLoaded: voices.length > 0,
    speak,
    speakSequence,
    repeat,
    stop,
    hasReplayableSpeech,
  };
}