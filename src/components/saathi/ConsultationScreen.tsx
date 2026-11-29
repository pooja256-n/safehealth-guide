import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Keyboard,
  Loader2,
  Mic,
  RotateCcw,
  ShieldAlert,
  Square,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";

import { YesNoButtons } from "./YesNoButtons";
import { useVoiceInput } from "@/hooks/use-voice-input";
import { submitHealthConsultationTurn } from "@/lib/consultation.functions";
import type { ConsultationStepResult, ConsultationTurn, HealthGuidancePayload } from "@/lib/consultation.server";
import { detectEmergencySymptoms } from "@/lib/emergency-detection";
import type { AppStrings } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/languages";

interface ConsultationScreenProps {
  language: LanguageCode;
  strings: AppStrings;
  hasMicConsent: boolean;
  onRequestMicConsent: (onGranted: () => void) => void;
  onSpeak: (text: string, lang: LanguageCode) => void;
  onStopSpeech: () => void;
  onEmergencyDetected: (reason: string) => void;
  onRegisterPlayText: (text: string) => void;
}

export function ConsultationScreen({
  language,
  strings,
  hasMicConsent,
  onRequestMicConsent,
  onSpeak,
  onStopSpeech,
  onEmergencyDetected,
  onRegisterPlayText,
}: ConsultationScreenProps) {
  const consultFn = useServerFn(submitHealthConsultationTurn);

  const [history, setHistory] = useState<ConsultationTurn[]>([
    { role: "assistant", text: strings.consultation.initialQuestion },
  ]);
  const [currentQuestion, setCurrentQuestion] = useState<string>(
    strings.consultation.initialQuestion,
  );
  const [pendingTranscript, setPendingTranscript] = useState<string | null>(null);
  const [showTyping, setShowTyping] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [guidance, setGuidance] = useState<HealthGuidancePayload | null>(null);
  const [uncertainResult, setUncertainResult] = useState<{
    message: string;
    isFallback: boolean;
  } | null>(null);

  const voice = useVoiceInput({
    language,
    onTranscript: (text) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      // Immediate emergency safety check even before read-back confirmation so urgent care is never delayed
      const emergency = detectEmergencySymptoms(cleaned);
      if (emergency.isEmergency) {
        onEmergencyDetected(emergency.matchedPhrases.slice(0, 2).join(", "));
        return;
      }
      setPendingTranscript(cleaned);
      const readBack = `${strings.consultation.heardTitle} ${cleaned}. ${strings.consultation.confirmSpokenSuffix}`;
      onRegisterPlayText(readBack);
      onSpeak(readBack, language);
    },
  });

  useEffect(() => {
    onRegisterPlayText(strings.consultation.initialQuestion);
    onSpeak(strings.consultation.initialQuestion, language);
    return () => {
      voice.cancelListening();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const handleStartSpeak = () => {
    onStopSpeech();
    voice.clearError();
    if (!hasMicConsent) {
      onRequestMicConsent(() => voice.startListening());
      return;
    }
    voice.startListening();
  };

  const handleConfirmTranscript = async () => {
    if (!pendingTranscript) return;
    onStopSpeech();

    const userMessage = pendingTranscript.trim();
    const emergency = detectEmergencySymptoms(userMessage);
    if (emergency.isEmergency) {
      onEmergencyDetected(emergency.matchedPhrases.slice(0, 2).join(", "));
      return;
    }

    const nextHistory: ConsultationTurn[] = [...history, { role: "user", text: userMessage }];
    setHistory(nextHistory);
    setPendingTranscript(null);
    setIsChecking(true);

    try {
      const result: ConsultationStepResult = await consultFn({
        data: { language, history: nextHistory },
      });

      if (result.status === "emergency") {
        onEmergencyDetected(result.emergencyReason ?? userMessage);
        return;
      }

      if (result.status === "followup") {
        const nextQuestion = result.followUpQuestion ?? result.spokenMessage;
        setHistory((prev) => [...prev, { role: "assistant", text: nextQuestion }]);
        setCurrentQuestion(nextQuestion);
        onRegisterPlayText(nextQuestion);
        onSpeak(nextQuestion, language);
        return;
      }

      if (result.status === "guidance" && result.guidance) {
        setGuidance(result.guidance);
        setHistory((prev) => [...prev, { role: "assistant", text: result.spokenMessage }]);
        const fullSpoken = [
          result.spokenMessage,
          result.guidance.summary,
          ...result.guidance.safeSelfCare,
          ...result.guidance.whenToSeeDoctor,
          strings.disclaimerShort,
        ].join(". ");
        onRegisterPlayText(fullSpoken);
        onSpeak(fullSpoken, language);
        return;
      }

      // Uncertain or fallback
      setUncertainResult({
        message: result.spokenMessage || strings.uncertainMessage,
        isFallback: result.isFallback,
      });
      onRegisterPlayText(result.spokenMessage || strings.uncertainMessage);
      onSpeak(result.spokenMessage || strings.uncertainMessage, language);
    } catch {
      setUncertainResult({
        message: strings.uncertainMessage,
        isFallback: true,
      });
      onRegisterPlayText(strings.uncertainMessage);
      onSpeak(strings.uncertainMessage, language);
    } finally {
      setIsChecking(false);
    }
  };

  const handleRejectTranscript = () => {
    setPendingTranscript(null);
    onRegisterPlayText(strings.consultation.repeatPrompt);
    onSpeak(strings.consultation.repeatPrompt, language);
  };

  const handleTypedSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = typedInput.trim();
    if (!cleaned) return;
    setTypedInput("");

    const emergency = detectEmergencySymptoms(cleaned);
    if (emergency.isEmergency) {
      onEmergencyDetected(emergency.matchedPhrases.slice(0, 2).join(", "));
      return;
    }

    setPendingTranscript(cleaned);
    const readBack = `${strings.consultation.heardTitle} ${cleaned}. ${strings.consultation.confirmSpokenSuffix}`;
    onRegisterPlayText(readBack);
    onSpeak(readBack, language);
  };

  const handleRestart = () => {
    voice.cancelListening();
    onStopSpeech();
    setHistory([{ role: "assistant", text: strings.consultation.initialQuestion }]);
    setCurrentQuestion(strings.consultation.initialQuestion);
    setPendingTranscript(null);
    setGuidance(null);
    setUncertainResult(null);
    setTypedInput("");
    onRegisterPlayText(strings.consultation.initialQuestion);
    onSpeak(strings.consultation.initialQuestion, language);
  };

  const questionNumber = history.filter((turn) => turn.role === "assistant").length;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
          {strings.consultation.title}
        </h1>
        <span className="rounded-full bg-secondary px-3.5 py-1 text-sm font-bold text-secondary-foreground">
          {strings.consultation.stepLabel} {questionNumber}
        </span>
      </div>

      {/* Final Safe Health Guidance View */}
      {guidance && (
        <div className="saathi-card p-6 space-y-5">
          <div className="flex items-center gap-3 text-primary">
            <Stethoscope className="h-8 w-8 shrink-0" aria-hidden="true" />
            <h2 className="text-2xl font-extrabold text-foreground">
              {strings.consultation.guidanceTitle}
            </h2>
          </div>

          <p className="text-xl font-semibold text-foreground leading-relaxed">
            {guidance.summary}
          </p>

          {guidance.possibleCauses.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-lg font-extrabold text-primary">
                {strings.consultation.possibleCausesHeading}
              </h3>
              <ul className="space-y-1.5 text-lg text-foreground">
                {guidance.possibleCauses.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {guidance.safeSelfCare.length > 0 && (
            <div className="rounded-2xl bg-secondary p-4 space-y-2">
              <h3 className="text-lg font-extrabold text-secondary-foreground">
                {strings.consultation.safeSelfCareHeading}
              </h3>
              <ul className="space-y-1.5 text-lg text-foreground">
                {guidance.safeSelfCare.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {guidance.whenToSeeDoctor.length > 0 && (
            <div className="rounded-2xl border-2 border-warning-border bg-warning-surface p-4 space-y-2 text-warning-foreground">
              <h3 className="text-lg font-extrabold">
                {strings.consultation.whenToSeeDoctorHeading}
              </h3>
              <ul className="space-y-1.5 text-base font-semibold">
                {guidance.whenToSeeDoctor.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {guidance.warningSigns.length > 0 && (
            <div className="rounded-2xl border-2 border-emergency bg-emergency-surface p-4 space-y-2">
              <h3 className="text-lg font-extrabold text-emergency flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{strings.consultation.warningSignsHeading}</span>
              </h3>
              <ul className="space-y-1.5 text-base font-semibold text-foreground">
                {guidance.warningSigns.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border-2 border-border bg-muted p-4 text-base font-semibold text-foreground">
            <p className="font-extrabold mb-1">{strings.consultation.sourcesNoteHeading}</p>
            <p>{guidance.disclaimer || strings.disclaimerFull}</p>
          </div>

          <button
            type="button"
            onClick={handleRestart}
            className="saathi-touch-btn w-full inline-flex items-center justify-center gap-3 bg-primary text-primary-foreground px-5 py-4 text-xl"
          >
            <RotateCcw className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>{strings.consultation.startNewButton}</span>
          </button>
        </div>
      )}

      {/* Honest Uncertain / Fallback View */}
      {uncertainResult && !guidance && (
        <div className="saathi-card p-6 space-y-5">
          {uncertainResult.isFallback && (
            <p
              role="alert"
              className="rounded-xl border-2 border-warning-border bg-warning-surface px-4 py-3 text-base font-bold text-warning-foreground"
            >
              {strings.consultation.fallbackBanner}
            </p>
          )}

          <div className="flex items-start gap-3">
            <ShieldAlert className="h-8 w-8 shrink-0 text-primary mt-0.5" aria-hidden="true" />
            <p className="text-2xl font-extrabold text-foreground leading-snug">
              {uncertainResult.message}
            </p>
          </div>

          <p className="text-base font-medium text-muted-foreground">{strings.disclaimerFull}</p>

          <button
            type="button"
            onClick={handleRestart}
            className="saathi-touch-btn w-full inline-flex items-center justify-center gap-3 bg-primary text-primary-foreground px-5 py-4 text-xl"
          >
            <RotateCcw className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>{strings.consultation.startNewButton}</span>
          </button>
        </div>
      )}

      {/* Active Consultation Turn */}
      {!guidance && !uncertainResult && (
        <>
          <div className="saathi-card p-6 space-y-3">
            <p className="text-2xl sm:text-3xl font-extrabold text-foreground leading-snug">
              {currentQuestion}
            </p>
            <p className="text-sm font-semibold text-muted-foreground">
              {strings.consultation.privacyInline}
            </p>
          </div>

          {isChecking && (
            <div
              role="status"
              className="saathi-card p-6 flex items-center justify-center gap-3 text-xl font-bold text-primary"
            >
              <Loader2 className="h-7 w-7 animate-spin shrink-0" aria-hidden="true" />
              <span>{strings.consultation.checkingSafely}</span>
            </div>
          )}

          {/* Read-Back Confirmation Step with GREEN YES / RED NO */}
          {!isChecking && pendingTranscript && (
            <div className="saathi-card p-6 space-y-5 border-primary">
              <div className="space-y-2">
                <p className="text-base font-bold text-muted-foreground">
                  {strings.consultation.heardTitle}
                </p>
                <p className="rounded-2xl bg-secondary p-4 text-2xl font-extrabold text-foreground">
                  “{pendingTranscript}”
                </p>
                <p className="text-xl font-bold text-foreground pt-1">
                  {strings.consultation.confirmQuestion}
                </p>
              </div>

              <YesNoButtons
                yesLabel={strings.consultation.yesCorrect}
                noLabel={strings.consultation.noRepeat}
                onYes={() => void handleConfirmTranscript()}
                onNo={handleRejectTranscript}
              />
            </div>
          )}

          {/* Manual Voice Recording Controls */}
          {!isChecking && !pendingTranscript && (
            <div className="saathi-card p-5 space-y-4">
              {voice.status === "listening" ? (
                <div className="space-y-4">
                  <div
                    role="status"
                    className="rounded-2xl border-2 border-listening bg-listening-surface p-4 space-y-2"
                  >
                    <p className="text-lg font-extrabold text-listening flex items-center gap-2">
                      <Mic className="h-6 w-6 animate-pulse shrink-0" aria-hidden="true" />
                      <span>{strings.consultation.listeningNow}</span>
                    </p>
                    {voice.interimTranscript && (
                      <p className="text-xl font-bold text-foreground">
                        “{voice.interimTranscript}”
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={voice.stopListening}
                      className="saathi-touch-btn inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-4 text-xl"
                    >
                      <Square className="h-6 w-6 shrink-0" aria-hidden="true" />
                      <span>{strings.consultation.stopSpeakingInput}</span>
                    </button>

                    <button
                      type="button"
                      onClick={voice.cancelListening}
                      className="saathi-touch-btn inline-flex items-center justify-center gap-2 border-2 border-destructive bg-background text-destructive px-5 py-4 text-xl"
                    >
                      <XCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
                      <span>{strings.consultation.cancelInput}</span>
                    </button>
                  </div>
                </div>
              ) : voice.status === "transcribing" ? (
                <div
                  role="status"
                  className="flex items-center justify-center gap-3 py-4 text-xl font-bold text-primary"
                >
                  <Loader2 className="h-7 w-7 animate-spin shrink-0" aria-hidden="true" />
                  <span>{strings.consultation.transcribingAudio}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleStartSpeak}
                  disabled={!voice.anyVoiceCaptureSupported}
                  className="saathi-touch-btn w-full inline-flex items-center justify-center gap-3 bg-primary text-primary-foreground px-6 py-6 text-2xl shadow-md disabled:opacity-50"
                >
                  <Mic className="h-8 w-8 shrink-0" aria-hidden="true" />
                  <span>{strings.consultation.speakButton}</span>
                </button>
              )}

              {voice.errorCode === "permission-denied" && (
                <p
                  role="alert"
                  className="rounded-xl border-2 border-warning-border bg-warning-surface px-4 py-3 text-base font-semibold text-warning-foreground"
                >
                  {strings.consultation.micPermissionHelp}
                </p>
              )}

              {(voice.errorCode === "not-supported" || !voice.anyVoiceCaptureSupported) && (
                <p
                  role="alert"
                  className="rounded-xl border-2 border-warning-border bg-warning-surface px-4 py-3 text-base font-semibold text-warning-foreground"
                >
                  {strings.consultation.speechUnsupportedHelp}
                </p>
              )}

              {voice.errorCode === "no-speech" && (
                <p
                  role="alert"
                  className="rounded-xl border-2 border-warning-border bg-warning-surface px-4 py-3 text-base font-semibold text-warning-foreground"
                >
                  {strings.consultation.noSpeechHeard}
                </p>
              )}

              <div className="pt-2 border-t border-border space-y-3">
                <button
                  type="button"
                  onClick={() => setShowTyping((prev) => !prev)}
                  className="min-h-[48px] inline-flex items-center gap-2 text-base font-bold text-primary underline underline-offset-4"
                >
                  <Keyboard className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{strings.consultation.typeFallbackToggle}</span>
                </button>

                {(showTyping || !voice.anyVoiceCaptureSupported || voice.errorCode === "permission-denied") && (
                  <form onSubmit={handleTypedSubmit} className="space-y-3">
                    <textarea
                      value={typedInput}
                      onChange={(e) => setTypedInput(e.target.value)}
                      rows={3}
                      placeholder={strings.consultation.typePlaceholder}
                      className="w-full rounded-xl border-2 border-input bg-background px-4 py-3 text-lg text-foreground focus:border-primary focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={typedInput.trim().length === 0}
                      className="saathi-touch-btn w-full bg-secondary text-secondary-foreground border-2 border-primary px-5 py-3 text-lg disabled:opacity-50"
                    >
                      {strings.consultation.submitTypedButton}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Conversation History Summary */}
      {history.length > 1 && (
        <div className="saathi-card p-5 space-y-3">
          {history.map((turn, idx) => (
            <div
              key={idx}
              className={`rounded-xl px-4 py-3 text-base font-medium ${
                turn.role === "user"
                  ? "bg-secondary text-secondary-foreground ml-4"
                  : "bg-muted text-foreground mr-4"
              }`}
            >
              {turn.text}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}