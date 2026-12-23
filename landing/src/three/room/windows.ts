import { content } from '../../content';
import { hash } from '../../lib/math';
import { clock, MONO_FONT, roundRect, seconds, text, UI_FONT } from './canvas';

// The windows open on the desktop of the room's computer: a terminal running
// Claude Code, Docker Desktop, a browser tab playing a show and a music
// player. Each is drawn on its own canvas and redrawn a few times a second, so
// its clocks, meters and spinners move. What they say comes from
// content.desktop.
//
// They are original drawings: plain labels, with no logos, cover art or footage.

const W = 880;
const H = 600;
/** Room around the window for its shadow. */
const PAD = { x: 24, top: 18, bottom: 30 };
export const WINDOW_PX = { w: W + PAD.x * 2, h: H + PAD.top + PAD.bottom };
const BAR = 50;
const RADIUS = 18;
const TAU = Math.PI * 2;

const DIM = 'rgba(255, 255, 255, 0.45)';
const SOFT = 'rgba(255, 255, 255, 0.72)';
const WHITE = '#f4f4f6';
const GREEN = '#4ade80';
const CORAL = '#d97757';

const { terminal, containers, watching, listening } = content.desktop;

export interface DesktopWindow {
  id: string;
  /** The corner of the screen it sits in: left or right, bottom or top. */
  anchor: [-1 | 1, -1 | 1];
  /**
   * Gaps from that corner's side edge and its top or bottom edge, in
   * screen-height units (2 = full height). The top gap is the least it can be:
   * the desktop moves a window down when something sits over its corner.
   */
  gap: [number, number];
  /** Width on screen, in the same units; the height follows the canvas. */
  width: number;
  /** Draw the window at time t (seconds). */
  draw: (g: CanvasRenderingContext2D, t: number) => void;
}

// ---------------------------------------------------------------------------
// Shared pieces

/** A window: shadow, rounded body, its content clipped to the shape, a hairline edge. */
function frame(g: CanvasRenderingContext2D, body: string, draw: () => void) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, WINDOW_PX.w, WINDOW_PX.h);
  g.translate(PAD.x, PAD.top);
  g.save();
  g.shadowColor = 'rgba(0, 0, 0, 0.5)';
  g.shadowBlur = 24;
  g.shadowOffsetY = 9;
  g.fillStyle = body;
  roundRect(g, 0, 0, W, H, RADIUS);
  g.fill();
  g.restore();
  g.save();
  roundRect(g, 0, 0, W, H, RADIUS);
  g.clip();
  draw();
  g.restore();
  g.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  g.lineWidth = 1.5;
  roundRect(g, 0.75, 0.75, W - 1.5, H - 1.5, RADIUS);
  g.stroke();
}

function dot(g: CanvasRenderingContext2D, x: number, y: number, color: string, r = 5) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

/** The three window buttons. */
function lights(g: CanvasRenderingContext2D) {
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => dot(g, 26 + i * 24, BAR / 2, c, 7));
}

function titleBar(g: CanvasRenderingContext2D, title: string, fill: string) {
  g.fillStyle = fill;
  g.fillRect(0, 0, W, BAR);
  lights(g);
  text(g, title, W / 2, BAR / 2 + 1, `500 20px ${UI_FONT}`, SOFT, 'center');
  g.fillStyle = 'rgba(255, 255, 255, 0.08)';
  g.fillRect(0, BAR - 1, W, 1);
}

/** Bars that bounce while something plays; they stand on baseY. */
function bars(g: CanvasRenderingContext2D, x: number, baseY: number, t: number, color: string, h = 18) {
  g.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const hh = h * (0.3 + 0.7 * Math.abs(Math.sin(t * (5.5 + i * 1.7) + i * 1.3)));
    g.fillRect(x + i * 7, baseY - hh, 4, hh);
  }
}

