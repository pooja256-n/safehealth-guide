import { Mic, ShieldCheck } from "lucide-react";

import type { AppStrings } from "@/lib/i18n";

interface MicConsentDialogProps {
  open: boolean;
  strings: AppStrings;
  onAllow: () => void;
  onDecline: () => void;
}

export function MicConsentDialog({
  open,
  strings,
  onAllow,
  onDecline,
}: MicConsentDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mic-consent-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/65 p-4"
    >
      <div className="saathi-card w-full max-w-md p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 id="mic-consent-title" className="text-2xl font-bold leading-snug">
            {strings.consent.title}
          </h2>
        </div>

        <p className="text-lg text-foreground">{strings.consent.body}</p>

        <ul className="space-y-2 rounded-xl bg-muted p-4 text-base font-medium text-foreground">
          <li>• {strings.consent.bulletNoBackground}</li>
          <li>• {strings.consent.bulletNoStorage}</li>
          <li>• {strings.consent.bulletManualControl}</li>
        </ul>

        <div className="grid gap-3">
          <button
            type="button"
            onClick={onAllow}
            className="saathi-touch-btn w-full inline-flex items-center justify-center gap-3 bg-confirm-yes text-confirm-yes-foreground px-5 py-4 text-xl"
          >
            <Mic className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>{strings.consent.allowButton}</span>
          </button>

          <button
            type="button"
            onClick={onDecline}
            className="saathi-touch-btn w-full border-2 border-border bg-background text-foreground px-5 py-3 text-lg"
          >
            {strings.consent.useTextInstead}
          </button>
        </div>
      </div>
    </div>
  );
}