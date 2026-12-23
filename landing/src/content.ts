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
  role: 'Software engineer — web, Web3 and systems', // DRAFT

  /** Beat 1: the paragraph beside the device. */
  intro: [
    "I'm studying for a B.Tech in Electronics and Communication Engineering at IIIT Bhagalpur. My work lives where full-stack engineering meets decentralised systems, and the infrastructure that keeps both of them standing.",
  ],

  /** Beat 1: the details around the device. */
  hero: {
    edition: '(Portfolio ’26)',
    location: 'Based in India',
    timeZone: 'Asia/Kolkata',
    timeZoneLabel: 'IST',
    kicker: '(01) — About',
    heading: 'Building at the edge of infra & interfaces.',
    quote: '“I like building things that are fast, reliable, and a little bit trustless.”',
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

  /** Beat 3: the fly-through headline. One entry per line, uppercase. */
  headline: ['BUILD', 'SHIP', 'REPEAT'],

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
   * `highlights` are optional lines under a stop. They are empty: the earlier
   * ones were figures nobody had checked. Add only what you can stand behind.
   */
  experience: {
    kicker: 'Flight log',
    title: 'Experience',
    stops: [
      {
        kind: 'campus',
        role: 'Student Mentor & Web Team Lead',
        org: 'Adhyaay, IIIT Bhagalpur',
        period: 'Aug 2024 — Apr 2025',
        highlights: [],
      },
      {
        kind: 'campus',
        role: "Training & Placement Coordinator, Batch '27",
        org: 'IIIT Bhagalpur',
        period: 'Jan 2025 — Present',
        highlights: [],
      },
      {
        kind: 'campus',
        role: 'HackerRank Campus Crew',
        org: 'HackerRank',
        period: '2025 — Present',
        highlights: [],
      },
      {
        kind: 'job',
        role: 'Web Development Intern',
        org: 'Digital Prospects Consulting · Remote',
        period: 'May 2025 — Jul 2025',
        highlights: [],
      },
      {
        kind: 'job',
        role: 'Software Developer',
        org: 'Lean Protocol · Remote',
        period: 'Aug 2026 — Present',
        highlights: [],
      },
    ] as { kind: 'job' | 'campus'; role: string; org: string; period: string; highlights: string[] }[],
  },

  /**
   * Selected work, in spiral order. `link` is the main destination (live site,
   * else the repository). Lines are condensed from the portfolio descriptions.
   * Optional: `wake` for a live site on a host that sleeps when idle, and
   * `liveNote`, a short caution shown beside its link.
   */
  projects: [
    {
      title: 'Support Agent',
      kind: 'Support agent with memory',
      line: 'Looks up orders, issues refunds and changes addresses within a written policy, remembers customers across conversations and hands off to a human. The agent loop is written by hand and every rule is enforced in code.',
      tech: ['Python', 'OpenAI SDK', 'FastAPI', 'pgvector', 'React'],
      github: 'https://github.com/abhijeetmishra2104/support-agent',
      live: '',
      image: '/projects/support-agent.jpg',
    },
    {
      title: 'MedRAG',
      kind: 'Cited answers over PubMed',
      line: 'Answers a research question from 264,503 PubMed abstracts with every claim citing a paper, or says the papers do not answer it. It finds 86% of the relevant papers in the top 20 on held-out questions.',
      tech: ['Python', 'Qdrant', 'BM25', 'MedCPT', 'FastAPI'],
      github: 'https://github.com/abhijeetmishra2104/medrag',
      live: '',
      image: '/projects/medrag.jpg',
    },
    {
      title: 'Retention Engine',
      kind: 'Churn model and targeting',
      line: "From two years of a UK retailer's invoices to a decision: who is about to stop buying, and who is worth a discount. The riskiest tenth of customers churned at 60.4%, and a blanket voucher would have lost £59,561.",
      tech: ['Python', 'DuckDB', 'scikit-learn', 'LightGBM', 'Streamlit'],
      github: 'https://github.com/abhijeetmishra2104/retention-engine',
      live: 'https://abhijeet-retention-engine.streamlit.app',
      liveNote: "On Streamlit's free tier: it may ask to be woken first.",
      image: '/projects/retention-engine.jpg',
    },
    {
      title: 'Credit Risk',
      kind: 'Credit-scoring decision support',
      line: 'A calibrated scorecard that estimates probability of default, sets a profit-maximising approval threshold and explains every decision with SHAP reason codes, served by Streamlit and FastAPI.',
      tech: ['Python', 'XGBoost', 'SHAP', 'Streamlit', 'FastAPI'],
      github: 'https://github.com/abhijeetmishra2104/credit-risk-analysis',
      live: '',
      image: '/projects/credit-risk.jpg',
    },
    {
      title: 'Recoup',
      kind: 'AI revenue recovery agent',
      line: 'Opens a case for every failed payment, works out what is recoverable and runs a bounded recovery loop. The model ranks and drafts; only deterministic code behind 19 policy checks can move money.',
      tech: ['Next.js 15', 'PostgreSQL', 'BullMQ', 'Claude', 'Razorpay'],
      github: 'https://github.com/abhijeetmishra2104/Recoup-AI',
      live: '',
      image: '/projects/recoup.jpg',
    },
    {
      title: 'InkSight',
      kind: 'AI exam answer grader',
      line: 'Reads a handwritten answer sheet, maps every answer to its question, grades it and highlights exactly where on the sheet it was written.',
      tech: ['Next.js 16', 'Gemini', 'pdf.js', 'Zustand'],
      github: 'https://github.com/abhijeetmishra2104/InkSight',
      live: 'https://inksight-sand.vercel.app/',
      image: '/projects/inksight.jpg',
    },
    {
      title: 'VitalSense',
      kind: 'Patient vitals monitor',
      line: 'ECG, SpO2 and temperature streamed into a server-side DSP pipeline validated against MIT-BIH at 98.7% sensitivity. When data stops, the numbers are withdrawn, not held.',
      tech: ['Node.js', 'WebSockets', 'SciPy', 'ESP32'],
      github: 'https://github.com/abhijeetmishra2104/vitalSense',
      live: '',
      image: '/projects/vitalsense.jpg',
    },
    {
      title: 'Sidekick AI',
      kind: 'Self-evaluating agent',
      line: 'Plans, uses real tools, grades itself against your success criterion and retries with feedback until it passes.',
      tech: ['LangGraph', 'LangChain', 'Playwright', 'Gemini'],
      github: 'https://github.com/abhijeetmishra2104/sideKickAI',
      live: '',
      image: '/projects/sidekickai.jpg',
    },
    {
      title: 'AsyncForge',
      kind: 'Async AI task processing',
      line: 'Fault-tolerant, horizontally scalable asynchronous AI task processing on PostgreSQL and RabbitMQ.',
      tech: ['TypeScript', 'RabbitMQ', 'PostgreSQL', 'Groq'],
      github: 'https://github.com/abhijeetmishra2104/asyncForge',
      live: 'https://asyncforge.onrender.com',
      // The host sleeps when idle: the page pings it early, and says the first load is slow.
      wake: true,
      liveNote: 'Free-tier server: the first load can take half a minute.',
      image: '/projects/asyncforge.jpg',
    },
    {
      title: 'SonicScribe',
      kind: 'Medical audio analysis',
      line: 'A full-stack platform for medical audio analysis: a Next.js app in front of Flask services that transcribe recordings with Whisper, process them with LangChain and predict risk.',
      tech: ['Next.js', 'Flask', 'Whisper', 'LangChain'],
      github: 'https://github.com/abhijeetmishra2104/SonicScribe',
      live: 'https://sonicscribe-web.vercel.app/',
      image: '/projects/sonicscribe.jpg',
    },
    {
      title: 'This Portfolio',
      kind: 'The site you are on',
      line: 'One scroll through five 3D worlds on a single timeline, with custom shaders, a work section built around a procedural spine, and a plain version for anyone in a hurry.',
      tech: ['React 19', 'Three.js', 'React Three Fiber', 'GSAP', 'Vite'],
      github: 'https://github.com/abhijeetmishra2104/portfolio',
      live: '',
      image: '/projects/portfolio.jpg',
    },
    {
      title: 'ERC-20 Token',
      kind: 'Fungible token from scratch',
      line: 'A simplified ERC-20 written from the Ethereum standards up, to understand how fungible tokens work inside.',
      tech: ['Solidity', 'Foundry', 'Anvil', 'Sepolia'],
      github: 'https://github.com/abhijeetmishra2104/ERC-20-token',
      live: '',
      image: '/projects/erc-20.jpg',
    },
    {
      title: 'Fair Lottery',
      kind: 'Provably fair smart contract',
      line: 'A decentralised lottery that picks winners with Chainlink VRF v2.5, tested end to end with Foundry.',
      tech: ['Solidity', 'Chainlink VRF', 'Foundry'],
      github: 'https://github.com/abhijeetmishra2104/smart-contract-lottery',
      live: '',
      image: '/projects/raffle.jpg',
    },
    {
      title: 'Medium',
      kind: 'Blogging platform',
      line: 'A full-stack blogging app on Cloudflare Workers with JWT auth and a published npm package for shared validation.',
      tech: ['React', 'Cloudflare Workers', 'Prisma', 'Zod'],
      github: 'https://github.com/abhijeetmishra2104/medium-2',
      live: 'https://medium-2-kappa.vercel.app/',
      image: '/projects/medium.jpg',
    },
    {
      title: 'NFT Collection',
      kind: 'ERC-721 collections',
      line: 'Two ERC-721 collections built on OpenZeppelin with Foundry: a basic NFT, and a mood NFT that flips between happy and sad with its SVG artwork encoded on-chain.',
      tech: ['Solidity', 'Ethereum', 'Web3'],
      github: 'https://github.com/abhijeetmishra2104/NFT-ERC-721-',
      live: '',
      image: '/projects/nft.jpg',
    },
  ] as readonly ProjectEntry[],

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

  /** The music studio under the nav: files in public/audio/tracks/, played in this order. */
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
}

export type Project = (typeof content.projects)[number];

/** Where a project's main link goes: the live site if there is one, else the repository. */
export const projectLink = (p: Project) => p.live || p.github;
