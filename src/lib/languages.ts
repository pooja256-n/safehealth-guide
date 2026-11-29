export type LanguageCode = "te" | "en" | "hi" | "ta";

export interface LanguageOption {
  code: LanguageCode;
  number: 1 | 2 | 3 | 4;
  nativeName: string;
  englishName: string;
  speechLocale: string;
  colorClass: string;
  spokenPrompt: string;
}

export const LANGUAGES: readonly LanguageOption[] = [
  {
    code: "te",
    number: 1,
    nativeName: "తెలుగు",
    englishName: "Telugu",
    speechLocale: "te-IN",
    colorClass: "bg-lang-te text-lang-foreground",
    spokenPrompt: "ఒకటి, తెలుగు. Number 1, Telugu.",
  },
  {
    code: "en",
    number: 2,
    nativeName: "English",
    englishName: "English",
    speechLocale: "en-IN",
    colorClass: "bg-lang-en text-lang-foreground",
    spokenPrompt: "Number 2, English.",
  },
  {
    code: "hi",
    number: 3,
    nativeName: "हिन्दी",
    englishName: "Hindi",
    speechLocale: "hi-IN",
    colorClass: "bg-lang-hi text-lang-foreground",
    spokenPrompt: "तीन, हिन्दी। Number 3, Hindi.",
  },
  {
    code: "ta",
    number: 4,
    nativeName: "தமிழ்",
    englishName: "Tamil",
    speechLocale: "ta-IN",
    colorClass: "bg-lang-ta text-lang-foreground",
    spokenPrompt: "நான்கு, தமிழ். Number 4, Tamil.",
  },
] as const;

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((lang) => lang.code === code) ?? LANGUAGES[1]!;
}

const LANGUAGE_MATCHERS: Record<LanguageCode, readonly string[]> = {
  te: ["1", "one", "first", "telugu", "తెలుగు", "ఒకటి", "ఒక్కటి", "okati", "ek", "एक", "ஒன்று"],
  en: ["2", "two", "second", "english", "ఇంగ్లీష్", "రెండు", "rendu", "इंग्लिश", "अंग्रेजी", "दो", "இங்கிலீஷ்", "ஆங்கிலம்", "இரண்டு"],
  hi: ["3", "three", "third", "hindi", "हिन्दी", "हिंदी", "तीन", "teen", "మూడు", "moodu", "హిందీ", "ஹிந்தி", "மூன்று"],
  ta: ["4", "four", "fourth", "tamil", "தமிழ்", "நான்கு", "நாலு", "naalu", "चार", "chaar", "నాలుగు", "తమిళం", "तमिल"],
};

/**
 * Parses spoken text (number or language name in any of the 4 languages)
 * into a supported LanguageCode, or null if ambiguous/unrecognized.
 */
export function parseSpokenLanguage(transcript: string): LanguageCode | null {
  const normalized = transcript.trim().toLowerCase();
  if (!normalized) return null;

  // Check explicit language names first so phrases like "number 1 hindi" favor name clarity
  const namePriority: Array<[LanguageCode, readonly string[]]> = [
    ["te", ["telugu", "తెలుగు", "तेलुगु", "तेलुगू", "தெலுங்கு"]],
    ["en", ["english", "ఇంగ్లీష్", "ఆంగ్లం", "इंग्लिश", "अंग्रेजी", "இங்கிலீஷ்", "ஆங்கிலம்"]],
    ["hi", ["hindi", "हिन्दी", "हिंदी", "హిందీ", "ஹிந்தி", "இந்தி"]],
    ["ta", ["tamil", "தமிழ்", "తమిళం", "తమిళ్", "तमिल"]],
  ];
  for (const [code, words] of namePriority) {
    if (words.some((w) => normalized.includes(w))) {
      return code;
    }
  }

  // Number matching (digits and spoken words)
  const tokens = normalized.split(/[\s,.;!?।]+/).filter(Boolean);
  const numberPriority: Array<[LanguageCode, readonly string[]]> = [
    ["te", ["1", "one", "first", "ఒకటి", "ఒక్కటి", "okati", "एक", "ek", "ஒன்று", "onnu"]],
    ["en", ["2", "two", "to", "second", "రెండు", "rendu", "दो", "do", "இரண்டு", "rendu"]],
    ["hi", ["3", "three", "third", "మూడు", "moodu", "तीन", "teen", "மூன்று", "moonu"]],
    ["ta", ["4", "four", "for", "fourth", "నాలుగు", "naalugu", "चार", "chaar", "நான்கு", "நாலு", "naalu"]],
  ];

  for (const [code, words] of numberPriority) {
    if (tokens.some((t) => words.includes(t))) {
      return code;
    }
  }

  // Fallback substring check for scripts without spaces
  for (const [code, words] of Object.entries(LANGUAGE_MATCHERS) as Array<
    [LanguageCode, readonly string[]]
  >) {
    if (words.some((w) => w.length > 1 && normalized.includes(w))) {
      return code;
    }
  }

  return null;
}

const YES_WORDS = [
  "yes",
  "yeah",
  "yep",
  "correct",
  "right",
  "ok",
  "okay",
  "green",
  "అవును",
  "సరే",
  "సరి",
  "avunu",
  "sare",
  "हाँ",
  "हां",
  "जी",
  "सही",
  "ठीक",
  "haan",
  "ha",
  "ji",
  "sahi",
  "theek",
  "ஆம்",
  "ஆமா",
  "ஆமாம்",
  "சரி",
  "aama",
  "aamam",
  "sari",
];

const NO_WORDS = [
  "no",
  "nope",
  "wrong",
  "incorrect",
  "repeat",
  "red",
  "కాదు",
  "లేదు",
  "తప్పు",
  "kaadu",
  "kadu",
  "ledu",
  "नहीं",
  "ना",
  "गलत",
  "nahi",
  "nahin",
  "galat",
  "இல்லை",
  "இல்ல",
  "தவறு",
  "illai",
  "illa",
];

export function parseSpokenYesNo(transcript: string): "yes" | "no" | null {
  const normalized = transcript.trim().toLowerCase();
  if (!normalized) return null;

  const tokens = normalized.split(/[\s,.;!?।]+/).filter(Boolean);
  const hasNo = tokens.some((t) => NO_WORDS.includes(t)) || NO_WORDS.some((w) => w.length > 2 && normalized.includes(w));
  const hasYes = tokens.some((t) => YES_WORDS.includes(t)) || YES_WORDS.some((w) => w.length > 2 && normalized.includes(w));

  if (hasNo && !hasYes) return "no";
  if (hasYes && !hasNo) return "yes";
  return null;
}