/** A progress track with its filled part and a knob. */
function progress(g: CanvasRenderingContext2D, x: number, y: number, w: number, k: number, color: string) {
  g.fillStyle = 'rgba(255, 255, 255, 0.24)';
  roundRect(g, x, y - 2.5, w, 5, 2.5);
  g.fill();
  g.fillStyle = color;
  roundRect(g, x, y - 2.5, Math.max(5, w * k), 5, 2.5);
  g.fill();
  dot(g, x + w * k, y, '#ffffff', 6.5);
}

function poly(g: CanvasRenderingContext2D, points: [number, number][]) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

// ---------------------------------------------------------------------------
// Terminal: a Claude Code session

/** An eight-armed spark. */
function spark(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, turn = 0) {
  g.save();
  g.translate(cx, cy);
  g.rotate(turn);
  g.strokeStyle = color;
  g.lineWidth = r * 0.34;
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 4);
    g.beginPath();
    g.moveTo(-r, 0);
    g.lineTo(r, 0);
    g.stroke();
  }
  g.restore();
}

/** The corner that joins a tool call to its result. */
function elbow(g: CanvasRenderingContext2D, x: number, y: number) {
  g.strokeStyle = DIM;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y - 11);
  g.lineTo(x, y);
  g.lineTo(x + 13, y);
  g.stroke();
}

function drawTerminal(g: CanvasRenderingContext2D, t: number) {
  frame(g, '#0b0c11', () => {
    titleBar(g, `claude — ${terminal.cwd}`, '#1a1b24');
    const x = 28;
    const LINE = 33;
    const font = `400 21px ${MONO_FONT}`;
    const bold = `600 21px ${MONO_FONT}`;

    let y = BAR + 22;
    g.strokeStyle = CORAL;
    g.lineWidth = 2;
    roundRect(g, x, y, 480, 84, 10);
    g.stroke();
    spark(g, x + 28, y + 28, 9, CORAL);
    text(g, 'Welcome to Claude Code', x + 50, y + 29, `600 22px ${MONO_FONT}`, WHITE);
    text(g, `cwd: ${terminal.cwd}`, x + 22, y + 59, `400 19px ${MONO_FONT}`, DIM);
    y += 84 + 34;

    // A loop: the last step runs for a few seconds, then lands, then starts over.
    const phase = t % 9;
    const running = phase < 3.4;

    text(g, '>', x, y, font, DIM);
    text(g, terminal.ask, x + 26, y, font, WHITE);
    y += LINE + 6;
    dot(g, x + 6, y, WHITE);
    text(g, terminal.reply, x + 26, y, font, '#d9d9e0');
    terminal.steps.forEach((step, i) => {
      const busy = running && i === terminal.steps.length - 1;
      y += LINE + 6;
      dot(g, x + 6, y, busy ? (Math.floor(t * 2.5) % 2 ? CORAL : 'rgba(217, 119, 87, 0.35)') : GREEN);
      text(g, step.tool, x + 26, y, bold, WHITE);
      y += LINE;
      elbow(g, x + 30, y);
      text(g, busy ? 'Running…' : step.result, x + 56, y, font, DIM);
      if (step.added) {
        y += LINE;
        g.fillStyle = 'rgba(74, 222, 128, 0.16)';
        g.fillRect(x + 56, y - 15, W - x - 56 - 28, 30);
        text(g, step.added, x + 64, y, font, '#b4f5c8');
      }
    });
    y += LINE + 8;
    if (running) {
      spark(g, x + 8, y, 8, CORAL, Math.floor(t * 5) * 0.4);
      text(g, `${terminal.working}… (${Math.floor(phase) + 9}s · esc to interrupt)`, x + 26, y, font, CORAL);
    } else {
      dot(g, x + 6, y, WHITE);
      text(g, terminal.done, x + 26, y, font, '#d9d9e0');
    }

    // The prompt box, its cursor blinking.
    const by = H - 96;
    g.fillStyle = 'rgba(255, 255, 255, 0.05)';
    g.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    g.lineWidth = 2;
    roundRect(g, x - 6, by, W - 2 * (x - 6), 50, 10);
    g.fill();
    g.stroke();
    text(g, '>', x + 10, by + 26, font, DIM);
    if (Math.floor(t * 2) % 2 === 0) {
      g.fillStyle = WHITE;
      g.fillRect(x + 34, by + 14, 11, 23);
    }
    text(g, '? for shortcuts', x, H - 24, `400 18px ${MONO_FONT}`, DIM);
  });
}

