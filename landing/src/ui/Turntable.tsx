import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { getMusic, initMusic, next, onMusic, pause, playAt, prev, progress, select, toggle, TRACKS } from '../lib/music';

// The arm's angles in degrees, worked out from the drawing: on its rest, with
// the stylus in the first groove, and in the last one.
const REST = 6.08;
const OUTER = 28.79;
const INNER = 47.19;
/** The arm's pivot in the 300 x 236 drawing, and how far the stylus is from it. */
const PIVOT = [252, 54] as const;
const REACH = 142.4;
/** The headshell bends inward, so the stylus sits this many degrees ahead of the arm tube. */
const LEAD = 3.92;
/** A label colour for each record in turn. */
const LABELS = ['#e6b54a', '#ee6a52', '#c8f04a', '#5cbcf2', '#a487f7', '#efe6d2'];
/** How long the arm takes between its rest and the record: .tt__arm's transition in styles.css. */
const SWING = 850;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Where the stylus rides for a point in the song, 0–1. */
const grooveAt = (at: number) => OUTER + (INNER - OUTER) * clamp(at, 0, 1);

/**
 * The music control: a record player under the nav pills, and nothing else.
 *
 * The record always turns. A press anywhere on the player puts the arm on the
 * record, which starts the music; another lifts it off, which stops it. The arm
 * can also be moved by hand: where the needle is set down is where the song
 * starts, and lifting it stops the sound. While a song plays the arm creeps
 * inward, so its place on the record shows how far along the song is. The
 * music itself lives in lib/music.
 */
