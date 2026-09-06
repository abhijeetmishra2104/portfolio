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
  issuer: string;
  year: string;
  link: string;
  image: string; // path under /public, e.g. "/certifications/csa.png"
}

export interface Achievement {
  title: string;
  /** The headline figure, pulled out and set large. */
  metric?: string;
  description: string;
  date: string;
  tag?: string;
  link?: { word: string; href: string };
}

interface TimelineItemBase {
  role: string;
  org: string;
  /** Human-readable span, rendered as-is. */
  period: string;
  /** Machine-readable start, "YYYY-MM". Drives the time axis and duration. */
  start: string;
  /** Machine-readable end, "YYYY-MM". Omit for an ongoing role. */
  end?: string;
  highlights: string[];
}

export type WorkExperienceItem = TimelineItemBase;
export type PorItem = TimelineItemBase;

/**
 * Reference point for "Present". Durations and the axis are measured against
 * this rather than `new Date()` — a live clock would differ between the
 * statically-built HTML and the client render, producing a hydration
 * mismatch. Bump it when the resume is next refreshed.
 */
export const AS_OF = "2026-08";

export interface Skill {
  name: string;
  /** Path under /public, e.g. "/skills/react.svg". */
  logo?: string;
  /**
   * Fallback for skills with no brand mark to show — concepts, and the odd
   * product that publishes no usable logo — the key of a lucide icon, resolved
   * to a component in SkillMatrix. Every skill carries a `logo` or an `icon`.
   */
  icon?: string;
}

export interface SkillCategory {
  label: string;
  skills: Skill[];
}

// The About block reads as a body paragraph plus a closing statement. Both are
// declared here and `bio` is composed from them, so the page copy and the
// <meta description> can never drift apart.
const aboutBody =
  "I'm currently pursuing a Bachelor of Technology in Electronics and Communication Engineering at the Indian Institute of Information Technology, Bhagalpur, maintaining a CGPA of 8.93/10.00. My work sits at the intersection of full-stack engineering, decentralized systems, and the infrastructure that holds it all together.";

const aboutLead =
  "I like building things that are fast, reliable, and a little bit trustless.";

/** Phrases lifted out of the body paragraph with a marker highlight. */
const aboutHighlights = [
  "Indian Institute of Information Technology, Bhagalpur",
  "8.93/10.00",
  "full-stack engineering",
  "decentralized systems",
  "infrastructure that holds it all together",
];

export const personalInfo = {
  name: "Abhijeet Mishra",
  tagline: "Bridging Full-Stack Engineering, Web3, and Systems Architecture.",
  email: "abhijeetmishra2104@gmail.com",
  phone: "+91 6205497035",
  image: "/DSC05557.JPG",
  bio: `${aboutBody} ${aboutLead}`,
  about: { body: aboutBody, lead: aboutLead, highlights: aboutHighlights },
  education: {
    institution: "Indian Institute of Information Technology, Bhagalpur",
    degree: "B.Tech in Electronics and Communication Engineering",
    cgpa: "8.93/10.00",
  },
  resume:
    "https://drive.google.com/file/d/1-RpBoxXxWQMO_JelOvgR_6RWNT5a4eq4/view?usp=sharing",
  socials: {
    github: "https://github.com/abhijeetmishra2104",
    linkedin: "https://www.linkedin.com/in/abhijeet-mishra-abhi2104/",
    twitter: "https://x.com/AbhijeetMi53781",
    codolio: "https://codolio.com/profile/abhijeetmishra",
  },
};

