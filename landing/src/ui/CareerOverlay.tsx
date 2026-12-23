import { useEffect, useRef, useState } from 'react';
import { content } from '../content';
import { careerView, onCareer, startOf, statusOf, STOP_COUNT, stopAt, STOPS } from '../lib/career';
import { plainKey, stepper } from '../lib/keys';
import { clamp } from '../lib/math';
import { scrollToCareer } from '../lib/scroll';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Where a stop's figures sit around its planet when the planet is on the
 * right: up to the left, up to the right, down to the right. The lower left
 * stays free for the title. Mirrored when the planet is on the left.
 */
const PIN_ANGLES = [-152, -25, 68].map((deg) => (deg * Math.PI) / 180);

/** 'as **sole engineer**' → the marked phrase set to stand out. */
function Rich({ text }: { text: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}</>;
}

/**
 * The career journey in HTML, as telemetry: the stop being passed is a title
 * over the scene, its figures are pinned to its planet with leader lines, and
 * a stepper names every stop. On a tall screen the figures sit in a row under
 * the title instead. Positions come from the 3D layer through careerView.
 */
export function CareerOverlay() {
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLElement>(null);
  const pins = useRef<(HTMLDivElement | null)[]>([]);
  const leads = useRef<(SVGGElement | null)[]>([]);
  const [active, setActive] = useState(-1);
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let current = -1;
    let shown = false;
    let side = '';
    let tall = false;
    // Off screen, nothing in it can take focus.
    el.inert = true;
    return onCareer(() => {
      const v = careerView;
      if (v.on !== shown) {
        shown = v.on;
        el.dataset.on = v.on ? 'on' : 'off';
        el.inert = !v.on;
      }
      if (v.on && v.active !== current) setActive((current = v.active));
      if (!v.on) return;

      // The title sits on the other side from the planet (below it, on a tall screen).
      const s = v.side > 0 ? 'right' : 'left';
      if (s !== side) el.dataset.planet = side = s;
      if (v.portrait !== tall) {
        tall = v.portrait;
        el.dataset.layout = tall ? 'portrait' : 'wide';
        setPortrait(tall);
      }
      if (tall) return;

      // Pin each figure beside the planet: on screen, clear of the nav above,
      // the stepper below and the title.
      const W = window.innerWidth;
      const H = window.innerHeight;
      const edge = clamp(W * 0.024, 16, 36);
      const top = 148;
      const bottom = H - 100;
      const t = title.current?.getBoundingClientRect();
      const reach = v.r + clamp(v.r * 0.55, 56, 110);
      for (let i = 0; i < PIN_ANGLES.length; i++) {
        const box = pins.current[i];
        const lead = leads.current[i];
        if (!box || !lead) continue;
        const a = v.side > 0 ? PIN_ANGLES[i] : Math.PI - PIN_ANGLES[i];
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        const w = box.offsetWidth;
        const h = box.offsetHeight;
        // The box grows away from the planet, from its corner nearest it.
        let x = clamp(v.x + cx * reach - (cx < 0 ? w : 0), edge, W - edge - w);
        let y = clamp(v.y + cy * reach - (cy < 0 ? h : 0), top, bottom - h);
        if (t && x < t.right + 16 && x + w > t.left - 16 && y < t.bottom + 12 && y + h > t.top - 12) y = Math.max(top, t.top - 16 - h);
        x = Math.round(x);
        y = Math.round(y);
        box.style.transform = `translate(${x}px, ${y}px)`;
        // The rule runs down the side that faces the planet, and the line leaves from its end.
        const rule = cx < 0 ? 'right' : 'left';
        if (box.dataset.rule !== rule) box.dataset.rule = rule;
        const px = cx < 0 ? x + w : x;
        const py = cy < 0 ? y + h : y;
        const ex = v.x + cx * v.r * 1.05;
        const ey = v.y + cy * v.r * 1.05;
        const line = lead.firstElementChild as SVGLineElement;
        const dot = lead.lastElementChild as SVGCircleElement;
        line.setAttribute('x1', String(px));
        line.setAttribute('y1', String(py));
        line.setAttribute('x2', ex.toFixed(1));
        line.setAttribute('y2', ey.toFixed(1));
        dot.setAttribute('cx', ex.toFixed(1));
        dot.setAttribute('cy', ey.toFixed(1));
      }
    });
  }, []);

  const stop = active >= 0 ? STOPS[active] : null;
  const status = stop ? statusOf(stop.period) : null;
  const figures = stop ? stop.figures.slice(0, PIN_ANGLES.length) : [];
  const { experience } = content;
  const go = (i: number) => scrollToCareer(stopAt(clamp(i, 0, STOP_COUNT - 1)));

  // ← and → step from stop to stop while the journey is up.
  useEffect(() => {
    const step = stepper(0, STOP_COUNT - 1);
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!by || !plainKey(e) || !careerView.on || careerView.active < 0) return;
      e.preventDefault();
      scrollToCareer(stopAt(step(careerView.active, by)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    // The title and figures repeat the text version of the story (in App), so
    // they are hidden from screen readers; the stepper is a control, and is not.
    <div className="career" ref={root} data-on="off" data-layout="wide">
      <div className="career__scrim" aria-hidden="true" />

      <header className="career__head" aria-hidden="true">
        <span className="career__kicker">{experience.kicker}</span>
        <h2>{experience.title}</h2>
      </header>

      {stop && !portrait && (
        <>
          <svg className="career__leads" key={`leads-${active}`} aria-hidden="true">
            {figures.map((f, i) => (
              <g
                key={f.label}
                ref={(el) => {
                  leads.current[i] = el;
                }}
                style={{ animationDelay: `${0.2 + i * 0.09}s` }}
              >
                <line />
                <circle r="3.5" />
              </g>
            ))}
          </svg>
          {figures.map((f, i) => (
            <div
              className="career__pin"
              aria-hidden="true"
              key={`${active}-${f.label}`}
              ref={(el) => {
                pins.current[i] = el;
              }}
              style={{ animationDelay: `${0.12 + i * 0.09}s` }}
            >
              <b>{f.value}</b>
              <span>{f.label}</span>
            </div>
          ))}
        </>
      )}

      {stop && status && (
        <article className="career__title" ref={title} key={active} data-kind={stop.kind} data-long={stop.role.length > 26} aria-hidden="true">
          <p className="career__meta">
            <span className="career__n">
              {pad(active + 1)} / {pad(STOP_COUNT)}
            </span>
            <span className="career__kind">{stop.kind === 'job' ? 'Work' : 'Campus'}</span>
            {status.label && (
              <span className="career__status" data-now={status.now}>
                {status.label}
              </span>
            )}
          </p>
          <h3>{stop.role}</h3>
          <p className="career__org">
            {stop.org} <span>· {stop.period}</span>
          </p>
          {portrait && figures.length > 0 && (
            <div className="career__figures">
              {figures.map((f) => (
                <div key={f.label}>
                  <b>{f.value}</b>
                  <span>{f.label}</span>
                </div>
              ))}
            </div>
          )}
          {stop.summary.length > 0 && (
            <ul className="career__lines">
              {stop.summary.map((line) => (
                <li key={line}>
                  <Rich text={line} />
                </li>
              ))}
            </ul>
          )}
          {stop.stack.length > 0 && (
            <ul className="career__stack">
              {stop.stack.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </article>
      )}

      <nav className="career__stepper" aria-label="Experience stops">
        <button type="button" className="career__arrow" disabled={active <= 0} onClick={() => go(active - 1)} aria-label="Previous stop">
          ←
        </button>
        <ol>
          {STOPS.map((s, i) => (
            <li key={s.role}>
              <button
                type="button"
                data-state={i === active ? 'on' : i < active ? 'done' : 'todo'}
                aria-current={i === active ? 'step' : undefined}
                aria-label={`${s.role}, ${s.org}, ${s.period}`}
                onClick={() => go(i)}
                title={s.role}
              >
                <b>
                  {pad(i + 1)} · {s.short}
                </b>
                <small>{startOf(s.period)}</small>
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="career__arrow"
          disabled={active >= STOP_COUNT - 1}
          onClick={() => go(active + 1)}
          aria-label="Next stop"
        >
          →
        </button>
      </nav>
    </div>
  );
}
