export type Tier = 'high' | 'low';

/** Guess a quality tier once at start-up. `?tier=low|high` forces one. */
export function detectTier(): Tier {
  const forced = new URLSearchParams(location.search).get('tier');
  if (forced === 'low' || forced === 'high') return forced;

  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 760;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowMemory = nav.deviceMemory !== undefined && nav.deviceMemory <= 4;
  const fewCores = (navigator.hardwareConcurrency || 8) <= 4;

  let weakGpu = false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return 'low';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    weakGpu = /swiftshader|llvmpipe|mali-[gt]?[0-7]\d|adreno \(tm\) [3-5]\d\d|powervr|intel\(r\) (hd|uhd) graphics [0-6]/i.test(name);
  } catch {
    return 'low';
  }

  if (weakGpu || (coarse && small) || (lowMemory && fewCores)) return 'low';
  return 'high';
}

export const QUALITY = {
  high: { dpr: 1.5, particles: 4200, beamsPerRing: 10, ringStep: 2.2, ghosts: 3, bloom: true, msaa: 4, sparkles: 260, shards: 140 },
  low: { dpr: 1.25, particles: 1100, beamsPerRing: 8, ringStep: 3.2, ghosts: 1, bloom: false, msaa: 0, sparkles: 90, shards: 60 },
} as const;

export type Quality = (typeof QUALITY)[Tier];
