import type { LanguageCode } from "./languages";

export type EmergencyCategory =
  | "chest_pain"
  | "breathing"
  | "stroke"
  | "unconscious"
  | "severe_bleeding"
  | "allergic_reaction"
  | "sudden_severe_headache"
  | "seizure"
  | "poisoning_or_bite"
  | "self_harm";

export interface EmergencyMatch {
  isEmergency: boolean;
  categories: EmergencyCategory[];
  matchedPhrases: string[];
}

const EMERGENCY_PATTERNS: Record<EmergencyCategory, readonly string[]> = {
  chest_pain: [
    "chest pain",
    "chest tightness",
    "chest pressure",
    "pain in chest",
    "heart attack",
    "crushing chest",
    "left arm pain with chest",
    "ఛాతీ నొప్పి",
    "గుండె నొప్పి",
    "ఛాతిలో నొప్పి",
    "ఛాతీ బిగుతు",
    "सीने में दर्द",
    "छाती में दर्द",
    "सीने में जकड़न",
    "दिल का दौरा",
    "हार्ट अटैक",
    "நெஞ்சு வலி",
    "மார்பு வலி",
    "நெஞ்சில் வலி",
    "மாரடைப்பு",
  ],
  breathing: [
    "difficulty breathing",
    "cannot breathe",
    "can't breathe",
    "trouble breathing",
    "shortness of breath",
    "gasping for air",
    "breathless",
    "choking",
    "lips turning blue",
    "శ్వాస తీసుకోవడం కష్టం",
    "ఊపిరి ఆడటం లేదు",
    "శ్వాస ఆడటం లేదు",
    "ఊపిరి అందడం లేదు",
    "सांस लेने में तकलीफ",
    "सांस नहीं आ रही",
    "दम घुट रहा",
    "सांस फूल रही",
    "மூச்சு திணறல்",
    "மூச்சு விட முடியவில்லை",
    "மூச்சு முட்டுகிறது",
  ],
  stroke: [
    "face drooping",
    "one side weak",
    "arm weakness",
    "slurred speech",
    "cannot speak properly",
    "paralysis",
    "stroke",
    "పక్షవాతం",
    "మూతి వంకర",
    "మాట తడబడుతోంది",
    "ఒక వైపు బలహీనత",
    "लकवा",
    "चेहरा टेढ़ा",
    "जुबान लड़खड़ा",
    "एक तरफ कमजोरी",
    "पैरालिसिस",
    "பக்கவாதம்",
    "முகம் கோணல்",
    "பேச்சு குளறுகிறது",
  ],
  unconscious: [
    "unconscious",
    "not waking up",
    "passed out",
    "fainted and not waking",
    "unresponsive",
    "collapsed",
    "స్పృహ కోల్పోయారు",
    "స్పృహ లేదు",
    "కళ్ళు తిరిగి పడిపోయారు",
    "बेहोश",
    "होश नहीं",
    "मूर्छित",
    "மயக்கம்",
    "சுயநினைவு இல்லை",
    "உணர்வற்ற",
  ],
  severe_bleeding: [
    "severe bleeding",
    "heavy bleeding",
    "blood not stopping",
    "vomiting blood",
    "coughing blood",
    "bleeding heavily",
    "తీవ్రమైన రక్తస్రావం",
    "రక్తం ఆగడం లేదు",
    "రక్తం వాంతి",
    "ज्यादा खून बह रहा",
    "खून नहीं रुक रहा",
    "खून की उल्टी",
    "அதிக ரத்தப்போக்கு",
    "ரத்தம் நிற்கவில்லை",
    "ரத்த வாந்தி",
  ],
  allergic_reaction: [
    "throat swelling",
    "tongue swelling",
    "swollen throat",
    "severe allergic",
    "anaphylaxis",
    "face swelling and breathing",
    "గొంతు వాపు",
    "నాలుక వాపు",
    "తీవ్రమైన అలెర్జీ",
    "गले में सूजन",
    "जीभ में सूजन",
    "गंभीर एलर्जी",
    "தொண்டை வீக்கம்",
    "நாக்கு வீக்கம்",
    "கடுமையான அலர்ஜி",
  ],
  sudden_severe_headache: [
    "sudden severe headache",
    "worst headache of my life",
    "thunderclap headache",
    "unbearable sudden headache",
    "అకస్మాత్తుగా తీవ్రమైన తలనొప్పి",
    "భరించలేని తలనొప్పి",
    "अचानक तेज सिरदर्द",
    "अचानक भयानक सिरदर्द",
    "திடீரென கடுமையான தலைவலி",
    "தாங்க முடியாத தலைவலி",
  ],
  seizure: [
    "seizure",
    "fits",
    "convulsion",
    "shaking uncontrollably",
    "మూర్ఛ",
    "ఫిట్స్",
    "दौरा पड़ रहा",
    "मिर्गी का दौरा",
    "வலிப்பு",
  ],
  poisoning_or_bite: [
    "poison",
    "pesticide",
    "snake bite",
    "snakebite",
    "swallowed chemical",
    "విషం",
    "పాము కాటు",
    "పురుగుమందు",
    "जहर",
    "सांप ने काटा",
    "कीटनाशक",
    "விஷம்",
    "பாம்பு கடி",
    "பூச்சிக்கொல்லி",
  ],
  self_harm: [
    "kill myself",
    "suicide",
    "end my life",
    "want to die",
    "आत्महत्या",
    "मरना चाहता",
    "मरना चाहती",
    "ఆత్మహత్య",
    "చనిపోవాలని",
    "தற்கொலை",
  ],
};

/**
 * Deterministic multilingual safety net for emergency red-flag symptoms.
 * Runs immediately before any AI call so life-threatening symptoms are never delayed.
 */
export function detectEmergencySymptoms(text: string): EmergencyMatch {
  const normalized = text.trim().toLowerCase();
  if (!normalized) {
    return { isEmergency: false, categories: [], matchedPhrases: [] };
  }

  const categories: EmergencyCategory[] = [];
  const matchedPhrases: string[] = [];

  for (const [category, phrases] of Object.entries(EMERGENCY_PATTERNS) as Array<
    [EmergencyCategory, readonly string[]]
  >) {
    for (const phrase of phrases) {
      if (normalized.includes(phrase.toLowerCase())) {
        if (!categories.includes(category)) {
          categories.push(category);
        }
        matchedPhrases.push(phrase);
      }
    }
  }

  return {
    isEmergency: categories.length > 0,
    categories,
    matchedPhrases,
  };
}

export const UNCERTAIN_FALLBACK_TEXT: Record<LanguageCode, string> = {
  en: "I am not sure. Please consult a qualified doctor.",
  te: "నాకు ఖచ్చితంగా తెలియదు. దయచేసి అర్హత కలిగిన డాక్టర్‌ను సంప్రదించండి.",
  hi: "मुझे पक्का पता नहीं है। कृपया किसी योग्य डॉक्टर से सलाह लें।",
  ta: "எனக்கு உறுதியாகத் தெரியவில்லை. தயவுசெய்து தகுதியான மருத்துவரை அணுகவும்.",
};