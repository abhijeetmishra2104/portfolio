import { easeInOut, lerp, seg, smooth, span } from '../../lib/math';
import { CAREER_AT, CAREER_SCREENS, STORY_SCREENS, T } from '../../lib/timeline';

// The space camera travels along -Z. Its position is the integral of a speed
// profile, so the drift, the fly-through and the tunnel rush join without kinks.

const START_Z = 5.0;
const N = 4000;

function speed(p: number) {
  if (p < T.swapIntro) return 0;
  const a = smooth(seg(p, 0.28, 0.36));
  const b = smooth(seg(p, 0.36, 0.44));
  const c = seg(p, 0.44, T.swapRoom);
  return lerp(lerp(lerp(6, 170, a), 560, b), 720, c * c);
}

const table = new Float32Array(N + 1);
{
  let z = START_Z;
  for (let i = 0; i <= N; i++) {
    const p = i / N;
    table[i] = z;
    z -= speed(p) / N;
  }
}

/** Camera z at progress p. Before the swap it eases in from a little further back. */
export function cameraZ(p: number) {
  if (p < T.swapIntro) return lerp(5.6, START_Z, easeInOut(span(p, T.push)));
  const f = Math.min(p, 1) * N;
  const i = Math.floor(f);
  return lerp(table[i], table[Math.min(i + 1, N)], f - i);
}

/**
 * How far the camera travels during the career journey. The story (and with
 * it cameraZ) holds still meanwhile, so the space world moves its camera on
 * by this much, at the speed it had when the story paused.
 */
export const CAREER_TRAVEL = (speed(CAREER_AT) / STORY_SCREENS) * CAREER_SCREENS;
export const careerTravel = (c: number) => CAREER_TRAVEL * c;

const FALL_END = T.fall[1];
const FALL_DEPTH = 30;
const TUNNEL_DISTANCE = 13;
const dAtFallEnd = cameraZ(FALL_END) + FALL_DEPTH;

/** Where the avatar is along z. */
export function avatarZ(p: number) {
  if (p <= FALL_END) {
    const f = span(p, T.fall);
    return -FALL_DEPTH * f * f * f;
  }
  const d = lerp(dAtFallEnd, TUNNEL_DISTANCE, smooth(seg(p, FALL_END, 0.44)));
  return cameraZ(p) - d;
}
