"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Trophy } from "lucide-react";
import { achievements, type Achievement } from "@/data/portfolio";

function StackCard({
  achievement,
  index,
  total,
  progressRef,
}: {
  achievement: Achievement;
  index: number;
  total: number;
  progressRef: React.RefObject<HTMLDivElement>;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: cardRef,
    container: progressRef,
    offset: ["start start", "end start"],
  });

  // Each card shrinks slightly more than the one before it, so the stack
  // fans out visually as it compresses — later cards end up smaller.
  const targetScale = 1 - (total - index) * 0.04;
  const scale = useTransform(scrollYProgress, [0, 1], [1, targetScale]);
  const opacity = useTransform(scrollYProgress, [0, 0.8, 1], [1, 1, 0.4]);

  const idx = String(index + 1).padStart(2, "0");

  return (
    <div
      ref={cardRef}
      className="sticky top-16 flex h-screen items-center justify-center px-6"
      style={{ zIndex: index }}
    >
      <motion.div
        style={{ scale, opacity }}
        className="
        relative
        flex
        min-h-[560px]
        w-full
        max-w-4xl
        flex-col
        overflow-hidden
        rounded-[2rem]
        border-2
        border-black
        bg-[#f5f4f3]
        p-8
        shadow-[10px_10px_0_0_#ff5800]
        sm:p-12
        "
      >
        {/* Giant ghost index number in the background */}
        <span className="pointer-events-none absolute -right-4 -top-10 select-none font-mono text-[11rem] font-bold leading-none text-black/[0.04] sm:text-[14rem]">
          {idx}
        </span>

        <div className="relative flex items-start justify-between gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-black bg-[#ff5800]">
            <Trophy className="text-white" size={24} />
          </div>
          {achievement.tag && (
            <span className="rounded-full border-2 border-black bg-white px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-black">
              {achievement.tag}
            </span>
          )}
        </div>

        <h3 className="relative mt-8 text-3xl font-bold leading-tight tracking-tight text-black sm:text-4xl">
          {achievement.title}
        </h3>

        <DescriptionWithLink achievement={achievement} />

        <div className="relative mt-auto flex items-center gap-3 border-t-2 border-black/10 pt-5">
          <span className="font-mono text-xs uppercase tracking-widest text-black/40">
            {achievement.date}
          </span>
          <span className="ml-auto font-mono text-xs text-black/30">
            {idx} / {String(total).padStart(2, "0")}
          </span>
        </div>
      </motion.div>
    </div>
  );
}

function DescriptionWithLink({ achievement }: { achievement: Achievement }) {
  const { description, link } = achievement;

  if (!link) {
    return (
      <p className="relative mt-4 max-w-xl text-base leading-relaxed text-black/60">
        {description}
      </p>
    );
  }

  const idx = description.indexOf(link.word);
  if (idx === -1) {
    return (
      <p className="relative mt-4 max-w-xl text-base leading-relaxed text-black/60">
        {description}
      </p>
    );
  }

  const before = description.slice(0, idx);
  const after = description.slice(idx + link.word.length);

  return (
  <p className="relative mt-4 max-w-2xl text-base leading-relaxed text-black/60">
    {before}

    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-[#ff5800] underline decoration-[#ff5800]/40 underline-offset-2 transition-colors hover:decoration-[#ff5800]"
    >
      {link.word}
    </a>

    {after}
  </p>
);
}

export function Achievements() {
  const containerRef = useRef<HTMLDivElement>(null);
  const total = achievements.length;

  return (
    <section id="achievements" className="relative w-full bg-[#f5f4f3] text-black">
      <div className="mx-auto max-w-3xl px-6 pb-10 pt-28 text-center sm:pt-36">
        <div className="flex items-center justify-center gap-3">
          <span className="font-mono text-sm text-[#ff5800]">03</span>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/40">
            Achievements
          </span>
        </div>
        <h2 className="mt-5 text-4xl font-bold tracking-tighter sm:text-5xl">
          Milestones worth mentioning.
        </h2>
        <p className="mt-4 text-base text-black/50">Scroll — they stack as you go.</p>
      </div>

      <div ref={containerRef} className="relative">
        {achievements.map((achievement, index) => (
          <StackCard
            key={achievement.title}
            achievement={achievement}
            index={index}
            total={total}
            progressRef={containerRef}
          />
        ))}
      </div>
    </section>
  );
}