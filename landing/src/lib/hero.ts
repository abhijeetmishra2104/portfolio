import { clamp, easeOut, seg, smooth } from './math';
import { T } from './timeline';

// The opening screen: a planet's horizon with the sun coming up behind it.
// The 3D layer draws the scene and the HTML overlay sets the words on top;
// this is the little they share.

/** How long the sunrise takes, in seconds. */
export const RISE_SECONDS = 4.2;
/** It waits this long after the loader starts to lift, so the first light is seen, not covered. */
const RISE_DELAY = 0.3;

export const heroView = {
  /** Seconds since the loader lifted; negative while it is still up. */
  since: -1,
  /** 0 before sunrise, 1 once the sun is up. Runs by itself when the page opens. */
  rise: 0,
};

/** The loader has lifted: the sun starts to come up. */
export function openHero() {
  if (heroView.since < 0) heroView.since = 0;
}

/** Advance the sunrise by one frame. */
export function tickHero(dt: number) {
  if (heroView.since < 0) return;
  heroView.since += dt;
  heroView.rise = easeOut(clamp((heroView.since - RISE_DELAY) / RISE_SECONDS));
}

/** 0 on the opening screen, 1 once the camera has reached the astronaut. */
export const approachAt = (p: number) => smooth(seg(p, T.approach[0], T.approach[1]));

if (import.meta.env.DEV) (window as unknown as { __hero: typeof heroView }).__hero = heroView;
