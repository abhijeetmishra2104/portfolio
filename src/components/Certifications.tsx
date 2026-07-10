"use client";

import { ShieldCheck } from "lucide-react";
import { SectionHeading } from "./ui/SectionHeading";
import { certifications } from "@/data/portfolio";

function CertCard({ title, link }: { title: string; link: string }) {
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="group mx-3 flex min-w-[280px] max-w-[280px] shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-5 py-4 transition-colors hover:border-cyan-glow/30"
    >
      <ShieldCheck className="shrink-0 text-violet-glow" size={20} />
      <span className="flex-1 text-sm leading-snug text-white/70 group-hover:text-white">
        {title}
      </span>
    </a>
  );
}

export function Certifications() {
  const loop = [...certifications, ...certifications];

  return (
    <section id="certifications" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-5xl px-6">
        <SectionHeading
          eyebrow="Certifications"
          title="Verified, not just claimed."
          description="Every credential below links out to a verifiable source."
        />
      </div>

      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-base to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-base to-transparent" />
        <div className="flex w-max animate-marquee py-2 [animation-play-state:running] hover:[animation-play-state:paused]">
          {loop.map((cert, idx) => (
            <CertCard key={`${cert.title}-${idx}`} title={cert.title} link={cert.link} />
          ))}
        </div>
      </div>
    </section>
  );
}