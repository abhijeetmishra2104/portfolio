import { useEffect, useState } from 'react';
import saved from '../data/github.json';

// What GitHub says: the newest repositories and the year's contribution
// calendar. The site starts from the copy saved at its last deploy
// (src/data/github.json) and asks /api/github for the live answer.

export interface Repo {
  name: string;
  description: string | null;
  language: string | null;
  pushedAt: string;
  url: string;
  stars: number;
}
export interface Github {
  /** When GitHub was read. */
  at: string;
  /** `count` is every public repository; `list` the newest projects among them, the last push first. */
  repos: { count: number; list: Repo[] };
  /** A count for every day from `from` on, a year of them. */
  year: { from: string; counts: number[] };
}

const isRepos = (v: unknown): v is Github['repos'] => {
  const r = v as Github['repos'] | null;
  return !!r && typeof r.count === 'number' && Array.isArray(r.list) && r.list.length > 0 && r.list.every((x) => typeof x?.name === 'string' && typeof x.url === 'string' && typeof x.pushedAt === 'string');
};
const isYear = (v: unknown): v is Github['year'] => {
  const y = v as Github['year'] | null;
  return !!y && /^\d{4}-\d\d-\d\d$/.test(y.from) && Array.isArray(y.counts) && y.counts.length >= 300 && y.counts.every((c) => Number.isFinite(c));
};

/** The live answer, asked for once a visit. Each half is null where it could not be had. */
let asked: Promise<{ at: string; repos: Github['repos'] | null; year: Github['year'] | null } | null> | null = null;
const ask = () =>
  (asked ??= fetch('/api/github', { headers: { Accept: 'application/json' } })
    .then((res) => (res.ok && (res.headers.get('content-type') ?? '').includes('json') ? res.json() : null))
    .then((body) => (body && typeof body.at === 'string' ? { at: body.at as string, repos: isRepos(body.repos) ? body.repos : null, year: isYear(body.year) ? body.year : null } : null))
    .catch(() => null));

/** GitHub's figures: the saved copy at once, the live ones when they arrive. `live` says which is showing. */
export function useGithub(): { data: Github; live: boolean } {
  const [state, setState] = useState<{ data: Github; live: boolean }>({ data: saved as Github, live: false });
  useEffect(() => {
    let gone = false;
    void ask().then((fresh) => {
      if (gone || !fresh || !fresh.repos || !fresh.year) return;
      setState({ data: { at: fresh.at, repos: fresh.repos, year: fresh.year }, live: true });
    });
    return () => {
      gone = true;
    };
  }, []);
  return state;
}

// ---------- the calendar ----------

export interface Day {
  date: string;
  count: number;
  /** 0 for a day with nothing, then 1 to 4: 1–3, 4–9, 10–29 and 30 or more. */
  level: 0 | 1 | 2 | 3 | 4;
}
export interface Calendar {
  /** Columns of seven, Sunday first; the first and last may be short. */
  weeks: { key: string; days: (Day | null)[] }[];
  /** Where each month's name goes: the column (from 1) holding its first day. */
  months: { column: number; name: string }[];
  total: number;
  active: number;
  /** The longest run of days in a row with a contribution. */
  streak: number;
  busiest: Day;
}

const DAY = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// GitHub's own steps are a share of the busiest day, which one very busy day flattens; these are fixed.
const levelOf = (count: number): Day['level'] => (count === 0 ? 0 : count < 4 ? 1 : count < 10 ? 2 : count < 30 ? 3 : 4);

export function calendarOf(year: Github['year']): Calendar {
  const start = Date.parse(`${year.from}T00:00:00Z`);
  const days: Day[] = year.counts.map((count, i) => ({ date: new Date(start + i * DAY).toISOString().slice(0, 10), count, level: levelOf(count) }));
  const lead = new Date(start).getUTCDay();
  const cells: (Day | null)[] = [...Array<null>(lead).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const weeks: Calendar['weeks'] = [];
  const months: Calendar['months'] = [];
  for (let w = 0; w < cells.length / 7; w++) {
    const week = cells.slice(w * 7, w * 7 + 7);
    weeks.push({ key: week.find((d) => d)?.date ?? `w${w}`, days: week });
    const first = week.find((d) => d?.date.endsWith('-01'));
    if (first) months.push({ column: w + 1, name: MONTHS[Number(first.date.slice(5, 7)) - 1] });
  }
  let streak = 0;
  let run = 0;
  for (const d of days) {
    run = d.count ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  return {
    weeks,
    months,
    total: days.reduce((sum, d) => sum + d.count, 0),
    active: days.filter((d) => d.count).length,
    streak,
    busiest: days.reduce((a, b) => (b.count > a.count ? b : a)),
  };
}

/** "14 Nov" for a date written 2026-11-14. */
export const shortDate = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

/** How long ago a moment was, in the fewest words: "just now", "12 min ago", "3 h ago", else its date. */
export function agoOf(iso: string, now = Date.now()) {
  const min = Math.round((now - Date.parse(iso)) / 60_000);
  if (min < 2) return 'just now';
  if (min < 60) return `${min} min ago`;
  if (min < 60 * 24) return `${Math.round(min / 60)} h ago`;
  return shortDate(iso.slice(0, 10));
}

/** When a repository was last pushed to, by the calendar: "Today", "Yesterday", "6 days ago", else its month. */
export function pushedOf(iso: string, now = new Date()) {
  const then = new Date(iso);
  const days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(then.getFullYear(), then.getMonth(), then.getDate())) / DAY);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return `${MONTHS[then.getMonth()]} ${then.getFullYear()}`;
}
