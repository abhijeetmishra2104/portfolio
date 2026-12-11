// The music studio's engine: one <audio> element, a playlist that loops, and a
// tiny store the UI subscribes to.
//
// The music tries to start, fading in, the moment the page starts loading.
// Browsers refuse sound until the visitor has clicked, tapped or pressed a key
// (unless they already trust the site); then it starts on the first such
// gesture, and the loader ends on an "Enter with sound" button so that gesture
// comes straight away. A pause on an earlier visit is remembered and respected.

import { content } from '../content';

export interface Track {
  title: string;
  artist: string;
  src: string;
}

/**
 * Test tones for the dev server only, until real songs are added to
 * content.music.tracks. Generate them with: npm run audio:dev
 */
const DEV_TRACKS: Track[] = [
  { title: 'Test tone — Drift', artist: 'Dev', src: '/audio/dev/drift.mp3' },
  { title: 'Test tone — Orbit', artist: 'Dev', src: '/audio/dev/orbit.mp3' },
  { title: 'Test tone — Nebula', artist: 'Dev', src: '/audio/dev/nebula.mp3' },
];

/**
 * A playlist kept on this machine only (src/local/tracks.json, files in
 * public/audio/local/, both git-ignored), for songs that can't be published.
 * The dev server uses it ahead of the test tones; builds never include it.
 */
const LOCAL_TRACKS: Track[] = import.meta.env.DEV
  ? (Object.values(import.meta.glob<Track[]>('../local/tracks.json', { eager: true, import: 'default' }))[0] ?? [])
  : [];

export const TRACKS: Track[] =
  content.music.tracks.length > 0
    ? [...content.music.tracks]
    : LOCAL_TRACKS.length > 0
      ? LOCAL_TRACKS
      : import.meta.env.DEV
        ? DEV_TRACKS
        : [];

const KEY_PAUSED = 'studio.paused';
const KEY_TRACK = 'studio.track';
const VOLUME = 0.55;

export interface MusicState {
  index: number;
  playing: boolean;
  /** No gesture yet: the music is waiting for the first click, tap or key. */
  waiting: boolean;
  /** The browser refused to start the music without a gesture. */
  blocked: boolean;
  error: boolean;
}

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode: nothing to remember */
  }
};

const saved = Number(read(KEY_TRACK));
let state: MusicState = {
  index: Number.isInteger(saved) && saved >= 0 && saved < TRACKS.length ? saved : 0,
  playing: false,
  waiting: TRACKS.length > 0,
  blocked: false,
  error: false,
};
const listeners = new Set<(s: MusicState) => void>();
const set = (patch: Partial<MusicState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
};

export const getMusic = () => state;
export function onMusic(fn: (s: MusicState) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

let audio: HTMLAudioElement | null = null;
let fade = 0;

function el() {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = 'none';
  audio.src = TRACKS[state.index].src;
  audio.addEventListener('play', () => set({ playing: true, waiting: false, error: false }));
  audio.addEventListener('pause', () => set({ playing: false }));
  audio.addEventListener('ended', () => select(state.index + 1, true));
  audio.addEventListener('error', () => set({ playing: false, error: true }));
  return audio;
}

function fadeTo(target: number, ms: number, then?: () => void) {
  const a = el();
  cancelAnimationFrame(fade);
  const from = a.volume;
  const t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    a.volume = from + (target - from) * k;
    if (k < 1) fade = requestAnimationFrame(step);
    else then?.();
  };
  fade = requestAnimationFrame(step);
}

export function play() {
  if (!TRACKS.length) return;
  const a = el();
  write(KEY_PAUSED, '0');
  a.volume = 0;
  a.play().then(
    () => fadeTo(VOLUME, 1600),
    () => set({ playing: false }),
  );
}

export function pause() {
  if (!audio) return;
  write(KEY_PAUSED, '1');
  fadeTo(0, 250, () => audio?.pause());
  set({ playing: false, waiting: false });
}

export const toggle = () => (state.playing ? pause() : play());

/** Switch to track i (wrapping); keeps playing if it was, or if `autoplay`. */
export function select(i: number, autoplay = false) {
  if (!TRACKS.length) return;
  const index = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
  const a = el();
  const keep = autoplay || state.playing || state.waiting;
  write(KEY_TRACK, String(index));
  set({ index, error: false });
  a.src = TRACKS[index].src;
  updateSession();
  if (keep && !(state.waiting && read(KEY_PAUSED) === '1')) play();
}

export const next = () => select(state.index + 1);
export const prev = () => select(state.index - 1);

function updateSession() {
  if (!('mediaSession' in navigator)) return;
  const t = TRACKS[state.index];
  navigator.mediaSession.metadata = new MediaMetadata({
    title: t.title,
    artist: t.artist || content.name,
    album: `${content.name} — studio`,
    artwork: [
      { src: '/brand/logo-96.png', sizes: '96x96', type: 'image/png' },
      { src: '/brand/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  });
}

let started = false;
/**
 * Call once, as the page starts: try to start the music straight away, fall
 * back to the first gesture, and wire the media keys.
 */
export function initMusic() {
  if (started || !TRACKS.length) return;
  started = true;
  updateSession();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', play);
    navigator.mediaSession.setActionHandler('pause', pause);
    navigator.mediaSession.setActionHandler('nexttrack', next);
    navigator.mediaSession.setActionHandler('previoustrack', prev);
  }
  if (read(KEY_PAUSED) === '1') {
    set({ waiting: false, blocked: false });
    return;
  }
  // The events browsers count as a gesture that may start sound.
  const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;
  const kick = (e: Event) => {
    // The studio's own buttons handle themselves.
    if (e.target instanceof Element && e.target.closest('[data-studio]')) return;
    if (!state.waiting) return off();
    attempt();
  };
  const off = () => GESTURES.forEach((g) => window.removeEventListener(g, kick, true));
  // Dev only: ?autoplay=block behaves like a browser that refuses sound until a click.
  let simulateBlock = import.meta.env.DEV && new URLSearchParams(location.search).get('autoplay') === 'block';
  const attempt = () => {
    const a = el();
    a.volume = 0;
    const tryPlay = simulateBlock ? Promise.reject(new Error('blocked (simulated)')) : a.play();
    simulateBlock = false; // the next attempt comes from a gesture
    tryPlay.then(
      () => {
        off();
        write(KEY_PAUSED, '0');
        set({ blocked: false });
        fadeTo(VOLUME, 1600);
      },
      () => {
        // Not allowed yet: wait for a gesture.
        if (state.waiting) set({ blocked: true });
      },
    );
  };
  GESTURES.forEach((g) => window.addEventListener(g, kick, true));
  attempt(); // right away: many browsers allow it, especially on a return visit
}

/** The loader's "Enter without sound": no music now, and remembered as a pause. */
export function declineMusic() {
  write(KEY_PAUSED, '1');
  set({ waiting: false, blocked: false });
}
