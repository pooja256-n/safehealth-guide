import { BookOpen, Mic, PhoneCall, ShieldAlert, ShieldCheck } from "lucide-react";

import type { AppStrings } from "@/lib/i18n";

interface HomeScreenProps {
  strings: AppStrings;
  onOpenConsultation: () => void;
  onOpenHealthInfo: () => void;
  onOpenEmergency: () => void;
}

export function HomeScreen({
  strings,
  onOpenConsultation,
  onOpenHealthInfo,
  onOpenEmergency,
}: HomeScreenProps) {
  return (
    <section className="space-y-5">
      <div className="space-y-1 text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground">
          {strings.home.title}
        </h1>
        <p className="text-lg text-muted-foreground">{strings.home.subtitle}</p>
      </div>

      <div className="grid gap-4">
        <button
          type="button"
          onClick={onOpenConsultation}
          className="saathi-touch-btn flex items-center gap-4 bg-primary text-primary-foreground p-5 sm:p-6 text-left shadow-md"
        >
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary-foreground/15">
            <Mic className="h-9 w-9" aria-hidden="true" />
          </span>
          <span className="min-w-0 space-y-1">
            <span className="block text-2xl font-extrabold leading-snug">
              {strings.home.talkOptionTitle}
            </span>
            <span className="block text-base font-medium opacity-95">
              {strings.home.talkOptionDesc}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenHealthInfo}
          className="saathi-touch-btn flex items-center gap-4 border-2 border-primary bg-card text-foreground p-5 sm:p-6 text-left shadow-sm hover:bg-secondary"
        >
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
            <BookOpen className="h-9 w-9" aria-hidden="true" />
          </span>
          <span className="min-w-0 space-y-1">
            <span className="block text-2xl font-extrabold leading-snug">
              {strings.home.infoOptionTitle}
            </span>
            <span className="block text-base font-medium text-muted-foreground">
              {strings.home.infoOptionDesc}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenEmergency}
          className="saathi-touch-btn flex items-center gap-4 bg-emergency text-emergency-foreground p-5 sm:p-6 text-left shadow-md"
        >
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emergency-foreground/15">
            <PhoneCall className="h-9 w-9" aria-hidden="true" />
          </span>
          <span className="min-w-0 space-y-1">
            <span className="block text-2xl font-extrabold leading-snug">
              {strings.home.emergencyOptionTitle}
            </span>
            <span className="block text-base font-medium opacity-95">
              {strings.home.emergencyOptionDesc}
            </span>
          </span>
        </button>
      </div>

      <div className="rounded-2xl border-2 border-warning-border bg-warning-surface p-4 text-warning-foreground flex items-start gap-3">
        <ShieldAlert className="h-6 w-6 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-base font-semibold">{strings.disclaimerFull}</p>
      </div>

      <div className="rounded-2xl border-2 border-border bg-card p-4 text-muted-foreground flex items-start gap-3">
        <ShieldCheck className="h-6 w-6 shrink-0 mt-0.5 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-base font-bold text-foreground">{strings.privacyNoticeTitle}</h2>
          <p className="text-sm font-medium mt-0.5">{strings.privacyNoticeBody}</p>
        </div>
      </div>
    </section>
  );
}