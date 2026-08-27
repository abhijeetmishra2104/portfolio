import type { ReactNode } from "react";

/**
 * Draws a marker swipe under phrases inside a block of prose.
 *
 * Two modes:
 *  - pass `terms` to highlight an explicit list of phrases (About);
 *  - pass nothing and every numeric metric is highlighted automatically
 *    (Experience, where the numbers are the substance).
 *
 * The swipe is painted as a background gradient rather than a padded box.
 * Horizontal padding would widen the inline box and leave a visible gap before
 * a following comma or full stop.
 */

export const MARK =
  "box-decoration-clone bg-gradient-to-t from-brand/30 to-brand/30 bg-[length:100%_0.4em] bg-bottom bg-no-repeat font-semibold text-ink";

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * A number, optionally decimal, optionally suffixed with % or +.
 *
 * Group 1 captures the preceding boundary character so the pattern can reject
 * digits that are part of a name — the "1" in "GLP-1", the "2" in "Cloudflare
 * R2", the "27" in "Batch '27". A lookbehind would express this more directly
 * but is unsupported on Safari below 16.4, where it throws at construction and
 * would take the whole page down.
 */
const METRIC = /(^|[^\w\-'])(\d+(?:[.,]\d+)*(?:\s*%|\s*\+)?)/g;

interface Segment {
  text: string;
  marked: boolean;
}

function segmentByMetric(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;

  for (const m of text.matchAll(METRIC)) {
    const boundary = m[1];
    const metric = m[2];
    const start = (m.index ?? 0) + boundary.length;

    if (start > last) out.push({ text: text.slice(last, start), marked: false });
    out.push({ text: metric, marked: true });
    last = start + metric.length;
  }

  if (last < text.length) out.push({ text: text.slice(last), marked: false });
  return out;
}

function segmentByTerms(text: string, terms: string[]): Segment[] {
  if (terms.length === 0) return [{ text, marked: false }];
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "g");
  return text
    .split(pattern)
    .filter(Boolean)
    .map((part) => ({ text: part, marked: terms.includes(part) }));
}

export function Highlighted({
  text,
  terms,
}: {
  text: string;
  /** Omit to auto-highlight numeric metrics instead. */
  terms?: string[];
}): ReactNode {
  const segments = terms ? segmentByTerms(text, terms) : segmentByMetric(text);

  return (
    <>
      {segments.map((seg, i) =>
        seg.marked ? (
          <span key={i} className={MARK}>
            {seg.text}
          </span>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}
