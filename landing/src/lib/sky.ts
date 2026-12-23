import { gsap } from 'gsap';

// The moving sky behind a run of space sections: stars drawn on a canvas at
// three depths, a nebula that glides to a new place for each section, and now
// and then a shooting star. The sky's box stays in the window (it is sticky),
// and everything is placed in the window's own coordinates, so the stars keep
// one steady drift whether the box is stuck or scrolling in with the run.

interface Star {
  /** Place, as shares of the sky's width and height. */
  u: number;
  v: number;
  r: number;
  a: number;
  /** How much of the page's scroll it follows: far stars least. */
  k: number;
  /** Twinkle rate (0 for a steady star) and phase. */
  rate: number;
  phase: number;
}

/** A small seeded generator, so the stars keep their places from one visit to the next. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MOST = 900;
/** Stars for each million pixels of sky. */
const DENSITY = 286;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

function makeStars() {
  const rand = seeded(2104);
  const stars: Star[] = [];
  for (let i = 0; i < MOST; i++) {
    const depth = rand();
    // Far, middle, near: many faint small ones, a few bright near ones.
    const [k, r0, r1, a0, a1] = depth < 0.56 ? [0.05, 0.45, 0.7, 0.3, 0.6] : depth < 0.87 ? [0.12, 0.6, 0.9, 0.45, 0.8] : [0.24, 0.9, 1.4, 0.7, 1];
    stars.push({
      u: rand(),
      v: rand(),
      r: mix(r0, r1, rand()),
      a: mix(a0, a1, rand()),
      k,
      rate: rand() < 0.3 ? mix(0.6, 2.2, rand()) : 0,
      phase: rand() * 6.283,
    });
  }
  return stars;
}

