import * as THREE from 'three';
import { Text } from 'troika-three-text';
import type { Project } from '../../content';
import { FONT_DISPLAY, FONT_ITALIC } from '../../lib/fonts';
import { hash } from '../../lib/math';
import { CARD_ANGLE, CARD_RADIUS, CARD_STEP, spineOffset, WORK_COUNT } from '../../lib/work';
import type { SpineUniforms } from './Spine';

export const CARD_W = 2.7;
export const CARD_H = 1.66;

const vert = /* glsl */ `
varying vec2 vUv;
varying vec3 vW;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const frag = /* glsl */ `
uniform sampler2D tImage;
uniform float uImageAspect;
uniform float uCardAspect;
uniform float uActive;
uniform float uReveal;
uniform float uTime;
uniform float uSeed;
uniform vec3 uTint;
uniform vec3 uFog;
uniform float uFogDensity;
varying vec2 vUv;
varying vec3 vW;

float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float hash12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 p = (vUv - 0.5) * vec2(uCardAspect, 1.0);
  float d = sdRound(p, vec2(uCardAspect * 0.5, 0.5), 0.07);
  if (d > 0.0) discard;
  float edge = smoothstep(-0.035, 0.0, d);

  // Cover-fit the image, drifting slowly.
  vec2 uv = vUv - 0.5;
  float ra = uCardAspect / uImageAspect;
  if (ra > 1.0) uv.y /= ra; else uv.x *= ra;
  uv = uv * 0.92 + 0.5 + vec2(sin(uTime * 0.11 + uSeed) * 0.02, cos(uTime * 0.09 + uSeed) * 0.015);

  // Glitch slices while the card wakes up.
  float wake = clamp(uReveal, 0.0, 1.0);
  float slice = floor(vUv.y * 24.0 + floor(uTime * 18.0));
  float g = (1.0 - wake) * step(0.72, hash12(vec2(slice, uSeed)));
  uv.x += g * (hash12(vec2(slice, 3.0)) - 0.5) * 0.12;

  // Away from the front, cards are soft and sunk in colour. In front the
  // screenshot is the point: sharp, in its own colours, the fringing almost gone.
  float lod = mix(4.5, 0.0, uActive);
  float fringe = mix(0.003, 0.0006, uActive) + g * 0.01;
  vec3 img;
  img.r = textureLod(tImage, uv + vec2(fringe, 0.0), lod).r;
  img.g = textureLod(tImage, uv, lod).g;
  img.b = textureLod(tImage, uv - vec2(fringe, 0.0), lod).b;

  float lum = dot(img, vec3(0.299, 0.587, 0.114));
  vec3 graded = mix(vec3(lum) * uTint * 1.4, img, mix(0.12, 1.0, uActive));
  graded *= mix(0.22, 0.92, uActive);
  graded /= 1.0 + graded * mix(0.55, 0.3, uActive); // soft shoulder: light screenshots must not glow

  // Glass: a dark caption band for the text, a sheen, a lit rim and scanlines.
  vec3 col = graded;
  float band = smoothstep(-0.1, -0.2, p.y);
  col = mix(col, uTint * 0.05 + vec3(0.025, 0.028, 0.045) + graded * 0.12, band * 0.92);
  col += uTint * band * 0.04 * (0.5 + 0.5 * sin(vUv.x * 3.0 + uTime));
  float sheen = smoothstep(0.35, 0.0, abs(p.x + p.y * 0.8 - 0.6 + sin(uTime * 0.2 + uSeed) * 0.4));
  col += vec3(0.9, 0.9, 1.0) * sheen * mix(0.06, 0.025, uActive);
  col += mix(uTint, vec3(1.0), 0.5) * edge * mix(0.25, 0.9, uActive);
  col *= 1.0 - mix(0.06, 0.02, uActive) * (1.0 - sin(vUv.y * 420.0)); // scanlines, faint on the card in front

  if (!gl_FrontFacing) {
    // From behind: dark tinted glass with a faint rim.
    col = uTint * 0.05 + vec3(0.02, 0.025, 0.035) + mix(uTint, vec3(1.0), 0.4) * edge * 0.35;
  }

  float dist = length(cameraPosition - vW);
  col = mix(col, uFog, 1.0 - exp(-dist * dist * uFogDensity * uFogDensity));
  gl_FragColor = vec4(col, 1.0);
}`;

const TINTS = ['#ff4fa3', '#38e0d0', '#a35cff', '#6f8bff', '#ff8a5c', '#d14cff', '#3fd38a', '#ffcc4d', '#ff6a8a', '#7ad7ff'];
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/+-:;!?';

export interface Card {
  group: THREE.Group;
  uniforms: Record<string, THREE.IUniform>;
  title: Text;
  meta: Text;
  index: Text;
  project: Project;
  /** 0..1 how much this card is "the one in front" (damped). */
  active: number;
  /** Time left in the title's decode, in seconds (0 = settled). */
  decode: number;
  lastScramble: number;
}

function makeText(font: string, size: number, color: string) {
  const t = new Text();
  t.font = font;
  t.fontSize = size;
  t.color = color;
  t.anchorX = 'left';
  t.anchorY = 'bottom';
  t.material = new THREE.MeshBasicMaterial({ side: THREE.FrontSide, transparent: true, depthWrite: false });
  return t;
}

export function makeCards(projects: readonly Project[], textures: THREE.Texture[], fog: SpineUniforms): Card[] {
  const geo = new THREE.PlaneGeometry(CARD_W, CARD_H);
  const off = { x: 0, z: 0 };
  return projects.map((project, i) => {
    const tex = textures[i];
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const img = tex.image as { width: number; height: number };
    const uniforms: Record<string, THREE.IUniform> = {
      tImage: { value: tex },
      uImageAspect: { value: img.width / img.height },
      uCardAspect: { value: CARD_W / CARD_H },
      uActive: { value: 0 },
      uReveal: { value: 1 },
      uSeed: { value: hash(i * 3.3) * 10 },
      uTint: { value: new THREE.Color(TINTS[i % TINTS.length]) },
      uTime: fog.uTime,
      uFog: fog.uFog,
      uFogDensity: fog.uFogDensity,
    };
    const plane = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, side: THREE.DoubleSide }),
    );

    const group = new THREE.Group();
    const a = i * CARD_ANGLE;
    const y = -i * CARD_STEP;
    spineOffset(y, off);
    group.position.set(off.x + Math.sin(a) * CARD_RADIUS, y, off.z + Math.cos(a) * CARD_RADIUS);
    group.rotation.order = 'YXZ';
    group.rotation.set((hash(i * 2.1) - 0.5) * 0.12, a + (hash(i * 4.3) - 0.5) * 0.2, (hash(i * 6.7) - 0.5) * 0.08);
    group.add(plane);

    const pad = 0.17;
    const index = makeText(FONT_ITALIC, 0.1, '#e8e6ff');
    index.text = `${String(i + 1).padStart(2, '0')} / ${String(WORK_COUNT).padStart(2, '0')}`;
    index.letterSpacing = 0.02;
    index.anchorX = 'right';
    index.position.set(CARD_W / 2 - pad, -CARD_H / 2 + pad + 0.29, 0.012);

    const meta = makeText(FONT_ITALIC, 0.1, '#d9d6ff');
    meta.text = project.kind;
    meta.letterSpacing = 0;
    meta.position.set(-CARD_W / 2 + pad, -CARD_H / 2 + pad + 0.29, 0.012);

    // Long titles shrink to stay on one line.
    const title = makeText(FONT_DISPLAY, 0.26 * Math.min(1, 15 / project.title.length), '#ffffff');
    title.text = project.title;
    title.letterSpacing = -0.01;
    title.maxWidth = CARD_W - pad * 2;
    title.position.set(-CARD_W / 2 + pad, -CARD_H / 2 + pad, 0.012);

    group.add(index, meta, title);
    for (const t of [index, meta, title]) t.sync();

    return { group, uniforms, title, meta, index, project, active: 0, decode: 0, lastScramble: 0 };
  });
}

/** Run the title's decode: real letters settle left to right through random glyphs. */
export function scrambleTitle(card: Card, t: number) {
  const word = card.project.title;
  const DURATION = 0.75;
  const done = 1 - card.decode / DURATION;
  let out = '';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const settleAt = (i / word.length) * 0.75;
    if (ch === ' ' || done >= settleAt + 0.2) out += ch;
    else {
      const g = GLYPHS[Math.floor(hash(i * 7.7 + Math.floor(t * 22)) * GLYPHS.length)];
      out += ch === ch.toLowerCase() ? g.toLowerCase() : g; // keeps the word's shape while it settles
    }
  }
  if (out !== card.title.text) {
    card.title.text = out;
    card.title.sync();
  }
}
