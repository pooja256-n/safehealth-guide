import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Globe, HeartPulse, Home } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { ConsultationScreen } from "@/components/saathi/ConsultationScreen";
import { EmergencyScreen } from "@/components/saathi/EmergencyScreen";
import { HealthInfoScreen } from "@/components/saathi/HealthInfoScreen";
import { HomeScreen } from "@/components/saathi/HomeScreen";
import { LanguageConfirmScreen } from "@/components/saathi/LanguageConfirmScreen";
import { LanguageSelectScreen } from "@/components/saathi/LanguageSelectScreen";
import { MicConsentDialog } from "@/components/saathi/MicConsentDialog";
import { VoiceControlBar } from "@/components/saathi/VoiceControlBar";
import { WelcomeScreen } from "@/components/saathi/WelcomeScreen";
import { useSpeechOutput, type SpeechQueueItem } from "@/hooks/use-speech-output";
import { getStrings } from "@/lib/i18n";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";

type ScreenId =
  | "welcome"
  | "language-select"
  | "language-confirm"
  | "home"
  | "consultation"
  | "health-info"
  | "emergency";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Swasthya Voice Saathi — Voice-First Health Assistant for India" },
      {
        name: "description",
        content:
          "Accessible voice-first health assistance in Telugu, English, Hindi, and Tamil with strict medical safety and emergency alerts.",
      },
      {
        property: "og:title",
        content: "Swasthya Voice Saathi — Voice-First Health Assistant for India",
      },
      {
        property: "og:description",
        content:
          "Accessible voice-first health assistance in Telugu, English, Hindi, and Tamil with strict medical safety and emergency alerts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SwasthyaVoiceSaathiApp,
});

