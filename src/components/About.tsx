"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";
import { personalInfo } from "@/data/portfolio";

export function About() {
  return (
    <section id="about" className="relative px-6 py-28 sm:py-36">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-14 md:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="order-2 md:order-1"
        >
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-glow/80">
            About
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Currently building at the edge of infra and interfaces.
          </h2>
          <p className="mt-6 text-base leading-relaxed text-white/55">{personalInfo.bio}</p>

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <GraduationCap className="mt-0.5 shrink-0 text-violet-glow" size={22} />
            <div>
              <p className="text-sm font-medium text-white/85">
                {personalInfo.education.degree}
              </p>
              <p className="mt-1 text-sm text-white/45">{personalInfo.education.institution}</p>
              <p className="mt-1 font-mono text-xs text-cyan-glow/80">
                CGPA: {personalInfo.education.cgpa}
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.15 }}
          className="order-1 md:order-2"
        >
          <div className="group relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-2xl border border-white/10">
            <div className="absolute -inset-px -z-10 rounded-2xl bg-gradient-to-br from-cyan-glow/30 to-violet-glow/30 opacity-0 blur-md transition-opacity duration-500 group-hover:opacity-60" />
            <Image
              src={personalInfo.image}
              alt={`Portrait of ${personalInfo.name}`}
              fill
              sizes="(max-width: 768px) 90vw, 400px"
              className="object-cover grayscale transition-all duration-700 ease-out group-hover:grayscale-0 group-hover:scale-[1.03]"
              priority
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}