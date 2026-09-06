"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import {
  Activity,
  Bot,
  Boxes,
  Braces,
  BrainCircuit,
  Layers,
  ListOrdered,
  Split,
  Table2,
  Workflow,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { LogoMarquee } from "./ui/LogoMarquee";
import { SectionHeading } from "./ui/SectionHeading";
import { skillsMatrix } from "@/data/portfolio";

/**
 * Marks for the skills with no brand asset of their own — concepts, and the
 * odd product (BullMQ) that publishes no usable logo. Referenced by key from
 * the data layer so `portfolio.ts` stays free of UI imports.
 */
const CONCEPT_ICONS: Record<string, LucideIcon> = {
  Activity,
  Bot,
  Boxes,
  Braces,
  BrainCircuit,
  Layers,
  ListOrdered,
  Split,
  Table2,
  Workflow,
  Zap,
};

function SkillMark({ logo, icon }: { logo?: string; icon?: string }) {
  if (logo) {
    return (
      <span className="relative block h-6 w-6">
        <Image src={logo} alt="" fill sizes="24px" className="object-contain" />
      </span>
    );
  }

  const Icon = icon ? CONCEPT_ICONS[icon] : undefined;
  if (!Icon) return null;

  return (
    <span className="grid h-6 w-6 place-content-center">
      <Icon size={16} strokeWidth={2} className="text-brand" aria-hidden />
    </span>
  );
}

export function SkillsMatrix() {
  return (
    <section id="skills" className="relative w-full bg-surface py-28 text-ink sm:py-36">
      <SectionHeading
        index="05"
        eyebrow="Skills"
        title="The stack I reach for."
        subtitle={`${skillsMatrix.length} domains, ${skillsMatrix.reduce(
          (n, c) => n + c.skills.length,
          0
        )} tools. Hover or focus a row to hold it still.`}
      />

      <div className="mt-16 flex flex-col gap-10">
        {skillsMatrix.map((category, catIdx) => (
          <motion.div
            key={category.label}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-3"
          >
            <div className="mx-auto flex w-full max-w-5xl items-baseline gap-3 px-6">
              <span className="font-mono text-xs text-brand-text">
                {String(catIdx + 1).padStart(2, "0")}
              </span>
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-ink-subtle">
                {category.label}
              </h3>
              <span className="h-px flex-1 bg-rule" aria-hidden />
              <span className="font-mono text-xs text-ink-faint">
                {category.skills.length}
              </span>
            </div>

            {/* Alternating direction gives the stack a woven, kinetic feel
                without any two rows ever scrolling in lockstep. */}
            <LogoMarquee
              label={`${category.label} skills`}
              direction={catIdx % 2 === 0 ? "left" : "right"}
              speed={30 + (catIdx % 3) * 6}
              items={category.skills.map((skill) => ({
                id: `${category.label}-${skill.name}`,
                label: skill.name,
                mark: <SkillMark logo={skill.logo} icon={skill.icon} />,
              }))}
            />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
