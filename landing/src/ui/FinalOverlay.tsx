import { useEffect, useRef } from 'react';
import { content } from '../content';
import { director, onProgress } from '../lib/director';
import { clamp, easeOut, span } from '../lib/math';
import { scrollToElement } from '../lib/scroll';
import { T } from '../lib/timeline';
import { STICKER_LAYOUT, STICKERS } from './Stickers';

const backOut = (t: number) => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

/** Beat 6 in HTML: kicker line, letter-by-letter headline, stickers, pill. */
export function FinalOverlay() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const kicker = el.querySelector<HTMLElement>('.cta__kicker')!;
    const rule = el.querySelector<HTMLElement>('.cta__rule')!;
    const letters = [...el.querySelectorAll<HTMLElement>('.cta__letter')];
    const stickers = [...el.querySelectorAll<HTMLElement>('.sticker')];
    const pill = el.querySelector<HTMLElement>('.cta__pill')!;
    let visible = false;

    return onProgress((p) => {
      // Hidden again once the work section's curtain has covered it.
      const on = p > T.ctaLine[0] - 0.005 && !director.work.on;
      if (on !== visible) {
        visible = on;
        el.style.visibility = on ? 'visible' : 'hidden';
        el.inert = !on;
      }
      if (!on) return;

      const k = easeOut(span(p, T.ctaLine));
      kicker.style.opacity = String(k);
      kicker.style.transform = `translateY(${(1 - k) * 12}px)`;
      rule.style.transform = `scaleX(${k})`;

      const q = span(p, T.ctaLetters) * (letters.length + 4);
      letters.forEach((l, i) => {
        const t = clamp((q - i) / 4);
        const e = easeOut(t);
        l.style.opacity = String(t > 0 ? 0.15 + 0.85 * e : 0);
        l.style.transform = `translateY(${(1 - e) * 0.55}em) rotate(${(1 - e) * 9}deg)`;
        l.style.filter = t < 1 ? `blur(${((1 - e) * 6).toFixed(1)}px)` : '';
      });

      const s = span(p, T.stickers);
      stickers.forEach((st, i) => {
        const start = (i / stickers.length) * 0.75;
        const t = clamp((s - start) / 0.25);
        const sc = t <= 0 ? 0 : backOut(t);
        const r = STICKER_LAYOUT[i].r;
        st.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${(r + (1 - t) * -30).toFixed(1)}deg)`;
        st.style.opacity = t > 0 ? '1' : '0';
      });

      const pl = easeOut(span(p, T.pill));
      pill.style.opacity = String(pl);
      pill.style.transform = `translate(-50%, ${(1 - pl) * 24}px)`;
    });
  }, []);

  const words = content.cta.headline.split(' ');
  let n = 0;

  return (
    <div className="cta" ref={root} style={{ visibility: 'hidden' }}>
      <div className="cta__stickers" aria-hidden="true">
        {STICKERS.map((s, i) => {
          const l = STICKER_LAYOUT[i % STICKER_LAYOUT.length];
          return (
            <span
              key={s.id}
              className="sticker"
              style={{ left: `${l.x}%`, top: `${l.y}%`, width: `calc(${l.w} * var(--sticker-unit))` }}
            >
              {s.svg}
            </span>
          );
        })}
      </div>
      <div className="cta__text">
        <p className="cta__kicker">
          <span className="cta__rule" aria-hidden="true" />
          {content.cta.kicker}
        </p>
        <h2 className="cta__headline" aria-label={content.cta.headline}>
          {words.map((w, wi) => (
            <span className={wi === words.length - 1 && words.length > 1 ? 'cta__word cta__word--accent' : 'cta__word'} key={wi} aria-hidden="true">
              {[...w].map((ch) => (
                <span className="cta__letter" key={n++}>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </h2>
      </div>
      <div className="cta__pill">
        <a className="pill cta__mail" href={`mailto:${content.contact.email}`}>
          {content.cta.emailLabel} <span aria-hidden="true">↗</span>
        </a>
        <button className="pill pill--light" onClick={() => scrollToElement('#work')}>
          <span className="cta__pill-arrow" aria-hidden="true">↓</span>
          {content.cta.continueLabel}
          <span className="cta__pill-arrow" aria-hidden="true">↓</span>
        </button>
      </div>
    </div>
  );
}
