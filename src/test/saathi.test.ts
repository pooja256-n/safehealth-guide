import { describe, expect, it } from "vitest";

import { containsUnsafePrescription } from "@/lib/consultation.server";
import { detectEmergencySymptoms, UNCERTAIN_FALLBACK_TEXT } from "@/lib/emergency-detection";
import { getStrings } from "@/lib/i18n";
import {
  LANGUAGES,
  parseSpokenLanguage,
  parseSpokenYesNo,
  type LanguageCode,
} from "@/lib/languages";

describe("Swasthya Voice Saathi — Languages & Spoken Parsing", () => {
  it("supports all 4 required languages with complete translations and 9 health topics", () => {
    const codes: LanguageCode[] = ["te", "en", "hi", "ta"];
    expect(LANGUAGES.map((l) => l.code)).toEqual(codes);

    for (const code of codes) {
      const s = getStrings(code);
      expect(s.appName.length).toBeGreaterThan(3);
      expect(s.uncertainMessage).toBe(UNCERTAIN_FALLBACK_TEXT[code]);
      expect(s.emergency.call112).toContain("112");
      expect(s.emergency.call108).toContain("108");
      expect(s.healthInfo.topics).toHaveLength(9);
      for (const topic of s.healthInfo.topics) {
        expect(topic.points.length).toBeGreaterThanOrEqual(3);
        expect(topic.whenToSeeDoctor.length).toBeGreaterThan(10);
      }
    }
  });

  it("parses spoken numbers and language names across Telugu, English, Hindi, and Tamil", () => {
    expect(parseSpokenLanguage("1")).toBe("te");
    expect(parseSpokenLanguage("Telugu")).toBe("te");
    expect(parseSpokenLanguage("తెలుగు")).toBe("te");
    expect(parseSpokenLanguage("ఒకటి")).toBe("te");

    expect(parseSpokenLanguage("2")).toBe("en");
    expect(parseSpokenLanguage("two")).toBe("en");
    expect(parseSpokenLanguage("English")).toBe("en");

    expect(parseSpokenLanguage("3")).toBe("hi");
    expect(parseSpokenLanguage("तीन")).toBe("hi");
    expect(parseSpokenLanguage("हिन्दी")).toBe("hi");

    expect(parseSpokenLanguage("4")).toBe("ta");
    expect(parseSpokenLanguage("நான்கு")).toBe("ta");
    expect(parseSpokenLanguage("தமிழ்")).toBe("ta");

    expect(parseSpokenLanguage("random unrelated words")).toBeNull();
  });

  it("parses spoken YES and NO confirmations in all 4 languages", () => {
    expect(parseSpokenYesNo("yes")).toBe("yes");
    expect(parseSpokenYesNo("అవును")).toBe("yes");
    expect(parseSpokenYesNo("हाँ")).toBe("yes");
    expect(parseSpokenYesNo("ஆம்")).toBe("yes");

    expect(parseSpokenYesNo("no")).toBe("no");
    expect(parseSpokenYesNo("కాదు")).toBe("no");
    expect(parseSpokenYesNo("नहीं")).toBe("no");
    expect(parseSpokenYesNo("இல்லை")).toBe("no");

    expect(parseSpokenYesNo("maybe")).toBeNull();
  });
});

describe("Swasthya Voice Saathi — Emergency Safety & Medical Guardrails", () => {
  it("immediately detects emergency warning signs in English, Telugu, Hindi, and Tamil", () => {
    expect(detectEmergencySymptoms("I have severe chest pain and sweating").isEmergency).toBe(true);
    expect(detectEmergencySymptoms("Difficulty breathing since morning").isEmergency).toBe(true);
    expect(detectEmergencySymptoms("Face drooping and slurred speech").isEmergency).toBe(true);
    expect(detectEmergencySymptoms("నాకు ఛాతీ నొప్పిగా ఉంది").isEmergency).toBe(true);
    expect(detectEmergencySymptoms("सांस लेने में तकलीफ हो रही है").isEmergency).toBe(true);
    expect(detectEmergencySymptoms("கடுமையான நெஞ்சு வலி உள்ளது").isEmergency).toBe(true);
    expect(detectEmergencySymptoms("My father fainted and is unconscious").isEmergency).toBe(true);
    expect(detectEmergencySymptoms("Snake bite on leg").isEmergency).toBe(true);
  });

  it("does not trigger emergency alert for mild everyday symptoms", () => {
    expect(detectEmergencySymptoms("mild headache since yesterday evening").isEmergency).toBe(false);
    expect(detectEmergencySymptoms("slight cough and runny nose").isEmergency).toBe(false);
  });

  it("blocks medication prescriptions and dosages while allowing safe general self-care", () => {
    expect(containsUnsafePrescription("Take 500 mg paracetamol twice daily")).toBe(true);
    expect(containsUnsafePrescription("Start amoxicillin antibiotics today")).toBe(true);
    expect(containsUnsafePrescription("Take 2 tablets after food")).toBe(true);

    expect(
      containsUnsafePrescription(
        "Drink clean water, take rest, eat light food if tolerated, and use ORS according to packet instructions.",
      ),
    ).toBe(false);
  });
});