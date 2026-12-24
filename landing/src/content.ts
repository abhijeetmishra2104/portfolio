// ---------------------------------------------------------------------------
// Every piece of text on the landing page lives here. Edit freely.
//
// Lines marked  // DRAFT  are wording that still wants your own voice.
// Project lines have been checked against their repositories.
// ---------------------------------------------------------------------------

export const content = {
  name: 'Abhijeet Mishra',
  /** Short mark for the top-left of the nav. */
  initials: 'AM',
  role: 'Software engineer — backend, distributed systems and AI', // DRAFT

  /** The opening screen: a line or two about him (shown where the screen has room, and in the simple view). */
  intro: [
    "I'm studying for a B.Tech in Electronics and Communication Engineering at IIIT Bhagalpur. I build backends, event-driven systems and LLM agents, and the tests and guardrails that keep them dependable.", // DRAFT
  ],

  /** The opening screen: the words in the sky and on the ground. */
  hero: {
    location: 'Based in India',
    timeZone: 'Asia/Kolkata',
    timeZoneLabel: 'IST',
    heading: 'Building where backend systems meet AI agents.',
    /** The closing words of the heading, set in italic. Leave empty for none. */
    headingAccent: 'AI agents.',
    quote: '“I like building things that are fast, reliable, and easy to trust.”',
    now: 'Now · Software Developer, Lean Protocol',
    nowShort: 'Now · Lean Protocol',
    latest: 'Latest · MedRAG, cited answers over PubMed',
    /** Figures from the experience and projects below. */
    stats: [
      { value: '8.93', label: 'CGPA at IIIT Bhagalpur' },
      { value: '15', label: 'projects built' },
    ],
    scrollCue: 'Scroll to dive in',
    stack: ['Next.js', 'React', 'TypeScript', 'Node.js', 'Python', 'FastAPI', 'PostgreSQL', 'Redis', 'React Native', 'Solidity', 'Docker', 'Turborepo', 'Three.js', 'BullMQ'],
  },

  /** Beat 3: the fly-through headline. One entry per line; the last is set in italic. */
  headline: ['Build', 'Ship', 'Repeat'],

  /** Beat 6. */
  cta: {
    kicker: 'Got an idea worth building?', // DRAFT
    headline: "Let's work together",
    emailLabel: 'Email me',
    continueLabel: 'Continue to scroll',
  },

  nav: {
    talk: "Let's talk",
    menu: 'Menu',
  },

  /**
   * The career journey between the headline and the tunnel, oldest first.
   * `kind` 'job' stops are planets; 'campus' stops are small moons with outposts.
   *
   * For each stop: `short` names it in the stepper; `figures` are the three
   * numbers pinned to its planet; `summary` is the pair of short lines beside
   * them (**…** marks a phrase to stand out); `highlights` are the full lines,
   * shown in the simple view's list; `stack` is what the work was built with.
   * All of it is the résumé's (public/resume.pdf), except HackerRank Campus
   * Crew, which the résumé does not cover: its lines are the site's earlier ones.
   */
  experience: {
    kicker: 'Flight log',
    title: 'Experience',
    stops: [
      {
        kind: 'campus',
        role: 'Student Mentor & Web Team Lead',
        org: 'Adhyaay, IIIT Bhagalpur',
        short: 'Adhyaay',
        period: 'Aug 2024 — Apr 2025',
        figures: [
          { value: '6', label: 'member web team led' },
          { value: '20+', label: 'students mentored' },
          { value: '−50%', label: 'admin effort' },
        ],
        summary: [
          'Led the web team and mentored students, **raising engagement 30%**.',
        ],
        highlights: [
          'Led a 6-member web team and mentored 20+ students, cutting admin effort 50% and raising engagement 30%.',
        ],
        stack: [],
      },
      {
        kind: 'campus',
        role: "Training & Placement Coordinator, Batch '27",
        org: 'IIIT Bhagalpur',
        short: 'Placements',
        period: 'Jan 2025 — Present',
        figures: [
          { value: '300+', label: 'students coordinated' },
          { value: '+20%', label: 'placement rate' },
          { value: '+15%', label: 'package' },
        ],
        summary: [
          'Coordinated placements and **recruiter communication** for the batch.',
        ],
        highlights: [
          'Coordinated placements and recruiter communication for 300+ students, lifting placement rate 20% and package 15%.',
        ],
        stack: [],
      },
      {
        kind: 'campus',
        role: 'HackerRank Campus Crew',
        org: 'HackerRank',
        short: 'HackerRank',
        period: '2025 — Present',
        figures: [
          { value: '24h', label: 'hackathon, the college’s first' },
          { value: '500+', label: 'hackathon participants' },
          { value: '150+', label: 'ideathon participants' },
        ],
        summary: [
          "Ran the college's first 24-hour hackathon, **HackTopia**, with 500+ participants.",
          'And its first 10-hour ideathon, with 150+.',
        ],
        highlights: [
          "Ran the college's first 24-hour hackathon, HackTopia, with 500+ participants.",
          'And its first 10-hour ideathon, with 150+.',
        ],
        stack: [],
      },
      {
        kind: 'job',
        role: 'Web Development Intern',
        org: 'Digital Prospects Consulting · Remote',
        short: 'Digital Prospects',
        period: 'May 2025 — Jul 2025',
        figures: [
          { value: '45%', label: 'lower average API latency' },
          { value: '99.9%', label: 'uptime in production' },
          { value: '15%', label: 'fewer integration issues' },
        ],
        summary: [
          'Optimized REST API endpoints with **MySQL and Redis caching**.',
          'Hardened releases through peer code reviews and a **Git branching strategy**.',
        ],
        highlights: [
          'Optimized REST API endpoints in Node.js and Express.js with MySQL and Redis caching, cutting average latency 45% and sustaining 99.9% uptime in production.',
          'Hardened release quality through peer code reviews and a Git branching strategy, reducing integration issues 15%.',
        ],
        stack: ['Node.js', 'Express.js', 'MySQL', 'Redis'],
      },
      {
        kind: 'job',
        role: 'Software Developer',
        org: 'Lean Protocol · Remote',
        short: 'Lean Protocol',
        period: 'Aug 2026 — Present',
        figures: [
          { value: '340', label: 'REST endpoints for 5 client apps' },
          { value: '900×', label: 'fewer background DB queries' },
          { value: '2,100+', label: 'automated tests in 183 files' },
        ],
        summary: [
          'Architected a GLP-1 telehealth platform as **sole engineer**.',
          '**125 PostgreSQL tables** across 104 Prisma migrations; clinical and payment rows are append-only.',
        ],
        highlights: [
          'Architected a GLP-1 telehealth platform as sole engineer: an Express.js REST API of 340 endpoints serving 5 client apps.',
          'Modeled 125 PostgreSQL tables across 104 Prisma migrations, with clinical and payment rows append-only.',
          'Cut background database queries 900x (43,200 to 48 a day) with a wake-on-commit transactional outbox.',
          'Wrote 2,100+ automated tests across 183 test files.',
        ],
        stack: ['Express.js', 'PostgreSQL', 'Prisma', 'Neon'],
      },
    ] as CareerStop[],
  },

  /**
   * Selected work, in spiral order. `link` is the main destination (live site,
   * else the repository). Lines are condensed from the portfolio descriptions.
   * Optional: `wake` for a live site on a host that sleeps when idle, and
   * `liveNote`, a short caution shown beside its link.
   */
  /**
   * `featured` projects are the cards on the spine, in this order; the rest
   * follow in "More work", each filed under a `field` (what its world is
   * coloured by, and what the filter there sorts on). `caseStudy` names a
   * write-up in src/caseStudies.ts.
   */
  projects: [
    {
      title: 'Support Agent',
      featured: true,
      caseStudy: 'support-agent',
      kind: 'Support agent with memory',
      line: 'Looks up orders, issues refunds and changes addresses within a written policy, remembers customers across conversations and hands off to a human. The agent loop is written by hand and every rule is enforced in code.',
      tech: ['Python', 'OpenAI SDK', 'FastAPI', 'pgvector', 'React'],
      github: 'https://github.com/abhijeetmishra2104/support-agent',
      live: '',
      image: '/projects/support-agent-harbor.jpg',
    },
    {
      title: 'AsyncForge',
      featured: true,
      caseStudy: 'asyncforge',
      kind: 'Async AI task processing',
      line: 'Fault-tolerant, horizontally scalable asynchronous AI task processing on PostgreSQL and RabbitMQ.',
      tech: ['TypeScript', 'RabbitMQ', 'PostgreSQL', 'Gemini'],
      github: 'https://github.com/abhijeetmishra2104/asyncForge',
      live: 'https://asyncforge.onrender.com',
      // The host sleeps when idle: the page pings it early, and says the first load is slow.
      wake: true,
      liveNote: 'Free-tier server: the first load can take half a minute.',
      image: '/projects/asyncforge.jpg',
    },
    {
      title: 'MedRAG',
      featured: true,
      caseStudy: 'medrag',
      kind: 'Cited answers over PubMed',
      line: 'Answers a research question from 264,503 PubMed abstracts with every claim citing a paper, or says the papers do not answer it. It finds 86% of the relevant papers in the top 20 on held-out questions.',
      tech: ['Python', 'Qdrant', 'BM25', 'MedCPT', 'FastAPI'],
      github: 'https://github.com/abhijeetmishra2104/medrag',
      live: '',
      image: '/projects/medrag.jpg',
    },
    {
      title: 'Recoup',
      featured: true,
      caseStudy: 'recoup',
      kind: 'AI revenue recovery agent',
      line: 'Opens a case for every failed payment, works out what is recoverable and runs a bounded recovery loop. The model ranks and drafts; only deterministic code behind 19 policy checks can move money.',
      tech: ['Next.js 15', 'PostgreSQL', 'BullMQ', 'Claude', 'Razorpay'],
      github: 'https://github.com/abhijeetmishra2104/Recoup-AI',
      live: '',
      image: '/projects/recoup.jpg',
    },
    {
      title: 'Retention Engine',
      featured: true,
      caseStudy: 'retention-engine',
      kind: 'Churn model and targeting',
      line: "From two years of a UK retailer's invoices to a decision: who is about to stop buying, and who is worth a discount. The riskiest tenth of customers churned at 60.4%, and a blanket voucher would have lost £59,561.",
      tech: ['Python', 'DuckDB', 'scikit-learn', 'LightGBM', 'Streamlit'],
      github: 'https://github.com/abhijeetmishra2104/retention-engine',
      live: 'https://abhijeet-retention-engine.streamlit.app',
      liveNote: "On Streamlit's free tier: it may ask to be woken first.",
      image: '/projects/retention-engine.jpg',
    },
    {
      title: 'VitalSense',
      featured: true,
      caseStudy: 'vitalsense',
      kind: 'Patient vitals monitor',
      line: 'ECG, SpO2 and temperature streamed into a server-side DSP pipeline validated against MIT-BIH at 98.7% sensitivity. When data stops, the numbers are withdrawn, not held.',
      tech: ['Node.js', 'WebSockets', 'SciPy', 'ESP32'],
      github: 'https://github.com/abhijeetmishra2104/vitalSense',
      live: '',
      image: '/projects/vitalsense.jpg',
    },
    {
      title: 'Credit Risk',
      featured: true,
      field: 'ml',
      kind: 'Credit-scoring decision support',
      line: 'A calibrated scorecard that estimates probability of default, sets a profit-maximising approval threshold and explains every decision with SHAP reason codes, served by Streamlit and FastAPI.',
      tech: ['Python', 'XGBoost', 'SHAP', 'Streamlit', 'FastAPI'],
      github: 'https://github.com/abhijeetmishra2104/credit-risk-analysis',
      live: '',
      image: '/projects/credit-risk.jpg',
    },
    {
      title: 'Portfolio',
      featured: true,
      field: 'web',
      kind: 'The site you are on',
      line: 'One scroll through five 3D worlds on a single timeline, with custom shaders, a work section built around a procedural spine, and a plain version for anyone in a hurry.',
      tech: ['React 19', 'Three.js', 'React Three Fiber', 'GSAP', 'Vite'],
      github: 'https://github.com/abhijeetmishra2104/portfolio',
      live: '',
      image: '/projects/portfolio-sunrise.jpg',
    },
    {
      title: 'SonicScribe',
      featured: true,
      field: 'ai',
      kind: 'Medical audio analysis',
      line: 'A full-stack platform for medical audio analysis: a Next.js app in front of Flask services that transcribe recordings with Whisper, process them with LangChain and predict risk.',
      tech: ['Next.js', 'Flask', 'Whisper', 'LangChain'],
      github: 'https://github.com/abhijeetmishra2104/SonicScribe',
      live: 'https://sonicscribe-web.vercel.app/',
      image: '/projects/sonicscribe.jpg',
    },
    {
      title: 'InkSight',
      field: 'ai',
      kind: 'AI exam answer grader',
      line: 'Reads a handwritten answer sheet, maps every answer to its question, grades it and highlights exactly where on the sheet it was written.',
      tech: ['Next.js 16', 'Gemini', 'pdf.js', 'Zustand'],
      github: 'https://github.com/abhijeetmishra2104/InkSight',
      live: 'https://inksight-sand.vercel.app/',
      image: '/projects/inksight.jpg',
    },
    {
      title: 'Sidekick AI',
      field: 'ai',
      kind: 'Self-evaluating agent',
      line: 'Plans, uses real tools, grades itself against your success criterion and retries with feedback until it passes.',
      tech: ['LangGraph', 'LangChain', 'Playwright', 'Gemini'],
      github: 'https://github.com/abhijeetmishra2104/sideKickAI',
      live: '',
      image: '/projects/sidekickai.jpg',
    },
    {
      title: 'Fair Lottery',
      field: 'web3',
      kind: 'Provably fair smart contract',
      line: 'A decentralised lottery that picks winners with Chainlink VRF v2.5, tested end to end with Foundry.',
      tech: ['Solidity', 'Chainlink VRF', 'Foundry'],
      github: 'https://github.com/abhijeetmishra2104/smart-contract-lottery',
      live: '',
      image: '/projects/raffle.jpg',
    },
    {
      title: 'Medium',
      field: 'web',
      kind: 'Blogging platform',
      line: 'A full-stack blogging app on Cloudflare Workers with JWT auth and a published npm package for shared validation.',
      tech: ['React', 'Cloudflare Workers', 'Prisma', 'Zod'],
      github: 'https://github.com/abhijeetmishra2104/medium-2',
      live: 'https://medium-2-kappa.vercel.app/',
      image: '/projects/medium.jpg',
    },
    {
      title: 'ERC-20 Token',
      field: 'web3',
      kind: 'Fungible token from scratch',
      line: 'A simplified ERC-20 written from the Ethereum standards up, to understand how fungible tokens work inside.',
      tech: ['Solidity', 'Foundry', 'Anvil', 'Sepolia'],
      github: 'https://github.com/abhijeetmishra2104/ERC-20-token',
      live: '',
      image: '/projects/erc-20.jpg',
    },
    {
      title: 'NFT Collection',
      field: 'web3',
      kind: 'ERC-721 collections',
      line: 'Two ERC-721 collections built on OpenZeppelin with Foundry: a basic NFT, and a mood NFT that flips between happy and sad with its SVG artwork encoded on-chain.',
      tech: ['Solidity', 'Ethereum', 'Web3'],
      github: 'https://github.com/abhijeetmishra2104/NFT-ERC-721-',
      live: '',
      image: '/projects/nft.jpg',
    },
  ] as readonly ProjectEntry[],

  /** Skills, grouped as on the résumé. */
  skills: {
    title: 'Skills',
    groups: [
      { label: 'Backend', items: ['Node.js', 'Express.js', 'FastAPI', 'Flask', 'REST API design', 'GraphQL', 'gRPC', 'WebSockets', 'JWT authentication'] },
      { label: 'Databases', items: ['PostgreSQL', 'pgvector', 'MySQL', 'Redis', 'MongoDB', 'DynamoDB', 'Prisma ORM', 'SQLAlchemy', 'Schema design'] },
      { label: 'Messaging & architecture', items: ['RabbitMQ', 'Kafka', 'Event-driven architecture', 'Transactional outbox', 'Idempotency', 'Distributed systems'] },
      { label: 'AI / LLM', items: ['LLM agents', 'RAG', 'Vector embeddings', 'LLM evaluation', 'Prompt engineering', 'Guardrails', 'OpenAI API', 'Ollama', 'LangChain', 'LangGraph', 'Gemini'] },
      { label: 'DevOps & cloud', items: ['Docker', 'Kubernetes', 'Terraform', 'AWS', 'Google Cloud (GKE)', 'GitHub Actions CI/CD', 'Prometheus', 'Grafana', 'Sentry'] },
      { label: 'Languages', items: ['JavaScript', 'TypeScript', 'Python', 'SQL', 'C++', 'Solidity'] },
      { label: 'Frontend', items: ['React', 'Next.js', 'React Native (Expo)'] },
    ],
  },

  /**
   * Education and certifications, as on the résumé; certificate links from the
   * earlier site. A certificate's `mark` is the few letters drawn on its patch.
   */
  education: {
    title: 'Education',
    certificationsTitle: 'Certifications',
    school: {
      period: 'Aug 2023 — Jul 2027 (expected)',
      name: 'Indian Institute of Information Technology, Bhagalpur',
      degree: 'B.Tech, Electronics and Communication Engineering',
      detail: 'CGPA 8.93 / 10.00',
      coursework: ['Object-oriented programming', 'Operating systems', 'DBMS', 'Computer networks'],
    },
    certifications: [
      { title: 'Certified Application Developer (CAD)', mark: 'CAD', issuer: 'ServiceNow', year: 'Jun 2026', href: 'https://www.credly.com/badges/f188e150-137c-4442-8c2f-9c0fa832ac00/linked_in_profile' },
      { title: 'Certified System Administrator (CSA)', mark: 'CSA', issuer: 'ServiceNow', year: 'Jun 2026', href: 'https://www.credly.com/badges/55e500b4-1c0f-4655-9417-e4cf9c886c44/linked_in_profile' },
      { title: 'Foundry Fundamentals', mark: 'FF', issuer: 'Cyfrin Updraft', year: '2026', href: 'https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/foundry' },
      { title: 'Solidity Smart Contract Development', mark: 'SOL', issuer: 'Cyfrin Updraft', year: '2026', href: 'https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/solidity' },
      { title: 'Blockchain Basics', mark: 'BB', issuer: 'Cyfrin Updraft', year: '2026', href: 'https://profiles.cyfrin.io/u/abhijeetmishra2104/achievements/blockchain-basics' },
      { title: 'Full-Stack Developer', mark: 'FSD', issuer: '100xdevs', year: 'Jun 2024', href: 'https://drive.google.com/file/d/1VpmOTUYDzYc5uIiUp6V6aMtG8q1DeGJo/view?usp=sharing' },
    ] as { title: string; mark?: string; issuer: string; year: string; href: string }[],
  },

  /** After the work: achievements, each with its headline figure set large. */
  achievements: {
    title: 'Achievements',
    items: [
      {
        metric: '500+',
        title: 'DSA problems solved',
        description: 'Across coding platforms, tracked on Codolio, with a focus on algorithm design and optimisation in C++.',
        tag: 'Codolio',
        date: 'Ongoing',
        link: { label: 'Codolio profile', href: 'https://codolio.com/profile/abhijeetmishra' },
      },
      {
        metric: '5th',
        title: 'Jaipur Cybrathon 2026',
        description: "Fifth place overall, and in the top 15 teams of the institute's Smart India Hackathon internal round.",
        tag: '5th place',
        date: '2026',
        link: null,
      },
      {
        metric: 'Semis',
        title: 'Flipkart GRiD 8.0',
        description: 'Reached the semi-finals of Flipkart GRiD 8.0.',
        tag: 'Semi-finalist',
        date: 'Flipkart',
        link: { label: 'Certificate', href: 'https://drive.google.com/file/d/1LwyhLe8Xw5_K2nJkkXZJmdedSSa49CQO/view' },
      },
      {
        metric: '24h',
        title: 'Hackathon & Ideathon organiser',
        description: "Organised the institute's first 24-hour hackathon (HackTopia) and a 10-hour ideathon, with more than 500 participants.",
        tag: 'Organiser',
        date: 'IIIT Bhagalpur',
        link: null,
      },
    ],
  },

  /**
   * Beat 5: what is open on the computer's desktop while the robot flies back
   * out of its wallpaper. The windows are drawn from these lines.
   */
  desktop: {
    /** The terminal: a Claude Code session at work on this site. `added` is a line of a step's diff, where it shows one. */
    terminal: {
      cwd: '~/Developer/portfolio',
      ask: 'make the intro skippable and open the site silent',
      reply: 'Adding a skip control, then making music opt-in.',
      steps: [
        { tool: 'Update(src/ui/Nav.tsx)', result: 'Updated with 14 additions and 2 removals', added: '126 + <button className="pill skip">' },
        { tool: 'Bash(npm run build)', result: '✓ built in 417ms', added: '' },
      ],
      working: 'Building',
      done: 'Done. The intro can be skipped; the site opens silent.',
    },
    /** Docker Desktop: the containers shown as running, with their resting CPU share in percent. */
    containers: [
      { name: 'recoup-web', image: 'node:22-alpine', cpu: 1.8 },
      { name: 'recoup-postgres', image: 'postgres:16', cpu: 0.6 },
      { name: 'recoup-redis', image: 'redis:7', cpu: 0.3 },
      { name: 'asyncforge-rabbitmq', image: 'rabbitmq:3', cpu: 1.1 },
      { name: 'asyncforge-worker', image: 'node:22-alpine', cpu: 4.2 },
    ],
    /** The browser tab that is playing: `at` is where the episode has got to. */
    watching: { show: 'Breaking Bad', episode: 'S5 · E14', title: 'Ozymandias', at: '31:07', length: '47:55' },
    /** Spotify: the first track is the one playing (`at` is how far in), the rest are up next. */
    listening: {
      playlist: 'Daily rotation',
      at: '1:42',
      tracks: [
        { title: 'SICKO MODE', artist: 'Travis Scott', length: '5:12' },
        { title: 'Jimmy Cooks', artist: 'Drake, 21 Savage', length: '3:38' },
        { title: 'Mask Off', artist: 'Future', length: '3:24' },
        { title: 'No Role Modelz', artist: 'J. Cole', length: '4:52' },
        { title: 'A Milli', artist: 'Lil Wayne', length: '3:41' },
        { title: 'Nonstop', artist: 'Drake', length: '3:58' },
      ],
    },
  },

  /** The record player under the nav: files in public/audio/tracks/, played in this order. */
  music: {
    tracks: [
      { title: 'Shabang', artist: '', src: '/audio/tracks/shabang.mp3' },
      { title: '6 Foot 7 Foot', artist: 'Lil Wayne ft. Cory Gunz', src: '/audio/tracks/6-foot-7-foot.mp3' },
      { title: 'a lot', artist: '21 Savage ft. J. Cole', src: '/audio/tracks/a-lot.mp3' },
      { title: 'on one tonight', artist: 'Gunna', src: '/audio/tracks/on-one-tonight.mp3' },
      { title: 'Jimmy Cooks', artist: 'Drake ft. 21 Savage', src: '/audio/tracks/jimmy-cooks.mp3' },
      { title: 'Sprinter', artist: 'Central Cee x Dave', src: '/audio/tracks/sprinter.mp3' },
    ] as { title: string; artist: string; src: string }[],
  },

  contact: {
    title: 'Say hello',
    email: 'abhijeetmishra2104@gmail.com',
    links: [
      { label: 'GitHub', href: 'https://github.com/abhijeetmishra2104' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/abhijeet-mishra-abhi2104/' },
      { label: 'X', href: 'https://x.com/AbhijeetMi53781' },
      // The file is public/resume.pdf: replace it there, under the same name, and this link shows the new one.
      { label: 'Résumé', href: '/resume.pdf' },
    ],
  },
} as const;

export type Content = typeof content;

export interface CareerStop {
  kind: 'job' | 'campus';
  role: string;
  org: string;
  short: string;
  period: string;
  figures: { value: string; label: string }[];
  summary: string[];
  highlights: string[];
  stack: string[];
}

interface ProjectEntry {
  title: string;
  kind: string;
  line: string;
  tech: readonly string[];
  github: string;
  live: string;
  image: string;
  wake?: boolean;
  liveNote?: string;
  featured?: boolean;
  caseStudy?: string;
  field?: Field;
}

/** What a project in "More work" is filed under. */
export type Field = 'ai' | 'ml' | 'web' | 'web3';

export type Project = (typeof content.projects)[number];

/** The cards on the spine, and the projects listed after it. */
export const featuredProjects = content.projects.filter((p) => p.featured);
export const moreProjects = content.projects.filter((p) => !p.featured);

/** Where a project's main link goes: the live site if there is one, else the repository. */
export const projectLink = (p: Project) => p.live || p.github;
