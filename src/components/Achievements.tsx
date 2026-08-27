"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

import { Highlighted } from "./ui/Highlighted";
import { SectionHeading } from "./ui/SectionHeading";
import { achievements, type Achievement } from "@/data/portfolio";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * A pile of cards rather than a scroll-jacked stack.
 *
 * The previous version pinned every achievement to its own full screen and
 * drove a shrink-as-you-scroll effect from `useScroll({ container })` — but
 * that container was a plain div with no overflow, so it never scrolled, the
 * progress value never left 0, and the transforms never ran. The section
 * promised "they stack as you go" and nothing stacked.
 *
 * With only three entries a pinned stack is the wrong instrument anyway: it
 * costs three viewports of scrolling to show three items. These overlap in
 * normal flow instead — dealt slightly askew like cards on a desk — and
 * straighten as they arrive. No hijacked scrolling, no extra height.
 */

/** Alternating offsets and tilts, so the pile reads as hand-placed. */
const LAYOUT = [
  { x: "0%", rotate: -1.4 },
  { x: "6%", rotate: 1.1 },
  { x: "2%", rotate: -0.8 },
];

function Description({ achievement }: { achievement: Achievement }) {
  const { description, link } = achievement;
  const className =
    "relative mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-ink/80";

  if (!link) {
    return (
      <p className={className}>
        <Highlighted text={description} />
      </p>
    );
  }

  const at = description.indexOf(link.word);
  if (at === -1) {
    return (
      <p className={className}>
        <Highlighted text={description} />
      </p>
    );
  }

  return (
    <p className={className}>
      <Highlighted text={description.slice(0, at)} />
      <a
        href={link.href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-brand-text underline decoration-brand/40 underline-offset-2 transition-colors duration-fast hover:decoration-brand"
      >
        {link.word}
      </a>
      <Highlighted text={description.slice(at + link.word.length)} />
    </p>
  );
}

function AchievementCard({
  achievement,
  index,
  total,
}: {
  achievement: Achievement;
  index: number;
  total: number;
}) {
  const { x, rotate } = LAYOUT[index % LAYOUT.length];
  const idx = String(index + 1).padStart(2, "0");

  return (
    <motion.article
      initial={{ opacity: 0, y: 48, rotate: rotate * 3, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, rotate, scale: 1 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease: EASE }}
      whileHover={{ rotate: 0, y: -6 }}
      style={{ marginLeft: x, zIndex: total - index }}
      className="group relative w-full max-w-3xl overflow-hidden rounded-[1.75rem] border-2 border-ink bg-surface-raised p-8 shadow-[10px_10px_0_0_var(--brand)] sm:p-10"
    >
      {/* Ghost numeral, matching the timeline and certificate cards */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-6 right-4 select-none font-display text-[9rem] leading-none text-ink/[0.05] sm:text-[11rem]"
      >
        {idx}
      </span>

      <div className="relative flex items-center gap-2">
        <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-subtle">
          Achievement
        </span>
        {achievement.tag && (
          <span className="ml-auto rounded-full border-2 border-ink bg-surface px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide">
            {achievement.tag}
          </span>
        )}
      </div>

      {/* The figure leads. It is the part anyone actually remembers. */}
      <div className="relative mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        {achievement.metric && (
          <span className="font-display text-[3.25rem] leading-none text-brand sm:text-[4rem]">
            {achievement.metric}
          </span>
        )}
        <h3 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
          {achievement.title}
        </h3>
      </div>

      <Description achievement={achievement} />

      <div className="relative mt-7 flex items-center gap-3 border-t border-rule pt-4">
        <span className="font-mono text-[11px] uppercase tracking-widest text-ink-subtle">
          {achievement.date}
        </span>
        {achievement.link && (
          <ArrowUpRight
            size={13}
            aria-hidden
            className="text-ink-faint transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        )}
        <span className="ml-auto font-mono text-[11px] text-ink-faint">
          {idx} / {String(total).padStart(2, "0")}
        </span>
      </div>
    </motion.article>
  );
}

export function Achievements() {
  const total = achievements.length;

  return (
    <section
      id="achievements"
      className="relative w-full overflow-hidden bg-surface py-28 text-ink sm:py-36"
    >
      <SectionHeading
        index="03"
        eyebrow="Achievements"
        title="Milestones worth mentioning."
        subtitle="Competitions, community, and a long-running habit of solving problems."
      />

      {/* Negative margins overlap the cards into a pile; hovering lifts one
          clear of the others. */}
      <div className="mx-auto mt-16 flex max-w-4xl flex-col items-start px-6">
        {achievements.map((achievement, index) => (
          <div
            key={achievement.title}
            className={index === 0 ? "w-full" : "-mt-6 w-full sm:-mt-8"}
          >
            <AchievementCard
              achievement={achievement}
              index={index}
              total={total}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
