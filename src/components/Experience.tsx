"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SectionHeading } from "./ui/SectionHeading";
import {
  workExperience,
  positionsOfResponsibility,
  type WorkExperienceItem,
  type PorItem,
} from "@/data/portfolio";

type Tab = "work" | "por";

function TimelineList({ items }: { items: (WorkExperienceItem | PorItem)[] }) {
  return (
    <div className="relative pl-8">
      <motion.svg
        className="absolute left-0 top-0 h-full w-6"
        viewBox="0 0 24 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        <motion.line
          x1="1"
          y1="0"
          x2="1"
          y2="100"
          vectorEffect="non-scaling-stroke"
          stroke="url(#timelineGradient)"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        />
        <defs>
          <linearGradient id="timelineGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4DE8E0" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
      </motion.svg>

      <div className="flex flex-col gap-12">
        {items.map((item, idx) => (
          <motion.div
            key={item.role}
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, delay: idx * 0.12, ease: "easeOut" }}
            className="relative"
          >
            <span className="absolute -left-[38px] top-1.5 h-3 w-3 rounded-full border-2 border-cyan-glow bg-base shadow-[0_0_12px_rgba(77,232,224,0.6)]" />
            <p className="font-mono text-xs uppercase tracking-widest text-white/40">
              {item.period}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-white">{item.role}</h3>
            <p className="text-sm text-violet-glow/90">{item.org}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {item.highlights.map((h) => (
                <li key={h} className="text-sm leading-relaxed text-white/55">
                  {h}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function Experience() {
  const [tab, setTab] = useState<Tab>("work");

  return (
    <section id="experience" className="relative px-6 py-28 sm:py-36">
      <div className="mx-auto max-w-3xl">
        <SectionHeading
          eyebrow="Experience"
          title="Where the work happened."
          description="Professional experience and the positions of responsibility that shaped how I lead."
        />

        <div className="mb-12 inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {(
            [
              { key: "work", label: "Work Experience" },
              { key: "por", label: "Positions of Responsibility" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                tab === t.key ? "text-black" : "text-white/60 hover:text-white"
              }`}
            >
              {tab === t.key && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-glow to-violet-glow"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            <TimelineList items={tab === "work" ? workExperience : positionsOfResponsibility} />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}