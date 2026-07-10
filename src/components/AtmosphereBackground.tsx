"use client";

import { motion } from "framer-motion";

/**
 * Lightweight, GPU-cheap ambient background: two soft, off-screen blurred
 * gradient orbs (cyan + violet) with a barely-perceptible drift, layered over
 * a faint dot-grid. Deliberately avoids a canvas/particle library so the page
 * stays fast and Lighthouse-friendly.
 */
export function AtmosphereBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-base">
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.6) 0.5px, transparent 0.5px)",
          backgroundSize: "28px 28px",
        }}
      />
      <motion.div
        className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-cyan-glow/20 blur-[120px]"
        animate={{ x: [0, 30, 0], y: [0, 20, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-52 -right-40 h-[36rem] w-[36rem] rounded-full bg-violet-glow/20 blur-[130px]"
        animate={{ x: [0, -25, 0], y: [0, -15, 0] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-grid-fade" />
    </div>
  );
}