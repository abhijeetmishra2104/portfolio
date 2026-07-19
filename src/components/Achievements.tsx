"use client";

import { motion } from "framer-motion";
import { Trophy } from "lucide-react";
import { SectionHeading } from "./ui/SectionHeading";
import { achievements } from "@/data/portfolio";

const container = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08 },
  },
};

const card = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export function Achievements() {
  return (
    <section id="achievements" className="relative px-6 py-28 sm:py-36">
      <div className="mx-auto max-w-5xl">
        <SectionHeading
          eyebrow="Achievements"
          title="Milestones worth mentioning."
          description="Recognitions and wins along the way."
        />

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-1 gap-6 sm:grid-cols-2"
        >
          {achievements.map((achievement) => (
            <motion.div
              key={achievement.title}
              variants={card}
              transition={{ duration: 0.5, ease: "easeOut" }}
              whileHover={{ scale: 1.02 }}
              className="group relative flex flex-col rounded-2xl border border-white/10 bg-white/[0.02] p-6 transition-shadow duration-300 hover:shadow-[0_20px_60px_-15px_rgba(139,92,246,0.25)]"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]">
                  <Trophy className="text-cyan-glow" size={18} />
                </div>
                {achievement.tag && (
                  <span className="rounded-full border border-violet-glow/30 bg-violet-glow/10 px-3 py-1 font-mono text-[11px] text-violet-glow">
                    {achievement.tag}
                  </span>
                )}
              </div>

              <h3 className="text-lg font-semibold text-white">{achievement.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-white/55">
                {achievement.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}