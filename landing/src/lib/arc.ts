/** The arc the skills' worlds sit on: a quadratic curve on a 1280 by 178 sheet. */
export const ARC = { w: 1280, h: 178, p0: [10, 96], p1: [640, -8], p2: [1270, 96] } as const;

/** A point of the arc at t (0..1): k is 0 for x, 1 for y, in the sheet's units. */
export const onArc = (t: number, k: 0 | 1) => (1 - t) ** 2 * ARC.p0[k] + 2 * (1 - t) * t * ARC.p1[k] + t * t * ARC.p2[k];
