import { featuredProjects } from '../content';
import { clamp, lerp } from './math';

// Layout of the work section: project cards on a helix around a vertical spine.
// Shared by the 3D world and the HTML panel so both agree on what is in front.

export const WORK_COUNT = featuredProjects.length;
/**
 * The spine is a fixed anatomical model (see spine/Spine.ts), so the cards
 * share a set length of it: a few spread out, many sit closer together.
 */
const HELIX_SPAN = 27;
/** Vertical distance between consecutive cards. */
export const CARD_STEP = clamp(HELIX_SPAN / Math.max(1, WORK_COUNT - 1), 1.9, 3.3);
/** Angle between consecutive cards around the spine (radians). */
export const CARD_ANGLE = 1.02;
/** Distance of a card's centre from the spine's axis. */
export const CARD_RADIUS = 4.2;
/** Scroll length of the track, in viewport heights: less per card as the list grows, so it stays about as long. */
export const TRACK_SCREENS = WORK_COUNT * clamp(7.5 / WORK_COUNT, 0.55, 0.75) + 1.5;

/** Where the track starts: below zero the camera is still on its way down from the skull. */
export const S0 = -1.8;
const S1 = WORK_COUNT - 1 + 0.55;

/** Continuous card position for track progress w (0..1): 0 = first card in front. */
export const cardAt = (w: number) => lerp(S0, S1, clamp(w));
/** Track progress at which card i is in front. */
export const progressOfCard = (i: number) => (i - S0) / (S1 - S0);
/** The card in front at track progress w. */
export const activeCard = (w: number) => Math.round(clamp(cardAt(w), 0, WORK_COUNT - 1));

/**
 * The spine's centreline in profile (front is +z), as knots of (y, z): the
 * neck curves forward, the chest back, the lower back forward again, and the
 * sacrum sweeps back before the tailbone curls under.
 */
const KNOTS: readonly (readonly [number, number])[] = [
  [10.5, 0.15],
  [7.5, 0.55],
  [4.0, 0.1],
  [-4.0, -0.85],
  [-12.0, -0.15],
  [-18.0, 0.6],
  [-22.5, 0.15],
  [-25.5, -0.8],
  [-28.3, -1.05],
  [-30.5, -0.45],
];
const slopes = KNOTS.map((_, i) => {
  const a = KNOTS[Math.max(0, i - 1)];
  const b = KNOTS[Math.min(KNOTS.length - 1, i + 1)];
  return (b[1] - a[1]) / (b[0] - a[0]);
});

/** z of the centreline at height y (cubic Hermite through the knots). */
export function spineZ(y: number) {
  const n = KNOTS.length;
  if (y >= KNOTS[0][0]) return KNOTS[0][1];
  if (y <= KNOTS[n - 1][0]) return KNOTS[n - 1][1];
  let i = 0;
  while (y < KNOTS[i + 1][0]) i++;
  const [y0, z0] = KNOTS[i];
  const [y1, z1] = KNOTS[i + 1];
  const h = y1 - y0;
  const t = (y - y0) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * z0 + (t3 - 2 * t2 + t) * h * slopes[i] + (-2 * t3 + 3 * t2) * z1 + (t3 - t2) * h * slopes[i + 1];
}

/** dz/dy of the centreline. */
export const spineSlope = (y: number) => (spineZ(y + 0.01) - spineZ(y - 0.01)) / 0.02;

/** Where the spine's axis is at height y. */
export function spineOffset(y: number, out: { x: number; z: number }) {
  out.x = 0;
  out.z = spineZ(y);
  return out;
}
