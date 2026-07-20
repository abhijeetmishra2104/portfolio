"use client";

import { useRef } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import ReactLenis from "lenis/react";
import { personalInfo } from "@/data/portfolio";

const MARQUEE_TEXT =
  "FULL-STACK ENGINEER — WEB3 DEVELOPER — SYSTEMS ARCHITECT — ";

const STATS = [
  { value: "500+", label: "DSA problems solved", top: "18%", left: "6%", rotate: -6 },
  { value: "45%", label: "faster API response", top: "68%", left: "8%", rotate: 4 },
  { value: "300+", label: "students mentored", top: "22%", left: "80%", rotate: 5 },
  { value: "99.9%", label: "backend uptime", top: "66%", left: "78%", rotate: -4 },
];

function CursorSpotlight({
  x,
  y,
}: {
  x: ReturnType<typeof useMotionValue<number>>;
  y: ReturnType<typeof useMotionValue<number>>;
}) {
  const springX = useSpring(x, { stiffness: 120, damping: 20, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 120, damping: 20, mass: 0.4 });
  const background = useMotionTemplate`radial-gradient(360px circle at ${springX}px ${springY}px, rgba(255,88,0,0.35), transparent 70%)`;

  return (
    <motion.div
      style={{ background }}
      className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply"
      aria-hidden
    />
  );
}

function StatCallout({
  value,
  label,
  top,
  left,
  rotate,
  delay,
}: {
  value: string;
  label: string;
  top: string;
  left: string;
  rotate: number;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, rotate: rotate * 2 }}
      animate={{
        opacity: 1,
        y: [0, -8, 0],
        rotate: [rotate - 1.5, rotate + 1.5, rotate - 1.5],
      }}
      transition={{
        opacity: { duration: 0.7, delay, ease: "easeOut" },
        y: { duration: 5, repeat: Infinity, ease: "easeInOut", delay: delay + 0.6 },
        rotate: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: delay + 0.6 },
      }}
      style={{ top, left }}
      className="absolute hidden flex-col items-start sm:flex"
    >
      <span className="text-5xl font-black tracking-tighter text-black lg:text-6xl">
        {value}
      </span>
      <span className="mt-1 max-w-[14ch] font-mono text-[11px] uppercase tracking-wide text-black/45">
        {label}
      </span>
    </motion.div>
  );
}

export function Hero() {
  const targetRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: targetRef });
  const yMotionValue = useTransform(scrollYProgress, [0, 1], [487, 0]);
  const transform = useMotionTemplate`rotateX(30deg) translateY(${yMotionValue}px) translateZ(10px)`;
  const introOpacity = useTransform(scrollYProgress, [0, 0.16], [1, 0]);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  return (
    <ReactLenis root>
      <div
        id="home"
        ref={targetRef}
        className="relative z-0 h-[300vh] w-screen bg-[#f5f4f3] text-black"
      >
        {/* Opening scene */}
        <motion.div
          style={{ opacity: introOpacity }}
          onMouseMove={handleMouseMove}
          className="absolute inset-x-0 top-0 flex h-screen flex-col items-center justify-center overflow-hidden"
        >
          <CursorSpotlight x={mouseX} y={mouseY} />

          {/* Giant outlined name, filling the background */}
          <h1
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2 select-none whitespace-nowrap text-[26vw] font-black uppercase leading-none tracking-tighter"
            style={{
              WebkitTextStroke: "2px rgba(0,0,0,0.16)",
              color: "rgba(0,0,0,0.035)",
            }}
          >
            {personalInfo.name.split(" ")[0]}
          </h1>

          {/* Rotated marquee band, swinging like a pendulum.
              Positioning (centering) lives on this outer div via Tailwind's
              translate utilities. Framer Motion's `animate` writes directly
              to the inline `transform` style, which would otherwise clobber
              those translate classes — so rotation is isolated on the inner
              motion.div instead, leaving this wrapper's transform untouched. */}
          <div className="absolute left-1/2 top-[38%] z-20 w-[160%] -translate-x-1/2 -translate-y-1/2">
            <motion.div
              animate={{ rotate: [-5, -2, -5] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "50% 50%" }}
              className="overflow-hidden border-y-2 border-black bg-black py-4 shadow-[0_12px_0_0_rgba(0,0,0,0.08)]"
            >
              <div className="flex w-max animate-marquee whitespace-nowrap">
                {[0, 1].map((i) => (
                  <span
                    key={i}
                    className="px-4 text-3xl font-black uppercase tracking-tight text-[#ff5800] sm:text-5xl"
                  >
                    {MARQUEE_TEXT.repeat(4)}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>

          <StatCallout {...STATS[0]} delay={0.2} />
          <StatCallout {...STATS[1]} delay={0.35} />
          <StatCallout {...STATS[2]} delay={0.5} />
          <StatCallout {...STATS[3]} delay={0.65} />

          {/* Status pill */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="absolute top-[14%] z-20 flex items-center gap-2 rounded-full border-2 border-black bg-white px-4 py-1.5 font-mono text-xs uppercase tracking-widest shadow-[3px_3px_0_0_#ff5800]"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff5800] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff5800]" />
            </span>
            Open to work
          </motion.div>

          {/* Scroll cue */}
          <motion.a
            href="#about"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="group absolute bottom-10 z-20 flex flex-col items-center gap-4"
          >
            <span className="text-xs font-bold uppercase tracking-[0.3em] text-black transition-colors group-hover:text-[#ff5800]">
              Scroll to explore
            </span>
            <motion.div
              animate={{ scaleY: [0.3, 1, 0.3] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              className="h-14 w-[3px] origin-top rounded-full bg-[#ff5800]"
            />
          </motion.a>
        </motion.div>

        {/* Scroll-revealed name */}
        <div
          className="sticky top-0 mx-auto flex items-center justify-center bg-transparent py-20"
          style={{ transformStyle: "preserve-3d", perspective: "200px" }}
        >
          <motion.div
            style={{ transformStyle: "preserve-3d", transform }}
            className="font-sans w-full max-w-4xl px-6 text-center text-6xl font-bold tracking-tighter text-[#ff5800]"
          >
            {personalInfo.name} — {personalInfo.tagline}
          </motion.div>
        </div>
      </div>
    </ReactLenis>
  );
}