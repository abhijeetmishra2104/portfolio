import { content } from '../content';

// The career journey: one stop per role, at evenly spaced points of the
// career progress (director.career). The 3D layer writes where the active
// stop is on screen; the HTML overlay reads it to draw its leader line.

export const STOPS = content.experience.stops;
export const STOP_COUNT = STOPS.length;

const FIRST = 0.12;
const STEP = (1 - 2 * FIRST) / (STOP_COUNT - 1);

/** Career progress at which stop i is closest to centre stage. */
export const stopAt = (i: number) => FIRST + i * STEP;

/** The stop whose panel is up at career progress c, or -1 before, between none, and after. */
export function activeStop(c: number) {
  if (c <= 0.02 || c >= 0.985) return -1;
  const i = Math.round((c - FIRST) / STEP);
  return Math.max(0, Math.min(STOP_COUNT - 1, i));
}

type Listener = () => void;

export const careerView = {
  /** True while the journey is on screen. */
  on: false,
  /** Active stop, -1 for none. */
  active: -1,
  /** Screen position (CSS px) of the active stop's body, and its radius on screen. */
  x: 0,
  y: 0,
  r: 0,
  /** Which side of the view the active body is on: 1 right, -1 left. */
  side: 1,
  /** Portrait layout: bodies above, panel below. */
  portrait: false,
  listeners: new Set<Listener>(),
};

export function onCareer(fn: Listener) {
  careerView.listeners.add(fn);
  return () => {
    careerView.listeners.delete(fn);
  };
}
