// ---------------------------------------------------------------------------
// Every piece of text on the landing page lives here. Edit freely.
//
// Lines marked  // DRAFT  were written from the existing portfolio data
// (src/data/portfolio.ts in the Next.js site) and still want your own voice.
// ---------------------------------------------------------------------------

export const content = {
  name: 'Abhijeet Mishra',
  /** Short mark for the top-left of the nav. */
  initials: 'AM',
  role: 'Full-stack engineer — web, Web3 and systems', // DRAFT

  /** Beat 1: the two short paragraphs beside the device. */
  intro: [
    'I build software that stays fast and dependable when real people lean on it: from the database schema to the last pixel of the interface.', // DRAFT
    'Right now that means healthcare platforms, AI agents that check their own work, and the infrastructure that keeps all of it standing.', // DRAFT
  ],

  /** Beat 3: the fly-through headline. One entry per line, uppercase. */
  headline: ['BUILD', 'SHIP', 'REPEAT'],

  /** Beat 6. */
  cta: {
    kicker: 'Got an idea worth building?', // DRAFT
    headline: "Let's work together",
    continueLabel: 'Continue to scroll',
  },

  nav: {
    talk: "Let's talk",
    menu: 'Menu',
  },

  /** Selected work: three to six projects. `link` opens in a new tab. */
  projects: [
    {
      title: 'Recoup',
      line: 'An AI revenue-recovery agent that can classify and rank, but only deterministic code can move money.', // DRAFT
      link: 'https://github.com/abhijeetmishra2104/Recoup-AI',
    },
    {
      title: 'InkSight',
      line: 'Grades handwritten exam answers and highlights exactly where on the sheet each answer was written.', // DRAFT
      link: 'https://inksight-sand.vercel.app/',
    },
    {
      title: 'VitalSense',
      line: 'A bedside vitals monitor with a server-side DSP pipeline validated against MIT-BIH at 98.7%.', // DRAFT
      link: 'https://github.com/abhijeetmishra2104/vitalSense',
    },
    {
      title: 'Sidekick AI',
      line: 'An agent that plans, uses real tools, grades itself against your criterion and retries until it passes.', // DRAFT
      link: 'https://github.com/abhijeetmishra2104/sideKickAI',
    },
    {
      title: 'AsyncForge',
      line: 'Fault-tolerant, horizontally scalable async AI task processing on PostgreSQL and RabbitMQ.', // DRAFT
      link: 'https://asyncforge.onrender.com',
    },
    {
      title: 'SonicScribe',
      line: 'A full-stack medical audio analysis platform that has processed more than 1,000 recordings.', // DRAFT
      link: 'https://sonicscribe-web-git-main-abhijeetmishra2104s-projects.vercel.app/',
    },
  ],

  about: {
    title: 'About',
    body: [
      "I'm studying Electronics and Communication Engineering at IIIT Bhagalpur and working as a full-stack developer at Lean Protocol, where I help run a four-app healthcare platform as one of two engineers.", // DRAFT
      'I like problems where correctness matters more than cleverness: money that has to reconcile, vitals that must not lie, systems that should still be up at 3 a.m.', // DRAFT
    ],
  },

  contact: {
    title: 'Say hello',
    email: 'abhijeetmishra2104@gmail.com',
    links: [
      { label: 'GitHub', href: 'https://github.com/abhijeetmishra2104' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/abhijeet-mishra-abhi2104/' },
      { label: 'X', href: 'https://x.com/AbhijeetMi53781' },
      { label: 'Résumé', href: 'https://drive.google.com/file/d/1-RpBoxXxWQMO_JelOvgR_6RWNT5a4eq4/view?usp=sharing' },
    ],
  },
} as const;

export type Content = typeof content;
