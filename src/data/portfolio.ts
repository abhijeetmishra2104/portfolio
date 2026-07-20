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
  image: string; // path under /public, e.g. "/projects/sonicscribe.png"
}

export interface Certification {
  title: string;
  link: string;
  image: string; // path under /public, e.g. "/certifications/csa.png"
}

export interface Achievement {
  title: string;
  description: string;
  date: string;
  tag?: string;
  link?: { word: string; href: string };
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

export interface Skill {
  name: string;
  logo: string; // path under /public, e.g. "/skills/react.svg"
}

export interface SkillCategory {
  label: string;
  skills: Skill[];
}

export const personalInfo = {
  name: "Abhijeet Mishra",
  tagline: "Bridging Full-Stack Engineering, Web3, and Systems Architecture.",
  email: "abhijeetmishra2104@gmail.com",
  phone: "+91 6205497035",
  image: "/DSC05557.JPG",
  bio: "I'm currently pursuing a Bachelor of Technology in Electronics and Communication Engineering at the Indian Institute of Information Technology, Bhagalpur, maintaining a CGPA of 8.93/10.00. My work sits at the intersection of full-stack engineering, decentralized systems, and the infrastructure that holds it all together — I like building things that are fast, reliable, and a little bit trustless.",
  education: {
    institution: "Indian Institute of Information Technology, Bhagalpur",
    degree: "B.Tech in Electronics and Communication Engineering",
    cgpa: "8.93/10.00",
  },
  socials: {
    github: "https://github.com/abhijeetmishra2104",
    linkedin: "https://www.linkedin.com/in/abhijeet-mishra-abhi2104/",
    twitter: "https://x.com/AbhijeetMi53781",
    codolio: "https://codolio.com/profile/abhijeetmishra",
  },
};

export const workExperience: WorkExperienceItem[] = [
  {
    role: "Full Stack Intern",
    org: "Digital Prospects Consulting",
    period: "2024",
    highlights: [
      "Developed and optimized backend services using Node.js, Express.js, MySQL, and Redis.",
      "Built REST APIs, managed database interactions, and integrated backend services with frontend modules.",
      "Improved application performance, collaborated using Git workflows, and contributed to production-ready web applications.",
    ],
  },
];

export const positionsOfResponsibility: PorItem[] = [
  {
    role: "Training and Placement Coordinator",
    org: "IIIT Bhagalpur",
    period: "2025 — Present",
    highlights: [
      "Managed placement operations for 300+ students across the batch.",
      "Drove a 15% improvement in average salary packages through structured employer outreach.",
    ],
  },
  {
    role: "HackerRank Campus Crew",
    org: "HackerRank",
    period: "2025-Present",
    highlights: [
      "Conducted the first 24 hr hackathon (HackTopia) in my college with over 500+ participations.",
      "Conducted the first 10 hr ideathon in my college with over 150+ participations."
    ]
  },
  {
    role: "Student Mentor",
    org: "Adhyaay",
    period: "2024 — 2025",
    highlights: [
      "Led a 6-member web development team building internal tools.",
      "Automated 50% of manual administrative tasks, freeing up mentor bandwidth for students.",
    ],
  },
];

export const projects: Project[] = [
  {
    title: "AsyncForge",
    description:
      "A fault-tolerant, horizontally scalable asynchronous AI task processing system built with Next.js, PostgreSQL, RabbitMQ, and Groq.",
    tech: ["TypeScript", "PostgreSQL", "Prisma", "RabbitMQ", "Groq", "Docker", "Zod", "GitHub Actions"],
    github: "https://github.com/abhijeetmishra2104/asyncForge",
    live: "https://asyncforge.onrender.com",
    image: "/projects/asyncforge.png"
  },
  {
    title: "SonicScribe",
    description:
      "Architected a production-ready full-stack medical audio analysis platform using Next.js, Flask, Whisper API, and LangChain, enabling end-to-end processing of 1,000+ audio files.",
    tech: ["Next.js", "TypeScript", "Flask", "PostgreSQL", "Docker", "GitHub Actions"],
    github: "https://github.com/abhijeetmishra2104/SonicScribe",
    live: "https://sonicscribe-web-git-main-abhijeetmishra2104s-projects.vercel.app/",
    image: "/projects/sonicscribe.png"
  },
  {
    title: "ERC-20 Token on Ethereum",
    description:
      "Instead of importing OpenZeppelin's ERC20 contract directly, I first wanted to understand how fungible tokens actually work internally. So I implemented a simplified ERC-20 token from scratch while studying the official Ethereum standards.",
    tech: ["Solidity", "Foundry", "Chainlink VRF v2.5", "Anvil", "Sepolia"],
    github: "https://github.com/abhijeetmishra2104/ERC-20-token",
    live: "#",
    image: "/projects/erc-20.jpeg"
  },
  {
    title: "Provably Fair Smart Contract Lottery",
    description:
      "Engineered a decentralized lottery utilizing Solidity and Chainlink VRF v2.5 for 100% cryptographically secure winner selection. Validated via robust Foundry-based testing.",
    tech: ["Solidity", "Foundry", "Chainlink VRF v2.5", "Anvil", "Sepolia"],
    github: "https://github.com/abhijeetmishra2104/smart-contract-lottery",
    live: "#",
    image: "/projects/raffle.jpeg"
  },
  {
    title: "Medium — Feature-Rich Blogging Platform",
    description:
      "Interactive full-stack blogging application with a JWT-based auth system. Published a reusable npm package (@abhi_win_2104/medium-common) for input validation.",
    tech: ["React", "TypeScript", "Cloudflare Workers", "Prisma", "PostgreSQL", "Zod"],
    github: "https://github.com/abhijeetmishra2104/medium-2",
    live: "https://medium-2-kappa.vercel.app/",
    image: "/projects/medium.png"
  },
  {
    title: "NFT ERC-721 Collection",
    description:
      "A custom implementation of the ERC-721 non-fungible token standard, showcasing secure smart contract development and blockchain asset tokenization.",
    tech: ["Solidity", "Ethereum", "Smart Contracts", "Web3"],
    github: "https://github.com/abhijeetmishra2104/NFT-ERC-721-",
    live: "#",
    image: "/projects/nft.png"
  },
];

export const skillsMatrix: SkillCategory[] = [
  {
    label: "Web3 / Blockchain",
    skills: [
      { name: "Solidity", logo: "/skills/solidity.svg" },
      { name: "Ethereum", logo: "/skills/ethereum.webp" },
      { name: "Chainlink VRF", logo: "/skills/chainlink.png" },
      { name: "Foundry", logo: "/skills/foundry.png" },
      { name: "Smart Contracts", logo: "/skills/smartcontract.png" },
    ],
  },
  {
    label: "Front-End",
    skills: [
      { name: "React", logo: "/skills/react.svg" },
      { name: "Next.js", logo: "/skills/nextjs.png" },
      { name: "TypeScript", logo: "/skills/typescript.webp" },
      { name: "JavaScript", logo: "/skills/javascript.png" },
      { name: "Tailwind CSS", logo: "/skills/tailwind.png" },
      { name: "Framer Motion", logo: "/skills/framer.png" },
    ],
  },
  {
    label: "Back-End",
    skills: [
      { name: "Node.js", logo: "/skills/nodejs.svg" },
      { name: "Express", logo: "/skills/express.png" },
      { name: "Flask", logo: "/skills/flask.png" },
      { name: "Cloudflare Workers", logo: "/skills/cloudflare.png" },
      { name: "REST APIs", logo: "/skills/restapi.png" },
      { name: "GraphQL", logo: "/skills/graphql.webp" },
      { name: "JWT", logo: "/skills/jwt.jpeg" },
      { name: "WebSockets", logo: "/skills/websocket.png" },
      { name: "WebRTC", logo: "/skills/webrtc.png" },
      { name: "gRPC", logo: "/skills/grpc.png" },
      { name: "Zod", logo: "/skills/zod.png" },
    ],
  },
  {
    label: "Databases & Messaging",
    skills: [
      { name: "PostgreSQL", logo: "/skills/postgres.png" },
      { name: "MySQL", logo: "/skills/mysql.png" },
      { name: "MongoDB", logo: "/skills/mongodb.png" },
      { name: "Redis", logo: "/skills/redis.png" },
      { name: "Prisma", logo: "/skills/prisma.png" },
      { name: "RabbitMQ", logo: "/skills/rabbitmq.png" },
      { name: "Apache Kafka", logo: "/skills/kafka.png" },
    ],
  },
  {
    label: "DevOps / Deployment",
    skills: [
      { name: "Docker", logo: "/skills/docker.png" },
      { name: "GitHub Actions", logo: "/skills/githubactions.png" },
      { name: "Git", logo: "/skills/git.webp" },
      { name: "GitHub", logo: "/skills/github.png" },
      { name: "Vercel", logo: "/skills/vercel.svg" },
      { name: "Render", logo: "/skills/render.jpeg" },
      { name: "Heroku", logo: "/skills/heroku.svg" },
      { name: "AWS", logo: "/skills/aws.svg" },
      { name: "Cloudflare CDN", logo: "/skills/cloudflare.png" },
      { name: "npm Packages", logo: "/skills/npm.webp" },
    ],
  },
  {
    label: "Languages",
    skills: [
      { name: "JavaScript", logo: "/skills/javascript.png" },
      { name: "TypeScript", logo: "/skills/typescript.webp" },
      { name: "Python", logo: "/skills/python.png" },
      { name: "SQL", logo: "/skills/sql.jpeg" },
      { name: "C++", logo: "/skills/cpp.png" },
      { name: "Solidity", logo: "/skills/solidity.svg" },
    ],
  },
  {
    label: "System Design",
    skills: [
      { name: "Distributed Systems", logo: "/skills/distributedsystems.png" },
      { name: "Horizontal Scaling", logo: "/skills/horizontal.jpg" },
      { name: "Vertical Scaling", logo: "/skills/vertical.png" },
      { name: "Message Queues", logo: "/skills/messagequeue.png" },
    ],
  },
];

export const achievements: Achievement[] = [
  {
    title: "500+ DSA Problems Solved",
    description:
      "Solved 500+ DSA problems across coding platforms (Codolio), with a focus on algorithm design and optimization in C++.",
    date: "Ongoing",
    tag: "Codolio",
    link: { word: "Codolio", href: "https://codolio.com/profile/abhijeetmishra" },
  },
  {
    title: "Jaipur Cybrathon 2026",
    description:
      "Secured fifth place at Jaipur Cybrathon 2026 and was shortlisted among the Top 15 teams in the institute's Smart India Hackathon (SIH) Internal Hackathon.",
    date: "2026",
    tag: "5th Place",
  },
  {
    title: "Institute Hackathon & Ideathon Organizer",
    description:
      "Organized the institute's inaugural 24-hour Hackathon and 10-hour Ideathon, engaging 500+ participants and promoting campus-wide technical participation.",
    date: "IIIT Bhagalpur",
    tag: "Organizer",
  },
];

export const certifications: Certification[] = [
  {
    title: "ServiceNow Certified System Administrator (CSA)",
    link: "https://www.credly.com/badges/55e500b4-1c0f-4655-9417-e4cf9c886c44/linked_in_profile",
    image: "/certifications/CSA.png",
  },
  {
    title: "ServiceNow Certified Application Developer (CAD)",
    link: "https://www.credly.com/badges/f188e150-137c-4442-8c2f-9c0fa832ac00/linked_in_profile",
    image: "/certifications/CAD.png",
  },
  {
    title: "Cyfrin Updraft: Foundry Fundamentals",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/foundry",
    image: "/certifications/foundry-fundamentals.webp",
  },
  {
    title: "Cyfrin Updraft: Solidity Smart Contract Dev",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/solidity",
    image: "/certifications/solidity-101.webp",
  },
  {
    title: "Cyfrin Updraft: Blockchain Basics",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/blockchain-basics",
    image: "/certifications/blockchain-basics.webp",
  },
  {
    title: "Full-Stack Developer — 100xdevs",
    link: "https://drive.google.com/file/d/1VpmOTUYDzYc5uIiUp6V6aMtG8q1DeGJo/view?usp=sharing",
    image: "/certifications/100xdevs.png",
  },
  {
    title: "Introduction to Large Language Models",
    link: "https://drive.google.com/file/d/1LDuytZZwxxQOKRpNKw3ZAMuQs3VM6vBn/view",
    image: "/certifications/llm.png",
  },
  {
    title: "Introduction to Cyber Security",
    link: "https://drive.google.com/file/d/1mmb4kZmCirU6IDLLtnATX9gU-4EgESXX/view",
    image: "/certifications/cyber-security.png",
  },
];