export function Turntable({ hidden }: { hidden: boolean }) {
  const [s, setS] = useState(getMusic);
  const el = useRef<HTMLButtonElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  // What the arm is doing is kept out of React's state: it follows the pointer and the song.
  const arm = useRef({ angle: REST, timer: 0, index: s.index, drag: null as null | { id: number; x: number; y: number; off: number; moved: boolean }, dragged: false });

  useEffect(() => {
    const off = onMusic(setS);
    initMusic();
    setS(getMusic());
    return off;
  }, []);

  const setArm = (deg: number) => {
    arm.current.angle = deg;
    el.current?.style.setProperty('--arm', `${deg.toFixed(2)}deg`);
  };

  // The arm follows the music: over to the record when it starts, back to its
  // rest when it stops, and out to the first groove again for the next record.
  useEffect(() => {
    const node = el.current;
    const a = arm.current;
    if (!node) return;
    const changed = a.index !== s.index;
    a.index = s.index;
    if (a.drag?.moved) return;
    window.clearTimeout(a.timer);
    if (s.playing) {
      // Set down by hand, the needle is already in the groove: leave it there.
      if (node.dataset.needle !== 'down' || changed) node.dataset.needle = 'travel';
      setArm(grooveAt(progress()));
      a.timer = window.setTimeout(() => (node.dataset.needle = 'down'), SWING);
    } else {
      setArm(REST);
      if (!node.dataset.needle || node.dataset.needle === 'rest') return void (node.dataset.needle = 'rest');
      node.dataset.needle = 'up';
      a.timer = window.setTimeout(() => (node.dataset.needle = 'rest'), SWING);
    }
    return () => window.clearTimeout(a.timer);
  }, [s.playing, s.index]);

  // While a song plays, the arm keeps its place in it.
  useEffect(() => {
    if (!s.playing) return;
    const id = window.setInterval(() => {
      const a = arm.current;
      if (el.current?.dataset.needle === 'down' && !a.drag?.moved) setArm(grooveAt(progress()));
    }, 500);
    return () => window.clearInterval(id);
  }, [s.playing]);

  if (!TRACKS.length) return null;
  const track = TRACKS[s.index];

  // Where the pivot is on screen, and the drawing's scale there, whatever size the player is at.
  const frame = () => {
    const r = el.current!.getBoundingClientRect();
    const k = r.width / 300;
    return { k, x: r.left + PIVOT[0] * k, y: r.top + PIVOT[1] * k };
  };
  /** The arm angle that would put the stylus under the pointer. */
  const angleTo = (f: { x: number; y: number }, e: PointerEvent) => (Math.atan2(e.clientY - f.y, e.clientX - f.x) * 180) / Math.PI - 90 - LEAD;
  /** Whether the pointer is on the arm: within reach of the line from the counterweight to the stylus. */
  const onArm = (f: { k: number; x: number; y: number }, e: PointerEvent) => {
    const rad = ((arm.current.angle + 90 + LEAD) * Math.PI) / 180;
    const vx = Math.cos(rad) * REACH * f.k;
    const vy = Math.sin(rad) * REACH * f.k;
    const t = clamp(((e.clientX - f.x) * vx + (e.clientY - f.y) * vy) / (vx * vx + vy * vy), -0.3, 1.08);
    return Math.hypot(e.clientX - (f.x + vx * t), e.clientY - (f.y + vy * t)) <= Math.max(11, 13 * f.k);
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    const a = arm.current;
    a.dragged = false;
    if (e.button !== 0) return;
    const f = frame();
    if (!onArm(f, e)) return;
    a.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, off: angleTo(f, e) - a.angle, moved: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const a = arm.current;
    const d = a.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
      d.moved = true;
      a.dragged = true;
      window.clearTimeout(a.timer);
      e.currentTarget.dataset.drag = 'on';
      e.currentTarget.dataset.needle = 'up';
      // Lifting the needle stops the sound.
      if (getMusic().playing) pause();
    }
    setArm(clamp(angleTo(frame(), e) - d.off, REST - 2, INNER + 1.5));
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    const a = arm.current;
    const d = a.drag;
    if (!d || e.pointerId !== d.id) return;
    a.drag = null;
    const node = e.currentTarget;
    node.dataset.drag = 'off';
    if (!d.moved) return;
    if (e.type !== 'pointercancel' && a.angle >= OUTER - 2.5) {
      // Set down on the record: the song starts from where the needle landed.
      const at = clamp((a.angle - OUTER) / (INNER - OUTER), 0, 0.97);
      setArm(grooveAt(at));
      node.dataset.needle = 'down';
      playAt(at);
    } else {
      // Let go short of the record: back to the rest.
      setArm(REST);
      window.clearTimeout(a.timer);
      a.timer = window.setTimeout(() => (node.dataset.needle = 'rest'), SWING);
      if (getMusic().playing) pause();
    }
  };
  const click = () => {
    const a = arm.current;
    // The click that ends a drag is not a press.
    if (a.dragged) return void (a.dragged = false);
    // A record that won't play is swapped for the next one.
    if (s.error) select(s.index + 1, true);
    else toggle();
  };
  // With the player focused, the arrows change the record (and are kept from the page's own arrow keys).
  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'ArrowRight') next();
    else prev();
  };

  const song = `${track.title}${track.artist ? ` by ${track.artist}` : ''}`;
  const label = s.error
    ? `Record player: ${song} can’t be played. Press for the next song.`
    : s.playing
      ? `Record player, playing ${song}. Press to lift the needle and stop the music.`
      : `Record player, silent. Press to put the needle on the record and play ${song}.`;

  return (
    <div className="player" data-hidden={hidden ? 'on' : 'off'} data-playing={s.playing ? 'on' : 'off'}>
      <button
        ref={el}
        type="button"
        className="tt"
        role="switch"
        aria-checked={s.playing}
        aria-label={label}
        aria-keyshortcuts="ArrowRight ArrowLeft"
        data-playing={s.playing ? 'on' : 'off'}
        data-fresh={s.started ? 'off' : 'on'}
        style={{ '--label': LABELS[s.index % LABELS.length] } as CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={click}
        onKeyDown={key}
      >
        <span className="tt__in" aria-hidden="true">
          <span className="tt__base" />
          <span className="tt__deck" />
          <span className="tt__led" />
          <span className="tt__lamp" />
          <span className="tt__pitch" />
          <span className="tt__platter">
            <span className="tt__strobe" />
            <span className="tt__mat" />
            <span className="tt__disc">
              <span className="tt__grooves" />
              <span className="tt__spin">
                <span className="tt__warp" />
                <svg className="tt__scuff" viewBox="-88 -88 176 176">
                  <path d="M 58 -30 A 65.3 65.3 0 0 1 65 6" fill="none" stroke="rgba(255,255,255,.13)" strokeWidth=".8" strokeLinecap="round" />
                  <path d="M -40 24 A 46.6 46.6 0 0 1 -46 -8" fill="none" stroke="rgba(255,255,255,.09)" strokeWidth=".7" strokeLinecap="round" />
                  <circle cx="-18" cy="-70" r=".9" fill="rgba(255,255,255,.22)" />
                </svg>
                <svg className="tt__label" viewBox="-30 -30 60 60">
                  <defs>
                    <radialGradient id={`${uid}l`} cx="38%" cy="30%" r="80%">
                      <stop offset="0" stopColor="#fff" stopOpacity=".38" />
                      <stop offset=".55" stopColor="#fff" stopOpacity="0" />
                      <stop offset="1" stopColor="#000" stopOpacity=".28" />
                    </radialGradient>
                    <path id={`${uid}r`} d="M0,-21.6 a21.6,21.6 0 1,1 -0.01,0" />
                    <clipPath id={`${uid}c`}>
                      <circle r="10.5" />
                    </clipPath>
                  </defs>
                  <circle r="30" fill="var(--label)" />
                  <circle r="30" fill={`url(#${uid}l)`} />
                  <circle r="27.4" fill="none" stroke="rgba(0,0,0,.5)" strokeWidth=".5" />
                  <circle r="15.4" fill="none" stroke="rgba(0,0,0,.4)" strokeWidth=".4" />
                  <text fontSize="4.4" fontWeight="700" letterSpacing=".5" fill="#17130a" fontFamily="'Instrument Sans Variable', system-ui, sans-serif">
                    <textPath href={`#${uid}r`} textLength="133">
                      ABHIJEET MISHRA · SIDE A · 33⅓ RPM · STEREO ·
                    </textPath>
                  </text>
                  <circle r="11.4" fill="#17130a" />
                  <image href="/brand/logo-96.png" x="-10.5" y="-10.5" width="21" height="21" clipPath={`url(#${uid}c)`} />
                  <circle r="3.7" fill="#050506" />
                </svg>
              </span>
              <span className="tt__sheen" />
            </span>
            <span className="tt__spindle" />
          </span>
          <span className="tt__pivot" />
          <span className="tt__rest" />
          <span className="tt__armshadow">
            <span className="tt__arm">
              <svg className="tt__armsvg" viewBox="0 0 300 236">
                <defs>
                  <linearGradient id={`${uid}a`} x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#55585e" />
                    <stop offset=".34" stopColor="#f6f7f9" />
                    <stop offset=".62" stopColor="#b4b8be" />
                    <stop offset="1" stopColor="#4c4f54" />
                  </linearGradient>
                  <linearGradient id={`${uid}w`} x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#1d1e22" />
                    <stop offset=".28" stopColor="#8e9198" />
                    <stop offset=".46" stopColor="#e2e4e8" />
                    <stop offset=".74" stopColor="#5c5f65" />
                    <stop offset="1" stopColor="#17181b" />
                  </linearGradient>
                  <linearGradient id={`${uid}s`} x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#3a3b43" />
                    <stop offset="1" stopColor="#0e0f12" />
                  </linearGradient>
                  <radialGradient id={`${uid}p`} cx="36%" cy="30%" r="75%">
                    <stop offset="0" stopColor="#fbfbfc" />
                    <stop offset=".5" stopColor="#a6a9af" />
                    <stop offset="1" stopColor="#4a4d52" />
                  </radialGradient>
                </defs>
                {/* Drawn pointing straight down from the pivot; .tt__arm turns it. */}
                <g transform={`translate(${PIVOT[0]} ${PIVOT[1]})`}>
                  {/* the stub and the counterweight behind the pivot */}
                  <rect x="-2.7" y="-30" width="5.4" height="32" fill={`url(#${uid}a)`} />
                  <rect x="-10" y="-47" width="20" height="25" rx="3.6" fill={`url(#${uid}w)`} />
                  <rect x="-10" y="-41" width="20" height="3.2" fill="rgba(0,0,0,.42)" />
                  <rect x="-10" y="-28.6" width="20" height="1.1" fill="rgba(255,255,255,.4)" />
                  {/* the tube, and the collar the headshell plugs into */}
                  <rect x="-2.4" y="0" width="4.8" height="121" rx="2.4" fill={`url(#${uid}a)`} />
                  <rect x="-3.6" y="107" width="7.2" height="10" rx="1.6" fill="#26272c" stroke="rgba(255,255,255,.22)" strokeWidth=".5" />
                  {/* the headshell, its cartridge and the finger lift */}
                  <g transform="translate(0 118) rotate(22)">
                    <path d="M-3.4 -3 L3.4 -3 L7 8 L7 30.5 L-7 30.5 L-7 8 Z" fill={`url(#${uid}s)`} stroke="rgba(255,255,255,.3)" strokeWidth=".7" strokeLinejoin="round" />
                    <rect x="-5.2" y="12" width="10.4" height="16.5" rx="1.7" fill="#e6b54a" />
                    <rect x="-5.2" y="12" width="10.4" height="4.4" rx="1.7" fill="rgba(255,255,255,.42)" />
                    <rect x="-1.3" y="26.5" width="2.6" height="5" rx=".6" fill="#f4f5f7" />
                    <path d="M7 14 C 13.5 13, 17.5 9, 19.5 2.5" fill="none" stroke="#c9ccd1" strokeWidth="1.9" strokeLinecap="round" />
                    <circle cx="19.5" cy="2.5" r="2.3" fill="#eceef0" />
                  </g>
                  {/* the pivot's cap */}
                  <circle r="12" fill="#101114" stroke="rgba(255,255,255,.18)" strokeWidth=".7" />
                  <circle r="8.6" fill={`url(#${uid}p)`} />
                  <circle r="3" fill="#2b2c31" />
                </g>
              </svg>
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}
