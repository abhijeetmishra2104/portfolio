"use client";

import { motion } from "framer-motion";

interface SectionHeadingProps {
  /** Two-digit section number, e.g. "04". */
  index: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
}

/**
 * The one heading treatment used by every section. Sections previously each
 * inlined their own copy of this block, which is how the numbering and the
 * type scale drifted apart between them.
 */
export function SectionHeading({
  index,
  eyebrow,
  title,
  subtitle,
  align = "center",
}: SectionHeadingProps) {
  const centered = align === "center";

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`mx-auto max-w-3xl px-6 ${centered ? "text-center" : "text-left"}`}
    >
      <div className={`flex items-baseline gap-3 ${centered ? "justify-center" : ""}`}>
        <span className="font-mono text-sm text-brand-text">{index}</span>
        <span className="font-mono text-xs uppercase tracking-[0.3em] text-ink-subtle">
          {eyebrow}
        </span>
      </div>

      <h2 className="mt-5 text-balance text-4xl font-bold tracking-tighter sm:text-5xl">
        {title}
      </h2>

      {subtitle && (
        <p className="mt-4 text-pretty text-base leading-relaxed text-ink-muted">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