// ---------------------------------------------------------------------------
// Docker Desktop: the containers that are up

function drawDocker(g: CanvasRenderingContext2D, t: number) {
  frame(g, '#111624', () => {
    titleBar(g, 'Docker Desktop', '#1b2338');
    const SIDE = 196;
    g.fillStyle = '#0d1220';
    g.fillRect(0, BAR, SIDE, H - BAR);
    ['Containers', 'Images', 'Volumes', 'Builds'].forEach((label, i) => {
      const y = BAR + 44 + i * 46;
      if (i === 0) {
        g.fillStyle = 'rgba(47, 140, 255, 0.22)';
        roundRect(g, 12, y - 19, SIDE - 24, 38, 9);
        g.fill();
      }
      text(g, label, 30, y + 1, `${i === 0 ? 600 : 400} 19px ${UI_FONT}`, i === 0 ? '#ffffff' : 'rgba(255, 255, 255, 0.6)');
    });

    const x = SIDE + 28;
    const right = W - 28;
    text(g, 'Containers', x, BAR + 42, `600 26px ${UI_FONT}`, '#ffffff');
    const chip = `${containers.length} running`;
    g.font = `600 17px ${UI_FONT}`;
    const cw = g.measureText(chip).width + 46;
    g.fillStyle = 'rgba(74, 222, 128, 0.14)';
    roundRect(g, right - cw, BAR + 26, cw, 32, 16);
    g.fill();
    dot(g, right - cw + 18, BAR + 42, GREEN);
    text(g, chip, right - cw + 32, BAR + 43, `600 17px ${UI_FONT}`, GREEN);

    const head = BAR + 92;
    const label = `600 14px ${UI_FONT}`;
    text(g, 'NAME', x + 22, head, label, DIM);
    text(g, 'STATUS', x + 352, head, label, DIM);
    text(g, 'CPU', right, head, label, DIM, 'right');
    g.fillStyle = 'rgba(255, 255, 255, 0.1)';
    g.fillRect(x, head + 16, right - x, 1);

    let total = 0;
    containers.forEach((c, i) => {
      const y = head + 50 + i * 58;
      // The load wanders a little around each container's resting share.
      const cpu = c.cpu * (1 + 0.3 * Math.sin(t * 1.7 + i * 2.3));
      total += cpu;
      g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2.4 + i) ** 2;
      dot(g, x + 6, y - 9, GREEN, 5.5);
      g.globalAlpha = 1;
      text(g, c.name, x + 22, y - 9, `500 20px ${UI_FONT}`, '#ffffff');
      text(g, c.image, x + 22, y + 14, `400 16px ${MONO_FONT}`, DIM);
      text(g, 'Running', x + 352, y, `500 18px ${UI_FONT}`, GREEN);
      g.fillStyle = 'rgba(255, 255, 255, 0.12)';
      roundRect(g, right - 160, y - 3, 76, 6, 3);
      g.fill();
      g.fillStyle = '#2f8cff';
      roundRect(g, right - 160, y - 3, Math.max(6, 76 * Math.min(1, cpu / 6)), 6, 3);
      g.fill();
      text(g, `${cpu.toFixed(1)}%`, right, y, `500 18px ${MONO_FONT}`, '#ffffff', 'right');
    });

    const fy = H - 46;
    g.fillStyle = '#0d1220';
    g.fillRect(0, fy, W, 46);
    g.fillStyle = 'rgba(255, 255, 255, 0.08)';
    g.fillRect(0, fy, W, 1);
    dot(g, 26, fy + 23, GREEN);
    text(g, 'Engine running', 40, fy + 24, `500 17px ${UI_FONT}`, SOFT);
    text(g, `CPU ${total.toFixed(1)}%  ·  RAM 2.41 GB`, right, fy + 24, `400 16px ${MONO_FONT}`, DIM, 'right');
  });
}

