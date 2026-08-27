"use client";

import { useRef } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowRight, ArrowUpRight, FileText } from "lucide-react";
import { MARK } from "./ui/Highlighted";
import { SystemDiagram } from "./hero/SystemDiagram";
import { personalInfo } from "@/data/portfolio";

const EASE = [0.22, 1, 0.36, 1] as const;

/** One source for the masthead lines and the ticker below them. */
const ROLES = ["Full-Stack Engineer", "Web3 Developer", "Systems Architect"];
const MARQUEE_TEXT = `${ROLES.join(" — ").toUpperCase()} — `;

const STATS = [
  { value: "500+", label: "DSA problems solved" },
  { value: "45%", label: "faster API response" },
  { value: "300+", label: "students mentored" },
  { value: "99.9%", label: "backend uptime" },
];

/**
 * The cursor as a drafting instrument rather than a coloured glow.
 *
 * The previous version washed a 35%-opacity orange radial across everything
 * under the pointer, which fought the brand colour already carrying the
 * headline and the packets. This does the opposite: it adds no colour at all.
 *
 * Two things track the pointer — hairline guides ruled across the full frame,
 * and a lens that reveals a finer grid beneath the blueprint, as though you
 * were moving a magnifier over a technical drawing. Both are pure ink, so the
 * orange stays reserved for the things that matter.
 */
function CursorProbe({
  x,
  y,
}: {
  x: ReturnType<typeof useMotionValue<number>>;
  y: ReturnType<typeof useMotionValue<number>>;
}) {
  const reduced = useReducedMotion() === true;
  const springConfig = { stiffness: 260, damping: 32, mass: 0.35 };
  const sx = useSpring(x, springConfig);
  const sy = useSpring(y, springConfig);

  const lens = useMotionTemplate`radial-gradient(170px circle at ${sx}px ${sy}px, #000 0%, #000 32%, transparent 74%)`;

  if (reduced) return null;

  return (
    <>
      {/* Finer grid, revealed only under the lens */}
      <motion.div
        aria-hidden
        style={{
          maskImage: lens,
          WebkitMaskImage: lens,
          backgroundImage:
            "linear-gradient(var(--rule) 1px, transparent 1px), linear-gradient(90deg, var(--rule) 1px, transparent 1px)",
          backgroundSize: "19px 19px",
        }}
        className="pointer-events-none absolute inset-0 z-[25] opacity-70"
      />

      {/* Drafting guides */}
      <motion.div
        aria-hidden
        style={{ y: sy }}
        className="pointer-events-none absolute inset-x-0 top-0 z-[25] h-px bg-ink/[0.13]"
      />
      <motion.div
        aria-hidden
        style={{ x: sx }}
        className="pointer-events-none absolute inset-y-0 left-0 z-[25] w-px bg-ink/[0.13]"
      />

      {/* The point itself */}
      <motion.div
        aria-hidden
        style={{ x: sx, y: sy }}
        className="pointer-events-none absolute left-0 top-0 z-[25]"
      >
        <span className="absolute -left-[3px] -top-[3px] block h-1.5 w-1.5 rounded-full bg-ink/30" />
      </motion.div>
    </>
  );
}

// ---------------------------------------------------------------------------
// The closing statement.
//
// The three domains are pulled out of the tagline and marked, and everything
// else is split to the word, so the line can arrive a piece at a time instead
// of as one block of text. Tokens are derived from `personalInfo.tagline` —
// the sentence is never written out twice.
// ---------------------------------------------------------------------------

const DOMAINS = ["Full-Stack Engineering", "Web3", "Systems Architecture"];

interface Token {
  text: string;
  mark: boolean;
  /** False for punctuation, which must hug the word before it. */
  space: boolean;
}

function tokenise(tagline: string): Token[] {
  const escaped = DOMAINS.map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = tagline.split(new RegExp(`(${escaped.join("|")})`, "g")).filter(Boolean);

  const tokens: Token[] = [];
  for (const part of parts) {
    if (DOMAINS.includes(part)) {
      tokens.push({ text: part, mark: true, space: true });
    } else {
      for (const word of part.split(/\s+/).filter(Boolean)) {
        tokens.push({ text: word, mark: false, space: !/^[,.;:!?]/.test(word) });
      }
    }
  }
  if (tokens.length > 0) tokens[0].space = false;
  return tokens;
}

const STATEMENT = tokenise(personalInfo.tagline);

/**
 * One unit of the reveal: rises, sharpens and fades in across its own slice of
 * the scroll. Blur is what makes it read as arriving rather than just fading.
 */