function SwasthyaVoiceSaathiApp() {
  const [screen, setScreen] = useState<ScreenId>("welcome");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [emergencyReason, setEmergencyReason] = useState<string | null>(null);
  const [hasMicConsent, setHasMicConsent] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const pendingMicActionRef = useRef<(() => void) | null>(null);
  const consultationPlayTextRef = useRef<string>("");

  const speech = useSpeechOutput();
  const strings = getStrings(language);

  const speakAllLanguages = useCallback(() => {
    const items: SpeechQueueItem[] = [
      { text: strings.languageSelect.spokenIntro, lang: language },
      ...LANGUAGES.map((opt) => ({ text: opt.spokenPrompt, lang: opt.code })),
    ];
    speech.speakSequence(items);
  }, [language, speech, strings.languageSelect.spokenIntro]);

  const playCurrentScreen = useCallback(() => {
    if (screen === "welcome") {
      speech.speak(strings.welcome.spokenWelcome, language);
    } else if (screen === "language-select") {
      speakAllLanguages();
    } else if (screen === "language-confirm") {
      speech.speak(strings.languageConfirm.spokenPrompt, language);
    } else if (screen === "home") {
      speech.speak(strings.home.spokenMenu, language);
    } else if (screen === "emergency") {
      speech.speak(strings.emergency.spokenWarning, language);
    } else if (screen === "consultation") {
      speech.speak(
        consultationPlayTextRef.current || strings.consultation.initialQuestion,
        language,
      );
    } else if (screen === "health-info") {
      speech.speak(`${strings.healthInfo.title}. ${strings.healthInfo.subtitle}`, language);
    }
  }, [language, screen, speakAllLanguages, speech, strings]);

  // Automatically speak clear screen guidance when entering key screens
  useEffect(() => {
    if (!speech.isSupported) return;
    if (screen === "welcome") {
      speech.speak(strings.welcome.spokenWelcome, language);
    } else if (screen === "language-select") {
      speakAllLanguages();
    } else if (screen === "language-confirm") {
      speech.speak(strings.languageConfirm.spokenPrompt, language);
    } else if (screen === "home") {
      speech.speak(strings.home.spokenMenu, language);
    } else if (screen === "emergency") {
      speech.speak(strings.emergency.spokenWarning, language);
    } else if (screen === "health-info") {
      speech.speak(`${strings.healthInfo.title}. ${strings.healthInfo.subtitle}`, language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, language, speech.isSupported]);

  const requestMicConsent = useCallback((onGranted: () => void) => {
    pendingMicActionRef.current = onGranted;
    setConsentOpen(true);
  }, []);

  const handleAllowMic = () => {
    setHasMicConsent(true);
    setConsentOpen(false);
    const action = pendingMicActionRef.current;
    pendingMicActionRef.current = null;
    action?.();
  };

  const handleDeclineMic = () => {
    setConsentOpen(false);
    pendingMicActionRef.current = null;
  };

  const navigateTo = (next: ScreenId) => {
    speech.stop();
    if (next !== "emergency") {
      setEmergencyReason(null);
    }
    setScreen(next);
  };

  const handleBack = () => {
    speech.stop();
    if (screen === "language-select") setScreen("welcome");
    else if (screen === "language-confirm") setScreen("language-select");
    else if (screen === "home") setScreen("language-select");
    else if (screen === "consultation" || screen === "health-info" || screen === "emergency") {
      setEmergencyReason(null);
      setScreen("home");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-10">
      <header className="sticky top-0 z-30 border-b-2 border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="truncate font-display text-lg sm:text-xl font-extrabold text-foreground">
              {strings.appName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {screen !== "welcome" && (
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border-2 border-border bg-background px-3 py-1.5 text-sm font-bold text-foreground"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{strings.nav.back}</span>
              </button>
            )}

            {(screen === "consultation" || screen === "health-info" || screen === "emergency") && (
              <button
                type="button"
                onClick={() => navigateTo("home")}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-1.5 text-sm font-bold text-secondary-foreground"
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{strings.nav.home}</span>
              </button>
            )}

            {screen !== "language-select" && screen !== "welcome" && (
              <button
                type="button"
                onClick={() => navigateTo("language-select")}
                aria-label={strings.nav.changeLanguage}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border-2 border-primary bg-background px-3 py-1.5 text-sm font-bold text-primary"
              >
                <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{strings.nav.changeLanguage}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-5 space-y-5">
        <VoiceControlBar
          speech={speech}
          strings={strings}
          language={language}
          onPlayCurrent={playCurrentScreen}
        />

        {screen === "welcome" && (
          <WelcomeScreen
            strings={strings}
            onContinue={() => navigateTo("language-select")}
          />
        )}

        {screen === "language-select" && (
          <LanguageSelectScreen
            strings={strings}
            currentLanguage={language}
            hasMicConsent={hasMicConsent}
            onRequestMicConsent={requestMicConsent}
            onSelectLanguage={(code) => {
              speech.stop();
              setLanguage(code);
              setScreen("language-confirm");
            }}
            onReadAllLanguages={speakAllLanguages}
            onStopSpeech={speech.stop}
          />
        )}

        {screen === "language-confirm" && (
          <LanguageConfirmScreen
            language={language}
            strings={strings}
            hasMicConsent={hasMicConsent}
            onRequestMicConsent={requestMicConsent}
            onConfirmYes={() => navigateTo("home")}
            onConfirmNo={() => navigateTo("language-select")}
            onStopSpeech={speech.stop}
          />
        )}

        {screen === "home" && (
          <HomeScreen
            strings={strings}
            onOpenConsultation={() => navigateTo("consultation")}
            onOpenHealthInfo={() => navigateTo("health-info")}
            onOpenEmergency={() => navigateTo("emergency")}
          />
        )}

        {screen === "consultation" && (
          <ConsultationScreen
            language={language}
            strings={strings}
            hasMicConsent={hasMicConsent}
            onRequestMicConsent={requestMicConsent}
            onSpeak={speech.speak}
            onStopSpeech={speech.stop}
            onEmergencyDetected={(reason) => {
              speech.stop();
              setEmergencyReason(reason);
              setScreen("emergency");
            }}
            onRegisterPlayText={(text) => {
              consultationPlayTextRef.current = text;
            }}
          />
        )}

        {screen === "health-info" && (
          <HealthInfoScreen
            strings={strings}
            language={language}
            onSpeak={speech.speak}
          />
        )}

        {screen === "emergency" && (
          <EmergencyScreen strings={strings} detectedReason={emergencyReason} />
        )}
      </main>

      <MicConsentDialog
        open={consentOpen}
        strings={strings}
        onAllow={handleAllowMic}
        onDecline={handleDeclineMic}
      />
    </div>
  );
}
