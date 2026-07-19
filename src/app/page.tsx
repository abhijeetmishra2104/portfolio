import { AtmosphereBackground } from "../components/AtmosphereBackground";
import { Navbar } from "../components/Navbar";
import { Hero } from "../components/Hero";
import { About } from "../components/About";
import { Experience } from "../components/Experience";
import { Projects } from "../components/Projects";
import { SkillsMatrix } from "../components/SkillMatrix";
import { Certifications } from "../components/Certifications";
import { Contact } from "../components/Contact";
import { Footer } from "../components/Footer";
import { Achievements } from "@/components/Achievements";

export default function Home() {
  return (
    <main className="relative">
      <AtmosphereBackground />
      <Navbar />
      <Hero />
      <About />
      <Experience />
      <Achievements />
      <Projects />
      <SkillsMatrix />
      <Certifications />
      <Contact />
      <Footer />
    </main>
  );
}