/** Starts the sky of one run. Returns the way to stop it and put the still sky back. */
export function startSky(run: HTMLElement) {
  const sky = run.querySelector<HTMLElement>('.space__sky');
  const canvas = sky?.querySelector('canvas');
  const ctx = canvas?.getContext('2d');
  if (!sky || !canvas || !ctx) return () => {};

  const stars = makeStars();
  const blobs = Array.from(sky.querySelectorAll<HTMLElement>('.neb'));
  // Where each section wants the nebula: "x,y x,y x,y" in hundredths of the window.
  const stops = Array.from(run.querySelectorAll<HTMLElement>('.sec'))
    .map((el) => ({ el, at: (el.dataset.neb ?? '').split(' ').map((pair) => pair.split(',').map(Number)) }))
    .filter((s) => s.at.length >= blobs.length && s.at.every((p) => p.length === 2 && p.every(Number.isFinite)));
  const places = blobs.map(() => ({ x: NaN, y: NaN }));

  let w = 0;
  let h = 0;
  let count = 0;
  let live = false;
  let drawn = false;
  let scroll = window.scrollY;
  let last = 0;
  let comet: { x: number; y: number; dx: number; dy: number; len: number; from: number; life: number } | null = null;
  let nextComet = 0;

  const size = () => {
    w = sky.clientWidth;
    h = sky.clientHeight;
    // Stars are soft dots: one and a half device pixels to a CSS pixel is plenty.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    count = Math.min(MOST, Math.round(((w * h) / 1e6) * DENSITY));
  };

  /** Which section the window's middle is in, as a number that runs smoothly from one to the next. */
  const stopAt = () => {
    const middle = window.innerHeight / 2;
    let before = -1;
    let c0 = 0;
    for (let i = 0; i < stops.length; i++) {
      const r = stops[i].el.getBoundingClientRect();
      const c = r.top + r.height / 2;
      if (c > middle) return before < 0 ? 0 : before + ease((middle - c0) / (c - c0));
      before = i;
      c0 = c;
    }
    return Math.max(0, stops.length - 1);
  };

  const frame = (time: number) => {
    if (!live) return;
    const dt = Math.min(0.1, last ? time - last : 0.016);
    last = time;
    // The box's own offset in the window: zero while it is stuck.
    const top = sky.getBoundingClientRect().top;
    scroll += (window.scrollY - scroll) * Math.min(1, dt * 10);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < count; i++) {
      const s = stars[i];
      let y = (s.v * h - scroll * s.k - top) % h;
      if (y < 0) y += h;
      ctx.globalAlpha = s.rate ? s.a * (0.6 + 0.4 * Math.sin(time * s.rate + s.phase)) : s.a;
      if (s.r < 0.8) ctx.fillRect(s.u * w, y, s.r * 2, s.r * 2);
      else {
        ctx.beginPath();
        ctx.arc(s.u * w, y, s.r, 0, 6.283);
        ctx.fill();
      }
    }

    // A shooting star, every so often.
    if (!comet && time > nextComet) {
      if (nextComet) {
        const angle = (Math.random() < 0.5 ? 1 : -1) * mix(0.35, 0.6, Math.random());
        const way = Math.random() < 0.5 ? 1 : -1;
        comet = {
          x: mix(0.15, 0.85, Math.random()) * w,
          y: mix(0.06, 0.5, Math.random()) * h,
          dx: Math.cos(angle) * way,
          dy: Math.abs(Math.sin(angle)),
          len: mix(90, 170, Math.random()),
          from: time,
          life: mix(0.7, 1.1, Math.random()),
        };
      }
      nextComet = time + mix(7, 16, Math.random());
    }
    if (comet) {
      const p = (time - comet.from) / comet.life;
      if (p >= 1) comet = null;
      else {
        const go = p * comet.life * 520;
        const hx = comet.x + comet.dx * go;
        const hy = comet.y + comet.dy * go;
        const g = ctx.createLinearGradient(hx - comet.dx * comet.len, hy - comet.dy * comet.len, hx, hy);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(1, `rgba(255,255,255,${(0.8 * Math.sin(Math.PI * p)).toFixed(3)})`);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hx - comet.dx * comet.len, hy - comet.dy * comet.len);
        ctx.lineTo(hx, hy);
        ctx.stroke();
      }
    }

    // The nebula glides to where the section in view wants it, and never quite holds still.
    if (stops.length) {
      const at = stopAt();
      const i = Math.floor(at);
      const j = Math.min(stops.length - 1, i + 1);
      for (let b = 0; b < blobs.length; b++) {
        const x = (mix(stops[i].at[b][0], stops[j].at[b][0], at - i) / 100) * w + Math.sin(time * 0.11 + b * 2.1) * w * 0.012;
        const y = (mix(stops[i].at[b][1], stops[j].at[b][1], at - i) / 100) * h + Math.cos(time * 0.09 + b * 1.7) * h * 0.016;
        const p = places[b];
        if (Number.isNaN(p.x)) {
          p.x = x;
          p.y = y;
        } else {
          const follow = Math.min(1, dt * 2.6);
          p.x += (x - p.x) * follow;
          p.y += (y - p.y) * follow;
        }
        blobs[b].style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.y - top).toFixed(1)}px, 0)`;
      }
    }

    if (!drawn) {
      drawn = true;
      sky.dataset.drawn = 'on';
    }
  };

  const resize = new ResizeObserver(size);
  resize.observe(sky);
  size();
  // Only while the run is on screen, or about to be.
  const watch = new IntersectionObserver(
    ([entry]) => {
      live = entry.isIntersecting;
      run.dataset.live = live ? 'on' : 'off';
      if (live) {
        // Start from where things are now, not from where they were when the run was last on screen.
        scroll = window.scrollY;
        last = 0;
        for (const place of places) place.x = NaN;
      }
    },
    { rootMargin: '15% 0px' },
  );
  watch.observe(run);
  gsap.ticker.add(frame);

  return () => {
    gsap.ticker.remove(frame);
    resize.disconnect();
    watch.disconnect();
    delete sky.dataset.drawn;
    delete run.dataset.live;
    ctx.clearRect(0, 0, w, h);
    for (const blob of blobs) blob.style.transform = '';
  };
}
