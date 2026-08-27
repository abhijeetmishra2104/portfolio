import { personalInfo } from "@/data/portfolio";

export function Footer() {
  return (
    <footer className="w-full border-t-2 border-ink bg-surface px-6 py-8 text-ink">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="font-mono text-xs text-ink-subtle">
          © {new Date().getFullYear()} {personalInfo.name}.
        </p>
        <a
          href="#home"
          className="font-mono text-xs uppercase tracking-wide text-ink-subtle transition-colors hover:text-brand-text"
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}