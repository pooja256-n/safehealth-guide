import { GatewayError, generateResponse, transcribeAudio } from "@lovable.dev/ai-gateway";
import { z } from "zod";

import { detectEmergencySymptoms, UNCERTAIN_FALLBACK_TEXT } from "./emergency-detection";
import type { LanguageCode } from "./languages";

export interface ConsultationTurn {
  role: "assistant" | "user";
  text: string;
}

export interface HealthGuidancePayload {
  summary: string;
  possibleCauses: string[];
  safeSelfCare: string[];
  whenToSeeDoctor: string[];
  warningSigns: string[];
  disclaimer: string;
}

export interface ConsultationStepResult {
  status: "followup" | "guidance" | "emergency" | "uncertain";
  spokenMessage: string;
  followUpQuestion: string | null;
  emergencyReason: string | null;
  guidance: HealthGuidancePayload | null;
  isFallback: boolean;
  fallbackReason: string | null;
}

const LANGUAGE_NAME_FOR_MODEL: Record<LanguageCode, string> = {
  en: "Simple Indian English",
  te: "Simple, respectful everyday Telugu (తెలుగు)",
  hi: "Simple, respectful everyday Hindi (हिन्दी)",
  ta: "Simple, respectful everyday Tamil (தமிழ்)",
};

const aiResponseSchema = z.object({
  status: z.enum(["followup", "guidance", "emergency", "uncertain"]),
  spokenMessage: z.string().min(1),
  followUpQuestion: z.string().nullable(),
  emergencyReason: z.string().nullable(),
  guidance: z
    .object({
      summary: z.string(),
      possibleCauses: z.array(z.string()),
      safeSelfCare: z.array(z.string()),
      whenToSeeDoctor: z.array(z.string()),
      warningSigns: z.array(z.string()),
      disclaimer: z.string(),
    })
    .nullable(),
});

// Safety check to catch forbidden medication/dosage recommendations if ever generated
const FORBIDDEN_PRESCRIPTION_PATTERNS = [
  /\b\d+\s?(mg|ml|mcg|tablets?|capsules?|pills?)\b/i,
  /\b(amoxicillin|azithromycin|ciprofloxacin|ibuprofen|paracetamol|dolo|crocin|aspirin|metformin|diclofenac|cetirizine|antibiotic[s]?)\b/i,
];

export function containsUnsafePrescription(text: string): boolean {
  return FORBIDDEN_PRESCRIPTION_PATTERNS.some((pattern) => pattern.test(text));
}

