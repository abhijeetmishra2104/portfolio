"use client";

import Image from "next/image";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowUpRight, BadgeCheck } from "lucide-react";

import { SectionHeading } from "./ui/SectionHeading";
import { certifications } from "@/data/portfolio";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * A single credential. Two things carry the interaction:
 *
 *  - pointer-tracked 3D tilt, sprung so it settles rather than snapping;
 *  - a specular sheen whose centre follows the pointer, which is what sells
 *    the card as a physical, laminated thing rather than a rectangle.
 *
 * Both are disabled under prefers-reduced-motion, where the card falls back
 * to a plain lift on hover.
 */
function CertCard({
  cert,
  index,
}: {
  cert: (typeof certifications)[number];
  index: number;
}) {
  const reduced = useReducedMotion() === true;

  // Raw pointer-derived targets; the springs below follow them, so the card
  // settles instead of snapping. Set the SOURCE values, never the springs.
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);

  const spring = { stiffness: 220, damping: 22, mass: 0.6 };
  const rotateX = useSpring(tiltX, spring);
  const rotateY = useSpring(tiltY, spring);
  const sheenX = useSpring(glowX, { stiffness: 150, damping: 20 });
  const sheenY = useSpring(glowY, { stiffness: 150, damping: 20 });

  // A white sheen is invisible on a white card, so the highlight is a brand
  // tint laid over the surface instead of a blend-mode gloss.
  const sheen = useMotionTemplate`radial-gradient(360px circle at ${sheenX}% ${sheenY}%, rgba(255,88,0,0.16), rgba(255,88,0,0) 60%)`;

  function handleMove(e: React.PointerEvent<HTMLAnchorElement>) {
    if (reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    // Invert Y so pushing the pointer up tips the card away from the viewer.
    tiltX.set(-ny * 12);
    tiltY.set(nx * 14);
    glowX.set((nx + 0.5) * 100);
    glowY.set((ny + 0.5) * 100);
  }

  function reset() {
    tiltX.set(0);
    tiltY.set(0);
    glowX.set(50);
    glowY.set(50);
  }

  return (
    <motion.li
      // The deal-out: every card starts collapsed onto the same spot, fanned
      // like a held hand, then settles into its grid slot.
      initial={
        reduced
          ? { opacity: 0 }
          : { opacity: 0, y: 48, scale: 0.9, rotate: index % 2 === 0 ? -7 : 7 }
      }
      whileInView={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.65, ease: EASE, delay: reduced ? 0 : index * 0.07 }}
      style={{ perspective: 900 }}
      className="list-none"
    >
      <motion.a
        href={cert.link}
        target="_blank"
        rel="noopener noreferrer"
        onPointerMove={handleMove}
        onPointerLeave={reset}
        onBlur={reset}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="group relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-ink bg-surface-raised transition-shadow duration-base ease-out hover:shadow-hard-lg focus-visible:shadow-hard-lg"
      >
        {/* Badge / certificate artwork */}
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden border-b-2 border-ink bg-ink/[0.04]">
          <Image
            src={cert.image}
            alt=""
            fill
            sizes="(max-width: 640px) 88vw, (max-width: 1024px) 44vw, 300px"
            className="object-contain p-5 transition-transform duration-slow ease-out group-hover:scale-[1.06]"
          />

          {/* Year, pinned to the artwork corner */}
          <span className="absolute right-2.5 top-2.5 rounded-full border border-rule bg-surface-raised/90 px-2 py-0.5 font-mono text-[10px] text-ink-muted backdrop-blur-sm">
            {cert.year}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-4">
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-brand-text">
            <BadgeCheck size={11} aria-hidden />
            {cert.issuer}
          </span>

          <h3 className="text-sm font-bold leading-snug tracking-tight">
            {cert.title}
          </h3>

          <span className="mt-auto inline-flex items-center gap-1 pt-2 font-mono text-[10px] uppercase tracking-wide text-ink-subtle transition-colors duration-fast group-hover:text-brand-text">
            Verify
            <ArrowUpRight
              size={11}
              aria-hidden
              className="transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </span>
        </div>

        {/* Specular sheen. Sits above the content but ignores the pointer, and
            only appears while the card is hovered or keyboard-focused. */}
        {!reduced && (
          <motion.span
            aria-hidden
            style={{ backgroundImage: sheen }}
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-base group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        )}
      </motion.a>
    </motion.li>
  );
}

export function Certifications() {
  return (
    <section
      id="certifications"
      className="relative w-full overflow-hidden bg-surface py-28 text-ink sm:py-36"
    >
      <SectionHeading
        index="06"
        eyebrow="Certifications"
        title="Verified, not just claimed."
        subtitle={`${certifications.length} credentials, each one linking straight to its issuer.`}
      />

      <ul className="mx-auto mt-16 grid w-full max-w-6xl grid-cols-1 gap-5 px-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {certifications.map((cert, i) => (
          <CertCard key={cert.title} cert={cert} index={i} />
        ))}
      </ul>
    </section>
  );
}
