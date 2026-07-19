"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { personalInfo } from "@/data/portfolio";

export function About() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  // Subtle parallax: the photo drifts slower than the page scroll.
  const imageY = useTransform(scrollYProgress, [0, 1], [60, -60]);
  const lineHeight = useTransform(scrollYProgress, [0.1, 0.6], ["0%", "100%"]);

  return (
    <section
      id="about"
      ref={ref}
      className="relative w-full overflow-hidden bg-[#f5f4f3] px-6 py-28 text-black sm:py-40"
    >
      {/* Connecting thread — visually links this section to the curve in Experience below */}
      <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-black/[0.06] md:block">
        <motion.div
          style={{ height: lineHeight }}
          className="w-px bg-[#ff5800]/40"
        />
      </div>

      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-16 md:grid-cols-[1.1fr_0.9fr] md:gap-20">
        {/* Text column */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-sm text-[#ff5800]">01</span>
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/40">
              About
            </span>
          </div>

          <h2 className="mt-5 text-4xl font-bold leading-[1.05] tracking-tighter sm:text-5xl">
            Building at the edge of
            <br />
            infra <span className="text-[#ff5800]">&</span> interfaces.
          </h2>

          <p className="mt-7 max-w-lg text-base leading-relaxed text-black/55">
            {personalInfo.bio}
          </p>

          {/* Editorial stat row instead of a boxed card */}
          <div className="mt-10 flex flex-col gap-6 border-t border-black/10 pt-6 sm:flex-row sm:gap-12">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-black/35">
                Currently studying
              </p>
              <p className="mt-1.5 text-sm font-medium text-black/85">
                {personalInfo.education.degree}
              </p>
              <p className="mt-0.5 text-sm text-black/50">
                {personalInfo.education.institution}
              </p>
            </div>
            <div className="relative -left-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-black/35">
                CGPA
              </p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#ff5800]">
                {personalInfo.education.cgpa}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Image column — offset frame, skiper/vengeance-style layered card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.15 }}
          className="relative mx-auto w-full max-w-sm"
        >
          {/* Offset outline sitting behind the photo */}
          <div className="absolute -bottom-4 -right-4 h-full w-full rounded-2xl border-2 border-[#ff5800]/70 sm:-bottom-5 sm:-right-5" />

          <div className="group relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-black/10 bg-black/5">
            <motion.div style={{ y: imageY }} className="absolute inset-0 -m-6">
              <Image
                src={personalInfo.image}
                alt={`Portrait of ${personalInfo.name}`}
                fill
                sizes="(max-width: 768px) 90vw, 400px"
                className="object-cover transition-all duration-700 ease-out "
                priority
              />
            </motion.div>
          </div>

          <span className="absolute -top-3 left-4 rounded-full bg-[#ff5800] px-3 py-1 font-mono text-[11px] uppercase tracking-wide text-white shadow-sm">
            IIIT Bhagalpur
          </span>
        </motion.div>
      </div>
    </section>
  );
}