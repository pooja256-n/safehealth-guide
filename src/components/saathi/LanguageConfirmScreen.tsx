import { Mic, Square } from "lucide-react";
import { useEffect, useState } from "react";

import { YesNoButtons } from "./YesNoButtons";
import { useVoiceInput } from "@/hooks/use-voice-input";
import type { AppStrings } from "@/lib/i18n";
import { getLanguageOption, parseSpokenYesNo, type LanguageCode } from "@/lib/languages";

interface LanguageConfirmScreenProps {
  language: LanguageCode;
  strings: AppStrings;
  hasMicConsent: boolean;
  onRequestMicConsent: (onGranted: () => void) => void;
  onConfirmYes: () => void;
  onConfirmNo: () => void;
  onStopSpeech: () => void;
}

export function LanguageConfirmScreen({
  language,
  strings,
  hasMicConsent,
  onRequestMicConsent,
  onConfirmYes,
  onConfirmNo,
  onStopSpeech,
}: LanguageConfirmScreenProps) {
  const option = getLanguageOption(language);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const voice = useVoiceInput({
    language,
    onTranscript: (text) => {
      const decision = parseSpokenYesNo(text);
      if (decision === "yes") {
        setVoiceNote(null);
        onConfirmYes();
      } else if (decision === "no") {
        setVoiceNote(null);
        onConfirmNo();
      } else {
        setVoiceNote(`${strings.languageSelect.heardPrefix} "${text}" — ${strings.languageConfirm.yesHint} / ${strings.languageConfirm.noHint}`);
      }
    },
  });

  useEffect(() => {
    return () => {
      voice.cancelListening();
    };
  }, [voice.cancelListening]);

  const handleVoiceAnswer = () => {
    onStopSpeech();
    setVoiceNote(null);
    if (voice.status === "listening") {
      voice.stopListening();
      return;
    }
    if (!hasMicConsent) {
      onRequestMicConsent(() => voice.startListening());
      return;
    }
    voice.startListening();
  };

  return (
    <section className="saathi-card p-6 sm:p-8 space-y-6 text-center">
      <div
        className={`mx-auto inline-flex items-center gap-3 rounded-2xl px-6 py-3 text-2xl sm:text-3xl font-extrabold shadow-sm ${option.colorClass}`}
      >
        <span>{option.number}.</span>
        <span>{option.nativeName}</span>
        {option.nativeName !== option.englishName && (
          <span className="text-xl opacity-90">({option.englishName})</span>
        )}
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground">
        {strings.languageConfirm.question}
      </h1>

      <YesNoButtons
        yesLabel={strings.languageConfirm.yesLabel}
        noLabel={strings.languageConfirm.noLabel}
        yesHint={strings.languageConfirm.yesHint}
        noHint={strings.languageConfirm.noHint}
        onYes={() => {
          voice.cancelListening();
          onConfirmYes();
        }}
        onNo={() => {
          voice.cancelListening();
          onConfirmNo();
        }}
      />

      {voice.anyVoiceCaptureSupported && (
        <div className="pt-2 space-y-3">
          <button
            type="button"
            onClick={handleVoiceAnswer}
            disabled={voice.status === "transcribing"}
            className={`saathi-touch-btn w-full inline-flex items-center justify-center gap-3 border-2 px-5 py-4 text-lg ${
              voice.status === "listening"
                ? "border-listening bg-listening text-destructive-foreground saathi-listening-pulse"
                : "border-primary bg-secondary text-secondary-foreground"
            }`}
          >
            {voice.status === "listening" ? (
              <>
                <Square className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{strings.languageSelect.stopListeningButton}</span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{strings.languageConfirm.speakAnswerButton}</span>
              </>
            )}
          </button>

          {voiceNote && (
            <p className="rounded-xl bg-warning-surface border border-warning-border px-4 py-2 text-base font-semibold text-warning-foreground">
              {voiceNote}
            </p>
          )}
        </div>
      )}
    </section>
  );
}