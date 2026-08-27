import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/SmoothScroll";
import { personalInfo } from "@/data/portfolio";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Editorial serif, used for the About lead and inline emphasis. Pairing a
// high-contrast serif against the brutalist sans is what makes that block
// read as prose worth stopping for rather than filler.
const display = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: "400",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500"],
});

const title = `${personalInfo.name} — Full-Stack Engineer & Web3 Developer`;

export const metadata: Metadata = {
  icons: { icon: "/logo.svg" },
  title,
  description: personalInfo.bio,
  metadataBase: new URL("https://abhijeetmishra.dev"),
  openGraph: {
    title,
    description: personalInfo.bio,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} ${display.variable}`}>
      <body className="bg-surface font-sans antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