export const workExperience: WorkExperienceItem[] = [
  {
    role: "Full Stack Developer",
    org: "Lean Protocol (Remote)",
    period: "Aug 2026 — Present",
    start: "2026-08",
    highlights: [
      "Architected a GLP-1 obesity-management healthcare platform — 4 production apps (React Native for patients and physicians, Next.js dashboards for nutritionists and admins) on a Node.js/TypeScript modular monolith, as 1 of 2 engineers.",
      "Modeled 6 longitudinal clinical domains in PostgreSQL, retaining 100% of history through immutable writes and audit logging.",
      "Secured 4 role-based access tiers with centralized auth and validation, Cloudflare R2 storage, and Redis-cached sessions.",
      "Consolidated all 4 apps into one Turborepo/pnpm monorepo — shared types, schemas, and API contracts shipped via Docker and GitHub Actions CI/CD.",
    ],
  },
  {
    role: "Full Stack Web Development Intern",
    org: "Digital Prospects Consulting (Remote)",
    period: "May 2025 — Jul 2025",
    start: "2025-05",
    end: "2025-07",
    highlights: [
      "Optimized REST API endpoints in Node.js and Express.js backed by MySQL and Redis caching, cutting average latency 45% and sustaining 99.9% uptime in production.",
      "Hardened release quality through peer code reviews and a defined Git branching strategy, resolving critical production crashes and reducing integration issues 15%.",
    ],
  },
];

export const positionsOfResponsibility: PorItem[] = [
  {
    role: "Training and Placement Coordinator, Batch '27",
    org: "IIIT Bhagalpur",
    period: "Jan 2025 — Present",
    start: "2025-01",
    highlights: [
      "Coordinated placement activities for 300+ students across the batch.",
      "Drove a 20% increase in placement rate and a 15% improvement in average package through structured employer outreach.",
    ],
  },
  {
    role: "HackerRank Campus Crew",
    org: "HackerRank",
    period: "2025 — Present",
    start: "2025-01",
    highlights: [
      "Conducted the first 24 hr hackathon (HackTopia) in my college with over 500+ participations.",
      "Conducted the first 10 hr ideathon in my college with over 150+ participations."
    ]
  },
  {
    role: "Student Mentor & Web Team Lead",
    org: "Adhyaay, IIIT Bhagalpur",
    period: "Aug 2024 — Apr 2025",
    start: "2024-08",
    end: "2025-04",
    highlights: [
      "Led a 6-member web development team and mentored 20+ students.",
      "Cut administrative effort 30% through internal tooling, while lifting engagement 30%.",
    ],
  },
];

