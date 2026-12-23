import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { content, projectLink } from '../content';
import { director, onWork } from '../lib/director';
import { clamp } from '../lib/math';
import { scrollAnchors, scrollState, scrollToY } from '../lib/scroll';
import { activeCard, cardAt, progressOfCard, TRACK_SCREENS, WORK_COUNT } from '../lib/work';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Some live demos sit on hosts that sleep when idle and take half a minute to
 * answer the first request. One request as the visitor reaches the work
 * starts them waking, so they are likelier to be up by the time of a click.
 */
function wakeHosts() {
  for (const q of content.projects) {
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

  const p = content.projects[active];

  return (
    <section id="work" ref={root} className="work-spiral" aria-labelledby="work-title">
      <div className="work-curtain" ref={curtain}>
        <div className="work-curtain__inner">
          <span className="eyebrow">01 — {pad(WORK_COUNT)} projects</span>
          <h2 id="work-title">Selected work</h2>
          <p className="work-curtain__hint">Things I have built, end to end. Scroll to descend.</p>
        </div>
      </div>
      <div className="work-track" style={{ height: `${TRACK_SCREENS * 100}lvh` }}>
        <div className="work-hud" ref={hud} data-on="off">
          <nav className="work-index" aria-label="Projects">
            <ol>
              {content.projects.map((q, i) => (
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
              {p.live && (
                <a className="pill pill--light" href={p.live} target="_blank" rel="noreferrer">
                  Visit site <span aria-hidden="true">↗</span>
                </a>
              )}
              <a className={p.live ? 'pill pill--ghost' : 'pill pill--light'} href={p.github} target="_blank" rel="noreferrer">
                Source <span aria-hidden="true">↗</span>
              </a>
            </div>
            {p.live && p.liveNote && <p className="work-detail__note">{p.liveNote}</p>}
          </article>
        </div>
      </div>
      {/* The same list as plain links, for assistive technology. */}
      <ol className="sr-only">
        {content.projects.map((q) => (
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
