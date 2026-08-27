"use client";

import ReactLenis from "lenis/react";

/**
 * Smooth-scroll provider. This previously lived inside <Hero>, which meant a
 * page-level scroll behaviour was scoped to one section component. It belongs
 * at the layout root.
 *
 * Note that `globals.css` deliberately leaves `scroll-behavior: auto` — CSS
 * smooth scrolling and Lenis fight each other over anchor jumps.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return <ReactLenis root>{children}</ReactLenis>;
}
