"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Github, ExternalLink, ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import { EffectCoverflow, Navigation, Keyboard, A11y } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/navigation";

import { SectionHeading } from "./ui/SectionHeading";
import { projects, personalInfo } from "@/data/portfolio";

function ProjectCard({
  project,
  isActive,
}: {
  project: (typeof projects)[number];
  isActive: boolean;
}) {
  const hasLive = project.live !== "#";

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] border-2 border-ink bg-surface-raised shadow-hard-lg">
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b-2 border-ink bg-ink/5">
        <Image
          src={project.image}
          alt={`${project.title} interface`}
          fill
          sizes="(max-width: 640px) 90vw, 420px"
          className="object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-tight tracking-tight">
            {project.title}
          </h3>

          <div className="flex shrink-0 gap-2">
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${project.title} source on GitHub`}
              // Off-centre cards are inert: they're visually dimmed and
              // shouldn't be tab stops or click targets.
              tabIndex={isActive ? undefined : -1}
              className="rounded-full border-2 border-ink p-2 transition-colors duration-fast hover:bg-ink hover:text-surface"
            >
              <Github size={16} aria-hidden />
            </a>
            {hasLive && (
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} live demo`}
                tabIndex={isActive ? undefined : -1}
                className="rounded-full border-2 border-ink p-2 transition-colors duration-fast hover:border-brand hover:bg-brand hover:text-white"
              >
                <ExternalLink size={16} aria-hidden />
              </a>
            )}
          </div>
        </div>

        <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-muted">
          {project.description}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {project.tech.map((t) => (
            <span
              key={t}
              className="rounded-full border border-rule bg-ink/[0.03] px-2.5 py-1 font-mono text-[11px] text-ink-muted"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// AsyncForge opens the carousel — it's the flagship, and landing on it beats
// landing on whatever happens to be first in the data. Resolved by title so
// reordering `projects` can't silently point this at the wrong card.
const START = Math.max(
  0,
  projects.findIndex((p) => p.title.startsWith("AsyncForge"))
);

export function Projects() {
  const swiperRef = useRef<SwiperType | null>(null);
  const [active, setActive] = useState(START);

  const total = projects.length;
  const go = (i: number) => swiperRef.current?.slideTo(i);

  return (
    <section id="projects" className="relative w-full overflow-hidden bg-surface py-28 text-ink sm:py-36">
      <SectionHeading
        index="04"
        eyebrow="Projects"
        title="Things I've built and shipped."
        subtitle="A mix of AI systems, full-stack platforms, and on-chain infrastructure."
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto mt-16 w-full max-w-5xl"
      >
        <Swiper
          onSwiper={(s) => {
            swiperRef.current = s;
            setActive(s.realIndex);
          }}
          onSlideChange={(s) => setActive(s.realIndex)}
          effect="coverflow"
          grabCursor
          centeredSlides
          slidesPerView="auto"
          initialSlide={START}
          rewind
          coverflowEffect={{
            rotate: 35,
            stretch: 0,
            depth: 140,
            modifier: 1,
            slideShadows: false,
          }}
          keyboard={{ enabled: true, onlyInViewport: true }}
          a11y={{
            enabled: true,
            containerMessage: "Projects carousel",
            prevSlideMessage: "Previous project",
            nextSlideMessage: "Next project",
          }}
          modules={[EffectCoverflow, Navigation, Keyboard, A11y]}
          className="projects-coverflow !pb-10"
        >
          {projects.map((project, i) => (
            <SwiperSlide key={project.title} className="!w-[300px] sm:!w-[360px]">
              <ProjectCard project={project} isActive={i === active} />
            </SwiperSlide>
          ))}
        </Swiper>

        <button
          onClick={() => swiperRef.current?.slidePrev()}
          aria-label="Previous project"
          className="absolute left-0 top-[42%] z-10 -translate-y-1/2 rounded-full border-2 border-ink bg-surface-raised p-3 shadow-hard-sm transition-transform duration-fast ease-out hover:-translate-x-0.5 sm:-left-4"
        >
          <ChevronLeft size={20} aria-hidden />
        </button>
        <button
          onClick={() => swiperRef.current?.slideNext()}
          aria-label="Next project"
          className="absolute right-0 top-[42%] z-10 -translate-y-1/2 rounded-full border-2 border-ink bg-surface-raised p-3 shadow-hard-sm transition-transform duration-fast ease-out hover:translate-x-0.5 sm:-right-4"
        >
          <ChevronRight size={20} aria-hidden />
        </button>
      </motion.div>

      {/* Position readout — the carousel no longer hides how much is left */}
      <div className="mt-2 flex items-center justify-center gap-3 font-mono text-sm">
        <span className="text-brand-text">{String(active + 1).padStart(2, "0")}</span>
        <span className="h-px w-8 bg-rule-strong" aria-hidden />
        <span className="text-ink-subtle">{String(total).padStart(2, "0")}</span>
      </div>

      {/* Thumbnail rail — every project reachable in one click, no arrow-mashing */}
      <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-center gap-2.5 px-6">
        {projects.map((project, i) => {
          const isActive = i === active;
          return (
            <button
              key={project.title}
              onClick={() => go(i)}
              aria-label={`Show ${project.title}`}
              aria-current={isActive ? "true" : undefined}
              className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-[transform,border-color,opacity] duration-fast ease-out hover:-translate-y-0.5 ${
                isActive
                  ? "border-brand opacity-100 shadow-hard-sm"
                  : "border-ink/25 opacity-55 hover:opacity-90"
              }`}
            >
              <Image
                src={project.image}
                alt=""
                fill
                sizes="64px"
                className="object-cover"
              />
            </button>
          );
        })}
      </div>

      <div className="mt-14 flex justify-center">
        <a
          href={personalInfo.socials.github}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3 text-sm font-medium text-surface transition-transform duration-fast ease-out hover:-translate-y-0.5"
        >
          View all projects on GitHub
          <ArrowUpRight
            size={15}
            aria-hidden
            className="transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </a>
      </div>

      <style jsx global>{`
        /* Dim everything that isn't the centred card, so the active project
           reads as the subject rather than one of a row of equals. */
        .projects-coverflow .swiper-slide {
          opacity: 0.5;
          transition: opacity 320ms cubic-bezier(0.22, 1, 0.36, 1);
          height: auto;
        }
        .projects-coverflow .swiper-slide-active {
          opacity: 1;
        }
        @media (prefers-reduced-motion: reduce) {
          .projects-coverflow .swiper-slide {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
