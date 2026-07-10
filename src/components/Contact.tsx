"use client";

import { motion } from "framer-motion";
import { Github, Linkedin, Twitter, Mail, Phone, Code2 } from "lucide-react";
import { SectionHeading } from "./ui/SectionHeading";
import { personalInfo } from "@/data/portfolio";

const socialLinks = [
  { label: "GitHub", href: personalInfo.socials.github, icon: Github },
  { label: "LinkedIn", href: personalInfo.socials.linkedin, icon: Linkedin },
  { label: "Twitter", href: personalInfo.socials.twitter, icon: Twitter },
  { label: "Codolio", href: personalInfo.socials.codolio, icon: Code2 },
];

export function Contact() {
  return (
    <section id="contact" className="relative px-6 py-28 sm:py-36">
      <div className="mx-auto max-w-5xl">
        <SectionHeading
          eyebrow="Contact"
          title="Let's build something."
          description="Open to full-stack, Web3, and systems-focused roles and collaborations."
        />

        <div className="grid grid-cols-1 gap-14 md:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
            className="flex flex-col gap-8"
          >
            <div className="flex flex-col gap-4">
              <a
                href={`mailto:${personalInfo.email}`}
                className="flex items-center gap-3 text-white/70 transition-colors hover:text-cyan-glow"
              >
                <Mail size={18} />
                <span className="text-sm">{personalInfo.email}</span>
              </a>
              <a
                href={`tel:${personalInfo.phone.replace(/\s/g, "")}`}
                className="flex items-center gap-3 text-white/70 transition-colors hover:text-cyan-glow"
              >
                <Phone size={18} />
                <span className="text-sm">{personalInfo.phone}</span>
              </a>
            </div>

            <div className="flex gap-3">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.02] text-white/60 transition-all hover:border-cyan-glow/40 hover:text-cyan-glow hover:shadow-[0_0_20px_rgba(77,232,224,0.25)]"
                >
                  <Icon size={20} />
                </a>
              ))}
            </div>
          </motion.div>

          <motion.form
            action="TODO: ADD_FORM_ENDPOINT_HERE"
            method="POST"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="name" className="text-xs font-medium text-white/50">
                Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                placeholder="Your name"
                className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-cyan-glow/50 focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-xs font-medium text-white/50">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="you@example.com"
                className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-cyan-glow/50 focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="message" className="text-xs font-medium text-white/50">
                Message
              </label>
              <textarea
                id="message"
                name="message"
                rows={4}
                required
                placeholder="What are you building?"
                className="resize-none rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-cyan-glow/50 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="mt-2 rounded-xl bg-gradient-to-r from-cyan-glow to-violet-glow px-6 py-3 text-sm font-semibold text-black transition-opacity hover:opacity-90"
            >
              Send message
            </button>
          </motion.form>
        </div>
      </div>
    </section>
  );
}