export const projects: Project[] = [
  {
    title: "Recoup — AI Revenue Recovery Agent",
    description:
      "Merchants lose 8–15% of attempted revenue to soft declines, abandoned checkouts, lapsed mandates and overdue invoices. Recoup opens a case per failure, diagnoses why the money didn't land, scores what is recoverable, and runs a bounded recovery loop against live Razorpay test mode. The model classifies, ranks a closed set of strategies and fills message slots — it holds no tool, no database handle and no network, so only deterministic code behind 19 policy checks can move money, and every rupee claimed is traced to the action that earned it.",
    tech: ["Next.js 15", "TypeScript", "PostgreSQL", "Prisma", "Redis", "BullMQ", "Claude Opus 5", "Razorpay API", "Docker"],
    github: "https://github.com/abhijeetmishra2104/Recoup-AI",
    live: "#",
    image: "/projects/recoup.png"
  },
  {
    title: "InkSight — AI Exam Answer Grader",
    description:
      "Upload a question paper and a handwritten answer sheet; InkSight extracts every question in printed order, reads the handwriting, maps each answer to its question, grades it, and highlights the exact region of the sheet where that answer was written. Geometry is computed in code from line-level bounding boxes, never asked of the model.",
    tech: ["Next.js 16", "TypeScript", "Tailwind v4", "Google Gemini", "Zustand", "pdf.js", "Vercel"],
    github: "https://github.com/abhijeetmishra2104/InkSight",
    live: "https://inksight-sand.vercel.app/",
    image: "/projects/inksight.png"
  },
  {
    title: "VitalSense — Patient Vitals Monitor",
    description:
      "A multi-parameter bedside monitor: ECG, SpO₂ and temperature streamed over WebSocket into a server-side DSP pipeline (bandpass, notch, Pan-Tompkins) validated against the cardiologist-annotated MIT-BIH database at 98.7% sensitivity and PPV. When data stops arriving, the numbers are withdrawn rather than held.",
    tech: ["Node.js", "WebSockets", "Python", "NumPy / SciPy", "PostgreSQL", "ESP32", "Canvas", "Docker"],
    github: "https://github.com/abhijeetmishra2104/vitalSense",
    live: "#",
    image: "/projects/vitalsense.jpg"
  },
  {
    title: "Sidekick AI — Self-Evaluating Agent",
    description:
      "An autonomous AI co-worker that takes a request and a success criterion, then loops: plan → use real tools → answer → grade itself against your criterion → retry with feedback until it passes. A LangGraph state machine pairs a worker LLM with a separate structured-output evaluator, bounded by attempt and recursion caps.",
    tech: ["Python", "LangGraph", "LangChain", "Gemini", "Playwright", "Gradio", "Notion API"],
    github: "https://github.com/abhijeetmishra2104/sideKickAI",
    live: "#",
    image: "/projects/sidekickai.png"
  },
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
      { name: "React Native", logo: "/skills/reactnative.svg" },
      { name: "Turborepo", logo: "/skills/turborepo.svg" },
      { name: "pnpm", logo: "/skills/pnpm.svg" },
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
      { name: "Razorpay API", logo: "/skills/razorpay.svg" },
      { name: "GraphQL", logo: "/skills/graphql.webp" },
      { name: "JWT", logo: "/skills/jwt.jpeg" },
      { name: "WebSockets", logo: "/skills/websocket.png" },
      { name: "WebRTC", logo: "/skills/webrtc.png" },
      { name: "gRPC", logo: "/skills/grpc.png" },
      { name: "Socket.IO", logo: "/skills/socketio.svg" },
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
      { name: "BullMQ", icon: "Workflow" },
      { name: "Apache Kafka", logo: "/skills/kafka.png" },
      { name: "Cassandra", logo: "/skills/cassandra.svg" },
      { name: "DynamoDB", logo: "/skills/dynamodb.svg" },
    ],
  },
  {
    label: "DevOps & Cloud",
    skills: [
      { name: "Docker", logo: "/skills/docker.png" },
      { name: "GitHub Actions", logo: "/skills/githubactions.png" },
      { name: "Vitest", logo: "/skills/vitest.svg" },
      { name: "Playwright", logo: "/skills/playwright.svg" },
      { name: "Git", logo: "/skills/git.webp" },
      { name: "GitHub", logo: "/skills/github.png" },
      { name: "Vercel", logo: "/skills/vercel.svg" },
      { name: "Render", logo: "/skills/render.jpeg" },
      { name: "Heroku", logo: "/skills/heroku.svg" },
      { name: "AWS", logo: "/skills/aws.svg" },
      { name: "Cloudflare CDN", logo: "/skills/cloudflare.png" },
      { name: "npm Packages", logo: "/skills/npm.webp" },
      { name: "Kubernetes", logo: "/skills/kubernetes.svg" },
      { name: "Prometheus", logo: "/skills/prometheus.svg" },
      { name: "Grafana", logo: "/skills/grafana.svg" },
      { name: "Cloudflare R2", logo: "/skills/cloudflare.png" },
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
    label: "AI / LLM",
    skills: [
      { name: "LangChain", logo: "/skills/langchain.svg" },
      { name: "Anthropic Claude API", logo: "/skills/claude.svg" },
      { name: "Google Gemini", logo: "/skills/gemini.svg" },
      { name: "OpenAI Whisper API", logo: "/skills/openai.svg" },
      { name: "LLM & NLP Integration", icon: "BrainCircuit" },
      { name: "Agentic Workflows", icon: "Bot" },
      { name: "Structured Outputs & Tool Schemas", icon: "Braces" },
    ],
  },
  {
    label: "System Design & Architecture",
    skills: [
      { name: "Distributed Systems", logo: "/skills/distributedsystems.png" },
      { name: "Horizontal Scaling", logo: "/skills/horizontal.jpg" },
      { name: "Vertical Scaling", logo: "/skills/vertical.png" },
      { name: "Message Queues", logo: "/skills/messagequeue.png" },
      { name: "Event-Driven Architecture", icon: "Zap" },
      { name: "Clean Architecture", icon: "Layers" },
      { name: "Modular Monoliths", icon: "Boxes" },
      { name: "Schema Design", icon: "Table2" },
      { name: "Indexing", icon: "ListOrdered" },
      { name: "Sharding", icon: "Split" },
      { name: "Observability", icon: "Activity" },
    ],
  },
];

