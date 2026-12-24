import { lerp, seg, smooth, span } from '../../lib/math';
import { CAREER_AT, CAREER_SCREENS, STORY_SCREENS, T } from '../../lib/timeline';

// The space camera travels along -Z. Its position is the integral of a speed
// profile, so the drift, the fly-through and the tunnel rush join without kinks.

const START_Z = 5.0;
const N = 4000;

function speed(p: number) {
  if (p < T.arrive) return 0;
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

/**
 * Camera z at progress p. Until the camera arrives at the astronaut this is
 * where it is heading: the opening has its own camera (see space/Hero.ts).
 */
export function cameraZ(p: number) {
  if (p < T.arrive) return START_Z;
  const f = Math.min(p, 1) * N;
  const i = Math.floor(f);
  return lerp(table[i], table[Math.min(i + 1, N)], f - i);
}

/**
 * The career journey is a dive: the story (and with it cameraZ) holds still
 * while the space world carries its camera on. It leaves at the speed the
 * story had when it paused, surges to about three times that, and eases back
 * at the last stop so the tunnel can launch from the same pace.
 */
const ENTRY_PACE = speed(CAREER_AT) / STORY_SCREENS; // world units per screen of scroll
const PEAK_PACE = 34;

/** 0 at the story's pace, 1 at full dive speed. */
export const careerPace = (c: number) => smooth(seg(c, 0, 0.18)) * (1 - smooth(seg(c, 0.78, 1)));

const CN = 1000;
const careerTable = new Float32Array(CN + 1);
{
  let d = 0;
  for (let i = 0; i <= CN; i++) {
    careerTable[i] = d;
    d += (lerp(ENTRY_PACE, PEAK_PACE, careerPace(i / CN)) * CAREER_SCREENS) / CN;
  }
}

/** How far the camera has travelled at career progress c. */
export function careerTravel(c: number) {
  const f = Math.min(Math.max(c, 0), 1) * CN;
  const i = Math.floor(f);
  return lerp(careerTable[i], careerTable[Math.min(i + 1, CN)], f - i);
}
export const CAREER_TRAVEL = careerTravel(1);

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
