import { useEffect, useState } from 'react';
import { content } from '../content';
import { onLoadProgress } from '../lib/loading';
import { declineMusic, getMusic, onMusic, play, TRACKS } from '../lib/music';

/**
 * Covers the page until the model is loaded and every world has compiled.
 * When the browser won't start the music by itself, it ends on "Enter with
 * sound", so the visitor's first click starts the music as the page opens.
 */
export function Loader({ ready, onOpen }: { ready: boolean; onOpen?: () => void }) {
  const [music, setMusic] = useState(getMusic);
  useEffect(() => onMusic(setMusic), []);
  const gated = music.waiting && music.blocked;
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

  const loaded = ready && shown >= 99.5;
  const done = loaded && !gated;
  useEffect(() => {
    if (!done) return;
    onOpen?.();
    const t = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(t);
  }, [done, onOpen]);

  if (gone) return null;
  return (
    <div className={`loader ${done ? 'loader--done' : ''}`} role="status" aria-live="polite">
      <div className="loader__inner">
        <span className="loader__name">{content.name}</span>
        <span className="loader__count" aria-label={`Loading, ${Math.round(shown)} percent`}>
          {String(Math.round(shown)).padStart(3, '0')}
        </span>
        <span className="loader__bar">
          <span style={{ transform: `scaleX(${shown / 100})` }} />
        </span>
        {TRACKS.length > 0 && (
          <div className="loader__sound">
            {loaded && gated ? (
              <>
                <button className="loader__enter" data-studio onClick={play} autoFocus>
                  <span className="loader__wave" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  Enter with sound
                </button>
                <button className="loader__mute" data-studio onClick={declineMusic}>
                  Enter without sound
                </button>
              </>
            ) : (
              <span className="loader__hint">
                {music.playing ? `♪ Now playing — ${TRACKS[music.index].title}` : gated ? '♪ Click anywhere to start the music' : ''}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