// ---------------------------------------------------------------------------
// Browser: one tab playing a show

/** A camper parked in the scrub, rocking a little, dust drifting off behind it. */
function camper(g: CanvasRenderingContext2D, cx: number, base: number, t: number) {
  const by = base + Math.sin(t * 2.1) * 0.8;
  g.fillStyle = 'rgba(40, 20, 0, 0.28)';
  g.beginPath();
  g.ellipse(cx + 6, base + 3, 104, 9, 0, 0, TAU);
  g.fill();
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.25 + i / 3) % 1;
    g.fillStyle = `rgba(240, 214, 165, ${(0.4 * (1 - k)).toFixed(3)})`;
    g.beginPath();
    g.ellipse(cx - 100 - k * 90, by - 12 - k * 22, 14 + k * 26, 8 + k * 12, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#d7cfba';
  g.fillRect(cx - 24, by - 86, 34, 8);
  g.fillStyle = '#ece4cf';
  roundRect(g, cx - 86, by - 80, 150, 62, 8);
  g.fill();
  roundRect(g, cx + 52, by - 58, 50, 40, 7);
  g.fill();
  g.fillStyle = '#b8672e';
  g.fillRect(cx - 86, by - 46, 188, 8);
  g.fillStyle = '#7a8f6a';
  g.fillRect(cx - 86, by - 35, 188, 4);
  g.fillStyle = '#2c3a45';
  g.fillRect(cx - 72, by - 72, 34, 19);
  g.fillRect(cx - 28, by - 72, 34, 19);
  g.fillRect(cx + 68, by - 54, 28, 13);
  g.fillStyle = 'rgba(0, 0, 0, 0.18)';
  g.fillRect(cx + 18, by - 72, 2, 50);
  for (const wx of [cx - 50, cx + 66]) {
    dot(g, wx, by - 12, '#1b1b1b', 13);
    dot(g, wx, by - 12, '#8a8a8a', 5);
  }
}

