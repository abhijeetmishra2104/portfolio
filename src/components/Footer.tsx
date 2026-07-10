import { personalInfo } from "@/data/portfolio";

export function Footer() {
  return (
    <footer className="border-t border-white/10 px-6 py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 sm:flex-row">
        <p className="font-mono text-xs text-white/35">
          © {new Date().getFullYear()} {personalInfo.name}. Built with Next.js & Framer Motion.
        </p>
        <a
          href="#home"
          className="font-mono text-xs text-white/35 transition-colors hover:text-cyan-glow"
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}