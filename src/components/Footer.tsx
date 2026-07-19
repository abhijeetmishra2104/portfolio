import { personalInfo } from "@/data/portfolio";

export function Footer() {
  return (
    <footer className="w-full border-t-2 border-black bg-[#f5f4f3] px-6 py-8 text-black">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="font-mono text-xs text-black/40">
          © {new Date().getFullYear()} {personalInfo.name}.
        </p>
        <a
          href="#home"
          className="font-mono text-xs uppercase tracking-wide text-black/40 transition-colors hover:text-[#ff5800]"
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}