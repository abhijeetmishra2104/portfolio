"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { Highlighted } from "./ui/Highlighted";
import { personalInfo } from "@/data/portfolio";

const EASE = [0.22, 1, 0.36, 1] as const;

export function About() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  // Subtle parallax: the photo drifts slower than the page scroll.
  const imageY = useTransform(scrollYProgress, [0, 1], [60, -60]);
  const lineHeight = useTransform(scrollYProgress, [0.1, 0.6], ["0%", "100%"]);

  const { about } = personalInfo;

  return (
    <section
      id="about"
      ref={ref}
      className="relative w-full overflow-hidden bg-surface px-6 py-28 text-ink sm:py-40"
    >
      {/* Connecting thread — visually links this section to the curve in Experience below */}
      <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-rule md:block">
        <motion.div style={{ height: lineHeight }} className="w-px bg-brand/40" />
      </div>

      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-16 md:grid-cols-[1.1fr_0.9fr] md:gap-20">
        {/* Text column */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-sm text-brand-text">01</span>
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-ink-subtle">
              About
            </span>
          </div>

          {/* Sans/serif mix: the nouns are set in the display serif so the
              headline has a focal point instead of one flat weight. */}
          <h2 className="mt-5 text-4xl font-bold leading-[1.05] tracking-tighter sm:text-5xl">
            Building at the edge of
            <br />
            <span className="font-display font-normal italic tracking-normal text-brand">
              infra
            </span>{" "}
            <span className="text-ink-faint">&amp;</span>{" "}
            <span className="font-display font-normal italic tracking-normal">
              interfaces
            </span>
            .
          </h2>

          {/* The closing statement, promoted out of the paragraph and set large
              in the serif — this is the line that earns the reader. */}
          <p className="mt-8 font-display text-2xl leading-snug text-ink sm:text-[1.75rem]">
            &ldquo;{about.lead}&rdquo;
          </p>

          {/* Body copy: bigger, darker and looser than before. The old setting
              was 16px at ~55% opacity, which is what made it skippable. */}
          <p className="mt-7 max-w-xl text-[1.0625rem] leading-[1.75] text-ink/80">
            <Highlighted text={about.body} terms={about.highlights} />
          </p>

          {/* Editorial stat row instead of a boxed card */}
          <div className="mt-10 flex flex-col gap-6 border-t border-rule pt-6 sm:flex-row sm:gap-12">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-faint">
                Currently studying
              </p>
              <p className="mt-1.5 text-sm font-medium text-ink">
                {personalInfo.education.degree}
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {personalInfo.education.institution}
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-faint">
                CGPA
              </p>
              <p className="mt-1.5 font-display text-3xl leading-none text-brand">
                {personalInfo.education.cgpa}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Image column — offset frame, layered card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.15 }}
          className="relative mx-auto w-full max-w-sm"
        >
          <div className="absolute -bottom-4 -right-4 h-full w-full rounded-2xl border-2 border-brand/70 sm:-bottom-5 sm:-right-5" />

          <div className="group relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-rule bg-ink/5">
            <motion.div style={{ y: imageY }} className="absolute inset-0 -m-6">
              <Image
                src={personalInfo.image}
                alt={`Portrait of ${personalInfo.name}`}
                fill
                sizes="(max-width: 768px) 90vw, 400px"
                className="object-cover"
                priority
              />
            </motion.div>
          </div>

          <span className="absolute -top-3 left-4 rounded-full bg-brand px-3 py-1 font-mono text-[11px] uppercase tracking-wide text-white shadow-sm">
            IIIT Bhagalpur
          </span>
        </motion.div>
      </div>
    </section>
  );
}
