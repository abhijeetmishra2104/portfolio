"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Home, User, Briefcase, Award, FolderGit2, Mail, Menu, X } from "lucide-react";
import {
  motion,
  AnimatePresence,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { personalInfo } from "@/data/portfolio";

const NavLink = ({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) => (
  <Link
    href={href}
    className="group flex items-center gap-1.5 whitespace-nowrap rounded-md text-sm font-semibold text-ink transition-transform duration-fast ease-out hover:-translate-y-0.5"
  >
    <Icon className="h-4 w-4 opacity-70 group-hover:opacity-100" />
    <span>{label}</span>
  </Link>
);

export function NotchNavbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // The bar is fixed, so it sits on top of whatever is beneath it — the hero's
  // top row of nodes, section headings, the first line of a card. It retracts
  // as soon as you move down the page and comes back the moment you scroll
  // back up, so it is never covering content you are reading.
  const [hidden, setHidden] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (y > previous && y > 96) setHidden(true);
    else if (y < previous) setHidden(false);
  });

  // A retracted bar must not leave its menu hanging in mid-air.
  useEffect(() => {
    if (hidden) setIsMobileMenuOpen(false);
  }, [hidden]);

  const items = {
    left: [
      { label: "Home", href: "#home", icon: Home },
      { label: "About", href: "#about", icon: User },
      { label: "Experience", href: "#experience", icon: Briefcase },
    ],
    right: [
      { label: "Achievements", href: "#achievements", icon: Award },
      { label: "Projects", href: "#projects", icon: FolderGit2 },
    ],
  };

  const initials = personalInfo.name
    .split(" ")
    .map((w) => w[0])
    .join("");

  return (
    <>
      <motion.header
        animate={{ y: hidden ? "-115%" : "0%" }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-0 z-50 flex h-16 px-0"
      >
        {/* Left Side Bar */}
        <div className="relative z-20 h-10 min-w-0 flex-1 bg-brand">
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <line x1="0" y1="39.5" x2="100%" y2="39.5" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
            <line x1="0" y1="36.5" x2="100%" y2="36.5" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
          </svg>
        </div>

        {/* Notch Container - 3 Slices */}
        <div className="relative z-10 -ml-px flex h-16 shrink-0">
          {/* Left Corner */}
          <div className="relative h-full w-[50px] shrink-0">
            <div
              className="absolute inset-0 bg-brand"
              style={{ clipPath: "path('M0 0 H50 V64 C25 64 25 40 0 40 Z')" }}
            />
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 50 64">
              <path d="M0 39.5 C25 39.5 25 63.5 50 63.5" fill="none" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
              <path d="M0 36.5 C25 36.5 25 60.5 50 60.5" fill="none" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
            </svg>
          </div>

          {/* Center Slice */}
          <div className="relative -ml-px h-full min-w-0 flex-1">
            <div className="absolute inset-0 bg-brand">
              <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
                <line x1="0" y1="63.5" x2="100%" y2="63.5" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
                <line x1="0" y1="60.5" x2="100%" y2="60.5" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
              </svg>
            </div>

            <div className="relative flex h-full w-full items-end justify-between px-4 pb-2 md:px-8">
              {/* Desktop Left Nav */}
              <nav className="mb-1 hidden shrink-0 gap-8 md:flex">
                {items.left.map((item) => (
                  <NavLink key={item.label} {...item} />
                ))}
              </nav>

              {/* Mobile Menu Button */}
              <button
                className="mb-1 rounded-md p-1 text-ink transition-opacity duration-fast hover:opacity-70 md:hidden"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>

              {/* Logo (Center) */}
              <div className="mx-2 mt-1 flex shrink-0 justify-center md:mx-4">
                <Link
                  href="#home"
                  className="group relative flex h-8 w-8 items-center justify-center rounded-full border border-rule bg-white transition-transform hover:scale-105"
                >
                  <span className="font-mono text-xs font-bold text-brand-text">{initials}</span>
                </Link>
              </div>

              {/* Desktop Right Nav */}
              <nav className="hidden shrink-0 items-center gap-6 md:flex">
                {items.right.map((item) => (
                  <NavLink key={item.label} {...item} />
                ))}
                <div className="flex shrink-0 items-center gap-4 border-l border-rule pl-4">
                  <a
                    href="#contact"
                    className="whitespace-nowrap rounded-2xl bg-surface px-3 py-1.5 text-sm font-semibold text-brand-text shadow-sm transition-colors duration-fast hover:bg-white"
                  >
                    Get in touch
                  </a>
                </div>
              </nav>
          </div>
          </div>
          {/* Right Corner */}
          <div className="relative -ml-px h-full w-[50px] shrink-0">
            <div
              className="absolute inset-0 bg-brand"
              style={{ clipPath: "path('M0 0 H50 V40 C25 40 25 64 0 64 Z')" }}
            />
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 50 64">
              <path d="M0 63.5 C25 63.5 25 39.5 50 39.5" fill="none" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
              <path d="M0 60.5 C25 60.5 25 36.5 50 36.5" fill="none" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
            </svg>
          </div>
        </div>

        {/* Right Side Bar */}
        <div className="relative z-20 -ml-px h-10 min-w-0 flex-1 bg-brand">
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <line x1="0" y1="39.5" x2="100%" y2="39.5" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
            <line x1="0" y1="36.5" x2="100%" y2="36.5" stroke="black" strokeOpacity={0.06} strokeWidth={0.5} />
          </svg>
        </div>
      </motion.header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 top-16 z-40 border-b-2 border-ink bg-surface p-4 shadow-lg md:hidden"
          >
            <nav className="flex flex-col gap-2">
              {[...items.left, ...items.right].map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-ink/5"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <item.icon className="h-5 w-5 text-ink-muted" />
                  <span className="font-medium text-ink">{item.label}</span>
                </Link>
              ))}

              <div className="my-2 h-px bg-rule" />

              <a
                href="#contact"
                className="mt-2 flex items-center justify-center gap-2 rounded-lg border-2 border-ink bg-surface p-3 font-semibold text-brand-text"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Mail className="h-4 w-4" />
                Get in touch
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}