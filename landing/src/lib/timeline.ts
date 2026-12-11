// The master timeline. Every value is a position on the single smoothed
// scroll progress (0 = top of the sequence, 1 = end of the sequence).
// Tune the story's pacing here; nothing else hardcodes these numbers.

type R = readonly [number, number];

export const T = {
  // Beat 1 — intro page
  introHold: [0, 0.05] as R,
  // Beat 2 — push into the device; the world swaps at the end
  push: [0.05, 0.15] as R,
  swapIntro: 0.15,
  navInvert: 0.135,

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
  blurOut: [0.7, 0.755] as R,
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

/** Scroll length of the story, in viewport heights (the career journey comes on top). */
export const STORY_SCREENS = 16;

/**
 * The career journey: the story holds at CAREER_AT (headline passed, tunnel
 * not yet open) while the camera cruises past one stop per role. It has its
 * own progress, 0..1, over CAREER_SCREENS of scroll.
 */
export const CAREER_AT = 0.352;
export const CAREER_SCREENS = 6;

/** Scroll length of the whole sequence, in viewport heights. */
export const SEQUENCE_SCREENS = STORY_SCREENS + CAREER_SCREENS;

const CAREER_START = (CAREER_AT * STORY_SCREENS) / SEQUENCE_SCREENS;
const CAREER_END = CAREER_START + CAREER_SCREENS / SEQUENCE_SCREENS;

/** Story progress and career progress at scroll progress s (0..1 over the sequence). */
export function storyAt(s: number): { p: number; career: number } {
  if (s <= CAREER_START) return { p: (s * SEQUENCE_SCREENS) / STORY_SCREENS, career: 0 };
  if (s < CAREER_END) return { p: CAREER_AT, career: (s - CAREER_START) / (CAREER_END - CAREER_START) };
  return { p: CAREER_AT + ((s - CAREER_END) * SEQUENCE_SCREENS) / STORY_SCREENS, career: 1 };
}

/** Scroll progress for story progress p (the start of the journey for CAREER_AT itself). */
export function scrollOf(p: number) {
  if (p <= CAREER_AT) return (p * STORY_SCREENS) / SEQUENCE_SCREENS;
  return CAREER_END + ((p - CAREER_AT) * STORY_SCREENS) / SEQUENCE_SCREENS;
}

/** Scroll progress for career progress c. */
export function scrollOfCareer(c: number) {
  return CAREER_START + c * (CAREER_END - CAREER_START);
}
