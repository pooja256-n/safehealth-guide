import { AlertTriangle, PhoneCall, ShieldAlert } from "lucide-react";

import type { AppStrings } from "@/lib/i18n";

interface EmergencyScreenProps {
  strings: AppStrings;
  detectedReason?: string | null;
}

export function EmergencyScreen({ strings, detectedReason }: EmergencyScreenProps) {
  return (
    <section className="space-y-5" role="alert" aria-live="assertive">
      <div className="rounded-3xl border-4 border-emergency bg-emergency-surface p-6 space-y-5 shadow-lg">
        <div className="inline-flex items-center gap-2 rounded-full bg-emergency px-4 py-1.5 text-sm font-extrabold uppercase tracking-wide text-emergency-foreground">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          <span>{strings.emergency.badge}</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-emergency leading-tight">
            {strings.emergency.title}
          </h1>
          <p className="text-xl font-bold text-foreground">{strings.emergency.subtitle}</p>
        </div>

        {detectedReason && (
          <p className="rounded-2xl border-2 border-emergency bg-card px-4 py-3 text-lg font-bold text-emergency">
            {strings.emergency.detectedPrefix} {detectedReason}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href="tel:112"
            className="saathi-touch-btn inline-flex items-center justify-center gap-3 bg-emergency text-emergency-foreground px-5 py-5 text-2xl shadow-md"
          >
            <PhoneCall className="h-7 w-7 shrink-0" aria-hidden="true" />
            <span>{strings.emergency.call112}</span>
          </a>

          <a
            href="tel:108"
            className="saathi-touch-btn inline-flex items-center justify-center gap-3 border-4 border-emergency bg-card text-emergency px-5 py-5 text-2xl shadow-sm"
          >
            <PhoneCall className="h-7 w-7 shrink-0" aria-hidden="true" />
            <span>{strings.emergency.call108}</span>
          </a>
        </div>
      </div>

      <div className="saathi-card p-5 sm:p-6 space-y-3">
        <h2 className="text-2xl font-extrabold text-foreground">
          {strings.emergency.immediateStepsTitle}
        </h2>
        <ul className="space-y-2.5 text-lg font-medium text-foreground">
          {strings.emergency.immediateSteps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emergency text-sm font-extrabold text-emergency-foreground mt-0.5">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="saathi-card p-5 sm:p-6 space-y-3">
        <h2 className="text-2xl font-extrabold text-emergency flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>{strings.emergency.warningSignsTitle}</span>
        </h2>
        <ul className="space-y-2 text-lg text-foreground">
          {strings.emergency.warningSigns.map((sign, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="font-extrabold text-emergency">•</span>
              <span>{sign}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}