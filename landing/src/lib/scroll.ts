import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { director } from './director';

gsap.registerPlugin(ScrollTrigger);

export let lenis: Lenis | null = null;

/**
 * Lenis smooths the scroll position; ScrollTrigger turns the sequence
 * container's scroll into a raw 0..1 value; the director then damps that
 * value once more every frame. The two stages together give the weight.
 */
export function initScroll(sequence: HTMLElement, opts: { smooth: boolean }) {
  if (opts.smooth) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
  }

  const st = ScrollTrigger.create({
    trigger: sequence,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      director.target = self.progress;
    },
    onRefresh: (self) => {
      director.target = self.progress;
    },
  });
  director.target = st.progress;
  director.snap = true;

  if (import.meta.env.DEV) {
    // Debug: __go(0.42) jumps straight to a point in the sequence.
    (window as unknown as { __go: (p: number) => void }).__go = (p: number) => {
      const y = st.start + p * (st.end - st.start);
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      ScrollTrigger.update();
      director.target = p;
      director.snap = true;
    };
  }

  return () => {
    st.kill();
    lenis?.destroy();
    lenis = null;
  };
}

export function scrollToElement(el: HTMLElement | string) {
  if (el === '#top') {
    if (lenis) lenis.scrollTo(0, { duration: 2.2 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const target = typeof el === 'string' ? (document.querySelector(el) as HTMLElement | null) : el;
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.6 });
  else target.scrollIntoView({ behavior: 'smooth' });
}

export function stopScroll(stop: boolean) {
  if (!lenis) {
    document.documentElement.style.overflow = stop ? 'hidden' : '';
    return;
  }
  if (stop) lenis.stop();
  else lenis.start();
}