export const achievements: Achievement[] = [
  {
    title: "DSA Problems Solved",
    metric: "500+",
    description:
      "Solved 500+ DSA problems across coding platforms (Codolio), with a focus on algorithm design and optimization in C++.",
    date: "Ongoing",
    tag: "Codolio",
    link: { word: "Codolio", href: "https://codolio.com/profile/abhijeetmishra" },
  },
  {
    title: "Jaipur Cybrathon 2026",
    metric: "5th",
    description:
      "Secured fifth place at Jaipur Cybrathon 2026 and was shortlisted among the Top 15 teams in the institute's Smart India Hackathon (SIH) Internal Hackathon.",
    date: "2026",
    tag: "5th Place",
  },
  {
    title: "Institute Hackathon & Ideathon Organizer",
    metric: "500+",
    description:
      "Organized the institute's inaugural 24-hour Hackathon and 10-hour Ideathon, engaging 500+ participants and promoting campus-wide technical participation.",
    date: "IIIT Bhagalpur",
    tag: "Organizer",
  },
];

export const certifications: Certification[] = [
  {
    title: "ServiceNow Certified System Administrator (CSA)",
    issuer: "ServiceNow",
    year: "2026",
    link: "https://www.credly.com/badges/55e500b4-1c0f-4655-9417-e4cf9c886c44/linked_in_profile",
    image: "/certifications/CSA.png",
  },
  {
    title: "ServiceNow Certified Application Developer (CAD)",
    issuer: "ServiceNow",
    year: "2026",
    link: "https://www.credly.com/badges/f188e150-137c-4442-8c2f-9c0fa832ac00/linked_in_profile",
    image: "/certifications/CAD.png",
  },
  {
    title: "Cyfrin Updraft: Foundry Fundamentals",
    issuer: "Cyfrin Updraft",
    year: "2026",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/foundry",
    image: "/certifications/foundry-fundamentals.webp",
  },
  {
    title: "Cyfrin Updraft: Solidity Smart Contract Dev",
    issuer: "Cyfrin Updraft",
    year: "2026",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/solidity",
    image: "/certifications/solidity-101.webp",
  },
  {
    title: "Cyfrin Updraft: Blockchain Basics",
    issuer: "Cyfrin Updraft",
    year: "2026",
    link: "https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/blockchain-basics",
    image: "/certifications/blockchain-basics.webp",
  },
  {
    title: "Full-Stack Developer — 100xdevs",
    issuer: "100xdevs",
    year: "2024",
    link: "https://drive.google.com/file/d/1VpmOTUYDzYc5uIiUp6V6aMtG8q1DeGJo/view?usp=sharing",
    image: "/certifications/100xdevs.png",
  },
  {
    title: "Introduction to Large Language Models",
    issuer: "IBM SkillsBuild",
    year: "2026",
    link: "https://drive.google.com/file/d/1LDuytZZwxxQOKRpNKw3ZAMuQs3VM6vBn/view",
    image: "/certifications/llm.png",
  },
  {
    title: "Introduction to Cyber Security",
    issuer: "Cisco Netacad",
    year: "2025",
    link: "https://drive.google.com/file/d/1mmb4kZmCirU6IDLLtnATX9gU-4EgESXX/view",
    image: "/certifications/cyber-security.png",
  },
];