function buildSystemInstructions(language: LanguageCode, userTurnCount: number): string {
  const langLabel = LANGUAGE_NAME_FOR_MODEL[language];
  const uncertainExact = UNCERTAIN_FALLBACK_TEXT[language];

  return `You are Swasthya Voice Saathi, an accessible, medically cautious voice-first general health information assistant for India (elderly, rural, and low-literacy users).

CRITICAL MEDICAL SAFETY RULES (NEVER VIOLATE):
1. NEVER provide false, misleading, invented, or unverified medical information.
2. NEVER guess a definite diagnosis or claim certainty. Use cautious phrasing like "possible common causes" only when giving general guidance.
3. NEVER invent symptoms, causes, treatments, medical facts, statistics, or citations.
4. Ground all general guidance strictly in recognised public health principles from WHO, India's Ministry of Health and Family Welfare (MoHFW), and ICMR. Do NOT fabricate specific study names or paper citations.
5. NEVER recommend medicines, tablets, syrups, antibiotics, over-the-counter drugs, or dosages. (You may mention Oral Rehydration Salts / ORS prepared strictly per packet instructions ONLY when diarrhoea, vomiting, or dehydration is relevant.)
6. NEVER suggest unproven or dangerous home remedies.
7. NEVER tell a user they are completely healthy or that a potentially serious symptom is harmless.
8. EMERGENCY FIRST: If ANY emergency warning sign is mentioned or suspected (severe chest pain, difficulty breathing, stroke signs like face drooping/arm weakness/slurred speech, unconsciousness, severe bleeding, throat/tongue swelling or severe allergic reaction, sudden severe headache, seizures/fits, poisoning, snakebite, suicidal thoughts, severe pregnancy complications, or severe infant distress), IMMEDIATELY return status="emergency", set emergencyReason clearly, and instruct them to seek urgent medical care and call India's emergency number 112 or ambulance 108. NEVER delay emergency care with more questions.
9. UNCERTAINTY: If the user's request is outside reliable general health guidance, asks for a specific diagnosis/prescription/test interpretation, or you are unsure, return status="uncertain" and use this exact sentence in spokenMessage: "${uncertainExact}"
10. FOLLOW-UP QUESTIONS: Before giving general guidance, ask short, simple, relevant follow-up questions ONE AT A TIME (location, onset, severity, increasing/decreasing, fever, vomiting, dizziness, other symptoms, prior history; ask age/sex ONLY when clinically relevant). Do not overwhelm the user. The user has currently given ${userTurnCount} message(s). Usually ask 2 to 3 targeted follow-up questions across turns (maximum 4 user turns total) before giving status="guidance". If the user already provided rich detail or reached 4 turns, proceed directly to status="guidance" unless uncertain or emergency.
11. TAILORED GUIDANCE: Never give identical generic advice for every symptom. Keep self-care strictly safe and relevant (e.g., rest, clean water, light food if tolerated, ORS per packet instructions for diarrhoea/dehydration). Always state clearly that this is general health information and not a replacement for a qualified doctor.
12. LANGUAGE & TONE: Write EVERY text field in ${langLabel}. Use short, warm, clear spoken sentences easy for elderly listeners to understand.`;
}

const JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["status", "spokenMessage", "followUpQuestion", "emergencyReason", "guidance"],
  properties: {
    status: { type: "string", enum: ["followup", "guidance", "emergency", "uncertain"] },
    spokenMessage: { type: "string" },
    followUpQuestion: { type: ["string", "null"] },
    emergencyReason: { type: ["string", "null"] },
    guidance: {
      type: ["object", "null"],
      additionalProperties: false,
      required: [
        "summary",
        "possibleCauses",
        "safeSelfCare",
        "whenToSeeDoctor",
        "warningSigns",
        "disclaimer",
      ],
      properties: {
        summary: { type: "string" },
        possibleCauses: { type: "array", items: { type: "string" } },
        safeSelfCare: { type: "array", items: { type: "string" } },
        whenToSeeDoctor: { type: "array", items: { type: "string" } },
        warningSigns: { type: "array", items: { type: "string" } },
        disclaimer: { type: "string" },
      },
    },
  },
} as const;

function extractResponseText(response: Awaited<ReturnType<typeof generateResponse<"openai/gpt-6-astra">>>): string | null {
  if (response.status && response.status !== "completed") {
    return null;
  }
  for (const item of response.output ?? []) {
    if (item.type === "message") {
      for (const content of item.content ?? []) {
        if (content.type === "output_text" && content.text) {
          return content.text;
        }
      }
    }
  }
  return null;
}

