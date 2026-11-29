import type { LanguageCode } from "../languages";
import { EN_STRINGS } from "./en";
import { HI_STRINGS } from "./hi";
import { TA_STRINGS } from "./ta";
import { TE_STRINGS } from "./te";
import type { AppStrings } from "./types";

export type { AppStrings, HealthTopicContent } from "./types";

const STRING_MAP: Record<LanguageCode, AppStrings> = {
  en: EN_STRINGS,
  te: TE_STRINGS,
  hi: HI_STRINGS,
  ta: TA_STRINGS,
};

export function getStrings(lang: LanguageCode): AppStrings {
  return STRING_MAP[lang];
}