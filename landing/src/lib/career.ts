import { content } from '../content';

// The career journey: one stop per role, at evenly spaced points of the
// career progress (director.career). The 3D layer writes where the active
// stop is on screen; the HTML overlay reads it to draw its leader line.

export const STOPS = content.experience.stops;
export const STOP_COUNT = STOPS.length;

const FIRST = 0.12;
const STEP = (1 - 2 * FIRST) / (STOP_COUNT - 1);

/** Career progress at which stop i is closest to centre stage. */
export const stopAt = (i: number) => FIRST + i * STEP;

/** The stop whose panel is up at career progress c, or -1 before, between none, and after. */
export function activeStop(c: number) {
  if (c <= 0.02 || c >= 0.985) return -1;
  const i = Math.round((c - FIRST) / STEP);
  return Math.max(0, Math.min(STOP_COUNT - 1, i));
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** 'Aug 2024' → year and month; '2025' → the year alone. */
function point(text: string) {
  const m = text.match(/^(?:([A-Za-z]{3})[a-z]*\s+)?(\d{4})$/);
  if (!m) return null;
  return { y: Number(m[2]), m: m[1] ? MONTHS.indexOf(m[1].toLowerCase()) : -1 };
}

/**
 * A stop's standing, from its period: whether it is current, and how long it
 * has run, counting both end months ('Now · 5 months', '9 months', '2 years').
 * A period that gives only a year has no length to count.
 */
export function statusOf(period: string, today = new Date()) {
  const [from = '', to = ''] = period.split('—').map((part) => part.trim());
  const now = /present/i.test(to);
  const a = point(from);
  const b = now ? { y: today.getFullYear(), m: today.getMonth() } : point(to);
  const months = a && b && a.m >= 0 && b.m >= 0 ? (b.y - a.y) * 12 + (b.m - a.m) + 1 : 0;
  const years = Math.round(months / 6) / 2;
  const length = months <= 0 ? '' : months < 12 ? `${months} month${months === 1 ? '' : 's'}` : `${years} year${years === 1 ? '' : 's'}`;
  return { now, label: now ? (length ? `Now · ${length}` : 'Now') : length };
}

/**
 * A course of study as a flight: 'Aug 2023 — Jul 2027 (expected)' → where it
 * starts and ends, how far along it is today (0..1, counting both end months)
 * and which year of how many that is. Null if the period is not two months.
 */
export function flightOf(period: string, today = new Date()) {
  const [from = '', to = ''] = period.split('—').map((part) => part.replace(/\(.*\)/, '').trim());
  const a = point(from);
  const b = point(to);
  if (!a || !b || a.m < 0 || b.m < 0) return null;
  const months = (b.y - a.y) * 12 + (b.m - a.m) + 1;
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const elapsed = (today.getFullYear() - a.y) * 12 + (today.getMonth() - a.m) + (today.getDate() - 1) / daysInMonth;
  const done = Math.max(0, Math.min(1, elapsed / months));
  const years = Math.max(1, Math.round(months / 12));
  const year = Math.max(1, Math.min(years, Math.floor(elapsed / 12) + 1));
  const label = done >= 1 ? 'Completed' : done <= 0 ? `Starts ${from}` : `Now · year ${year} of ${years}`;
  return { from, to, done, years, year, label, expected: /expected/i.test(period) && done < 1 };
}

/** 'Aug 2024 — Apr 2025' → "Aug ’24"; '2025 — Present' → '2025'. */
export function startOf(period: string) {
  const m = period.match(/^([A-Za-z]{3})?\s*(\d{4})/);
  if (!m) return '';
  return m[1] ? `${m[1]} ’${m[2].slice(2)}` : m[2];
}

type Listener = () => void;

export const careerView = {
  /** True while the journey is on screen. */
  on: false,
  /** Active stop, -1 for none. */
  active: -1,
  /** Screen position (CSS px) of the active stop's body, and its radius on screen. */
  x: 0,
  y: 0,
  r: 0,
  /** Which side of the view the active body is on: 1 right, -1 left. */
  side: 1,
  /** Portrait layout: bodies above, panel below. */
  portrait: false,
  listeners: new Set<Listener>(),
};

export function onCareer(fn: Listener) {
  careerView.listeners.add(fn);
  return () => {
    careerView.listeners.delete(fn);
  };
}
