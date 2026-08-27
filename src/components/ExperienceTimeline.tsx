"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

import { Highlighted } from "./ui/Highlighted";
import { SectionHeading } from "./ui/SectionHeading";
import {
  AS_OF,
  workExperience,
  positionsOfResponsibility,
  type WorkExperienceItem,
  type PorItem,
} from "@/data/portfolio";

const EASE = [0.22, 1, 0.36, 1] as const;

type Kind = "Work" | "Leadership";
type TimelineEntry = (WorkExperienceItem | PorItem) & { kind: Kind };

// Work first, then leadership. That ordering also happens to be strictly
// reverse-chronological by start date, which is what lets the year rail below
// count down cleanly instead of jumping about.
const timeline: TimelineEntry[] = [
  ...workExperience.map((item) => ({ ...item, kind: "Work" as const })),
  ...positionsOfResponsibility.map((item) => ({ ...item, kind: "Leadership" as const })),
];

const count = timeline.length;

// ---------------------------------------------------------------------------
// Time.
//
// The substance of this section is that the roles OVERLAP — an internship ran
// inside a coordinator term, a mentorship overlapped both, and the current job
// runs alongside the coordinator role still. The previous design rendered five
// isolated cards on a decorative curve and hid all of that. Everything below
// exists to put the real spans on one shared scale so the concurrency shows.
// ---------------------------------------------------------------------------

/** Months since year 0, from a "YYYY-MM" string. */
function toMonths(value: string) {
  const [y, m] = value.split("-").map(Number);
  return y * 12 + (m - 1);
}

function formatDuration(months: number) {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts: string[] = [];
  if (y) parts.push(`${y} yr${y > 1 ? "s" : ""}`);
  if (m) parts.push(`${m} mo${m > 1 ? "s" : ""}`);
  return parts.join(" ") || "1 mo";
}

const asOfMonths = toMonths(AS_OF);

const spans = timeline.map((entry) => {
  const start = toMonths(entry.start);
  const end = entry.end ? toMonths(entry.end) : asOfMonths;
  return { start, end, months: end - start + 1, ongoing: !entry.end };
});

const axisStart = Math.min(...spans.map((s) => s.start));
const axisEnd = Math.max(asOfMonths, ...spans.map((s) => s.end));
const axisRange = Math.max(1, axisEnd - axisStart);

const fraction = (m: number) => (m - axisStart) / axisRange;

const firstYear = Math.floor(axisStart / 12);
const lastYear = Math.floor(axisEnd / 12);

/** Other entries whose span intersects this one. */
function concurrentWith(index: number) {
  const me = spans[index];
  return timeline
    .filter((_, i) => {
      if (i === index) return false;
      const other = spans[i];
      return other.start <= me.end && me.start <= other.end;
    })
    .map((entry) => entry.org.replace(/\s*\(Remote\)$/, ""));
}

// ---------------------------------------------------------------------------
// The shared scale each card draws its own span against, so two cards can be
// compared at a glance rather than by reading dates.
// ---------------------------------------------------------------------------

function SpanBar({ index, active }: { index: number; active: boolean }) {
  const span = spans[index];
  const left = fraction(span.start) * 100;
  const right = fraction(span.end) * 100;
  const isWork = timeline[index].kind === "Work";

  const fill = isWork
    ? active
      ? "bg-brand"
      : "bg-brand/45"
    : active
      ? "bg-ink"
      : "bg-ink/35";

  return (
    <div className="relative mt-5" aria-hidden>
      <div className="relative h-1.5 w-full rounded-full bg-ink/[0.07]">
        {/* Year ticks, so the bar reads against a real scale */}
        {Array.from({ length: lastYear - firstYear + 1 }, (_, i) => {
          const year = firstYear + i;
          const at = fraction(year * 12) * 100;
          if (at < 0 || at > 100) return null;
          return (
            <span
              key={year}
              style={{ left: `${at}%` }}
              className="absolute -top-1 h-3.5 w-px bg-ink/15"
            />
          );
        })}

        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.2 }}
          style={{
            left: `${left}%`,
            width: `${Math.max(right - left, 2.5)}%`,
            transformOrigin: "left",
          }}
          className={`absolute inset-y-0 rounded-full transition-colors duration-base ${fill}`}
        />
      </div>

      <div className="mt-2 flex justify-between font-mono text-[10px] text-ink-faint">
        <span>{firstYear}</span>
        <span>{span.ongoing ? "now" : lastYear}</span>
      </div>
    </div>
  );
}

