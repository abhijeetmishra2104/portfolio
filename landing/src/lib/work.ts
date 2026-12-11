import { content } from '../content';
import { clamp, lerp } from './math';

// Layout of the work section: project cards on a helix around a vertical spine.
// Shared by the 3D world and the HTML panel so both agree on what is in front.

export const WORK_COUNT = content.projects.length;
/** Vertical distance between consecutive cards. */
export const CARD_STEP = 2.7;
/** Angle between consecutive cards around the spine (radians). */
export const CARD_ANGLE = 1.02;
/** Distance of a card's centre from the spine's axis. */
export const CARD_RADIUS = 2.75;
/** Scroll length of the track, in viewport heights. */
export const TRACK_SCREENS = WORK_COUNT * 0.75 + 0.9;

const S0 = -1.0; // the camera starts above the first card, looking down the spine
const S1 = WORK_COUNT - 1 + 0.55;

/**
 * Card position for track progress w (0..1): 0 = first card in front. The
 * camera holds on each card for a while and moves between them in between.
 */
export const cardAt = (w: number) => {
  const s = lerp(S0, S1, clamp(w));
  if (s <= 0) return s;
  const i = Math.floor(s);
  const f = s - i;
  const t = clamp((f - 0.3) / 0.4);
  return i + t * t * (3 - 2 * t);
};
/** Track progress at which card i is in front. */
export const progressOfCard = (i: number) => (i - S0) / (S1 - S0);
/** The card in front at track progress w. */
export const activeCard = (w: number) => Math.round(clamp(cardAt(w), 0, WORK_COUNT - 1));

/** Where the spine's axis is at height y: a slow S-curve. */
export function spineOffset(y: number, out: { x: number; z: number }) {
  out.x = Math.sin(y * 0.21) * 0.32;
  out.z = Math.cos(y * 0.16) * 0.22;
  return out;
}
