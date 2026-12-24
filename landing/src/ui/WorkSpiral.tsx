import { Accent } from './Accent';
import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { featuredProjects, projectLink } from '../content';
import { caseHref } from '../lib/caseLinks';
import { director, onWork } from '../lib/director';
import { plainKey, stepper } from '../lib/keys';
import { clamp } from '../lib/math';
import { scrollAnchors, scrollState, scrollToElement, scrollToY } from '../lib/scroll';
import { activeCard, cardAt, progressOfCard, TRACK_SCREENS, WORK_COUNT } from '../lib/work';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Some live demos sit on hosts that sleep when idle and take half a minute to
 * answer the first request. One request as the visitor reaches the work
 * starts them waking, so they are likelier to be up by the time of a click.
 */
function wakeHosts() {
  for (const q of featuredProjects) {
    if (q.wake && q.live) fetch(q.live, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
  }
}

/**
 * The work section over the spine world: a dark curtain that slides up over
 * the closing screen (the 3D world switches while it covers the view), then a
 * transparent track whose scroll walks the camera down the spine. A sticky
 * layer lists every project and details the one in front.
 */
export function WorkSpiral() {
  const root = useRef<HTMLElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const index = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const geometry = useRef({ start: 0, lead: 0, range: 1 });

  useEffect(() => {
    const el = root.current;
    const cur = curtain.current;
    if (!el || !cur) return;
    let last = { on: false, w: 0 };
    // The camera starts down the spine once the curtain is half way out of view.
    const measure = (self: ScrollTrigger) => {
      const lead = cur.offsetHeight * 0.55;
      geometry.current = { start: self.start, lead, range: Math.max(1, self.end - self.start - lead) };
    };
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onRefresh: measure,
      onUpdate: (self) => {
        if (scrollState.refreshing) return;
        const g = geometry.current;
        const y = self.scroll();
        director.work.on = y >= self.start;
        director.work.target = clamp((y - g.start - g.lead) / g.range);
        last = { on: director.work.on, w: director.work.target };
      },
      onLeaveBack: () => {
        director.work.on = false;
        director.work.target = 0;
        last = { on: false, w: 0 };
      },
    });
    measure(st);

    // Rest on a card: once the scroll has been still for a moment, carry on to
    // the next card the way the reader was going (or, after no more than a
    // nudge, back to the one in front), so a project is never left half turned away.
    let settle = 0;
    let touching = false;
    let own = false; // the scroll under way is this easing, not the reader's
    let lastY = window.scrollY;
    let dir = 0;
    const rest = () => {
      const g = geometry.current;
      const y = window.scrollY;
      const w = (y - g.start - g.lead) / g.range;
      own = false;
      if (touching || scrollState.refreshing || !director.work.on || w <= 0 || w >= 1) return;
      const s = cardAt(w);
      // Not on the way down from the skull, and not once the last card is behind.
      if (s < -0.5 || s > WORK_COUNT - 1 + 0.2) return;
      const near = Math.round(s);
      const pick = Math.abs(s - near) < 0.06 || dir === 0 ? near : dir > 0 ? Math.ceil(s) : Math.floor(s);
      const target = g.start + g.lead + progressOfCard(clamp(pick, 0, WORK_COUNT - 1)) * g.range;
      if (Math.abs(target - y) <= 4) return;
      own = true;
      scrollToY(target, 0.7);
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (!own && y !== lastY) dir = Math.sign(y - lastY);
      lastY = y;
      clearTimeout(settle);
      settle = window.setTimeout(rest, 180);
    };
    // Any input of the reader's takes the scroll back from the easing.
    const theirs = () => (own = false);
    // The arrow keys step from card to card. Left to the browser, one press
    // scrolls a few lines and the rest above carries the page straight back,
    // so the keys alone could never leave a card. Past either end they move on:
    // up to the section's title, down to what follows the track.
    const step = stepper(-1, WORK_COUNT);
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!by || !plainKey(e)) return;
      const g = geometry.current;
      const s = cardAt((window.scrollY - g.start - g.lead) / g.range);
      if (!director.work.on || s <= -0.45 || s > WORK_COUNT - 1 + 0.2) return;
      e.preventDefault();
      own = false;
      const next = step(clamp(Math.round(s), 0, WORK_COUNT - 1), by);
      if (next < 0) scrollToY(g.start, 1);
      else if (next > WORK_COUNT - 1) scrollToElement('#more-work');
      else scrollToY(g.start + g.lead + progressOfCard(next) * g.range, 0.9);
    };
    window.addEventListener('keydown', onKey);
    const onTouch = (e: TouchEvent) => {
      own = false;
      touching = e.touches.length > 0;
      if (!touching) onScroll();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', theirs, { passive: true });
    window.addEventListener('keydown', theirs);
    for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) window.addEventListener(type, onTouch, { passive: true });

    // Keep the same card in front across a resize.
    const anchor = () => {
      if (!last.on) return null;
      const g = geometry.current;
      return g.start + g.lead + last.w * g.range;
    };
    scrollAnchors.add(anchor);
    if (import.meta.env.DEV) {
      // Debug: __work(0.5) jumps to a point on the track; __card(3) to a card.
      const jump = (w: number) => {
        const g = geometry.current;
        window.scrollTo(0, g.start + g.lead + w * g.range);
      };
      Object.assign(window, { __work: jump, __card: (i: number) => jump(progressOfCard(i)) });
    }
    return () => {
      clearTimeout(settle);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', theirs);
      window.removeEventListener('keydown', theirs);
      window.removeEventListener('keydown', onKey);
      for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) window.removeEventListener(type, onTouch);
      scrollAnchors.delete(anchor);
      st.kill();
      director.work.on = false;
      director.work.target = 0;
    };
  }, []);

  useEffect(() => {
    let current = 0;
    let shown = -1;
    let woken = false;
    return onWork((w) => {
      if (!woken && director.work.on) {
        woken = true;
        wakeHosts();
      }
      const i = activeCard(w);
      if (i !== current) setActive((current = i));
      if (bar.current) bar.current.style.setProperty('--w', w.toFixed(4));
      // The overlay comes in as the first card approaches, after the skull.
      const show = director.work.on && cardAt(w) > -0.45 ? 1 : 0;
      if (show !== shown && hud.current) {
        shown = show;
        hud.current.dataset.on = show ? 'on' : 'off';
      }
    });
  }, []);

  const goTo = (i: number) => {
    const g = geometry.current;
    scrollToY(g.start + g.lead + progressOfCard(i) * g.range, 1.4);
  };

  // On a short window the index scrolls: keep the entry for the card in front in view.
  useEffect(() => {
    const box = index.current;
    const item = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !item || box.scrollHeight <= box.clientHeight) return;
    box.scrollTo({ top: item.offsetTop - (box.clientHeight - item.offsetHeight) / 2, behavior: 'smooth' });
  }, [active]);

  const p = featuredProjects[active];

  return (
    <section id="work" ref={root} className="work-spiral" aria-labelledby="work-title">
      <div className="work-curtain" ref={curtain}>
        <div className="work-curtain__inner">
          <span className="eyebrow">01 — {pad(WORK_COUNT)} featured</span>
          <h2 id="work-title">
            <Accent text="Selected work" />
          </h2>
          <p className="work-curtain__hint">Things I have built, end to end. Scroll to descend.</p>
        </div>
      </div>
      <div className="work-track" style={{ height: `${TRACK_SCREENS * 100}lvh` }}>
        <div className="work-hud" ref={hud} data-on="off">
          <nav className="work-index" ref={index} aria-label="Projects">
            <ol>
              {featuredProjects.map((q, i) => (
                <li key={q.title}>
                  <button className="work-index__item" aria-current={i === active} onClick={() => goTo(i)}>
                    <span className="work-index__n">{pad(i + 1)}</span>
                    {q.title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <div className="work-meter" aria-hidden="true">
            <span className="work-meter__n">{pad(active + 1)}</span>
            <span className="work-meter__track">
              <span ref={bar} />
            </span>
            <span className="work-meter__n">{pad(WORK_COUNT)}</span>
          </div>

          <article className="work-detail" key={p.title} aria-live="polite">
            <span className="eyebrow">{p.kind}</span>
            <h3>{p.title}</h3>
            <p>{p.line}</p>
            <ul className="work-detail__tech">
              {p.tech.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <div className="work-detail__links">
              {p.caseStudy && (
                <a className="pill pill--lime" href={caseHref(p.caseStudy)}>
                  Case study <span aria-hidden="true">→</span>
                </a>
              )}
              {p.live && (
                <a className={p.caseStudy ? 'pill pill--ghost' : 'pill pill--light'} href={p.live} target="_blank" rel="noreferrer">
                  Visit site <span aria-hidden="true">↗</span>
                </a>
              )}
              <a className={p.live || p.caseStudy ? 'pill pill--ghost' : 'pill pill--light'} href={p.github} target="_blank" rel="noreferrer">
                Source <span aria-hidden="true">↗</span>
              </a>
            </div>
            {p.live && p.liveNote && <p className="work-detail__note">{p.liveNote}</p>}
          </article>
        </div>
      </div>
      {/* The same list as plain links, for assistive technology. */}
      <ol className="sr-only">
        {featuredProjects.map((q) => (
          <li key={q.title}>
            <a href={projectLink(q)}>
              {q.title}: {q.kind}
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
