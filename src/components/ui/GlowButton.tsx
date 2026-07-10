import Link from "next/link";
import type { ReactNode } from "react";

function cn(...classes: Array<string | undefined | false | null>) {
  return classes.filter(Boolean).join(" ");
}

interface GlowButtonProps {
  href: string;
  children: ReactNode;
  className?: string;
  external?: boolean;
}

export function GlowButton({ href, children, className, external = true }: GlowButtonProps) {
  return (
    <Link
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn(
        "group relative inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-6 py-3 text-sm font-medium text-white/90 transition-all duration-300",
        "hover:border-cyan-glow/40 hover:text-white",
        "before:absolute before:inset-0 before:-z-10 before:rounded-full before:opacity-0 before:blur-xl before:transition-opacity before:duration-300",
        "before:bg-[radial-gradient(circle,_rgba(77,232,224,0.35),_rgba(139,92,246,0.25)_70%,_transparent)]",
        "hover:before:opacity-100",
        className
      )}
    >
      {children}
    </Link>
  );
}