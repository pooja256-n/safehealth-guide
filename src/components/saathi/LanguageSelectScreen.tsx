import { Mic, MicOff, Square, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";

import { useVoiceInput } from "@/hooks/use-voice-input";
import type { AppStrings } from "@/lib/i18n";
import { LANGUAGES, parseSpokenLanguage, type LanguageCode } from "@/lib/languages";

interface LanguageSelectScreenProps {
  strings: AppStrings;
  currentLanguage: LanguageCode;
  hasMicConsent: boolean;
  onRequestMicConsent: (onGranted: () => void) => void;
  onSelectLanguage: (code: LanguageCode) => void;
  onReadAllLanguages: () => void;
  onStopSpeech: () => void;
}

export function LanguageSelectScreen({
  strings,
  currentLanguage,
  hasMicConsent,
  onRequestMicConsent,
  onSelectLanguage,
  onReadAllLanguages,
  onStopSpeech,
}: LanguageSelectScreenProps) {
  const [lastHeard, setLastHeard] = useState<string | null>(null);
  const [unmatched, setUnmatched] = useState(false);

  const voice = useVoiceInput({
    language: currentLanguage,
    onTranscript: (text) => {
      setLastHeard(text);
      const matched = parseSpokenLanguage(text);
      if (matched) {
        setUnmatched(false);
        onSelectLanguage(matched);
      } else {
        setUnmatched(true);
      }
    },
  });

  useEffect(() => {
    return () => {
      voice.cancelListening();
    };
  }, [voice.cancelListening]);

  const handleListenClick = () => {
    onStopSpeech();
    setUnmatched(false);
    if (voice.status === "listening") {
      voice.stopListening();
      return;
    }
    if (!hasMicConsent) {
      onRequestMicConsent(() => {
        voice.startListening();
      });
      return;
    }
    voice.startListening();
  };

  const micStatusMessage =
    voice.status === "listening"
      ? strings.languageSelect.listeningStatus
      : voice.status === "transcribing"
        ? strings.consultation.transcribingAudio
        : voice.errorCode === "permission-denied"
          ? strings.languageSelect.micDeniedStatus
          : voice.errorCode === "not-supported" || !voice.anyVoiceCaptureSupported
            ? strings.languageSelect.micUnavailableStatus
            : strings.languageSelect.micReadyStatus;

  return (
    <section className="space-y-5">
      <div className="saathi-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
            {strings.languageSelect.title}
          </h1>
          <button
            type="button"
            onClick={onReadAllLanguages}
            className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border-2 border-primary bg-secondary px-4 py-2 text-base font-bold text-secondary-foreground"
          >
            <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{strings.languageSelect.readAllButton}</span>
          </button>
        </div>

        <p className="text-lg text-muted-foreground">{strings.languageSelect.instruction}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => {
                voice.cancelListening();
                onSelectLanguage(lang.code);
              }}
              className={`saathi-touch-btn ${lang.colorClass} flex items-center gap-4 px-5 py-5 text-left shadow-md`}
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-background/20 text-3xl font-extrabold">
                {lang.number}
              </span>
              <span className="min-w-0">
                <span className="block text-2xl sm:text-3xl font-extrabold leading-tight">
                  {lang.nativeName}
                </span>
                <span className="block text-base font-semibold opacity-90">
                  {lang.englishName}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="saathi-card p-5 space-y-4">
        <button
          type="button"
          onClick={handleListenClick}
          disabled={!voice.anyVoiceCaptureSupported || voice.status === "transcribing"}
          className={`saathi-touch-btn w-full inline-flex items-center justify-center gap-3 px-5 py-4 text-xl shadow-sm disabled:opacity-50 ${
            voice.status === "listening"
              ? "bg-listening text-destructive-foreground saathi-listening-pulse"
              : "bg-primary text-primary-foreground"
          }`}
        >
          {voice.status === "listening" ? (
            <>
              <Square className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span>{strings.languageSelect.stopListeningButton}</span>
            </>
          ) : (
            <>
              <Mic className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span>{strings.languageSelect.listenButton}</span>
            </>
          )}
        </button>

        <div
          role="status"
          className={`rounded-xl border-2 px-4 py-3 text-base font-semibold flex items-start gap-3 ${
            voice.status === "listening"
              ? "border-listening bg-listening-surface text-foreground"
              : "border-border bg-muted text-foreground"
          }`}
        >
          {voice.status === "listening" ? (
            <Mic className="h-5 w-5 shrink-0 mt-0.5 text-listening" aria-hidden="true" />
          ) : (
            <MicOff className="h-5 w-5 shrink-0 mt-0.5 text-muted-foreground" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <p>{micStatusMessage}</p>
            {voice.interimTranscript && (
              <p className="text-primary font-bold">
                {strings.languageSelect.heardPrefix} “{voice.interimTranscript}”
              </p>
            )}
          </div>
        </div>

        {unmatched && lastHeard && (
          <div
            role="alert"
            className="rounded-xl border-2 border-warning-border bg-warning-surface px-4 py-3 text-base font-semibold text-warning-foreground"
          >
            <p>
              {strings.languageSelect.heardPrefix} “{lastHeard}”
            </p>
            <p className="mt-1">{strings.languageSelect.notUnderstood}</p>
          </div>
        )}
      </div>
    </section>
  );
}