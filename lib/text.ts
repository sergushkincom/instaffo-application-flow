import type { Locale } from "./types";

const GERMAN = /\b(und|oder|sie|ihr|ihre|ihnen|bei|der|die|das|den|dem|des|für|mit|von|ist|sind|wie|welche|haben|keine|bitte|nicht|auch|eine|einer|einem|wann|könnten)\b/gi;
const ENGLISH = /\b(the|your|what|how|are|you|which|with|have|this|from|about|would|pick|tell|that)\b/gi;

// D-emoji. Emoji come out of the recruiter's question. Caps and punctuation stay.
export function stripEmoji(text: string): string {
  return text
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[\uFE0E\uFE0F\u200D]/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([?.,!])/g, "$1")
    .trim();
}

// The job language is the fallback. A note shows only when this disagrees with the UI.
export function detectQuestionLanguage(text: string, fallback: Locale): Locale {
  const germanHits = text.match(GERMAN)?.length ?? 0;
  const englishHits = text.match(ENGLISH)?.length ?? 0;
  if (germanHits > englishHits) return "de";
  if (englishHits > germanHits) return "en";
  if (/[äöüÄÖÜß]/.test(text)) return "de";
  return fallback;
}
