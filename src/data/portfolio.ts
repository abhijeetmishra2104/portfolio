// ---------------------------------------------------------------------------
// Central data layer. UI components must never hardcode content — everything
// rendered on the page is sourced from here so the data and presentation
// layers stay fully decoupled.
// ---------------------------------------------------------------------------

export interface Project {
  title: string;
  description: string;
  tech: string[];
  github: string;
  live: string;
}

export interface Certification {
  title: string;
  link: string;
}

export interface WorkExperienceItem {
  role: string;
  org: string;
  period: string;
  highlights: string[];
}

export interface PorItem {
  role: string;
  org: string;
  period: string;
  highlights: string[];
}

export interface SkillCategory {
  label: string;
  skills: string[];
}

export const personalInfo = {
  name: "Abhijeet Mishra",
  tagline: "Bridging Full-Stack Engineering, Web3, and Systems Architecture.",
  email: "abhijeetmishra2104@gmail.com",
  phone: "+91 6205497035",
  image: "/DSC05557.jpg",
  bio: "I'm currently pursuing a Bachelor of Technology in Electronics and Communication Engineering at the Indian Institute of Information Technology, Bhagalpur, maintaining a CGPA of 8.93/10.00. My work sits at the intersection of full-stack engineering, decentralized systems, and the infrastructure that holds it all together — I like building things that are fast, reliable, and a little bit trustless.",
  education: {
    institution: "Indian Institute of Information Technology, Bhagalpur",
    degree: "B.Tech in Electronics and Communication Engineering",
    cgpa: "8.93/10.00",
  },
  socials: {
    github: "https://github.com/abhijeetmishra2104",
    linkedin: "https://www.linkedin.com/in/abhijeet-mishra-abhi2104/",
    twitter: "https://twitter.com",
    codolio: "https://codolio.com/profile/abhijeetmishra",
  },
};

export const workExperience: WorkExperienceItem[] = [
  {
    role: "Full Stack Web Dev Intern",
    org: "Digital Prospects Consulting",
    period: "2024",
    highlights: [
      "Integrated Redis caching into the API layer, accelerating average response times by 45%.",
      "Maintained 99.9% backend uptime across production services.",
      "Collaborated across the stack to ship reliable, performant features under real client constraints.",
    ],
  },
];

export const positionsOfResponsibility: PorItem[] = [
  {
    role: "Training and Placement Coordinator",
    org: "IIIT Bhagalpur",
    period: "2024 — Present",
    highlights: [
      "Managed placement operations for 300+ students across the batch.",
      "Drove a 15% improvement in average salary packages through structured employer outreach.",
    ],
  },
  {
    role: "Student Mentor",
    org: "Adhyaay",
    period: "2023 — 2024",
    highlights: [
      "Led a 6-member web development team building internal tools.",
      "Automated 50% of manual administrative tasks, freeing up mentor bandwidth for students.",
    ],
  },
];

export const projects: Project[] = [
  {
    title: "SonicScribe",
    description:
      "Architected a production-ready full-stack medical audio analysis platform using Next.js, Flask, Whisper API, and LangChain, enabling end-to-end processing of 1,000+ audio files.",
    tech: ["Next.js", "TypeScript", "Flask", "PostgreSQL", "Docker", "GitHub Actions"],
    github: "https://github.com/abhijeetmishra2104/SonicScribe",
    live: "https://sonicscribe-web-git-main-abhijeetmishra2104s-projects.vercel.app/",
  },
  {
    title: "Provably Fair Smart Contract Lottery",
    description:
      "Engineered a decentralized lottery utilizing Solidity and Chainlink VRF v2.5 for 100% cryptographically secure winner selection. Validated via robust Foundry-based testing.",
    tech: ["Solidity", "Foundry", "Chainlink VRF v2.5", "Anvil", "Sepolia"],
    github: "https://github.com/abhijeetmishra2104",
    live: "https://sepolia.etherscan.io/address/0xb0e0eadbdb131328106dc750c10402fa8ec080cd",
  },
  {
    title: "Medium — Feature-Rich Blogging Platform",
    description:
      "Interactive full-stack blogging application with a JWT-based auth system. Published a reusable npm package (@abhi_win_2104/medium-common) for input validation.",
    tech: ["React", "TypeScript", "Cloudflare Workers", "Prisma", "PostgreSQL", "Zod"],
    github: "https://github.com/abhijeetmishra2104",
    live: "https://medium-2-kappa.vercel.app/",
  },
  {
    title: "NFT ERC-721 Collection",
    description:
      "A custom implementation of the ERC-721 non-fungible token standard, showcasing secure smart contract development and blockchain asset tokenization.",
    tech: ["Solidity", "Ethereum", "Smart Contracts", "Web3"],
    github: "https://github.com/abhijeetmishra2104/NFT-ERC-721-",
    live: "#",
  },
];

export const skillsMatrix: SkillCategory[] = [
  {
    label: "Web3 / Blockchain",
    skills: ["Solidity", "Ethereum", "Chainlink VRF", "Foundry", "Smart Contracts"],
  },
  {
    label: "Front-End",
    skills: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Framer Motion"],
  },
  {
    label: "Back-End",
    skills: ["Node.js", "Flask", "Express", "Zod", "REST APIs"],
  },
  {
    label: "Databases",
    skills: ["PostgreSQL", "Prisma", "Redis", "MongoDB"],
  },
  {
    label: "DevOps / Deployment",
    skills: ["Docker", "GitHub Actions", "Vercel", "Cloudflare Workers"],
  },
  {
    label: "Languages",
    skills: ["TypeScript", "JavaScript", "Python", "Solidity", "C++"],
  },
];

export const certifications: Certification[] = [
  {
    title: "ServiceNow Certified System Administrator (CSA)",
    link: "https://www.credly.com/badges/55e500b4-1c0f-4655-9417-e4cf9c886c44/linked_in_profile",
  },
  {
    title: "ServiceNow Certified Application Developer (CAD)",
    link: "https://www.credly.com/badges/f188e150-137c-4442-8c2f-9c0fa832ac00/linked_in_profile",
  },
  {
    title: "Cyfrin Updraft: Foundry Fundamentals",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/foundry",
  },
  {
    title: "Cyfrin Updraft: Solidity Smart Contract Dev",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/solidity",
  },
  {
    title: "Cyfrin Updraft: Blockchain Basics",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/blockchain-basics",
  },
  {
    title: "Full-Stack Developer — 100xdevs",
    link: "https://drive.google.com/file/d/1mmb4kZmCirU6IDLLtnATX9gU-4EgESXX/view",
  },
  {
    title: "Additional Certification 1",
    link: "https://drive.google.com/file/d/1LDuytZZwxxQOKRpNKw3ZAMuQs3VM6vBn/view",
  },
  {
    title: "Additional Certification 2",
    link: "https://drive.google.com/file/d/1VpmOTUYDzYc5uIiUp6V6aMtG8q1DeGJo/view",
  },
];