export async function runSafeHealthConsultation(
  language: LanguageCode,
  history: ConsultationTurn[],
): Promise<ConsultationStepResult> {
  const allUserText = history
    .filter((t) => t.role === "user")
    .map((t) => t.text)
    .join(" ");

  // 1. Instant deterministic emergency detection (never wait for AI when red flags exist)
  const emergencyCheck = detectEmergencySymptoms(allUserText);
  if (emergencyCheck.isEmergency) {
    return {
      status: "emergency",
      spokenMessage: UNCERTAIN_FALLBACK_TEXT[language],
      followUpQuestion: null,
      emergencyReason: emergencyCheck.matchedPhrases.slice(0, 2).join(", "),
      guidance: null,
      isFallback: false,
      fallbackReason: null,
    };
  }

  const userTurnCount = history.filter((t) => t.role === "user").length;

  // 2. Call Lovable AI Gateway (openai/gpt-6-astra on Responses surface, zero data retention)
  try {
    const conversationInput = history.map((turn) => ({
      role: turn.role,
      content: turn.text,
    }));

    const response = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions: buildSystemInstructions(language, userTurnCount),
      input: conversationInput,
      text: {
        format: {
          type: "json_schema",
          name: "saathi_health_step",
          strict: true,
          schema: JSON_SCHEMA,
        },
      },
    });

    const rawText = extractResponseText(response);
    if (!rawText) {
      throw new Error("Incomplete response from health guidance service");
    }

    const parsed = aiResponseSchema.parse(JSON.parse(rawText));

    // Server-side guardrail: verify no prescription/dosage leaked into guidance
    const allOutputText = [
      parsed.spokenMessage,
      parsed.followUpQuestion ?? "",
      parsed.guidance?.summary ?? "",
      ...(parsed.guidance?.safeSelfCare ?? []),
    ].join(" ");

    if (containsUnsafePrescription(allOutputText)) {
      return {
        status: "uncertain",
        spokenMessage: UNCERTAIN_FALLBACK_TEXT[language],
        followUpQuestion: null,
        emergencyReason: null,
        guidance: null,
        isFallback: true,
        fallbackReason: "Blocked unverified medication mention for patient safety.",
      };
    }

    if (parsed.status === "emergency") {
      return {
        status: "emergency",
        spokenMessage: parsed.spokenMessage,
        followUpQuestion: null,
        emergencyReason: parsed.emergencyReason ?? "Urgent symptoms reported",
        guidance: null,
        isFallback: false,
        fallbackReason: null,
      };
    }

    if (parsed.status === "uncertain") {
      return {
        status: "uncertain",
        spokenMessage: UNCERTAIN_FALLBACK_TEXT[language],
        followUpQuestion: null,
        emergencyReason: null,
        guidance: null,
        isFallback: false,
        fallbackReason: null,
      };
    }

    return {
      status: parsed.status,
      spokenMessage: parsed.spokenMessage,
      followUpQuestion: parsed.followUpQuestion,
      emergencyReason: null,
      guidance: parsed.guidance,
      isFallback: false,
      fallbackReason: null,
    };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("[saathi] GatewayError:", {
        code: error.code,
        status: error.httpStatus,
        outcome: error.outcome,
      });
    } else {
      console.error("[saathi] Consultation error:", error);
    }

    // Clearly labelled honest fallback — never invent medical advice when AI fails
    return {
      status: "uncertain",
      spokenMessage: UNCERTAIN_FALLBACK_TEXT[language],
      followUpQuestion: null,
      emergencyReason: null,
      guidance: null,
      isFallback: true,
      fallbackReason: "AI consultation service is temporarily unavailable.",
    };
  }
}

export async function runAudioTranscription(
  base64Audio: string,
  mimeType: string,
  language: LanguageCode,
): Promise<{ text: string | null; error: string | null }> {
  try {
    const binary = Uint8Array.from(atob(base64Audio), (char) => char.charCodeAt(0));
    const ext = mimeType.includes("mp4") ? "mp4" : mimeType.includes("ogg") ? "ogg" : "webm";
    const file = new File([binary], `voice-input.${ext}`, { type: mimeType || "audio/webm" });

    const result = await transcribeAudio({
      model: "openai/gpt-transcribe",
      file,
      language,
    });

    const text = typeof result === "string" ? result.trim() : (result.text ?? "").trim();
    if (!text) {
      return { text: null, error: "No speech detected in recording." };
    }
    return { text, error: null };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("[saathi] Transcription GatewayError:", error.code, error.httpStatus);
    } else {
      console.error("[saathi] Transcription error:", error);
    }
    return { text: null, error: "Could not transcribe voice right now. Please try typing." };
  }
}