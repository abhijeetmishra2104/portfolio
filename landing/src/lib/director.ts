import { T } from './timeline';

// Shared, mutable per-frame state. Deliberately not React state: it changes
// every frame and nothing should re-render because of it.

export type WorldId = 'intro' | 'space' | 'room' | 'stage' | 'spine';

type Listener = (p: number) => void;

export const director = {
  /** Raw scroll progress of the sequence, 0..1 (from ScrollTrigger). */
  target: 0,
  /** Smoothed scroll progress. */
  s: 0,
  /** Story progress derived from s: the one value that drives the beats (see timeline.ts). */
  p: 0,
  /** Progress through the career journey, 0..1; the story holds while it runs. */
  career: 0,
  /** Signed rate of change of p, per second. */
  velocity: 0,
  /** Seconds since start. */
  time: 0,
  dt: 0,
  /** Which world fills the screen this frame. */
  main: 'intro' as WorldId,
  /** Worlds that must update this frame (main + any shown on a screen). */
  active: new Set<WorldId>(['intro', 'space']),
  /** Snap p to target on the next frame (after resize or load). */
  snap: true,
  listeners: new Set<Listener>(),
  /** Counts down while the loader is up: worlds show every variant so all shaders compile. */
  warming: 0,
  /** How strongly the smoothed value lags behind scroll. Lower = heavier. */
  lambda: 3.6,
  /**
   * The work section after the sequence. `on` once its curtain covers the
   * view; `target` (raw) and `p` (smoothed) run 0..1 along its track.
   */
  work: { on: false, target: 0, p: 0 },
  workListeners: new Set<Listener>(),
};

export function onWork(fn: Listener) {
  director.workListeners.add(fn);
  return () => {
    director.workListeners.delete(fn);
  };
}

if (import.meta.env.DEV) (window as unknown as { __director: typeof director }).__director = director;

export function onProgress(fn: Listener) {
  director.listeners.add(fn);
  return () => {
    director.listeners.delete(fn);
  };
}

/** Which world is main, and which worlds are needed, at progress p. */
export function worldsAt(p: number, monitorVisible: boolean, inWork = false): { main: WorldId; active: WorldId[] } {
  if (FORCED) return { main: FORCED, active: [FORCED] };
  if (inWork) return { main: 'spine', active: ['spine'] };
  if (p < T.swapIntro) return { main: 'intro', active: ['intro', 'space'] };
  if (p < T.swapRoom) return { main: 'space', active: ['space'] };
  if (p < T.swapStage) return { main: 'room', active: ['room'] };
  return { main: 'stage', active: monitorVisible ? ['stage', 'room'] : ['stage'] };
}

/** Debug: `?world=space` pins one world full-screen. */
const FORCED = import.meta.env.DEV ? ((new URLSearchParams(location.search).get('world') as WorldId | null) ?? null) : null;
