import { useEffect, useState } from 'react';
import { content } from '../content';
import { onLoadProgress } from '../lib/loading';

/**
 * Covers the page until the model is loaded and every world has compiled, then
 * lifts by itself. While it counts, it offers the simple view to anyone who
 * would rather not wait for the 3D.
 */
export function Loader({ ready, onOpen, simpleHref }: { ready: boolean; onOpen?: () => void; simpleHref?: string }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => onLoadProgress(setProgress), []);
  const [gone, setGone] = useState(false);
  const [shown, setShown] = useState(0);
  const goal = ready ? 100 : Math.min(96, progress * 0.92);

  // Count up smoothly rather than jumping between loader events.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setShown((s) => {
        const next = s + (goal - s) * 0.12;
        return Math.abs(goal - next) < 0.2 ? goal : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [goal]);

  const done = ready && shown >= 99.5;
  useEffect(() => {
    if (!done) return;
    onOpen?.();
    const t = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(t);
  }, [done, onOpen]);

  if (gone) return null;
  return (
    <div className={`loader ${done ? 'loader--done' : ''}`}>
      <div className="loader__inner">
        <span className="loader__name">{content.name}</span>
        <span className="loader__count" role="status" aria-label={`Loading, ${Math.round(shown)} percent`}>
          {String(Math.round(shown)).padStart(3, '0')}
        </span>
        <span className="loader__bar">
          <span style={{ transform: `scaleX(${shown / 100})` }} />
        </span>
        <p className="loader__alt">
          {simpleHref && (
            <>
              In a hurry? <a href={simpleHref}>Open the simple view</a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
