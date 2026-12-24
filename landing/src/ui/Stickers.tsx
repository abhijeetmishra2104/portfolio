// Original sticker set for the final beat: flat shapes with a thick white
// die-cut border, like a laptop lid's worth of stickers.

const OUT = { stroke: '#fff', strokeWidth: 7, strokeLinejoin: 'round' as const, paintOrder: 'stroke' as const };

export const STICKERS: { id: string; svg: React.ReactNode; label: string }[] = [
  {
    id: 'code',
    label: 'code tag',
    svg: (
      <svg viewBox="0 0 120 80">
        <rect x="6" y="6" width="108" height="68" rx="22" fill="#c8ff4d" {...OUT} />
        <path d="M44 26 28 40l16 14M76 26l16 14-16 14M64 22 56 58" fill="none" stroke="#0b0c10" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'bolt',
    label: 'lightning bolt',
    svg: (
      <svg viewBox="0 0 80 110">
        <path d="M48 6 12 62h24l-8 42 40-60H42z" fill="#ffd23f" {...OUT} />
        <path d="M48 6 12 62h24l-8 42 40-60H42z" fill="none" stroke="#0b0c10" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'smile',
    label: 'smiley',
    svg: (
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="42" fill="#ff6fb0" {...OUT} />
        <circle cx="37" cy="42" r="6" fill="#0b0c10" />
        <circle cx="63" cy="42" r="6" fill="#0b0c10" />
        <path d="M32 60q18 18 36 0" fill="none" stroke="#0b0c10" strokeWidth="6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'star',
    label: 'star',
    svg: (
      <svg viewBox="0 0 100 100">
        <path d="m50 6 11 29 31 2-24 19 8 30-26-17-26 17 8-30L8 37l31-2z" fill="#8b6cff" {...OUT} />
      </svg>
    ),
  },
  {
    id: 'ship',
    label: 'ship it badge',
    svg: (
      <svg viewBox="0 0 150 70">
        <rect x="6" y="6" width="138" height="58" rx="29" fill="#3de0ff" {...OUT} />
        <text x="75" y="44" textAnchor="middle" fontFamily="Instrument Sans Variable, sans-serif" fontWeight="700" fontSize="26" fill="#0b0c10">
          ship it!
        </text>
      </svg>
    ),
  },
  {
    id: 'cursor',
    label: 'cursor',
    svg: (
      <svg viewBox="0 0 80 100">
        <path d="M14 8v74l18-16 12 26 14-6-12-26 24-2z" fill="#fff" stroke="#fff" strokeWidth="10" strokeLinejoin="round" />
        <path d="M14 8v74l18-16 12 26 14-6-12-26 24-2z" fill="#0b0c10" stroke="#0b0c10" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'mug',
    label: 'coffee mug',
    svg: (
      <svg viewBox="0 0 110 110">
        <path d="M22 40h56v40a18 18 0 0 1-18 18H40a18 18 0 0 1-18-18z" fill="#ff8a3d" {...OUT} />
        <path d="M78 50h8a12 12 0 0 1 0 24h-8" fill="none" stroke="#fff" strokeWidth="14" />
        <path d="M78 50h8a12 12 0 0 1 0 24h-8" fill="none" stroke="#ff8a3d" strokeWidth="7" />
        <path d="M38 30q-6-8 0-16M52 30q-6-8 0-16M66 30q-6-8 0-16" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'braces',
    label: 'curly braces',
    svg: (
      <svg viewBox="0 0 120 90">
        <rect x="6" y="6" width="108" height="78" rx="18" fill="#0b0c10" {...OUT} />
        <text x="60" y="62" textAnchor="middle" fontFamily="Instrument Sans Variable, sans-serif" fontWeight="700" fontSize="46" fill="#c8ff4d">
          {'{ }'}
        </text>
      </svg>
    ),
  },
  {
    id: 'heart',
    label: 'heart',
    svg: (
      <svg viewBox="0 0 100 92">
        <path d="M50 86S8 60 8 32a21 21 0 0 1 42-6 21 21 0 0 1 42 6c0 28-42 54-42 54z" fill="#ff4d5e" {...OUT} />
      </svg>
    ),
  },
  {
    id: 'planet',
    label: 'planet',
    svg: (
      <svg viewBox="0 0 120 90">
        <ellipse cx="60" cy="48" rx="54" ry="14" fill="none" stroke="#fff" strokeWidth="13" transform="rotate(-14 60 48)" />
        <circle cx="60" cy="45" r="28" fill="#ffd23f" {...OUT} />
        <ellipse cx="60" cy="48" rx="54" ry="14" fill="none" stroke="#8b6cff" strokeWidth="6" strokeDasharray="70 200" strokeDashoffset="-100" transform="rotate(-14 60 48)" />
      </svg>
    ),
  },
];

/** Where each sticker sits, as % of the viewport, plus size and tilt. */
export const STICKER_LAYOUT: { x: number; y: number; w: number; r: number }[] = [
  { x: 14, y: 30, w: 8.5, r: -12 },
  { x: 84, y: 24, w: 4.8, r: 14 },
  { x: 9, y: 62, w: 6.4, r: 8 },
  { x: 72, y: 70, w: 6.2, r: -10 },
  { x: 30, y: 82, w: 9, r: 6 },
  { x: 36, y: 20, w: 4.6, r: -18 },
  { x: 90, y: 56, w: 6.6, r: 10 },
  { x: 22, y: 46, w: 7, r: 12 },
  { x: 64, y: 18, w: 5.6, r: -6 },
  { x: 86, y: 84, w: 8, r: -14 },
];
