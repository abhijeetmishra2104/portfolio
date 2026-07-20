import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
// @ts-ignore: global CSS import handled by Next.js
import "./globals.css";
import { personalInfo } from "@/data/portfolio";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  icons: {
    icon: "/logo.svg",
  },
  title: `${personalInfo.name} — Full-Stack Engineer & Web3 Developer`,
  description: personalInfo.bio,
  metadataBase: new URL("https://abhijeetmishra.dev"),
  openGraph: {
    title: `${personalInfo.name} — Full-Stack Engineer & Web3 Developer`,
    description: personalInfo.bio,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="bg-base font-sans antialiased">{children}</body>
    </html>
  );
}