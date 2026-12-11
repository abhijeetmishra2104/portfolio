import { useEffect, useRef, useState } from 'react';
import { getMusic, initMusic, next, onMusic, prev, select, toggle, TRACKS } from '../lib/music';

/** Play / pause glyph. */
function PlayIcon({ playing }: { playing: boolean }) {
  return playing ? (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.5 2.6v10.8a.8.8 0 0 0 1.2.7l8.6-5.4a.8.8 0 0 0 0-1.4L5.7 1.9a.8.8 0 0 0-1.2.7z" />
    </svg>
  );
}

function SkipIcon({ back }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M2.5 3.2v9.6a.7.7 0 0 0 1.1.6l7-4.8a.7.7 0 0 0 0-1.2l-7-4.8a.7.7 0 0 0-1.1.6z" />
      <rect x="11.5" y="2.5" width="2.2" height="11" rx="1" />
    </svg>
  );
}

/** Three bars that dance while a track plays. */
function Eq({ on }: { on: boolean }) {
  return (
    <span className={`studio__eq ${on ? 'studio__eq--on' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/**
 * The music studio: a record under the nav pills. It spins while music plays;
 * opening it shows the track list. The music itself lives in lib/music.
 */
export function MusicStudio({ hidden, ready }: { hidden: boolean; ready: boolean }) {
  const [s, setS] = useState(getMusic);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => onMusic(setS), []);
  // Start once the site has finished loading (the loader is gone).
  useEffect(() => {
    if (!ready) return;
    initMusic();
    setS(getMusic());
  }, [ready]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);

  if (!TRACKS.length) return null;
  const track = TRACKS[s.index];
  const status = s.error ? 'Can’t play this one' : s.waiting ? 'Tap for sound' : s.playing ? 'Now playing' : 'Paused';

  return (
    <div
      ref={root}
      className="studio"
      data-studio
      data-open={open ? 'on' : 'off'}
      data-playing={s.playing ? 'on' : 'off'}
      data-hidden={hidden ? 'on' : 'off'}
    >
      <div className="studio__bar">
        <button
          className="studio__open"
          aria-expanded={open}
          aria-controls="studio-panel"
          aria-label={`Music studio: ${status}, ${track.title}. ${open ? 'Close' : 'Open'} the track list`}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="studio__disc" aria-hidden="true">
            <img src="/brand/logo-96.png" alt="" width={18} height={18} />
          </span>
          <span className="studio__now">
            <span className="studio__status">{status}</span>
            <span className="studio__title">{track.title}</span>
          </span>
        </button>
        <button className="studio__play" aria-label={s.playing ? 'Pause music' : 'Play music'} onClick={toggle}>
          <PlayIcon playing={s.playing} />
        </button>
      </div>

      <div id="studio-panel" className="studio__panel" hidden={!open}>
        <p className="studio__head">Studio · {TRACKS.length} tracks</p>
        <ol className="studio__list">
          {TRACKS.map((t, i) => {
            const current = i === s.index;
            return (
              <li key={t.src}>
                <button
                  className="studio__track"
                  aria-current={current ? 'true' : undefined}
                  onClick={() => (current ? toggle() : select(i, true))}
                >
                  <span className="studio__num">{current ? <Eq on={s.playing} /> : String(i + 1).padStart(2, '0')}</span>
                  <span className="studio__meta">
                    <span className="studio__track-title">{t.title}</span>
                    {t.artist && <span className="studio__artist">{t.artist}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="studio__controls">
          <button aria-label="Previous track" onClick={prev}>
            <SkipIcon back />
          </button>
          <button className="studio__big" aria-label={s.playing ? 'Pause music' : 'Play music'} onClick={toggle}>
            <PlayIcon playing={s.playing} />
          </button>
          <button aria-label="Next track" onClick={next}>
            <SkipIcon />
          </button>
        </div>
      </div>
    </div>
  );
}
