"use client";

import { motion } from "framer-motion";
import { ElasticStack } from "./ui/ElasticStack";
import { skillsMatrix } from "@/data/portfolio";

export function SkillsMatrix() {
  return (
    <section id="skills" className="relative w-full bg-[#f5f4f3] px-6 py-28 text-black sm:py-36">
      <div className="mx-auto max-w-3xl pb-16 text-center">
        <div className="flex items-center justify-center gap-3">
          <span className="font-mono text-sm text-[#ff5800]">05</span>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/40">
            Skills
          </span>
        </div>
        <h2 className="mt-5 text-4xl font-bold tracking-tighter sm:text-5xl">
          The stack I reach for.
        </h2>
        <p className="mt-4 text-base text-black/50">
          Organized by domain. Hover a mark to see what it is.
        </p>
      </div>

      <div className="mx-auto flex max-w-4xl flex-col gap-14">
        {skillsMatrix.map((category, catIdx) => (
          <motion.div
            key={category.label}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: "easeOut", delay: catIdx * 0.05 }}
            className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-10"
          >
            <div className="flex w-full shrink-0 items-center gap-2 sm:w-48 sm:flex-col sm:items-start sm:gap-1">
              <span className="font-mono text-xs text-[#ff5800]">
                {String(catIdx + 1).padStart(2, "0")}
              </span>
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-black/40">
                {category.label}
              </h3>
            </div>

            <div className="flex w-full justify-center sm:justify-start">
              <ElasticStack
                items={category.skills.map((skill) => ({
                  id: skill.name,
                  image: skill.logo,
                  name: skill.name,
                }))}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}