"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Github, ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";
import { EffectCoverflow, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import "swiper/css/navigation";

import { projects, personalInfo } from "@/data/portfolio";

function ProjectCard({ project }: { project: (typeof projects)[number] }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] border-2 border-black bg-white shadow-[8px_8px_0_0_#ff5800]">
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b-2 border-black bg-black/5">
        <Image
          src={project.image}
          alt={`${project.title} screenshot`}
          fill
          sizes="(max-width: 768px) 90vw, 420px"
          className="object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-tight text-black">{project.title}</h3>
          <div className="flex shrink-0 gap-2">
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${project.title} GitHub repository`}
              className="rounded-full border-2 border-black p-2 text-black transition-colors hover:bg-black hover:text-white"
            >
              <Github size={16} />
            </a>
            {project.live !== "#" && (
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} live demo`}
                className="rounded-full border-2 border-black p-2 text-black transition-colors hover:bg-[#ff5800] hover:border-[#ff5800] hover:text-white"
              >
                <ExternalLink size={16} />
              </a>
            )}
          </div>
        </div>

        <p className="mt-3 flex-1 text-sm leading-relaxed text-black/60">
          {project.description}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {project.tech.map((t) => (
            <span
              key={t}
              className="rounded-full border border-black/15 bg-black/[0.03] px-2.5 py-1 font-mono text-[11px] text-black/60"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Projects() {
  const swiperRef = useRef<SwiperType | null>(null);

  return (
    <section id="projects" className="relative w-full overflow-hidden bg-[#f5f4f3] px-4 py-28 text-black sm:py-36">
      <div className="mx-auto max-w-3xl pb-16 text-center">
        <div className="flex items-center justify-center gap-3">
          <span className="font-mono text-sm text-[#ff5800]">04</span>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/40">
            Projects
          </span>
        </div>
        <h2 className="mt-5 text-4xl font-bold tracking-tighter sm:text-5xl">
          Things I&apos;ve built and shipped.
        </h2>
        <p className="mt-4 text-base text-black/50">
          A mix of full-stack platforms and on-chain systems.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative mx-auto w-full max-w-5xl"
      >
        <Swiper
          onSwiper={(s) => (swiperRef.current = s)}
          effect="coverflow"
          grabCursor
          centeredSlides
          slidesPerView="auto"
          loop
          coverflowEffect={{
            rotate: 35,
            stretch: 0,
            depth: 140,
            modifier: 1,
            slideShadows: false,
          }}
          pagination={{ clickable: true }}
          modules={[EffectCoverflow, Pagination, Navigation]}
          className="projects-coverflow !pb-16"
        >
          {projects.map((project) => (
            <SwiperSlide key={project.title} className="!w-[300px] sm:!w-[360px]">
              <ProjectCard project={project} />
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Custom nav arrows, styled to match the theme */}
        <button
          onClick={() => swiperRef.current?.slidePrev()}
          aria-label="Previous project"
          className="absolute left-0 top-1/2 z-10 -translate-y-1/2 rounded-full border-2 border-black bg-white p-3 text-black shadow-[3px_3px_0_0_#ff5800] transition-transform hover:-translate-x-0.5 sm:-left-4"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          onClick={() => swiperRef.current?.slideNext()}
          aria-label="Next project"
          className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-full border-2 border-black bg-white p-3 text-black shadow-[3px_3px_0_0_#ff5800] transition-transform hover:translate-x-0.5 sm:-right-4"
        >
          <ChevronRight size={20} />
        </button>
      </motion.div>

      <div className="mt-14 flex justify-center">
        <a
          href={personalInfo.socials.github}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative inline-flex items-center gap-2 rounded-full border-2 border-black bg-black px-6 py-3 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
        >
          View all projects
          <ExternalLink
            size={14}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </a>
      </div>

      {/* Swiper pagination bullets recolored to match theme */}
      <style jsx global>{`
        .projects-coverflow .swiper-pagination-bullet {
          background-color: #000;
          opacity: 0.2;
          width: 8px;
          height: 8px;
        }
        .projects-coverflow .swiper-pagination-bullet-active {
          background-color: #ff5800;
          opacity: 1;
        }
      `}</style>
    </section>
  );
}