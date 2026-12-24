import { useEffect, useRef, useState } from 'react';
import { content } from '../content';
import { onProgress } from '../lib/director';
import { RISE_SECONDS } from '../lib/hero';
import { smooth, span } from '../lib/math';
import { T } from '../lib/timeline';

/** The time in `timeZone`, as HH:MM, kept current. */
function useClock(timeZone: string) {
  const read = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }).format(new Date());
  const [time, setTime] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setTime(read()), 15_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeZone]);
  return time;
}

/** 'Now · Software Developer, Lean Protocol' → its label and the rest. */
function labelled(text: string) {
  const [label, ...rest] = text.split(' · ');
  return rest.length ? { label, text: rest.join(' · ') } : { label: '', text };
}

/**
 * The name, one letter at a time. Each letter rises into place; the gaps
 * between them shrink along the name, so it lands as one gesture.
 */
function Letters({ text, from, of }: { text: string; from: number; of: number }) {
  return (
    <>
      {[...text].map((ch, i) => {
        const at = (from + i) / Math.max(1, of - 1);
        const delay = Math.round(520 * (1 - Math.pow(1 - at, 1.7)));
        return (
          <span key={i} className="hero__char" style={{ '--d': `${delay}ms` } as React.CSSProperties}>
            {ch}
          </span>
        );
      })}
    </>
  );
}

/**
 * The words of the opening screen, set over the 3D scene: the name across the
 * sky, and what he builds on the ground below the horizon. They come in as
 * the sun rises and leave with the first scroll, as the camera sets off.
 */
export function HeroOverlay({ opened }: { opened: boolean }) {
  const root = useRef<HTMLElement>(null);
  const hero = content.hero;
  const clock = useClock(hero.timeZone);
  const [first, ...rest] = content.name.split(' ');
  const last = rest.join(' ');
  const count = first.length + last.length;
  const [title, detail] = content.role.split(' — ');
  const now = labelled(hero.now);
  const latest = labelled(hero.latest);
  // The closing words of the heading are set in italic.
  const tail = hero.headingAccent && hero.heading.endsWith(hero.headingAccent) ? hero.headingAccent : '';
  const head = tail ? hero.heading.slice(0, -tail.length) : hero.heading;

  // Scroll takes the words away: `--out` runs 0 → 1 over the first stretch.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let last = -1;
    const apply = (p: number) => {
      const out = Math.round(smooth(span(p, T.heroText)) * 1000) / 1000;
      if (out === last) return;
      last = out;
      el.style.setProperty('--out', String(out));
      el.dataset.gone = out >= 1 ? 'true' : 'false';
    };
    apply(0);
    return onProgress(apply);
  }, []);

  return (
    <section
      ref={root}
      className="hero"
      data-on={opened ? 'true' : 'false'}
      aria-labelledby="hero-name"
      style={{ '--rise': `${RISE_SECONDS}s` } as React.CSSProperties}
    >
      <div className="hero__sky">
        <p className="hero__role hero__in" style={{ '--d': '380ms' } as React.CSSProperties}>
          {title}
          {detail && (
            <>
              {' '}
              <span className="hero__dash" aria-hidden="true">
                —
              </span>{' '}
              <em>{detail}</em>
            </>
          )}
        </p>
        <h1 id="hero-name" className="hero__name" aria-label={content.name}>
          <span className="hero__word" aria-hidden="true">
            <Letters text={first} from={0} of={count} />
          </span>
          {last && (
            <>
              {' '}
              <span className="hero__word hero__word--last" aria-hidden="true">
                <Letters text={last} from={first.length} of={count} />
              </span>
            </>
          )}
        </h1>
        <p className="hero__where hero__in" style={{ '--d': '640ms' } as React.CSSProperties}>
          {hero.location}
          <span className="hero__dot" aria-hidden="true" />
          <time>{clock}</time> {hero.timeZoneLabel}
        </p>
      </div>

      <div className="hero__ground">
        <div className="hero__about hero__in" style={{ '--d': '820ms' } as React.CSSProperties}>
          <p className="hero__status">
            <i aria-hidden="true" />
            {now.label && <b>{now.label}</b>}
            {now.text}
          </p>
          <h2 className="hero__heading">
            {head}
            {tail && <em>{tail}</em>}
          </h2>
          <p className="hero__quote">{hero.quote}</p>
          <p className="hero__bio">{content.intro[0]}</p>
        </div>

        <div className="hero__proof hero__in" style={{ '--d': '940ms' } as React.CSSProperties}>
          <dl className="hero__figs">
            {hero.stats.map((s) => (
              <div key={s.label}>
                <dt>{s.value}</dt>
                <dd>{s.label}</dd>
              </div>
            ))}
          </dl>
          <p className="hero__latest">
            {latest.label && <b>{latest.label}</b>}
            {latest.text}
          </p>
        </div>
      </div>

      <p className="hero__cue hero__in" style={{ '--d': '1500ms' } as React.CSSProperties}>
        <i aria-hidden="true" />
        {hero.scrollCue}
      </p>
    </section>
  );
}
