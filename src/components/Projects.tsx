"use client";

import React from "react";
import { motion } from "framer-motion";
import { Github, ExternalLink } from "lucide-react";
import { SectionHeading } from "./ui/SectionHeading";
import { GlowButton } from "./ui/GlowButton";
import { projects, personalInfo } from "@/data/portfolio";

interface Project {
  title: string;
  github: string;
  live: string;
  description: string;
  tech: string[];
}

export function Projects(): React.ReactElement {
  return (
    <section id="projects" className="relative px-6 py-28 sm:py-36">
      <div className="mx-auto max-w-5xl">
        <SectionHeading
          eyebrow="Projects"
          title="Things I've built and shipped."
          description="A mix of full-stack platforms and on-chain systems — each one solving a real, specific problem."
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {(projects as Project[]).map((project: Project, idx: number) => (
            <motion.article
              key={project.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: (idx % 2) * 0.1, ease: "easeOut" }}
              whileHover={{ scale: 1.02 }}
              className="group relative flex flex-col rounded-2xl border border-white/10 bg-white/[0.02] p-6 shadow-[0_0_0_rgba(0,0,0,0)] transition-shadow duration-300 hover:shadow-[0_20px_60px_-15px_rgba(77,232,224,0.25)]"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold text-white">{project.title}</h3>
                <div className="flex shrink-0 gap-2">
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${project.title} GitHub repository`}
                    className="rounded-full border border-white/10 p-2 text-white/50 transition-colors hover:border-cyan-glow/40 hover:text-cyan-glow"
                  >
                    <Github size={16} />
                  </a>
                  {project.live !== "#" && (
                    <a
                      href={project.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${project.title} live demo`}
                      className="rounded-full border border-white/10 p-2 text-white/50 transition-colors hover:border-violet-glow/40 hover:text-violet-glow"
                    >
                      <ExternalLink size={16} />
                    </a>
                  )}
                </div>
              </div>

              <p className="flex-1 text-sm leading-relaxed text-white/55">
                {project.description}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {project.tech.map((t: string) => (
                  <span
                    key={t}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-white/50"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </motion.article>
          ))}
        </div>

        <div className="mt-14 flex justify-center">
          <GlowButton href={personalInfo.socials.github}>View all projects →</GlowButton>
        </div>
      </div>
    </section>
  );
}