import { RotateCcw, Square, Volume2, VolumeX } from "lucide-react";

import type { SpeechRate, UseSpeechOutputResult } from "@/hooks/use-speech-output";
import type { AppStrings } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/languages";

const RATES: readonly { value: SpeechRate; label: string }[] = [
  { value: 0.75, label: "0.75x" },
  { value: 0.9, label: "0.9x" },
  { value: 1, label: "1.0x" },
  { value: 1.15, label: "1.15x" },
];

interface VoiceControlBarProps {
  speech: UseSpeechOutputResult;
  strings: AppStrings;
  language: LanguageCode;
  onPlayCurrent: () => void;
}

export function VoiceControlBar({
  speech,
  strings,
  language,
  onPlayCurrent,
}: VoiceControlBarProps) {
  const voiceMissing =
    speech.isSupported && speech.hasAnyVoiceLoaded && !speech.hasVoiceForLanguage(language);

  return (
    <section
      aria-label={strings.voiceBar.play}
      className="saathi-card p-3 sm:p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onPlayCurrent}
          disabled={!speech.isSupported}
          className="saathi-touch-btn flex-1 min-w-[120px] inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-3 text-base disabled:opacity-50"
        >
          <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{strings.voiceBar.play}</span>
        </button>

        <button
          type="button"
          onClick={speech.repeat}
          disabled={!speech.isSupported || !speech.hasReplayableSpeech}
          className="saathi-touch-btn inline-flex items-center justify-center gap-2 bg-secondary text-secondary-foreground border-2 border-border px-4 py-3 text-base disabled:opacity-50"
        >
          <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{strings.voiceBar.repeat}</span>
        </button>

        <button
          type="button"
          onClick={speech.stop}
          disabled={!speech.isSpeaking}
          className="saathi-touch-btn inline-flex items-center justify-center gap-2 bg-destructive text-destructive-foreground px-4 py-3 text-base disabled:opacity-40"
        >
          <Square className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{strings.voiceBar.stop}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border">
        <span className="text-sm font-semibold text-muted-foreground">
          {strings.voiceBar.speedLabel}:
        </span>
        <div className="flex items-center gap-1.5" role="group" aria-label={strings.voiceBar.speedLabel}>
          {RATES.map((opt) => {
            const active = speech.rate === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => speech.setRate(opt.value)}
                aria-pressed={active}
                className={`min-h-[44px] min-w-[52px] rounded-lg px-2.5 text-sm font-bold border-2 transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-foreground border-border hover:bg-muted"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {speech.isSpeaking && (
        <p className="text-sm font-bold text-primary flex items-center gap-2" role="status">
          <Volume2 className="h-4 w-4 animate-pulse shrink-0" aria-hidden="true" />
          <span>{strings.voiceBar.speakingNow}</span>
        </p>
      )}

      {!speech.isSupported && (
        <p
          role="alert"
          className="rounded-xl border-2 border-warning-border bg-warning-surface px-3 py-2 text-sm font-semibold text-warning-foreground flex items-start gap-2"
        >
          <VolumeX className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{strings.voiceBar.speechUnavailable}</span>
        </p>
      )}

      {voiceMissing && (
        <p
          role="status"
          className="rounded-xl border-2 border-warning-border bg-warning-surface px-3 py-2 text-sm font-semibold text-warning-foreground"
        >
          {strings.voiceBar.languageVoiceMissing}
        </p>
      )}

      {speech.autoplayBlocked && speech.isSupported && (
        <p className="text-sm font-semibold text-muted-foreground">{strings.voiceBar.tapToHear}</p>
      )}
    </section>
  );
}