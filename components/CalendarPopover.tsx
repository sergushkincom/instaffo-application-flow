import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Locale } from "../lib/types";
import { Icon } from "./Icon";

type Props = {
  today: string;
  value: string;
  locale: Locale;
  onPick: (iso: string) => void;
  onClose: () => void;
};

export function CalendarPopover({ today, value, locale, onPick, onClose }: Props) {
  const start = value || today;
  const [cursor, setCursor] = useState(start < today ? today : start);
  const [month, setMonth] = useState(cursor.slice(0, 7));
  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText);
  const cells = monthCells(year, monthIndex);
  const monthLabel = new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-GB", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, monthIndex - 1, 1));
  const weekday = new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-GB", { weekday: "short" });
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.getElementById(`cal-${cursor}`)?.focus({ preventScroll: true });
  }, [cursor, month]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const scroller = document.querySelector(".device-scroll .main");
    const scrolling = scroller instanceof HTMLElement && getComputedStyle(scroller).overflowY === "auto" ? scroller : null;
    const viewTop = scrolling ? scrolling.getBoundingClientRect().top : 0;
    const viewBottom = scrolling ? scrolling.getBoundingClientRect().bottom : window.innerHeight;
    panel.classList.remove("is-above");
    let box = panel.getBoundingClientRect();
    if (box.bottom <= viewBottom - 8 && box.top >= viewTop + 8) return;
    panel.classList.add("is-above");
    box = panel.getBoundingClientRect();
    if (box.top >= viewTop + 8 && box.bottom <= viewBottom - 8) return;
    panel.classList.remove("is-above");
    box = panel.getBoundingClientRect();
    if (!scrolling) return;
    if (box.bottom > viewBottom - 8) scrolling.scrollTop += box.bottom - (viewBottom - 8);
    else if (box.top < viewTop + 8) scrolling.scrollTop -= viewTop + 8 - box.top;
  }, [month]);

  function move(days: number) {
    const next = addDays(cursor, days);
    if (next < today) return;
    setCursor(next);
    setMonth(next.slice(0, 7));
  }

  function shiftMonth(delta: number) {
    const next = new Date(year, monthIndex - 1 + delta, 1);
    const iso = `${next.getFullYear()}-${pad(next.getMonth() + 1)}`;
    const last = daysInMonth(next.getFullYear(), next.getMonth() + 1);
    const monthEnd = `${iso}-${pad(last)}`;
    setMonth(iso);
    if (monthEnd < today) return;
    const clamped = `${iso}-${pad(Math.min(Number(cursor.slice(8)), last))}`;
    setCursor(clamped < today ? today : clamped);
  }

  return (
    <div
      ref={panelRef}
      className="calendar"
      role="dialog"
      aria-label={monthLabel}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onClose();
          return;
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          move(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          move(1);
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          move(-7);
        } else if (event.key === "ArrowDown") {
          event.preventDefault();
          move(7);
        } else if (event.key === "Enter" && cursor >= today) {
          event.preventDefault();
          onPick(cursor);
        }
      }}
    >
      <div className="calendar-bar">
        <button type="button" className="calendar-nav" aria-label={locale === "de" ? "Voriger Monat" : "Previous month"} onClick={() => shiftMonth(-1)}>
          <Icon name="chevron_left" />
        </button>
        <p>{monthLabel}</p>
        <button type="button" className="calendar-nav" aria-label={locale === "de" ? "Nächster Monat" : "Next month"} onClick={() => shiftMonth(1)}>
          <Icon name="chevron_right" />
        </button>
      </div>
      <div className="calendar-week" aria-hidden="true">
        {weekStart().map((day) => (
          <span key={day.toISOString()}>{weekday.format(day)}</span>
        ))}
      </div>
      <div className="calendar-grid" role="grid">
        {cells.map((iso, index) =>
          iso ? (
            <button
              key={iso}
              id={`cal-${iso}`}
              type="button"
              role="gridcell"
              className={iso === today ? "calendar-day is-today" : "calendar-day"}
              disabled={iso < today}
              aria-selected={iso === value}
              aria-current={iso === today ? "date" : undefined}
              onClick={() => onPick(iso)}
            >
              {Number(iso.slice(8))}
            </button>
          ) : (
            <span key={`empty-${index}`} />
          ),
        )}
      </div>
    </div>
  );
}

function monthCells(year: number, month: number): (string | null)[] {
  const first = new Date(year, month - 1, 1);
  const lead = (first.getDay() + 6) % 7;
  const count = daysInMonth(year, month);
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= count; day++) cells.push(`${year}-${pad(month)}-${pad(day)}`);
  return cells;
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function weekStart(): Date[] {
  const monday = new Date(2024, 0, 1);
  return Array.from({ length: 7 }, (_, index) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index));
}
