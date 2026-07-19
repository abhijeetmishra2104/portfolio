import { AtmosphereBackground } from "../components/AtmosphereBackground";
import { Navbar, NotchNavbar } from "../components/NotchNavbar";
import { Hero } from "../components/Hero";
import { About } from "../components/About";
import { Experience } from "../components/Experience";
import { Projects } from "../components/Projects";
import { SkillsMatrix } from "../components/SkillMatrix";
import { Certifications } from "../components/Certifications";
import { Contact } from "../components/Contact";
import { Footer } from "../components/Footer";
import { Achievements } from "@/components/Achievements";
import { ExperienceTimeline } from "@/components/ExperienceTimeline";

export default function Home() {
  return (
    <main className="relative">
      <AtmosphereBackground />
      <NotchNavbar />
      <Hero />
      <About />
      <ExperienceTimeline />
      <Achievements />
      <Projects />
      <SkillsMatrix />
      <Certifications />
      <Contact />
      <Footer />
    </main>
  );
}