"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import {
  workExperience,
  positionsOfResponsibility,
  type WorkExperienceItem,
  type PorItem,
} from "@/data/portfolio";

type TimelineEntry = (WorkExperienceItem | PorItem) & { kind: string };

// Work first, then POR — in that order, per the brief.
const timeline: TimelineEntry[] = [
  ...workExperience.map((item) => ({ ...item, kind: "Work Experience" })),
  ...positionsOfResponsibility.map((item) => ({ ...item, kind: "Position of Responsibility" })),
];

const count = timeline.length;

// Wave geometry — purely abstract units, scaled to the real container via
// preserveAspectRatio="none", so it stays proportionally correct no matter
// how many timeline entries exist.
const VIEWBOX_WIDTH = 400;
const BLOCK = 100; // one "unit" of vertical space per entry
const LEFT_X = 70;
const RIGHT_X = 330;
const MID_X = VIEWBOX_WIDTH / 2;

function anchorX(index: number) {
  return index % 2 === 0 ? RIGHT_X : LEFT_X;
}

function buildWavePath() {
  const points: { x: number; y: number }[] = [{ x: MID_X, y: 0 }];
  for (let i = 0; i < count; i++) {
    points.push({ x: anchorX(i), y: (i + 0.5) * BLOCK });
  }
  points.push({ x: MID_X, y: count * BLOCK });

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpY = (prev.y + curr.y) / 2;
    d += ` C ${prev.x} ${cpY}, ${curr.x} ${cpY}, ${curr.x} ${curr.y}`;
  }
  return d;
}

const WAVE_PATH = buildWavePath();

function CurveLine({ scrollYProgress }: { scrollYProgress: MotionValue<number> }) {
  const pathLength = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const dashoffset = useTransform(pathLength, (v) => 1 - v);

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${count * BLOCK}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      fill="none"
    >
      <motion.path
        d={WAVE_PATH}
        stroke="#ff5800"
        strokeWidth="3"
        strokeLinecap="round"
        style={{ pathLength, strokeDashoffset: dashoffset }}
      />
    </svg>
  );
}

function TimelineCard({ entry, index }: { entry: TimelineEntry; index: number }) {
  const bulgesRight = index % 2 === 0;
  const cardSide: "left" | "right" = bulgesRight ? "left" : "right";
  const topPct = ((index + 0.5) / count) * 100;
  const dotLeftPct = (anchorX(index) / VIEWBOX_WIDTH) * 100;

  return (
    <>
      {/* Marker dot on the line itself, at the anchor point */}
      <span
        className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff5800] shadow-[0_0_0_4px_rgba(255,88,0,0.15)]"
        style={{ top: `${topPct}%`, left: `${dotLeftPct}%` }}
        aria-hidden
      />
      <motion.div
        initial={{ opacity: 0, x: cardSide === "left" ? -60 : 60 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-120px" }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className={`absolute w-[45%] max-w-sm -translate-y-1/2 rounded-2xl border border-black/10 bg-white/70 p-6 shadow-sm backdrop-blur-sm ${
          cardSide === "left" ? "left-0" : "right-0"
        }`}
        style={{ top: `${topPct}%` }}
      >
        <span className="rounded-full bg-[#ff5800]/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wide text-[#ff5800]">
          {entry.kind}
        </span>
        <p className="mt-3 font-mono text-xs uppercase tracking-widest text-black/40">
          {entry.period}
        </p>
        <h3 className="mt-1 text-lg font-semibold text-black">{entry.role}</h3>
        <p className="text-sm text-black/60">{entry.org}</p>
        <ul className="mt-3 flex flex-col gap-1.5">
          {entry.highlights.map((h) => (
            <li key={h} className="text-sm leading-relaxed text-black/55">
              {h}
            </li>
          ))}
        </ul>
      </motion.div>
    </>
  );
}

export function ExperienceTimeline() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
  target: ref,
  offset: ["start 85%", "end end"],
});

  return (
    <section id="experience" className="relative w-full bg-[#f5f4f3] px-4 text-black">
      <div className="mx-auto max-w-2xl pb-16 pt-28 text-center sm:pt-36">
        <span className="font-mono text-xs uppercase tracking-[0.3em] text-[#ff5800]">
          Experience &amp; Leadership
        </span>
        <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Where the work happened.
        </h2>
        <p className="mt-4 text-base text-black/50">Scroll to follow the line.</p>
      </div>

      {/* Desktop: scroll-linked curve + alternating cards */}
      <div
        ref={ref}
        className="relative mx-auto hidden max-w-3xl md:block"
        style={{ height: `${count * 100}vh` }}
      >
        <CurveLine scrollYProgress={scrollYProgress} />
        {timeline.map((entry, index) => (
          <TimelineCard key={entry.role} entry={entry} index={index} />
        ))}
      </div>

      {/* Mobile: simple stacked cards, no curve, no oversized scroll zone */}
      <div className="mx-auto flex max-w-md flex-col gap-6 pb-24 md:hidden">
        {timeline.map((entry) => (
          <motion.div
            key={entry.role}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="rounded-2xl border border-black/10 bg-white/70 p-6 shadow-sm"
          >
            <span className="rounded-full bg-[#ff5800]/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wide text-[#ff5800]">
              {entry.kind}
            </span>
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-black/40">
              {entry.period}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-black">{entry.role}</h3>
            <p className="text-sm text-black/60">{entry.org}</p>
            <ul className="mt-3 flex flex-col gap-1.5">
              {entry.highlights.map((h) => (
                <li key={h} className="text-sm leading-relaxed text-black/55">
                  {h}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </section>
  );
}