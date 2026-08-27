"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Github, Linkedin, Twitter, Mail, Phone, Code2, Send } from "lucide-react";

import { SectionHeading } from "./ui/SectionHeading";
import { personalInfo } from "@/data/portfolio";

const socialLinks = [
  { label: "GitHub", href: personalInfo.socials.github, icon: Github },
  { label: "LinkedIn", href: personalInfo.socials.linkedin, icon: Linkedin },
  { label: "Twitter", href: personalInfo.socials.twitter, icon: Twitter },
  { label: "Codolio", href: personalInfo.socials.codolio, icon: Code2 },
];

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  textarea?: boolean;
  rows?: number;
  autoComplete?: string;
}

function AnimatedField({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  textarea = false,
  rows,
  autoComplete,
}: FieldProps) {
  const [focused, setFocused] = useState(false);
  const active = focused || value.length > 0;
  const errorId = `${id}-error`;

  const commonProps = {
    id,
    name: id,
    value,
    autoComplete,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? errorId : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    className:
      "peer w-full border-none bg-transparent px-0 pb-2 pt-6 text-base text-ink focus:outline-none",
  };

  return (
    <div className="relative">
      <motion.label
        htmlFor={id}
        initial={false}
        animate={
          active
            ? { y: 0, scale: 0.78, color: "var(--brand-text)" }
            : { y: 18, scale: 1, color: "var(--ink-subtle)" }
        }
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        style={{ originX: 0 }}
        className="pointer-events-none absolute left-0 top-0 font-mono text-sm uppercase tracking-wide"
      >
        {label}
      </motion.label>

      {textarea ? (
        <textarea
          rows={rows ?? 4}
          {...commonProps}
          className={`${commonProps.className} resize-none`}
        />
      ) : (
        <input type={type} {...commonProps} />
      )}

      <div className="absolute bottom-0 left-0 h-[2px] w-full bg-rule-strong" />
      <motion.div
        initial={false}
        animate={{ scaleX: active ? 1 : 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        style={{ originX: 0 }}
        className={`absolute bottom-0 left-0 h-[2px] w-full ${
          error ? "bg-red-600" : "bg-brand"
        }`}
      />

      {error && (
        <p id={errorId} className="mt-2 font-mono text-[11px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  function validate() {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Please add your name.";
    if (!email.trim()) next.email = "Please add an email so I can reply.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      next.email = "That doesn't look like a valid email address.";
    if (!message.trim()) next.message = "Please add a message.";
    return next;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // No backend is wired up, so the form hands off to the visitor's mail
    // client with everything prefilled. This cannot silently drop a message
    // the way posting to a dead endpoint does.
    const subject = `Portfolio enquiry from ${name.trim()}`;
    const body = `${message.trim()}\n\n— ${name.trim()}\n${email.trim()}`;
    const href = `mailto:${personalInfo.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    window.location.href = href;
    setSent(true);
  }

  return (
    <section id="contact" className="relative w-full bg-surface py-28 text-ink sm:py-36">
      <SectionHeading
        index="07"
        eyebrow="Contact"
        title="Let's build something."
        subtitle="For full-stack, Web3, and systems-focused roles and collaborations."
      />

      <div className="mx-auto mt-16 grid max-w-4xl grid-cols-1 gap-16 px-6 md:grid-cols-[0.8fr_1.2fr]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-8"
        >
          <div className="flex flex-col gap-4">
            <a
              href={`mailto:${personalInfo.email}`}
              className="group flex items-center gap-3 text-ink-muted transition-colors duration-fast hover:text-brand-text"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ink transition-colors duration-fast group-hover:border-brand group-hover:bg-brand group-hover:text-white">
                <Mail size={16} aria-hidden />
              </span>
              <span className="text-sm">{personalInfo.email}</span>
            </a>
            <a
              href={`tel:${personalInfo.phone.replace(/\s/g, "")}`}
              className="group flex items-center gap-3 text-ink-muted transition-colors duration-fast hover:text-brand-text"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ink transition-colors duration-fast group-hover:border-brand group-hover:bg-brand group-hover:text-white">
                <Phone size={16} aria-hidden />
              </span>
              <span className="text-sm">{personalInfo.phone}</span>
            </a>
          </div>

          <ul className="flex flex-wrap gap-3">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-surface-raised text-ink shadow-[3px_3px_0_0_var(--rule-strong)] transition-[transform,background-color,color,box-shadow] duration-fast ease-out hover:-translate-y-0.5 hover:border-brand hover:bg-brand hover:text-white hover:shadow-hard"
                >
                  <Icon size={20} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          noValidate
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-8"
        >
          <AnimatedField
            id="name"
            label="Name"
            value={name}
            onChange={setName}
            error={errors.name}
            autoComplete="name"
          />
          <AnimatedField
            id="email"
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            error={errors.email}
            autoComplete="email"
          />
          <AnimatedField
            id="message"
            label="Message"
            value={message}
            onChange={setMessage}
            error={errors.message}
            textarea
            rows={4}
          />

          <button
            type="submit"
            className="mt-2 flex w-fit items-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3 text-sm font-semibold text-surface shadow-hard-sm transition-[transform,background-color,border-color] duration-fast ease-out hover:-translate-y-0.5 hover:border-brand hover:bg-brand hover:text-white active:translate-y-0"
          >
            Send message
            <Send size={16} aria-hidden />
          </button>

          {/* Announced to screen readers when submission hands off */}
          <p role="status" aria-live="polite" className="font-mono text-[11px] text-ink-subtle">
            {sent
              ? "Opening your mail app with the message prefilled."
              : "Submitting opens your mail app with this message ready to send."}
          </p>
        </motion.form>
      </div>
    </section>
  );
}