/** The picture: an open desert under a wide sky. An original drawing, not a frame of the show. */
function desert(g: CanvasRenderingContext2D, y: number, h: number, t: number) {
  g.save();
  g.beginPath();
  g.rect(0, y, W, h);
  g.clip();
  const horizon = y + h * 0.56;
  let grad = g.createLinearGradient(0, y, 0, horizon);
  grad.addColorStop(0, '#5f9fca');
  grad.addColorStop(0.7, '#bcd9e6');
  grad.addColorStop(1, '#f4e3b5');
  g.fillStyle = grad;
  g.fillRect(0, y, W, horizon - y);
  // Thin cloud, drifting.
  g.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (let i = 0; i < 4; i++) {
    const cx = (hash(i + 3) * W + t * (3 + i)) % (W + 240) - 120;
    g.beginPath();
    g.ellipse(cx, y + 60 + hash(i + 9) * 90, 80 + hash(i) * 70, 7 + hash(i + 5) * 6, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#8f7a8c';
  poly(g, [
    [0, horizon],
    [60, horizon - 38],
    [150, horizon - 22],
    [250, horizon - 64],
    [340, horizon - 30],
    [470, horizon - 52],
    [560, horizon - 20],
    [700, horizon - 46],
    [W, horizon - 28],
    [W, horizon],
  ]);
  g.fillStyle = '#b4583a';
  poly(g, [
    [40, horizon],
    [70, horizon - 58],
    [250, horizon - 58],
    [290, horizon],
  ]);
  g.fillStyle = '#a34f35';
  poly(g, [
    [640, horizon],
    [660, horizon - 34],
    [790, horizon - 34],
    [815, horizon],
  ]);
  grad = g.createLinearGradient(0, horizon, 0, y + h);
  grad.addColorStop(0, '#e2b56a');
  grad.addColorStop(1, '#b6732f');
  g.fillStyle = grad;
  g.fillRect(0, horizon, W, y + h - horizon);
  // A dirt road running off to the horizon.
  g.fillStyle = 'rgba(245, 222, 170, 0.55)';
  poly(g, [
    [W * 0.06, y + h],
    [W * 0.4, y + h],
    [W * 0.5, horizon],
    [W * 0.48, horizon],
  ]);
  g.fillStyle = '#6f6a3c';
  for (let i = 0; i < 30; i++) {
    const d = Math.pow(hash(i + 50), 1.5);
    const s = 3 + d * 10;
    g.beginPath();
    g.ellipse(hash(i) * W, horizon + 12 + d * (y + h - horizon - 44), s * 1.6, s * 0.7, 0, 0, TAU);
    g.fill();
  }
  camper(g, W * 0.68, horizon + h * 0.2, t);
  // A warm grade over everything, and cinema bars.
  g.fillStyle = 'rgba(255, 190, 70, 0.12)';
  g.fillRect(0, y, W, h);
  g.fillStyle = '#000000';
  g.fillRect(0, y, W, 26);
  g.fillRect(0, y + h - 26, W, 26);
  g.restore();
}

function drawBrowser(g: CanvasRenderingContext2D, t: number) {
  frame(g, '#15161d', () => {
    // The tab strip: the playing tab, and two quiet ones.
    g.fillStyle = '#1c1d27';
    g.fillRect(0, 0, W, BAR);
    lights(g);
    const tab = { x: 104, w: 322 };
    const mid = BAR / 2 + 3;
    g.fillStyle = '#2b2c3a';
    roundRect(g, tab.x, 8, tab.w, BAR + 10, 12);
    g.fill();
    bars(g, tab.x + 18, mid + 9, t, GREEN, 17);
    text(g, `${watching.show} · ${watching.episode}`, tab.x + 46, mid, `500 19px ${UI_FONT}`, '#ffffff');
    text(g, '×', tab.x + tab.w - 22, mid, `400 22px ${UI_FONT}`, DIM, 'center');
    text(g, 'GitHub', tab.x + tab.w + 26, mid, `400 19px ${UI_FONT}`, 'rgba(255, 255, 255, 0.55)');
    text(g, 'localhost:5180', tab.x + tab.w + 132, mid, `400 19px ${UI_FONT}`, 'rgba(255, 255, 255, 0.55)');
    text(g, '+', W - 30, mid, `400 24px ${UI_FONT}`, DIM, 'center');

    // The address row.
    const ay = BAR + 22;
    g.fillStyle = '#2b2c3a';
    g.fillRect(0, BAR, W, 44);
    g.strokeStyle = SOFT;
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const [cx, dir] of [
      [30, -1],
      [62, 1],
    ]) {
      g.beginPath();
      g.moveTo(cx + 4 * dir, ay - 8);
      g.lineTo(cx - 4 * dir, ay);
      g.lineTo(cx + 4 * dir, ay + 8);
      g.stroke();
    }
    g.beginPath();
    g.arc(94, ay, 8, 0.6, TAU - 0.5);
    g.stroke();
    g.fillStyle = '#17181f';
    roundRect(g, 122, BAR + 7, W - 122 - 24, 30, 15);
    g.fill();
    g.fillStyle = DIM;
    roundRect(g, 137, ay - 2, 12, 10, 2);
    g.fill();
    g.strokeStyle = DIM;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(143, ay - 2, 4, Math.PI, 0);
    g.stroke();
    const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    text(g, `watch / ${slug(watching.show)} / ${slug(watching.episode)}`, 160, ay + 1, `400 17px ${UI_FONT}`, SOFT);

    // The player.
    const y0 = BAR + 44;
    desert(g, y0, H - y0, t);
    g.save();
    g.shadowColor = 'rgba(0, 0, 0, 0.65)';
    g.shadowBlur = 10;
    text(g, watching.show, 28, y0 + 60, `700 27px ${UI_FONT}`, '#ffffff');
    text(g, `${watching.episode} · ${watching.title}`, 28, y0 + 91, `400 18px ${UI_FONT}`, 'rgba(255, 255, 255, 0.88)');
    g.restore();
    const scrim = g.createLinearGradient(0, H - 150, 0, H);
    scrim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    scrim.addColorStop(1, 'rgba(0, 0, 0, 0.82)');
    g.fillStyle = scrim;
    g.fillRect(0, H - 150, W, 150);

    const total = seconds(watching.length);
    const now = Math.min(total, seconds(watching.at) + t);
    progress(g, 28, H - 62, W - 56, now / total, '#e5484d');
    const cy = H - 30;
    // It is playing, so the button offers "pause".
    g.fillStyle = '#ffffff';
    g.fillRect(30, cy - 9, 5, 18);
    g.fillRect(40, cy - 9, 5, 18);
    text(g, `${clock(now)} / ${watching.length}`, 66, cy + 1, `500 18px ${MONO_FONT}`, '#ffffff');
    text(g, 'CC', W - 84, cy + 1, `600 16px ${UI_FONT}`, '#ffffff', 'center');
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      g.beginPath();
      g.moveTo(W - 38 + sx * 9, cy + sy * 3);
      g.lineTo(W - 38 + sx * 9, cy + sy * 9);
      g.lineTo(W - 38 + sx * 3, cy + sy * 9);
      g.stroke();
    }
  });
}

