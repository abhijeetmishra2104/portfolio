// The music's engine: one <audio> element, a playlist that loops, and a tiny
// store the UI subscribes to.
//
// The site opens silent. Music starts only when the visitor asks for it, by
// putting the needle on the record player under the nav (ui/Turntable.tsx);
// afterwards the keyboard's media keys work too. Only the chosen track is
// remembered between visits.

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

export const TRACKS: Track[] =
  content.music.tracks.length > 0 ? [...content.music.tracks] : import.meta.env.DEV ? DEV_TRACKS : [];

const KEY_TRACK = 'studio.track';
const VOLUME = 0.55;

export interface MusicState {
  index: number;
  playing: boolean;
  /** The visitor has started the music at least once this visit. */
  started: boolean;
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
  started: false,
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
/** Where to start the track from once its length is known (0–1), or -1. */
let pending = -1;

function el() {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = 'none';
  audio.src = TRACKS[state.index].src;
  audio.addEventListener('play', () => set({ playing: true, started: true, error: false }));
  audio.addEventListener('pause', () => set({ playing: false }));
  audio.addEventListener('ended', () => select(state.index + 1, true));
  audio.addEventListener('error', () => set({ playing: false, error: true }));
  return audio;
}

/**
 * Ramp the volume. Runs on a timer, not animation frames: browsers pause
 * animation frames in background tabs, which would leave the next track
 * silent when one ends while the visitor is in another tab.
 */
function fadeTo(target: number, ms: number, then?: () => void) {
  const a = el();
  clearInterval(fade);
  const from = a.volume;
  const t0 = performance.now();
  const step = () => {
    // Clamped: the volume must stay within 0–1 or the browser throws.
    const k = Math.min(1, Math.max(0, (performance.now() - t0) / ms));
    a.volume = Math.min(1, Math.max(0, from + (target - from) * k));
    if (k >= 1) {
      clearInterval(fade);
      then?.();
    }
  };
  fade = window.setInterval(step, 30);
  step();
}

export function play() {
  if (!TRACKS.length) return;
  const a = el();
  // A fade-out still running would pause the track just as it restarts.
  clearInterval(fade);
  a.volume = 0;
  a.play().then(
    () => fadeTo(VOLUME, 1600),
    () => set({ playing: false }),
  );
}

export function pause() {
  if (!audio) return;
  fadeTo(0, 250, () => audio?.pause());
  set({ playing: false });
}

export const toggle = () => (state.playing ? pause() : play());

/** How far through the current track the music is, 0–1 (0 until its length is known). */
export function progress() {
  if (pending >= 0) return pending;
  return audio && audio.duration > 0 ? Math.min(1, audio.currentTime / audio.duration) : 0;
}

/** Play the current track from a point in it, 0–1: where the needle was set down. */
export function playAt(at: number) {
  if (!TRACKS.length) return;
  const a = el();
  const to = Math.min(0.98, Math.max(0, at));
  if (a.duration > 0) a.currentTime = to * a.duration;
  else {
    // Nothing of the track has loaded yet: go there when its length arrives.
    pending = to;
    a.addEventListener(
      'loadedmetadata',
      () => {
        if (pending >= 0 && a.duration > 0) a.currentTime = pending * a.duration;
        pending = -1;
      },
      { once: true },
    );
  }
  play();
}

/** Switch to track i (wrapping); keeps playing if it was, or if `autoplay`. */
export function select(i: number, autoplay = false) {
  if (!TRACKS.length) return;
  const index = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
  const a = el();
  const keep = autoplay || state.playing;
  write(KEY_TRACK, String(index));
  pending = -1;
  set({ index, error: false });
  a.src = TRACKS[index].src;
  updateSession();
  if (keep) play();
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

let wired = false;
/** Call once, as the page starts: wire the media keys. Nothing plays until asked. */
export function initMusic() {
  if (wired || !TRACKS.length) return;
  wired = true;
  updateSession();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', play);
    navigator.mediaSession.setActionHandler('pause', pause);
    navigator.mediaSession.setActionHandler('nexttrack', next);
    navigator.mediaSession.setActionHandler('previoustrack', prev);
  }
}
