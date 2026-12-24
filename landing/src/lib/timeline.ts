// The master timeline. Every value is a position on the single smoothed
// scroll progress (0 = top of the sequence, 1 = end of the sequence).
// Tune the story's pacing here; nothing else hardcodes these numbers.

type R = readonly [number, number];

export const T = {
  // Beat 1 — the opening: a planet's horizon at sunrise, the astronaut standing on it
  heroText: [0.006, 0.05] as R, // the opening words leave as the camera sets off
  // Beat 2 — the approach: the lens widens and the astronaut flies up to the camera
  approach: [0.012, 0.15] as R,
  arrive: 0.15,

  // Beat 3 — headline fly-through
  planetSink: [0.12, 0.21] as R,
  headlineIn: [0.175, 0.225] as R,
  turn: [0.22, 0.265] as R,
  fall: [0.235, 0.345] as R,
  spread: [0.265, 0.36] as R,
  flyThrough: [0.29, 0.4] as R,

  // Beat 4 — tunnel
  tunnelIn: [0.355, 0.43] as R,
  tunnel: [0.38, 0.7] as R,
  palette: [0.475, 0.585] as const, // centres of the two palette changes
  translucent: [0.47, 0.56] as R,
  ghosts: [0.5, 0.6] as R,
  lens: [0.5, 0.675] as R,
  bloom: [0.6, 0.695] as R,
  white: [0.665, 0.7] as R,
  swapRoom: 0.7,

  // Beat 5 — out of the screen
  whiteOut: [0.7, 0.735] as R,
  blurOut: [0.7, 0.744] as R, // in focus early enough to read what is open on the desktop
  roomFloat: [0.7, 0.8] as R,
  swapStage: 0.765,
  pullBack: [0.765, 0.805] as R,
  burst: [0.8, 0.84] as R,

  // Beat 6 — landing and call to action
  monitorExit: [0.83, 0.87] as R,
  land: [0.852, 0.9] as R,
  wave: 0.91,
  ctaLine: [0.875, 0.895] as R,
  ctaLetters: [0.885, 0.935] as R,
  stickers: [0.9, 0.965] as R,
  pill: [0.935, 0.955] as R,
} as const;

/** Scroll per unit of story progress, in viewport heights: the story's base pace. */
export const STORY_SCREENS = 16;

/**
 * The career journey: the story holds at CAREER_AT (headline passed, tunnel
 * not yet open) while the camera cruises past one stop per role. It has its
 * own progress, 0..1, over CAREER_SCREENS of scroll.
 */
export const CAREER_AT = 0.352;
export const CAREER_SCREENS = 6;

/**
 * How much scroll each stretch of the story takes. Most of it runs at the base
 * pace; the opening is quicker, so the first scroll gets the page moving.
 * `career` marks the stretch where the story holds for the career journey.
 */
const STRETCHES: { to: number; screens: number; career?: boolean }[] = [
  { to: 0.05, screens: 0.35 }, // the opening words leave
  { to: 0.15, screens: 1.2 }, // the approach to the astronaut
  { to: CAREER_AT, screens: (CAREER_AT - 0.15) * STORY_SCREENS },
  { to: CAREER_AT, screens: CAREER_SCREENS, career: true },
  { to: 1, screens: (1 - CAREER_AT) * STORY_SCREENS },
];

/** Scroll length of the whole sequence, in viewport heights. */
export const SEQUENCE_SCREENS = STRETCHES.reduce((a, r) => a + r.screens, 0);

/** Each stretch as [from p, to p, from s, to s] over scroll progress s (0..1). */
const MAP = (() => {
  let p = 0;
  let s = 0;
  return STRETCHES.map((r) => {
    const row = { p0: p, p1: r.to, s0: s, s1: s + r.screens / SEQUENCE_SCREENS, career: !!r.career };
    p = r.to;
    s = row.s1;
    return row;
  });
})();
const JOURNEY = MAP.find((r) => r.career)!;

/** Story progress and career progress at scroll progress s (0..1 over the sequence). */
export function storyAt(s: number): { p: number; career: number } {
  const career = Math.min(1, Math.max(0, (s - JOURNEY.s0) / (JOURNEY.s1 - JOURNEY.s0)));
  for (const r of MAP) {
    if (s > r.s1 && r !== MAP[MAP.length - 1]) continue;
    if (r.career) return { p: CAREER_AT, career };
    const f = Math.min(1, Math.max(0, (s - r.s0) / (r.s1 - r.s0)));
    return { p: r.p0 + (r.p1 - r.p0) * f, career };
  }
  return { p: 1, career: 1 };
}

/** Scroll progress for story progress p (the start of the journey for CAREER_AT itself). */
export function scrollOf(p: number) {
  for (const r of MAP) {
    if (r.career || p > r.p1) continue;
    return r.s0 + (r.s1 - r.s0) * ((p - r.p0) / (r.p1 - r.p0 || 1));
  }
  return 1;
}

/** Scroll progress for career progress c. */
export function scrollOfCareer(c: number) {
  return JOURNEY.s0 + c * (JOURNEY.s1 - JOURNEY.s0);
}
