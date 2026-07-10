"use client";

import { motion } from "framer-motion";
import { SectionHeading } from "./ui/SectionHeading";
import { skillsMatrix } from "@/data/portfolio";

const container = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.05 },
  },
};

const pill = {
  hidden: { opacity: 0, y: 10, scale: 0.9 },
  visible: { opacity: 1, y: 0, scale: 1 },
};

export function SkillsMatrix() {
  return (
    <section id="skills" className="relative px-6 py-28 sm:py-36">
      <div className="mx-auto max-w-4xl">
        <SectionHeading
          eyebrow="Skills"
          title="The stack I reach for."
          description="Organized by domain rather than proficiency — context matters more than a rating out of ten."
        />

        <div className="flex flex-col gap-8">
          {skillsMatrix.map((category) => (
            <div key={category.label} className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:gap-6">
              <h3 className="w-full shrink-0 font-mono text-xs uppercase tracking-[0.2em] text-white/40 sm:w-44">
                {category.label}
              </h3>
              <motion.div
                variants={container}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-60px" }}
                className="flex flex-wrap gap-2.5"
              >
                {category.skills.map((skill) => (
                  <motion.span
                    key={skill}
                    variants={pill}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-sm text-white/75 transition-colors hover:border-cyan-glow/40 hover:text-white"
                  >
                    {skill}
                  </motion.span>
                ))}
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}