import { useEffect, useRef, useState } from 'react';
import { content } from '../content';
import { careerView, onCareer, STOP_COUNT, stopAt, STOPS } from '../lib/career';
import { director } from '../lib/director';
import { scrollToCareer } from '../lib/scroll';

const pad = (n: number) => String(n).padStart(2, '0');
/** 'Aug 2024 — Apr 2025' → "Aug ’24"; '2025 — Present' → '2025'. */
const start = (period: string) => {
  const m = period.match(/^([A-Za-z]{3})?\s*(\d{4})/);
  if (!m) return '';
  return m[1] ? `${m[1]} ’${m[2].slice(2)}` : m[2];
};

/**
 * The career journey in HTML: a heading, a "mission log" panel for the stop
 * being passed with a leader line to its planet, and a timeline of the stops.
 * Positions come from the 3D layer through careerView.
 */
export function CareerOverlay() {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const line = useRef<SVGLineElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let current = -1;
    let shown = false;
    let side = '';
    let layout = '';
    return onCareer(() => {
      const v = careerView;
      if (v.on !== shown) {
        shown = v.on;
        el.dataset.on = v.on ? 'on' : 'off';
        el.inert = !v.on;
      }
      if (v.on && v.active !== current) setActive((current = v.active));
      el.style.setProperty('--c', director.career.toFixed(4));
      if (!v.on) return;

      // The panel sits on the other side from the planet (below it, in portrait).
      const s = v.side > 0 ? 'right' : 'left';
      if (s !== side) el.dataset.planet = side = s;
      const l = v.portrait ? 'portrait' : 'wide';
      if (l !== layout) el.dataset.layout = layout = l;

      const p = panel.current;
      if (!p || !line.current || !dot.current) return;
      const rect = p.getBoundingClientRect();
      const ax = v.portrait ? rect.left + rect.width / 2 : v.side > 0 ? rect.right : rect.left;
      const ay = v.portrait ? rect.top : rect.top + 30;
      // End the line just outside the planet's edge, on the side facing the panel.
      const dx = ax - v.x;
      const dy = ay - v.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.min(d * 0.85, v.r * 1.12);
      const ex = v.x + (dx / d) * reach;
      const ey = v.y + (dy / d) * reach;
      line.current.setAttribute('x1', ax.toFixed(1));
      line.current.setAttribute('y1', ay.toFixed(1));
      line.current.setAttribute('x2', ex.toFixed(1));
      line.current.setAttribute('y2', ey.toFixed(1));
      dot.current.setAttribute('cx', ex.toFixed(1));
      dot.current.setAttribute('cy', ey.toFixed(1));
    });
  }, []);

  const stop = active >= 0 ? STOPS[active] : null;
  const { experience } = content;

  return (
    <div className="career" ref={root} data-on="off" aria-hidden="true">
      <svg className="career__link">
        <line ref={line} />
        <circle ref={dot} r="3.5" />
      </svg>

      <header className="career__head">
        <span className="career__kicker">{experience.kicker}</span>
        <h2>{experience.title}</h2>
      </header>

      {stop && (
        <article className="career__panel" ref={panel} key={active} data-kind={stop.kind}>
          <p className="career__meta">
            <span className="career__n">
              {pad(active + 1)} / {pad(STOP_COUNT)}
            </span>
            <span className="career__kind">{stop.kind === 'job' ? 'Work' : 'Campus'}</span>
          </p>
          <h3>{stop.role}</h3>
          <p className="career__org">
            {stop.org}
            <span>{stop.period}</span>
          </p>
          {stop.highlights.length > 0 && (
            <ul>
              {stop.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
        </article>
      )}

      <nav className="career__timeline" aria-label="Experience stops">
        <span className="career__track">
          <span />
        </span>
        <ol>
          {STOPS.map((s, i) => (
            <li key={s.role} style={{ left: `${stopAt(i) * 100}%` }}>
              <button
                type="button"
                tabIndex={-1}
                aria-current={i === active}
                onClick={() => scrollToCareer(stopAt(i))}
                title={s.role}
              >
                <i />
                <span>{start(s.period)}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
