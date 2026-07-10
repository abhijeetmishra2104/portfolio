"use client";

import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { personalInfo } from "@/data/portfolio";
import { TypewriterText } from "./TypewriterText";

function MagneticName() {
  const ref = useRef<HTMLHeadingElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 150, damping: 15, mass: 0.3 });
  const springY = useSpring(y, { stiffness: 150, damping: 15, mass: 0.3 });

  function handleMouseMove(e: React.MouseEvent<HTMLHeadingElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    x.set(relX * 0.15);
    y.set(relY * 0.25);
  }

  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.h1
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: springX, y: springY }}
      className="cursor-default text-5xl font-bold tracking-tight text-white sm:text-7xl md:text-8xl"
    >
      {personalInfo.name}
    </motion.h1>
  );
}

export function Hero() {
  const glowX = useMotionValue(0);
  const glowY = useMotionValue(0);
  const rotateX = useTransform(glowY, [-40, 40], [4, -4]);
  const rotateY = useTransform(glowX, [-40, 40], [-4, 4]);

  return (
    <section
      id="home"
      className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        style={{ rotateX, rotateY }}
        className="flex flex-col items-center"
      >
        <span className="mb-6 rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 font-mono text-xs uppercase tracking-[0.3em] text-white/50">
          Full-Stack &middot; Web3 &middot; Systems
        </span>

        <MagneticName />

        <div className="mt-6 h-8">
          <TypewriterText
            text={personalInfo.tagline}
            className="text-base font-medium text-white/60 sm:text-lg"
          />
        </div>
      </motion.div>

      <motion.a
        href="#about"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, y: [0, 8, 0] }}
        transition={{ opacity: { delay: 1.4, duration: 0.6 }, y: { delay: 1.4, duration: 2, repeat: Infinity } }}
        className="absolute bottom-10 flex flex-col items-center gap-2 text-white/40 transition-colors hover:text-cyan-glow"
        aria-label="Scroll to About section"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.3em]">Scroll</span>
        <ArrowDown size={16} />
      </motion.a>
    </section>
  );
}