function CardBody({
  entry,
  index,
  active,
}: {
  entry: TimelineEntry;
  index: number;
  active: boolean;
}) {
  const span = spans[index];
  const overlaps = concurrentWith(index);
  const isWork = entry.kind === "Work";

  return (
    <>
      {/* Oversized ghost numeral — gives every card a masthead, and keeps the
          sequence legible while scrolling past at speed. */}
      <span
        aria-hidden
        className="pointer-events-none absolute right-4 top-0 select-none font-display text-[5.5rem] leading-none text-ink/[0.06]"
      >
        {String(index + 1).padStart(2, "0")}
      </span>

      <div className="relative flex items-center gap-2">
        <span
          aria-hidden
          className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
            isWork ? "bg-brand" : "border-2 border-ink"
          }`}
        />
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-subtle">
          {entry.kind}
        </span>
      </div>

      <p className="relative mt-4 font-mono text-xs uppercase tracking-widest text-ink-subtle">
        {entry.period}
        <span className="mx-1.5 text-ink-faint">·</span>
        <span className="text-brand-text">{formatDuration(span.months)}</span>
      </p>

      <h3 className="relative mt-1 text-xl font-bold leading-tight tracking-tight text-ink">
        {entry.role}
      </h3>

      <p className="relative font-display text-lg italic leading-snug text-brand-text">
        {entry.org}
      </p>

      <SpanBar index={index} active={active} />

      <ul className="mt-5 flex flex-col gap-2.5">
        {entry.highlights.map((h) => (
          <li
            key={h}
            className="flex gap-2.5 text-[0.9375rem] leading-relaxed text-ink/80"
          >
            <span
              aria-hidden
              className="mt-[0.62em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
            />
            <span>
              <Highlighted text={h} />
            </span>
          </li>
        ))}
      </ul>

      {overlaps.length > 0 && (
        <p className="relative mt-5 border-t border-rule pt-3 font-mono text-[10px] uppercase tracking-wider text-ink-faint">
          Concurrent with{" "}
          <span className="text-ink-subtle">{overlaps.join(" · ")}</span>
        </p>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Desktop.
//
// Cards flow naturally and the spine is drawn to fit them, rather than the old
// arrangement where every entry was pinned to a fixed 100vh slot. With card
// heights ranging 428–789px that fixed pitch made entries 01 and 02 overlap by
// 134px while leaving 221px voids further down. Measuring the laid-out cards
// and building the curve from those positions removes both problems.
// ---------------------------------------------------------------------------

const VIEWBOX_WIDTH = 400;
const VIEWBOX_HEIGHT = 1000;
const LEFT_X = 70;
const RIGHT_X = 330;
const MID_X = VIEWBOX_WIDTH / 2;

/** Cards alternate sides; the curve bulges toward the opposite margin. */
const anchorX = (index: number) => (index % 2 === 0 ? RIGHT_X : LEFT_X);

function buildWavePath(anchors: number[]) {
  if (anchors.length === 0) return "";

  const points = [{ x: MID_X, y: 0 }];
  anchors.forEach((fraction, i) => {
    points.push({ x: anchorX(i), y: fraction * VIEWBOX_HEIGHT });
  });
  points.push({ x: MID_X, y: VIEWBOX_HEIGHT });

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpY = (prev.y + curr.y) / 2;
    d += ` C ${prev.x} ${cpY}, ${curr.x} ${cpY}, ${curr.x} ${curr.y}`;
  }
  return d;
}

function CurveLine({
  anchors,
  scrollYProgress,
}: {
  anchors: number[];
  scrollYProgress: MotionValue<number>;
}) {
  const pathLength = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const dashoffset = useTransform(pathLength, (v) => 1 - v);
  const d = buildWavePath(anchors);
  if (!d) return null;

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      fill="none"
      aria-hidden
    >
      {/* Ghost of the full route, so what lies ahead is implied not blank */}
      <path d={d} stroke="var(--rule)" strokeWidth="2" />
      <motion.path
        d={d}
        stroke="var(--brand)"
        strokeWidth="3"
        strokeLinecap="round"
        style={{ pathLength, strokeDashoffset: dashoffset }}
      />
    </svg>
  );
}

function TimelineCard({
  entry,
  index,
  active,
  onActivate,
  cardRef,
}: {
  entry: TimelineEntry;
  index: number;
  active: boolean;
  onActivate: (index: number) => void;
  cardRef: (el: HTMLElement | null) => void;
}) {
  const localRef = useRef<HTMLElement | null>(null);
  // Deriving the active card from raw scroll progress is guesswork once cards
  // have uneven heights — each card asks whether it is crossing the middle
  // band of the viewport instead, which is exact regardless of layout.
  const inCentre = useInView(localRef, { margin: "-45% 0px -45% 0px" });

  useEffect(() => {
    if (inCentre) onActivate(index);
  }, [inCentre, index, onActivate]);

  const onLeft = index % 2 === 0;

  return (
    <div className={`flex w-full ${onLeft ? "justify-start" : "justify-end"}`}>
      <motion.article
        ref={(el) => {
          localRef.current = el;
          cardRef(el);
        }}
        initial={{ opacity: 0, x: onLeft ? -60 : 60 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6, ease: EASE }}
        className="w-[47%] max-w-md"
      >
        <motion.div
          animate={{ scale: active ? 1 : 0.97, opacity: active ? 1 : 0.62 }}
          transition={{ duration: 0.4, ease: EASE }}
          className={`relative overflow-hidden rounded-2xl bg-surface-raised/90 p-6 backdrop-blur-sm transition-[border-color,box-shadow] duration-base ${
            active ? "border-2 border-ink shadow-hard-lg" : "border-2 border-rule"
          }`}
        >
          <CardBody entry={entry} index={index} active={active} />
        </motion.div>
      </motion.article>
    </div>
  );
}

export function ExperienceTimeline() {
  const trackRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLElement | null)[]>([]);
  const [anchors, setAnchors] = useState<number[]>([]);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start 80%", "end 70%"],
  });

  // Measure where the cards actually landed, as fractions of the track, and
  // rebuild the curve from that. Re-runs whenever a card reflows — a longer
  // bullet list or a narrower window changes every position below it.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      const box = track.getBoundingClientRect();
      if (box.height === 0) return;
      const next = cardEls.current.map((el) => {
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return (r.top - box.top + r.height / 2) / box.height;
      });
      setAnchors((prev) =>
        prev.length === next.length &&
        prev.every((v, i) => Math.abs(v - next[i]) < 0.0015)
          ? prev
          : next
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    cardEls.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const [activeIndex, setActiveIndex] = useState(0);
  const handleActivate = useCallback((index: number) => {
    setActiveIndex((prev) => (prev === index ? prev : index));
  }, []);

  const activeYear = timeline[activeIndex].start.slice(0, 4);

  return (
    <section
      id="experience"
      className="relative w-full overflow-hidden bg-surface px-4 pb-28 pt-28 text-ink sm:pt-36"
    >
      <SectionHeading
        index="02"
        eyebrow="Experience & Leadership"
        title="Where the work happened."
        subtitle={`${count} roles across ${lastYear - firstYear + 1} years — several of them running at the same time.`}
      />

      <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-6 rounded-full bg-brand" aria-hidden />
          Work
        </span>
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-6 rounded-full bg-ink" aria-hidden />
          Leadership
        </span>
        <span className="text-ink-faint">
          {firstYear}&ndash;{lastYear}
        </span>
      </div>

      {/* Year rail. Replaces the old field of abstract shapes with the one
          piece of ambient information that helps a reader: which year they're
          standing in, and how far through they are. */}
      <div className="pointer-events-none sticky top-0 z-0 hidden h-0 md:block">
        <div className="flex h-screen items-center justify-between px-[2%]">
          <motion.span
            key={activeYear}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="select-none font-display text-[7rem] leading-none text-ink/[0.07] lg:text-[9.5rem]"
            aria-hidden
          >
            {activeYear}
          </motion.span>
          <span
            className="select-none font-mono text-xs uppercase tracking-[0.3em] text-ink-faint [writing-mode:vertical-rl]"
            aria-hidden
          >
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(count).padStart(2, "0")}
          </span>
        </div>
      </div>

      {/* Desktop: cards in flow, spine fitted to them */}
      <div
        ref={trackRef}
        className="relative mx-auto mt-16 hidden max-w-4xl flex-col gap-20 md:flex"
      >
        <CurveLine anchors={anchors} scrollYProgress={scrollYProgress} />

        {/* Spine markers, positioned from the same measurements as the curve */}
        {anchors.map((fraction, i) => (
          <motion.span
            key={timeline[i].role}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand"
            animate={{
              width: i === activeIndex ? 18 : 12,
              height: i === activeIndex ? 18 : 12,
              boxShadow:
                i === activeIndex
                  ? "0 0 0 8px rgba(255,88,0,0.16)"
                  : "0 0 0 4px rgba(255,88,0,0.10)",
            }}
            transition={{ duration: 0.35, ease: EASE }}
            style={{
              top: `${fraction * 100}%`,
              left: `${(anchorX(i) / VIEWBOX_WIDTH) * 100}%`,
            }}
            aria-hidden
          />
        ))}

        {timeline.map((entry, index) => (
          <TimelineCard
            key={entry.role}
            entry={entry}
            index={index}
            active={index === activeIndex}
            onActivate={handleActivate}
            cardRef={(el) => {
              cardEls.current[index] = el;
            }}
          />
        ))}
      </div>

      {/* Mobile: a stacked ledger with year headers, so it keeps the same
          chronological spine the desktop view gets from the curve. */}
      <div className="mx-auto flex max-w-md flex-col gap-6 px-2 pt-12 md:hidden">
        {timeline.map((entry, index) => {
          const year = entry.start.slice(0, 4);
          const prevYear = index > 0 ? timeline[index - 1].start.slice(0, 4) : null;

          return (
            <div key={entry.role} className="flex flex-col gap-6">
              {year !== prevYear && (
                <div className="flex items-center gap-3 pt-2">
                  <span className="font-display text-3xl leading-none text-ink/25">
                    {year}
                  </span>
                  <span className="h-px flex-1 bg-rule" aria-hidden />
                </div>
              )}

              <motion.article
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, ease: EASE }}
                className="relative overflow-hidden rounded-2xl border-2 border-ink bg-surface-raised/90 p-6 shadow-hard-sm"
              >
                <CardBody entry={entry} index={index} active />
              </motion.article>
            </div>
          );
        })}
      </div>
    </section>
  );
}
