import { clamp } from './math';

const RAD = Math.PI / 180;

/**
 * Screens that one world shows inside another (the intro device, the stage
 * monitor) take the viewport's aspect, clamped to something device-like.
 * Pushing the camera until the screen covers the viewport therefore frames
 * exactly the part of the inner world that the full-screen swap will show.
 */
export const deviceAspect = (viewAspect: number) => clamp(viewAspect, 0.78, 1.9);
export const monitorAspect = (viewAspect: number) => clamp(viewAspect, 0.9, 1.9);

/** Fraction of a screen of aspect sA that a viewport of aspect vA sees when the screen covers it. */
const coverFraction = (sA: number, vA: number) => Math.min(1, sA / vA);

/**
 * Vertical fov for rendering a world into a screen so that, once the screen
 * covers the viewport, the visible part equals a direct render at `directFov`.
 */
export function screenFov(directFov: number, sA: number, vA: number) {
  return (2 * Math.atan(Math.tan((directFov * RAD) / 2) / coverFraction(sA, vA))) / RAD;
}

/** Camera distance at which a screen (w × h, world units) exactly covers the viewport. */
export function coverDistance(w: number, h: number, fov: number, vA: number) {
  const t = Math.tan((fov * RAD) / 2);
  return w / h < vA ? w / 2 / (t * vA) : h / 2 / t;
}

/** Visible height of a plane at distance d. */
export const visibleHeight = (d: number, fov: number) => 2 * d * Math.tan((fov * RAD) / 2);
