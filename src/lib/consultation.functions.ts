import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { ConsultationStepResult, ConsultationTurn } from "./consultation.server";
import type { LanguageCode } from "./languages";

const consultInputSchema = z.object({
  language: z.enum(["te", "en", "hi", "ta"]),
  history: z
    .array(
      z.object({
        role: z.enum(["assistant", "user"]),
        text: z.string().trim().min(1).max(1200),
      }),
    )
    .min(1)
    .max(20),
});

export const submitHealthConsultationTurn = createServerFn({ method: "POST" })
  .inputValidator((input: { language: LanguageCode; history: ConsultationTurn[] }) =>
    consultInputSchema.parse(input),
  )
  .handler(async ({ data }): Promise<ConsultationStepResult> => {
    const { runSafeHealthConsultation } = await import("./consultation.server");
    return runSafeHealthConsultation(data.language, data.history);
  });

const transcribeInputSchema = z.object({
  base64Audio: z.string().min(16).max(6_000_000),
  mimeType: z.string().max(100),
  language: z.enum(["te", "en", "hi", "ta"]),
});

export const transcribeRecordedVoice = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { base64Audio: string; mimeType: string; language: LanguageCode }) =>
      transcribeInputSchema.parse(input),
  )
  .handler(async ({ data }): Promise<{ text: string | null; error: string | null }> => {
    const { runAudioTranscription } = await import("./consultation.server");
    return runAudioTranscription(data.base64Audio, data.mimeType, data.language);
  });