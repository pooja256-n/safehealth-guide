import { ArrowLeft, BookOpen, Stethoscope, Volume2 } from "lucide-react";
import { useState } from "react";

import type { AppStrings, HealthTopicContent } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/languages";

interface HealthInfoScreenProps {
  strings: AppStrings;
  language: LanguageCode;
  onSpeak: (text: string, lang: LanguageCode) => void;
}

export function HealthInfoScreen({ strings, language, onSpeak }: HealthInfoScreenProps) {
  const [selectedTopic, setSelectedTopic] = useState<HealthTopicContent | null>(null);

  const speakTopic = (topic: HealthTopicContent) => {
    const script = [
      topic.title,
      topic.summary,
      ...topic.points,
      `${strings.healthInfo.whenToVisitLabel}: ${topic.whenToSeeDoctor}`,
      strings.disclaimerShort,
    ].join(". ");
    onSpeak(script, language);
  };

  if (selectedTopic) {
    return (
      <section className="space-y-5">
        <button
          type="button"
          onClick={() => setSelectedTopic(null)}
          className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border-2 border-border bg-card px-4 py-2 text-lg font-bold text-foreground"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{strings.nav.back}</span>
        </button>

        <article className="saathi-card p-6 space-y-5">
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-foreground">{selectedTopic.title}</h1>
            <p className="text-xl font-medium text-primary">{selectedTopic.summary}</p>
          </div>

          <button
            type="button"
            onClick={() => speakTopic(selectedTopic)}
            className="saathi-touch-btn w-full inline-flex items-center justify-center gap-3 bg-primary text-primary-foreground px-5 py-4 text-xl"
          >
            <Volume2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>{strings.healthInfo.readAloudTopic}</span>
          </button>

          <ul className="space-y-3 text-lg text-foreground">
            {selectedTopic.points.map((point, index) => (
              <li
                key={index}
                className="rounded-xl bg-muted px-4 py-3 font-medium leading-relaxed"
              >
                • {point}
              </li>
            ))}
          </ul>

          <div className="rounded-2xl border-2 border-warning-border bg-warning-surface p-4 space-y-1 text-warning-foreground">
            <p className="text-lg font-extrabold flex items-center gap-2">
              <Stethoscope className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{strings.healthInfo.whenToVisitLabel}</span>
            </p>
            <p className="text-base font-semibold">{selectedTopic.whenToSeeDoctor}</p>
          </div>

          <p className="text-sm font-semibold text-muted-foreground">
            {strings.healthInfo.sourceLabel}: {selectedTopic.sourceNote}
          </p>
        </article>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold text-foreground">{strings.healthInfo.title}</h1>
        <p className="text-lg text-muted-foreground">{strings.healthInfo.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-3.5">
        {strings.healthInfo.topics.map((topic) => (
          <button
            key={topic.id}
            type="button"
            onClick={() => {
              setSelectedTopic(topic);
              speakTopic(topic);
            }}
            className="saathi-touch-btn saathi-card flex items-start gap-4 p-5 text-left hover:bg-secondary"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary mt-0.5">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="min-w-0 space-y-1">
              <span className="block text-xl font-extrabold text-foreground">{topic.title}</span>
              <span className="block text-base font-medium text-muted-foreground">
                {topic.summary}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}