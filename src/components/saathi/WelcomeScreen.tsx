import { ArrowRight, HeartPulse, MicOff, ShieldAlert } from "lucide-react";

import type { AppStrings } from "@/lib/i18n";

interface WelcomeScreenProps {
  strings: AppStrings;
  onContinue: () => void;
}

export function WelcomeScreen({ strings, onContinue }: WelcomeScreenProps) {
  return (
    <section className="space-y-6">
      <div className="saathi-card p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-md">
          <HeartPulse className="h-11 w-11" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {strings.appName}
          </h1>
          <p className="text-xl font-semibold text-primary">{strings.welcome.greeting}</p>
          <p className="text-lg text-muted-foreground">{strings.welcome.subtitle}</p>
        </div>

        <p className="rounded-2xl bg-secondary px-4 py-4 text-lg font-medium text-secondary-foreground text-left">
          {strings.welcome.instruction}
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="saathi-touch-btn w-full inline-flex items-center justify-center gap-3 bg-primary text-primary-foreground px-6 py-5 text-2xl shadow-md"
        >
          <span>{strings.welcome.startButton}</span>
          <ArrowRight className="h-7 w-7 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <div className="rounded-2xl border-2 border-warning-border bg-warning-surface p-4 text-warning-foreground flex items-start gap-3">
        <ShieldAlert className="h-6 w-6 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-base font-semibold">{strings.disclaimerFull}</p>
      </div>

      <div className="rounded-2xl border-2 border-border bg-card p-4 text-muted-foreground flex items-start gap-3">
        <MicOff className="h-6 w-6 shrink-0 mt-0.5 text-primary" aria-hidden="true" />
        <p className="text-base font-medium">{strings.privacyNoticeBody}</p>
      </div>
    </section>
  );
}