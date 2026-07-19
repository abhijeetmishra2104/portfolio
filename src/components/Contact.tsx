"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Github, Linkedin, Twitter, Mail, Phone, Code2, Send } from "lucide-react";
import { personalInfo } from "@/data/portfolio";

const socialLinks = [
  { label: "GitHub", href: personalInfo.socials.github, icon: Github },
  { label: "LinkedIn", href: personalInfo.socials.linkedin, icon: Linkedin },
  { label: "Twitter", href: personalInfo.socials.twitter, icon: Twitter },
  { label: "Codolio", href: personalInfo.socials.codolio, icon: Code2 },
];

interface FieldProps {
  id: string;
  name: string;
  label: string;
  type?: string;
  textarea?: boolean;
  rows?: number;
}

function AnimatedField({ id, name, label, type = "text", textarea = false, rows }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const [value, setValue] = useState("");
  const active = focused || value.length > 0;

  const commonProps = {
    id,
    name,
    required: true,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValue(e.target.value),
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    className:
      "peer w-full border-none bg-transparent px-0 pb-2 pt-6 text-base text-black placeholder-transparent focus:outline-none",
  };

  return (
    <div className="relative">
      <motion.label
        htmlFor={id}
        initial={false}
        animate={
          active
            ? { y: 0, scale: 0.78, color: "#ff5800" }
            : { y: 18, scale: 1, color: "rgba(0,0,0,0.4)" }
        }
        transition={{ duration: 0.2, ease: "easeOut" }}
        style={{ originX: 0 }}
        className="pointer-events-none absolute left-0 top-0 font-mono text-sm uppercase tracking-wide"
      >
        {label}
      </motion.label>

      {textarea ? (
        <textarea rows={rows ?? 4} {...commonProps} className={commonProps.className + " resize-none"} />
      ) : (
        <input type={type} {...commonProps} />
      )}

      {/* Base line */}
      <div className="absolute bottom-0 left-0 h-[2px] w-full bg-black/15" />
      {/* Animated fill line — grows on focus, snaps back on blur */}
      <motion.div
        initial={false}
        animate={{ scaleX: active ? 1 : 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        style={{ originX: 0 }}
        className="absolute bottom-0 left-0 h-[2px] w-full bg-[#ff5800]"
      />
    </div>
  );
}

export function Contact() {
  return (
    <section id="contact" className="relative w-full bg-[#f5f4f3] px-6 py-28 text-black sm:py-36">
      <div className="mx-auto max-w-3xl pb-16 text-center">
        <div className="flex items-center justify-center gap-3">
          <span className="font-mono text-sm text-[#ff5800]">07</span>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/40">
            Contact
          </span>
        </div>
        <h2 className="mt-5 text-4xl font-bold tracking-tighter sm:text-5xl">
          Let&apos;s build something.
        </h2>
        <p className="mt-4 text-base text-black/50">
          Open to full-stack, Web3, and systems-focused roles and collaborations.
        </p>
      </div>

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-16 md:grid-cols-[0.8fr_1.2fr]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex flex-col gap-8"
        >
          <div className="flex flex-col gap-4">
            <a
              href={`mailto:${personalInfo.email}`}
              className="group flex items-center gap-3 text-black/70 transition-colors hover:text-[#ff5800]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-black transition-colors group-hover:border-[#ff5800] group-hover:bg-[#ff5800] group-hover:text-white">
                <Mail size={16} />
              </span>
              <span className="text-sm">{personalInfo.email}</span>
            </a>
            <a
              href={`tel:${personalInfo.phone.replace(/\s/g, "")}`}
              className="group flex items-center gap-3 text-black/70 transition-colors hover:text-[#ff5800]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-black transition-colors group-hover:border-[#ff5800] group-hover:bg-[#ff5800] group-hover:text-white">
                <Phone size={16} />
              </span>
              <span className="text-sm">{personalInfo.phone}</span>
            </a>
          </div>

          <div className="flex gap-3">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <motion.a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2 }}
                className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-black bg-white text-black shadow-[3px_3px_0_0_rgba(0,0,0,0.15)] transition-colors hover:border-[#ff5800] hover:bg-[#ff5800] hover:text-white hover:shadow-[3px_3px_0_0_#000]"
              >
                <Icon size={20} />
              </motion.a>
            ))}
          </div>
        </motion.div>

        <motion.form
          action="TODO: ADD_FORM_ENDPOINT_HERE"
          method="POST"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
          className="flex flex-col gap-8"
        >
          <AnimatedField id="name" name="name" label="Name" />
          <AnimatedField id="email" name="email" label="Email" type="email" />
          <AnimatedField id="message" name="message" label="Message" textarea rows={4} />

          <motion.button
            type="submit"
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="mt-2 flex w-fit items-center gap-2 rounded-full border-2 border-black bg-black px-6 py-3 text-sm font-semibold text-white shadow-[4px_4px_0_0_#ff5800] transition-colors hover:bg-[#ff5800] hover:border-[#ff5800]"
          >
            Send message
            <Send size={16} />
          </motion.button>
        </motion.form>
      </div>
    </section>
  );
}