// ---------------------------------------------------------------------------
// Music: what is playing, and what is next

const SPOT = '#1ed760';
const COVERS: [string, string][] = [
  ['#ff8a3d', '#8b2fd6'],
  ['#f6d365', '#fd5e53'],
  ['#7f5af0', '#2cb67d'],
  ['#3a86ff', '#0b2a5c'],
  ['#ef476f', '#ffd166'],
  ['#06d6a0', '#118ab2'],
];

/** Stand-in cover art: a two-colour wash with a record's grooves, and a glint that turns while it plays. */
function cover(g: CanvasRenderingContext2D, x: number, y: number, s: number, i: number, spin: number | null) {
  const [a, b] = COVERS[i % COVERS.length];
  const grad = g.createLinearGradient(x, y, x + s, y + s);
  grad.addColorStop(0, a);
  grad.addColorStop(1, b);
  g.save();
  roundRect(g, x, y, s, s, s * 0.08);
  g.clip();
  g.fillStyle = grad;
  g.fillRect(x, y, s, s);
  g.lineWidth = Math.max(1, s * 0.012);
  g.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  for (let k = 1; k <= 4; k++) {
    g.beginPath();
    g.arc(x + s / 2, y + s / 2, s * 0.13 * k, 0, TAU);
    g.stroke();
  }
  if (spin !== null) {
    g.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    g.lineWidth = s * 0.02;
    g.beginPath();
    g.arc(x + s / 2, y + s / 2, s * 0.39, spin, spin + 0.9);
    g.stroke();
  }
  g.fillStyle = 'rgba(0, 0, 0, 0.3)';
  g.beginPath();
  g.arc(x + s / 2, y + s / 2, s * 0.05, 0, TAU);
  g.fill();
  g.restore();
}

