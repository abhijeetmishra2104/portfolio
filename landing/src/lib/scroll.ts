import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { director } from './director';
import { scrollOf, scrollOfCareer } from './timeline';

gsap.registerPlugin(ScrollTrigger);

export let lenis: Lenis | null = null;
let sequenceTrigger: ScrollTrigger | null = null;

/** True from a viewport change until ScrollTrigger has re-measured and the page is put back. */
export const scrollState = { refreshing: false };

/**
 * Sections below the sequence can keep their own place across a resize: an
 * anchor returns the scroll position to restore, or null to leave it alone.
 */
export const scrollAnchors = new Set<() => number | null>();

/**
 * Lenis smooths the scroll position; ScrollTrigger turns the sequence
 * container's scroll into a raw 0..1 value; the director then damps that
 * value once more every frame. The two stages together give the weight.
 */
export function initScroll(sequence: HTMLElement, opts: { smooth: boolean }) {
  const raf = (time: number) => lenis?.raf(time * 1000);
  if (opts.smooth) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
  }

  // A resize changes the sequence's pixel length but not the scroll offset,
  // which would jump the story to another beat. Remember where we were (as a
  // progress, or as pixels past the end) and put the page back there.
  let lastProgress = 0;
  let pastEnd = 0;
  const st = ScrollTrigger.create({
    trigger: sequence,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      if (scrollState.refreshing) return;
      director.target = self.progress;
      lastProgress = self.progress;
      pastEnd = Math.max(0, window.scrollY - self.end);
    },
  });
  // Below the story the page is ordinary sections, whose heights change with the
  // window's width, and neither trigger updates down there. Remember the section
  // at the top of the window and how far through it the reader is, so that a
  // resize puts the page back on the same content.
  let reading: { el: HTMLElement; through: number } | null = null;
  let rest: HTMLElement | null = null;
  const noteReading = () => {
    if (scrollState.refreshing) return;
    rest ??= document.querySelector<HTMLElement>('.sections__rest');
    reading = null;
    if (!rest || rest.getBoundingClientRect().top > 0) return;
    for (const el of rest.querySelectorAll<HTMLElement>('section')) {
      const r = el.getBoundingClientRect();
      if (r.top > 0) break;
      if (r.height) reading = { el, through: -r.top / r.height };
    }
  };
  window.addEventListener('scroll', noteReading, { passive: true });

  // Freeze the remembered position from the moment the viewport changes: the
  // browser and Lenis may clamp the scroll before ScrollTrigger refreshes.
  let fallback = 0;
  const onResize = () => {
    scrollState.refreshing = true;
    clearTimeout(fallback);
    // A height-only change on touch devices may not trigger a refresh at all.
    fallback = window.setTimeout(() => (scrollState.refreshing = false), 900);
  };
  window.addEventListener('resize', onResize);
  const onRefreshInit = () => {
    scrollState.refreshing = true;
  };
  const onRefresh = () => {
    let y = lastProgress < 1 ? st.start + lastProgress * (st.end - st.start) : st.end + pastEnd;
    if (reading?.el.isConnected) {
      const r = reading.el.getBoundingClientRect();
      y = r.top + window.scrollY + reading.through * r.height;
    } else if (lastProgress >= 1)
      for (const anchor of scrollAnchors) {
        const v = anchor();
        if (v !== null) y = v;
      }
    if (lenis) {
      // Lenis measures the page on its own schedule: with the old length it would
      // clamp a position that only exists now that the page has grown.
      lenis.resize();
      lenis.scrollTo(y, { immediate: true, force: true });
    } else window.scrollTo(0, y);
    clearTimeout(fallback);
    scrollState.refreshing = false;
    director.target = lastProgress;
    ScrollTrigger.update();
  };
  ScrollTrigger.addEventListener('refreshInit', onRefreshInit);
  ScrollTrigger.addEventListener('refresh', onRefresh);
  sequenceTrigger = st;
  director.target = lastProgress = st.progress;
  director.snap = true;

  if (import.meta.env.DEV) {
    // Debug: __go(0.42) jumps straight to a point in the story; __career(0.5) into the career journey.
    const jump = (s: number) => {
      const y = st.start + s * (st.end - st.start);
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      ScrollTrigger.update();
      director.target = s;
      director.snap = true;
    };
    const w = window as unknown as { __go: (p: number) => void; __career: (c: number) => void };
    w.__go = (p) => jump(scrollOf(p));
    w.__career = (c) => jump(scrollOfCareer(c));
  }

  return () => {
    window.removeEventListener('resize', onResize);
    clearTimeout(fallback);
    window.removeEventListener('scroll', noteReading);
    ScrollTrigger.removeEventListener('refreshInit', onRefreshInit);
    ScrollTrigger.removeEventListener('refresh', onRefresh);
    gsap.ticker.remove(raf);
    st.kill();
    sequenceTrigger = null;
    lenis?.destroy();
    lenis = null;
  };
}

/**
 * Room to leave above a target for the nav. A space section carries its own
 * top padding, which already does most of that job (the stylesheet's
 * scroll-margin-top for `.sec` says the same thing for plain anchor jumps).
 */
function clearance(target: HTMLElement, room = 88) {
  if (!target.classList.contains('sec')) return room;
  return Math.max(0, room - (parseFloat(getComputedStyle(target).paddingTop) || 0));
}

export function scrollToElement(el: HTMLElement | string) {
  if (el === '#top') {
    if (lenis) lenis.scrollTo(0, { duration: 2.2 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const target = typeof el === 'string' ? (document.querySelector(el) as HTMLElement | null) : el;
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.6, offset: -clearance(target) });
  else target.scrollIntoView({ behavior: 'smooth' });
}

/**
 * Jump straight to an element behind a brief dark veil, rather than scrolling
 * there: the story is some twenty screens long, and rushing the 3D through all
 * of it in a second would be a strobe.
 */
export function jumpToElement(el: string, clear = 0) {
  const target = document.querySelector<HTMLElement>(el);
  // `clear` leaves that much room above it, for the nav.
  if (target) jumpTo(() => target.getBoundingClientRect().top + window.scrollY - (clear ? clearance(target, clear) : 0));
}

/** The same jump, to a point of the career journey (career progress c). */
export function jumpToCareer(c: number) {
  const st = sequenceTrigger;
  if (st) jumpTo(() => st.start + scrollOfCareer(c) * (st.end - st.start));
}

/** Land at a pixel position, measured at the moment of landing, behind the veil. */
function jumpTo(where: () => number) {
  const land = () => {
    const y = Math.round(where());
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
    ScrollTrigger.update();
    director.snap = true;
  };
  const veil = document.getElementById('veil');
  if (!veil) return land();
  veil.dataset.on = 'on';
  window.setTimeout(() => {
    land();
    // Give the 3D a few frames to draw the new place before the veil lifts.
    window.setTimeout(() => (veil.dataset.on = 'off'), 200);
  }, 280);
}

/** Smooth-scroll to a pixel position. */
export function scrollToY(y: number, duration = 1.6) {
  if (lenis) lenis.scrollTo(y, { duration });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

/** Smooth-scroll to a point of the career journey (career progress c). */
export function scrollToCareer(c: number, duration = 1.4) {
  const st = sequenceTrigger;
  if (!st) return;
  scrollToY(st.start + scrollOfCareer(c) * (st.end - st.start), duration);
}

export function stopScroll(stop: boolean) {
  if (!lenis) {
    document.documentElement.style.overflow = stop ? 'hidden' : '';
    return;
  }
  if (stop) lenis.stop();
  else lenis.start();
}