function Reveal({
  progress,
  from,
  to,
  className,
  children,
}: {
  progress: MotionValue<number>;
  from: number;
  to: number;
  className?: string;
  children: React.ReactNode;
}) {
  const opacity = useTransform(progress, [from, to], [0, 1]);
  const y = useTransform(progress, [from, to], [34, 0]);
  const blurPx = useTransform(progress, [from, to], [10, 0]);
  const filter = useMotionTemplate`blur(${blurPx}px)`;

  return (
    <motion.span
      style={{ opacity, y, filter }}
      className={`inline-block will-change-transform ${className ?? ""}`}
    >
      {children}
    </motion.span>
  );
}

export function Hero() {
  const targetRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: targetRef });
  const introOpacity = useTransform(scrollYProgress, [0, 0.16], [1, 0]);
  // Once the landing has faded it must stop taking clicks, or it keeps
  // covering the statement beneath it.
  const introPointer = useTransform(scrollYProgress, (p) =>
    p > 0.17 ? "none" : "auto"
  );
  // The brand rule sweeps across between the name and the statement.
  const ruleScaleX = useTransform(scrollYProgress, [0.42, 0.56], [0, 1]);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // A real 3D scene rather than a flat parallax. The cursor tilts the whole
  // stage; the circuit sits behind the picture plane and the masthead in front
  // of it, so they separate in depth as the stage turns. Rotations are shared
  // and the translateZ does the work — that is what makes it read as one space
  // rather than two layers sliding independently.
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const spring = { stiffness: 55, damping: 18, mass: 0.7 };
  const rotateX = useSpring(tiltX, spring);
  const rotateY = useSpring(tiltY, spring);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
    tiltX.set(-py * 9);
    tiltY.set(px * 12);
  }

  function resetTilt() {
    tiltX.set(0);
    tiltY.set(0);
  }

  return (
    <>
      <div
        id="home"
        ref={targetRef}
        className="relative z-0 h-[300vh] w-full bg-surface text-ink"
      >
        {/* ---------------------------------------------------------------
            The landing.

            The circuit behind this type is not ornament: it is the shape of
            the systems in this portfolio — a request queued rather than
            handled synchronously, worked, persisted, cached, returned. The
            type stands inside its own architecture.
            --------------------------------------------------------------- */}
        <motion.div
          style={{
            opacity: introOpacity,
            pointerEvents: introPointer,
            perspective: 1400,
            perspectiveOrigin: "50% 45%",
          }}
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
          className="absolute inset-x-0 top-0 z-20 h-screen overflow-hidden"
        >
          {/* Blueprint grid */}
          <div
            aria-hidden
            className="absolute inset-0 z-0"
            style={{
              backgroundImage:
                "linear-gradient(var(--rule) 1px, transparent 1px), linear-gradient(90deg, var(--rule) 1px, transparent 1px)",
              backgroundSize: "76px 76px",
              maskImage:
                "radial-gradient(ellipse 90% 70% at 50% 45%, #000 30%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 90% 70% at 50% 45%, #000 30%, transparent 100%)",
            }}
          />

          <motion.div
            style={{
              rotateX,
              rotateY,
              z: -150,
              scale: 1.107,
              transformStyle: "preserve-3d",
              transformPerspective: 1400,
            }}
            className="absolute inset-x-0 bottom-[128px] top-[78px]"
          >
            <SystemDiagram />
          </motion.div>

          <CursorProbe x={mouseX} y={mouseY} />

          {/* Clearing behind the type, so the circuit reads as depth behind it */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                "radial-gradient(ellipse 40% 24% at 50% 47%, var(--surface) 45%, transparent 100%)",
            }}
          />

          {/* Masthead */}
          <div className="relative z-30 flex h-full flex-col items-center justify-center px-6 pb-[132px] pt-24">
            {/* Only the type tilts. The buttons below sit outside this 3D
                context so their hit-testing stays exact. */}
            <motion.div
              style={{
                rotateX,
                rotateY,
                z: 55,
                scale: 0.96,
                transformStyle: "preserve-3d",
                transformPerspective: 1400,
              }}
              className="flex flex-col items-center"
            >
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="mt-8 font-mono text-xs uppercase tracking-[0.55em] text-ink-subtle sm:text-sm"
            >
              {personalInfo.name}
            </motion.p>

            {/* Three roles, three treatments: solid, outlined, brand. Each
                line is masked and slid up rather than faded — the crop is
                what makes it read as typeset rather than animated. */}
            <h2 className="mt-4 text-center font-black uppercase leading-[0.92] tracking-tighter">
              {ROLES.map((role, i) => (
                <span key={role} className="block overflow-hidden py-[0.06em]">
                  <motion.span
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    transition={{
                      duration: 0.95,
                      delay: 0.45 + i * 0.12,
                      ease: EASE,
                    }}
                    className="block text-[clamp(1.7rem,5vw,4.1rem)]"
                    style={
                      i === 1
                        ? {
                            WebkitTextStroke: "2px var(--ink)",
                            color: "transparent",
                          }
                        : i === 2
                          ? { color: "var(--brand)" }
                          : { color: "var(--ink)" }
                    }
                  >
                    {role}
                  </motion.span>
                </span>
              ))}
            </h2>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1.05, ease: EASE }}
              className="mt-10 flex flex-wrap items-center justify-center gap-3"
            >
              <a
                href="#projects"
                className="group inline-flex items-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3 text-sm font-semibold text-surface shadow-hard-sm transition-transform duration-fast ease-out hover:-translate-y-0.5"
              >
                View the work
                <ArrowRight
                  size={16}
                  aria-hidden
                  className="transition-transform duration-fast group-hover:translate-x-0.5"
                />
              </a>
              <a
                href={personalInfo.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-full border-2 border-ink bg-surface-raised px-6 py-3 text-sm font-semibold transition-transform duration-fast ease-out hover:-translate-y-0.5"
              >
                <FileText size={16} aria-hidden />
                View resume
                <ArrowUpRight
                  size={15}
                  aria-hidden
                  className="transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </a>
            </motion.div>
          </div>

          {/* Proof strip — the real numbers, sitting on the system they came from */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.3 }}
            className="absolute inset-x-0 bottom-[52px] z-30 hidden justify-center gap-10 px-24 sm:flex lg:gap-16"
          >
            {STATS.map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-2">
                <span className="font-display text-2xl leading-none text-brand lg:text-3xl">
                  {stat.value}
                </span>
                <span className="max-w-[13ch] font-mono text-[10px] uppercase leading-tight tracking-wide text-ink-subtle">
                  {stat.label}
                </span>
              </div>
            ))}
          </motion.div>

          {/* Status ticker */}
          <div className="absolute inset-x-0 bottom-0 z-30 border-y-2 border-ink bg-ink py-2.5">
            <div className="flex w-max animate-marquee whitespace-nowrap">
              {[0, 1].map((i) => (
                <span
                  key={i}
                  className="px-3 font-mono text-[11px] uppercase tracking-[0.25em] text-brand"
                  aria-hidden={i === 1}
                >
                  {MARQUEE_TEXT.repeat(6)}
                </span>
              ))}
            </div>
          </div>

          {/* Scroll cue */}
          <motion.a
            href="#about"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5, duration: 0.6 }}
            className="group absolute bottom-[52px] left-6 z-30 hidden flex-col items-center gap-2 sm:flex lg:left-10"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-ink-subtle transition-colors group-hover:text-brand-text">
              Scroll
            </span>
            <motion.span
              animate={{ scaleY: [0.25, 1, 0.25] }}
              transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
              className="h-8 w-[2px] origin-top rounded-full bg-brand"
            />
          </motion.a>
        </motion.div>

        {/* The statement. Held in place while it assembles itself. */}
        <div className="pointer-events-none sticky top-0 z-10 flex h-screen items-center px-6">
          <div className="mx-auto w-full max-w-5xl">
            <Reveal
              progress={scrollYProgress}
              from={0.2}
              to={0.3}
              className="font-mono text-[11px] uppercase tracking-[0.4em] text-ink-subtle"
            >
              {personalInfo.education.institution.split(",")[0]}
            </Reveal>

            <h1 className="mt-6">
              {/* One clean accessible name; the visual pieces below are
                  decorative fragments of the same sentence. */}
              <span className="sr-only">
                {personalInfo.name} — {personalInfo.tagline}
              </span>

              <span
                aria-hidden
                className="block text-[clamp(2.75rem,9vw,7rem)] font-black leading-[0.88] tracking-tighter text-ink"
              >
                {personalInfo.name.split(" ").map((word, i) => (
                  <Reveal
                    key={word}
                    progress={scrollYProgress}
                    from={0.24 + i * 0.05}
                    to={0.36 + i * 0.05}
                    className={i === 1 ? "text-brand" : undefined}
                  >
                    {word}
                    {i === 0 ? "\u00A0" : null}
                  </Reveal>
                ))}
              </span>

              <motion.span
                aria-hidden
                style={{ scaleX: ruleScaleX }}
                className="my-7 block h-[3px] w-full origin-left bg-brand sm:my-9"
              />

              <span
                aria-hidden
                className="block max-w-4xl font-display text-[clamp(1.35rem,3.4vw,2.6rem)] italic leading-[1.25] text-ink/85"
              >
                {STATEMENT.map((token, i) => (
                  <Reveal
                    key={`${token.text}-${i}`}
                    progress={scrollYProgress}
                    from={0.54 + i * 0.035}
                    to={0.66 + i * 0.035}
                    className={token.mark ? MARK : undefined}
                  >
                    {token.space && i > 0 ? "\u00A0" : null}
                    {token.text}
                  </Reveal>
                ))}
              </span>
            </h1>
          </div>
        </div>
      </div>
    </>
  );
}