import { Check, X } from "lucide-react";

interface YesNoButtonsProps {
  yesLabel: string;
  noLabel: string;
  yesHint?: string;
  noHint?: string;
  onYes: () => void;
  onNo: () => void;
  disabled?: boolean;
}

export function YesNoButtons({
  yesLabel,
  noLabel,
  yesHint,
  noHint,
  onYes,
  onNo,
  disabled = false,
}: YesNoButtonsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <button
        type="button"
        onClick={onYes}
        disabled={disabled}
        className="saathi-touch-btn flex flex-col items-center justify-center gap-1.5 bg-confirm-yes text-confirm-yes-foreground px-6 py-6 text-2xl shadow-md disabled:opacity-50"
      >
        <span className="inline-flex items-center gap-2">
          <Check className="h-8 w-8 stroke-[3]" aria-hidden="true" />
          <span>{yesLabel}</span>
        </span>
        {yesHint && <span className="text-sm font-semibold opacity-95">{yesHint}</span>}
      </button>

      <button
        type="button"
        onClick={onNo}
        disabled={disabled}
        className="saathi-touch-btn flex flex-col items-center justify-center gap-1.5 bg-confirm-no text-confirm-no-foreground px-6 py-6 text-2xl shadow-md disabled:opacity-50"
      >
        <span className="inline-flex items-center gap-2">
          <X className="h-8 w-8 stroke-[3]" aria-hidden="true" />
          <span>{noLabel}</span>
        </span>
        {noHint && <span className="text-sm font-semibold opacity-95">{noHint}</span>}
      </button>
    </div>
  );
}