/** Previous (dir -1) or next (dir 1). */
function skipGlyph(g: CanvasRenderingContext2D, cx: number, cy: number, dir: 1 | -1) {
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(cx - 8 * dir, cy - 9);
  g.lineTo(cx + 5 * dir, cy);
  g.lineTo(cx - 8 * dir, cy + 9);
  g.closePath();
  g.fill();
  g.fillRect(dir > 0 ? cx + 6 : cx - 9, cy - 9, 3, 18);
}

function drawMusic(g: CanvasRenderingContext2D, t: number) {
  frame(g, '#121214', () => {
    titleBar(g, 'Spotify', '#0c0c0e');
    const now = listening.tracks[0];

    cover(g, 28, BAR + 26, 226, 0, t * 1.2);
    text(g, now.title, 28, BAR + 286, `700 27px ${UI_FONT}`, '#ffffff');
    text(g, now.artist, 28, BAR + 318, `400 19px ${UI_FONT}`, '#b3b3b3');

    const x = 290;
    const right = W - 28;
    text(g, 'PLAYLIST', x, BAR + 34, `600 13px ${UI_FONT}`, DIM);
    text(g, listening.playlist, x, BAR + 60, `700 24px ${UI_FONT}`, '#ffffff');
    listening.tracks.forEach((track, i) => {
      const y = BAR + 112 + i * 56;
      if (i === 0) {
        g.fillStyle = 'rgba(255, 255, 255, 0.08)';
        roundRect(g, x - 12, y - 25, right - x + 12, 50, 9);
        g.fill();
        bars(g, x + 1, y + 9, t, SPOT);
      } else {
        text(g, String(i + 1), x + 10, y + 1, `400 17px ${MONO_FONT}`, DIM, 'center');
      }
      cover(g, x + 34, y - 19, 38, i, null);
      text(g, track.title, x + 86, y - 9, `500 19px ${UI_FONT}`, i === 0 ? SPOT : '#ffffff');
      text(g, track.artist, x + 86, y + 13, `400 16px ${UI_FONT}`, '#b3b3b3');
      text(g, track.length, right - 12, y + 1, `400 17px ${MONO_FONT}`, DIM, 'right');
    });

    // Transport: it is playing, so the round button offers "pause".
    const by = H - 92;
    g.fillStyle = '#0a0a0c';
    g.fillRect(0, by, W, 92);
    g.fillStyle = 'rgba(255, 255, 255, 0.08)';
    g.fillRect(0, by, W, 1);
    const cx = W / 2;
    const cy = by + 31;
    skipGlyph(g, cx - 62, cy, -1);
    skipGlyph(g, cx + 62, cy, 1);
    dot(g, cx, cy, '#ffffff', 19);
    g.fillStyle = '#0a0a0c';
    g.fillRect(cx - 7, cy - 8, 5, 16);
    g.fillRect(cx + 2, cy - 8, 5, 16);
    const total = seconds(now.length);
    const at = (seconds(listening.at) + t) % total;
    const px = 150;
    const pw = W - 300;
    text(g, clock(at), px - 16, by + 70, `400 16px ${MONO_FONT}`, '#b3b3b3', 'right');
    text(g, now.length, px + pw + 16, by + 70, `400 16px ${MONO_FONT}`, '#b3b3b3');
    progress(g, px, by + 69, pw, at / total, SPOT);
  });
}

// ---------------------------------------------------------------------------

/**
 * Where the windows sit: two down each side, leaving the middle of the screen
 * open for the robot coming at the glass. The bottom pair clears the dock.
 */
export const DESKTOP_WINDOWS: DesktopWindow[] = [
  { id: 'terminal', anchor: [-1, 1], gap: [0.03, 0.085], width: 1.1, draw: drawTerminal },
  { id: 'docker', anchor: [-1, -1], gap: [0.07, 0.27], width: 0.98, draw: drawDocker },
  { id: 'browser', anchor: [1, 1], gap: [0.03, 0.085], width: 1.04, draw: drawBrowser },
  { id: 'music', anchor: [1, -1], gap: [0.08, 0.27], width: 0.9, draw: drawMusic },
];
