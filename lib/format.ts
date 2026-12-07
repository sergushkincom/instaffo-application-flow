import type { Locale } from "./types";

export type ParsedInteger =
  | { ok: true; value: number }
  | { ok: false; reason: "empty" | "decimal" | "invalid" };

// Whole numbers only. German uses "." for thousands and "," for decimals.
// English uses "," for thousands and "." for decimals. 1e3 is rejected.
export function parseIntegerInput(raw: string, locale: Locale): ParsedInteger {
  // The euro sign is drawn beside the field. It is never part of the stored number.
  const trimmed = raw.trim().replace(/€/g, "").replace(/\s/g, "");
  if (trimmed === "") return { ok: false, reason: "empty" };
  if (/[eE]/.test(trimmed)) return { ok: false, reason: "invalid" };
  if (/[^\d.,]/.test(trimmed)) return { ok: false, reason: "invalid" };

  const decimalSep = locale === "de" ? "," : ".";
  const thousandSep = locale === "de" ? "." : ",";
  if (trimmed.includes(decimalSep)) return { ok: false, reason: "decimal" };

  const parts = trimmed.split(thousandSep);
  if (parts.some((part) => !/^\d+$/.test(part))) return { ok: false, reason: "invalid" };
  if (parts.length > 1) {
    if (!/^\d{1,3}$/.test(parts[0])) return { ok: false, reason: "invalid" };
    for (const part of parts.slice(1)) {
      if (!/^\d{3}$/.test(part)) return { ok: false, reason: "invalid" };
    }
  }
  return { ok: true, value: Number(parts.join("")) };
}

export function formatInteger(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatMoney(value: number, locale: Locale): string {
  const amount = formatInteger(value, locale);
  return locale === "de" ? `${amount} €` : `€${amount}`;
}

export function formatDate(iso: string, locale: Locale): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function formatFileSize(bytes: number, locale: Locale): string {
  if (bytes < 1024) return `${formatInteger(bytes, locale)} B`;
  if (bytes < 1024 * 1024) return `${formatInteger(Math.round(bytes / 1024), locale)} KB`;
  const text = new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-US", {
    maximumFractionDigits: 1,
  }).format(bytes / (1024 * 1024));
  return `${text} MB`;
}

export function formatProfileMonth(updatedAt: string | undefined, locale: Locale): string | undefined {
  if (!updatedAt || !/^\d{4}-\d{2}-\d{2}$/.test(updatedAt)) return undefined;
  const [year, month] = updatedAt.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return undefined;
  return new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-US", {
    month: "short",
    year: "numeric",
  })
    .format(new Date(year, month - 1, 1))
    .replace(/\u00a0/g, " ");
}

// Both languages are day-first. The product is for Germany.
// German uses dots. English uses slashes. Either separator is accepted.
export function datePlaceholder(locale: Locale): string {
  return locale === "de" ? "TT.MM.JJJJ" : "DD/MM/YYYY";
}

export function dateSeparator(locale: Locale): "." | "/" {
  return locale === "de" ? "." : "/";
}

export function formatDateInput(iso: string, locale: Locale): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return "";
  const [, year, month, day] = match;
  const sep = dateSeparator(locale);
  return `${day}${sep}${month}${sep}${year}`;
}

// 01022027 becomes 01.02.2027 or 01/02/2027. Extra digits stay so a long year is visible.
export function maskDateInput(raw: string, locale: Locale): string {
  const digits = raw.replace(/\D/g, "");
  if (digits === "") return "";
  const sep = dateSeparator(locale);
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4);
  if (digits.length <= 2) return day;
  if (digits.length <= 4) return `${day}${sep}${month}`;
  return `${day}${sep}${month}${sep}${year}`;
}

export type ParsedDate =
  | { ok: true; value: string }
  | { ok: false; reason: "empty" | "incomplete" | "invalid" };

export function parseDateInput(raw: string, _locale: Locale): ParsedDate {
  const trimmed = raw.trim();
  if (trimmed === "") return { ok: false, reason: "empty" };
  const separated = /^(\d{1,2})[./-](\d{1,2})[./-](\d+)$/.exec(trimmed);
  let day: number;
  let month: number;
  let yearText: string;
  if (!separated && !/^\d+$/.test(trimmed)) {
    if (/^[\d./-]+$/.test(trimmed)) return { ok: false, reason: "incomplete" };
    return { ok: false, reason: "invalid" };
  }
  if (separated) {
    day = Number(separated[1]);
    month = Number(separated[2]);
    yearText = separated[3];
  } else if (/^\d+$/.test(trimmed)) {
    if (trimmed.length < 8) return { ok: false, reason: "incomplete" };
    if (trimmed.length > 8) return { ok: false, reason: "invalid" };
    day = Number(trimmed.slice(0, 2));
    month = Number(trimmed.slice(2, 4));
    yearText = trimmed.slice(4, 8);
  } else {
    return { ok: false, reason: "invalid" };
  }
  if (yearText.length < 4) return { ok: false, reason: "incomplete" };
  if (yearText.length > 4) return { ok: false, reason: "invalid" };
  const year = Number(yearText);
  if (!isRealDate(year, month, day)) return { ok: false, reason: "invalid" };
  return { ok: true, value: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` };
}

function isRealDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || year < 1000) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function todayISO(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function resolveDateBound(bound: string | undefined, today: string): string | undefined {
  if (!bound) return undefined;
  return bound === "today" ? today : bound;
}
