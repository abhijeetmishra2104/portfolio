import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useMemo } from 'react';
import { hash, lerp } from '../../lib/math';
import { spineSlope, spineZ } from '../../lib/work';
import { SNOISE } from './noise';

// An anatomical spine, built procedurally: 7 cervical, 12 thoracic (with the
// first part of each rib) and 5 lumbar vertebrae, a fused sacrum and a curled
// coccyx, following the S-curve of a real spine in profile. Front is +z, so
// the spinous processes point to -z. It glows from within: veins of light in
// the bone, discs and a spinal cord that pulse on a heartbeat, and the top of
// the neck and the rib ends crumble into embers.

export const SPINE_TOP = 9.4;
export const SPINE_BOTTOM = -29.2;

type Kind = 'C' | 'T' | 'L';
interface Vertebra {
  kind: Kind;
  /** Index within its region. */
  i: number;
  /** Centre of the body. */
  y: number;
  rb: number;
  h: number;
  kx: number;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0);
const Y = V(0, 1, 0);
const Z = V(0, 0, 1);

type Profile = (t: number) => number;
/** Tapers r0 → r1 with a rounded end and an optional knob just before it. */
const taper =
  (r0: number, r1: number, knob = 0): Profile =>
  (t) => {
    let r = lerp(r0, r1, t) * (1 + knob * Math.exp(-(((t - 0.8) / 0.09) ** 2)));
    if (t > 0.84) r *= Math.sqrt(Math.max(0, 1 - ((t - 0.84) / 0.16) ** 2));
    return r;
  };

function finish(pos: number[], idx: number[], fade: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * A tube along a smooth curve with an elliptical section (`ra` along `side`,
 * `rb` across it). The start is buried in the bone it grows from; the end
 * closes by tapering to a point.
 */
function sweep(pts: THREE.Vector3[], side: THREE.Vector3, ra: Profile, rb: Profile, fade = false, segs = 18, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const pos: number[] = [];
  const fd: number[] = [];
  const idx: number[] = [];
  const S = new THREE.Vector3();
  const N = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const P = curve.getPointAt(t);
    const T = curve.getTangentAt(t);
    S.copy(side).addScaledVector(T, -side.dot(T));
    if (S.lengthSq() < 1e-6) S.copy(Math.abs(T.y) < 0.9 ? Y : Z).addScaledVector(T, -T.y);
    S.normalize();
    N.crossVectors(T, S).normalize();
    const a = ra(t);
    const b = rb(t);
    for (let j = 0; j < radial; j++) {
      const f = (j / radial) * Math.PI * 2;
      const c = Math.cos(f) * a;
      const s = Math.sin(f) * b;
      pos.push(P.x + S.x * c + N.x * s, P.y + S.y * c + N.y * s, P.z + S.z * c + N.z * s);
      fd.push(fade ? t : 0);
    }
  }
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j;
      const b = i * radial + ((j + 1) % radial);
      const c = a + radial;
      const d = b + radial;
      idx.push(a, b, c, b, d, c);
    }
  return finish(pos, idx, fd);
}

/**
 * A vertebral body (or disc): a waisted drum, wider than deep, flattened and
 * slightly dented at the back where the spinal canal sits, with rounded rims.
 */
function bodyGeo(r: number, h: number, kx: number, back: number, waist = 0.08, rings = 10, radial = 36) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j < rings; j++) {
    const u = (j / (rings - 1)) * 2 - 1;
    let m = 1 - waist + waist * u * u;
    const au = Math.abs(u);
    if (au > 0.78) m *= 1 - 0.11 * ((au - 0.78) / 0.22) ** 2;
    for (let k = 0; k < radial; k++) {
      const f = (k / radial) * Math.PI * 2;
      const c = Math.cos(f);
      const s = Math.sin(f);
      let z = r * m * s * (s < 0 ? back : 0.97);
      if (s < 0) z += r * 0.12 * Math.pow(-s, 8);
      pos.push(r * kx * m * c, (u * h) / 2, z);
    }
  }
  const top = pos.length / 3;
  pos.push(0, (h / 2) * 0.93, 0);
  const bottom = top + 1;
  pos.push(0, (-h / 2) * 0.93, 0);
  for (let j = 0; j < rings - 1; j++)
    for (let k = 0; k < radial; k++) {
      const a = j * radial + k;
      const b = j * radial + ((k + 1) % radial);
      idx.push(a, a + radial, b, b, a + radial, b + radial);
    }
  const last = (rings - 1) * radial;
  for (let k = 0; k < radial; k++) {
    const k1 = (k + 1) % radial;
    idx.push(last + k, top, last + k1);
    idx.push(k, k1, bottom);
  }
  return finish(pos, idx, new Array(pos.length / 3).fill(0));
}

const BACK = 0.74;
const canalOf = (v: Vertebra) => (v.kind === 'C' ? v.rb * 0.82 : v.kind === 'T' ? v.rb * 0.55 : v.rb * 0.5);

/** One vertebra in its own frame: body centred at the origin, front +z. */
function vertebraParts(v: Vertebra): THREE.BufferGeometry[] {
  const { kind, rb, h, kx } = v;
  const parts = [bodyGeo(rb, h, kx, BACK, 0.13)];
  const canal = canalOf(v);
  const zBack = -rb * BACK;
  const zc = zBack - canal * 0.95; // centre of the spinal canal
  const thick = kind === 'C' ? 0.065 : kind === 'T' ? 0.085 : 0.11;
  const tall = h * (kind === 'L' ? 0.42 : 0.4);

  // Neural arch: pedicles out of the back of the body, laminae meeting behind the canal.
  const arch = [
    V(canal * 0.95, 0, zBack * 0.4),
    V(canal * 1.05, 0.01, zc + canal * 0.35),
    // The laminae slope down towards the back, overlapping the next level like shingles.
    V(canal * 0.78, -h * 0.06, zc - canal * 0.72),
    V(0, -h * 0.1, zc - canal * 1.08),
    V(-canal * 0.78, -h * 0.06, zc - canal * 0.72),
    V(-canal * 1.05, 0.01, zc + canal * 0.35),
    V(-canal * 0.95, 0, zBack * 0.4),
  ];
  parts.push(sweep(arch, Y, () => tall, () => thick, false, 28, 10));

  const root = V(0, -h * 0.1, zc - canal * 1.02);
  // Spinous process: short and forked in the neck, long and sloping steeply
  // down in the chest, short, straight and hatchet-shaped in the lower back.
  let ang: number;
  let len: number;
  let rx: number;
  let ry: number;
  let knob = 0.35;
  if (kind === 'C') {
    ang = 0.3;
    len = v.i === 6 ? 1.0 : 0.42 + v.i * 0.04;
    rx = 0.05;
    ry = 0.09;
  } else if (kind === 'T') {
    const mid = Math.sin((Math.PI * (v.i + 0.5)) / 12);
    ang = 0.45 + mid * 0.6;
    len = 1.05 + mid * 0.45;
    rx = 0.065;
    ry = 0.12;
  } else {
    ang = 0.06;
    len = 1.05;
    rx = 0.085;
    ry = 0.3;
    knob = 0.15;
  }
  const dir = V(0, -Math.sin(ang), -Math.cos(ang));
  const tip = root.clone().addScaledVector(dir, len);
  const mid = root.clone().addScaledVector(dir, len * 0.5).add(V(0, -0.04 * len, 0));
  if (kind === 'C' && v.i < 6) {
    // Bifid tip.
    for (const sx of [-1, 1])
      parts.push(sweep([root, mid, tip.clone().add(V(sx * 0.09, 0, 0))], X, taper(rx, rx * 0.8, knob), taper(ry, ry * 0.7, knob)));
  } else {
    parts.push(sweep([root, mid, tip], X, taper(rx, rx * 0.75, knob), taper(ry, ry * 0.85, knob)));
  }

  for (const sx of [-1, 1]) {
    // Transverse processes.
    const tRoot = V(sx * canal * 1.0, 0.03, zc + canal * 0.25);
    const tDir = kind === 'C' ? V(sx, -0.08, 0.45) : kind === 'T' ? V(sx, 0.18, -0.62) : V(sx, 0.03, -0.12);
    const tLen = kind === 'C' ? 0.36 + rb * 0.4 : kind === 'T' ? 0.78 - v.i * 0.025 : 1.0 + (v.i === 2 ? 0.15 : 0);
    const tR = kind === 'C' ? 0.06 : kind === 'T' ? 0.085 : 0.075;
    const tTip = tRoot.clone().addScaledVector(tDir.normalize(), tLen);
    parts.push(
      sweep([tRoot, tRoot.clone().lerp(tTip, 0.5), tTip], Y, taper(tR, tR * 0.8, kind === 'T' ? 0.45 : 0.2), taper(tR * 0.9, tR * 0.7, 0.3)),
    );

    // Articular processes: the facet joints that link each vertebra to the next.
    for (const sy of [-1, 1]) {
      const aRoot = V(sx * canal * 0.92, sy * h * 0.08, zc + canal * 0.15);
      const aTip = aRoot.clone().add(V(sx * 0.05, sy * h * 0.52, sy > 0 ? -0.05 : -0.16));
      parts.push(sweep([aRoot, aRoot.clone().lerp(aTip, 0.5), aTip], X, taper(0.075, 0.06, 0.3), taper(0.09, 0.07, 0.3), false, 8, 8));
    }

    // Ribs: just the part near the spine, curving back and round, then crumbling away.
    if (kind === 'T') {
      const s = 0.55 + 0.45 * Math.sin((Math.PI * (v.i + 1)) / 13);
      const head = V(sx * rb * 0.92, h * 0.25, -rb * 0.3);
      const rib = [
        head,
        V(sx * (rb + 0.55), h * 0.12, zc - 0.05),
        V(sx * (rb + 1.25 * s), -0.18 * s, zc - 0.05 + 0.1 * s),
        V(sx * (rb + 1.95 * s), -0.55 * s, zc + 0.75 * s),
        V(sx * (rb + 2.25 * s), -0.95 * s, zc + 1.7 * s),
      ];
      parts.push(sweep(rib, Y, taper(0.12, 0.15), taper(0.06, 0.05), true, 22, 8));
    }
  }
  return parts;
}

/** The levels of the spine from the top down, plus where the lumbar spine ends. */
function layout() {
  const out: Vertebra[] = [];
  let cursor = SPINE_TOP - 0.2;
  const add = (kind: Kind, n: number, seg: number, r0: number, r1: number, kx: number) => {
    for (let i = 0; i < n; i++) {
      out.push({ kind, i, y: cursor - seg / 2, rb: lerp(r0, r1, n > 1 ? i / (n - 1) : 0), h: seg * 0.74, kx });
      cursor -= seg;
    }
  };
  add('C', 7, 0.85, 0.34, 0.44, 1.32);
  add('T', 12, 1.42, 0.48, 0.74, 1.06);
  add('L', 5, 1.75, 0.8, 0.95, 1.26);
  return { vertebrae: out, end: cursor };
}

/** Frame of the spine at height y: on the centreline, tilted along it. */
function frameAt(y: number, twist = 0) {
  const q = new THREE.Quaternion().setFromAxisAngle(X, Math.atan(spineSlope(y)));
  if (twist) q.multiply(new THREE.Quaternion().setFromAxisAngle(Y, twist));
  return new THREE.Matrix4().compose(V(0, y, spineZ(y)), q, V(1, 1, 1));
}

function build() {
  const { vertebrae, end } = layout();
  const bones: THREE.BufferGeometry[] = [];
  const discs: THREE.BufferGeometry[] = [];
  const cord: THREE.Vector3[] = [];

  vertebrae.forEach((v, n) => {
    const m = frameAt(v.y, (hash(n * 3.1) - 0.5) * 0.06);
    const g = mergeGeometries(vertebraParts(v), false)!;
    g.applyMatrix4(m);
    bones.push(g);
    cord.push(V(0, 0, -v.rb * BACK - canalOf(v) * 0.95).applyMatrix4(m));
  });

  // Intervertebral discs, between each pair and between L5 and the sacrum.
  for (let n = 0; n < vertebrae.length; n++) {
    const a = vertebrae[n];
    const b = vertebrae[n + 1];
    const yTop = a.y - a.h / 2;
    const yBot = b ? b.y + b.h / 2 : end - 0.04;
    const rb = b ? (a.rb + b.rb) / 2 : a.rb;
    const kx = b ? (a.kx + b.kx) / 2 : a.kx;
    const d = bodyGeo(rb * 0.97, yTop - yBot + 0.06, kx, BACK, 0.0, 4, 36);
    d.applyMatrix4(frameAt((yTop + yBot) / 2));
    discs.push(d);
  }

  // Sacrum: five fused segments, wide and flat, tapering to a curved wedge.
  let y = end;
  const sR = [0.95, 0.78, 0.62, 0.48, 0.38];
  const sK = [1.95, 1.65, 1.42, 1.26, 1.12];
  sR.forEach((r, i) => {
    const seg = 0.95;
    const yc = y - seg / 2;
    const parts = [bodyGeo(r, seg * 1.1, sK[i], 0.55, 0.02)];
    // The median crest, and the ridges of the lateral masses.
    const root = V(0, 0.05, -r * 0.5);
    parts.push(
      sweep([root, root.clone().add(V(0, -0.12, -0.18)), root.clone().add(V(0, -0.25, -0.3))], X, taper(0.05, 0.04, 0.3), taper(0.1, 0.08, 0.3), false, 8, 8),
    );
    for (const sx of [-1, 1]) {
      const w = r * sK[i];
      const p0 = V(sx * w * 0.55, 0.3, -r * 0.42);
      parts.push(
        sweep([p0, p0.clone().add(V(sx * w * 0.35, -0.3, -0.02)), p0.clone().add(V(sx * w * 0.42, -0.62, 0.05))], Y, taper(0.12, 0.1), taper(0.08, 0.06), false, 8, 8),
      );
    }
    const g = mergeGeometries(parts, false)!;
    g.applyMatrix4(frameAt(yc));
    bones.push(g);
    if (i < 3) cord.push(V(0, 0, -r * 0.35).applyMatrix4(frameAt(yc)));
    y -= seg;
  });

  // Coccyx: four small nodules, curling under.
  [0.32, 0.25, 0.19, 0.13].forEach((r, i) => {
    const seg = 0.5 - i * 0.05;
    const g = bodyGeo(r, seg * 0.8, 1.25, 0.8, 0.12, 8, 24);
    g.applyMatrix4(frameAt(y - seg / 2));
    bones.push(g);
    y -= seg;
  });

  const cordGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord), cord.length * 4, 0.1, 10, false);
  cordGeo.deleteAttribute('uv');
  cordGeo.setAttribute('aFade', new THREE.Float32BufferAttribute(new Array(cordGeo.attributes.position.count).fill(0), 1));
  return { bones: mergeGeometries(bones, false)!, discs: mergeGeometries(discs, false)!, cord: cordGeo };
}

/** A ribbon along the spine that always faces the camera: the glow behind it. */
function haloGeo() {
  const pos: number[] = [];
  const side: number[] = [];
  const tan: number[] = [];
  const idx: number[] = [];
  const n = 120;
  for (let i = 0; i <= n; i++) {
    const y = lerp(SPINE_TOP + 0.5, SPINE_BOTTOM, i / n);
    const z = spineZ(y) - 0.55;
    const t = V(0, 1, spineSlope(y)).normalize();
    for (const s of [-1, 1]) {
      pos.push(0, y, z);
      side.push(s);
      tan.push(t.x, t.y, t.z);
    }
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute('tangentDir', new THREE.Float32BufferAttribute(tan, 3));
  g.setIndex(idx);
  return g;
}

const common = /* glsl */ `
uniform float uTime;
uniform float uBeat;
uniform vec3 uFog;
uniform float uFogDensity;
varying vec3 vW;
varying vec3 vN;
float fogAmount() {
  float d = length(cameraPosition - vW);
  return 1.0 - exp(-d * d * uFogDensity * uFogDensity);
}
// The heartbeat as a wave of light running down the spine.
float wave(float y) { return pow(0.5 + 0.5 * sin(y * 0.85 + uTime * 2.4), 10.0); }`;

const vert = /* glsl */ `
attribute float aFade;
varying vec3 vW;
varying vec3 vN;
varying float vFade;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vFade = aFade;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const boneFrag = /* glsl */ `
${common}
${SNOISE}
varying float vFade;
void main() {
  // The top of the neck and the ends of the ribs crumble into the dark.
  float crumble = max(smoothstep(6.0, ${SPINE_TOP.toFixed(1)}, vW.y), smoothstep(0.42, 1.0, vFade));
  float grit = snoise(vW * 3.2) * 0.5 + 0.5;
  if (grit < crumble) discard;
  float ember = crumble > 0.001 ? 1.0 - smoothstep(0.0, 0.1, grit - crumble) : 0.0;

  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  if (!gl_FrontFacing) n = -n;
  float ndv = abs(dot(n, v));
  float fr = pow(1.0 - ndv, 2.2);
  vec3 L = normalize(vec3(0.35, 0.8, 0.5));
  float key = max(dot(n, L), 0.0);
  float under = max(dot(n, normalize(vec3(-0.3, -0.7, 0.4))), 0.0);

  // Old, porous bone, dimly lit.
  float pores = snoise(vW * 9.0) * 0.5 + 0.5;
  vec3 bone = vec3(0.09, 0.077, 0.07) * (0.65 + 0.35 * pores);
  vec3 col = bone * (0.16 + key * 0.95) + vec3(0.0, 0.045, 0.055) * under;
  // A wet, iridescent sheen at grazing angles.
  float film = fr * 1.6 + vW.y * 0.05 + uTime * 0.03;
  vec3 irid = 0.5 + 0.5 * cos(6.2831 * (film + vec3(0.0, 0.33, 0.67)));
  col += mix(irid, vec3(0.6, 0.35, 1.0), 0.35) * fr * 0.42;
  col += pow(max(dot(n, normalize(v + L)), 0.0), 70.0) * 0.3;

  // Veins of light running through the bone, flaring as the heartbeat passes.
  float w = wave(vW.y);
  // Warp the domain so the ridges branch like veins rather than loop like contours.
  vec3 q = vW * vec3(2.6, 1.3, 2.6);
  q += 0.55 * vec3(snoise(q * 0.6 + 3.0), snoise(q * 0.6 + 9.0), snoise(q * 0.6 + 17.0));
  float r = abs(snoise(q + vec3(0.0, uTime * 0.08, 0.0)));
  float vein = 1.0 - smoothstep(0.0, 0.045, r);
  float r2 = abs(snoise(q * 2.3 + 11.0));
  vein = max(vein, (1.0 - smoothstep(0.0, 0.035, r2)) * 0.45);
  vec3 hot = mix(vec3(1.0, 0.1, 0.32), vec3(0.72, 0.2, 1.0), 0.5 + 0.5 * sin(vW.y * 0.25 + uTime * 0.3));
  col += hot * vein * (0.22 + w * 2.4 + uBeat * 1.2);
  // Lit from inside, blood-red.
  col += vec3(0.6, 0.03, 0.13) * pow(ndv, 3.0) * (0.05 + uBeat * 0.2 + w * 0.3);
  // Crumbling edges smoulder.
  col += vec3(1.0, 0.3, 0.55) * ember * 2.4;

  col = mix(col, uFog, fogAmount());
  gl_FragColor = vec4(col, 1.0);
}`;

const discFrag = /* glsl */ `
${common}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float fr = pow(1.0 - abs(dot(n, v)), 1.5);
  float w = pow(0.5 + 0.5 * sin(vW.y * 0.85 + uTime * 2.4), 6.0);
  vec3 col = mix(vec3(0.15, 0.75, 1.0), vec3(1.0, 0.15, 0.5), w) * (0.3 + fr * 0.5 + w * 1.9) * (0.7 + uBeat * 1.2);
  col = mix(col, uFog, fogAmount());
  gl_FragColor = vec4(col, 1.0);
}`;

const cordFrag = /* glsl */ `
${common}
void main() {
  float p = pow(0.5 + 0.5 * sin(vW.y * 2.4 + uTime * 5.0), 6.0);
  vec3 col = vec3(0.35, 0.85, 1.0) * (0.35 + p * 1.8) * (0.7 + uBeat);
  col = mix(col, uFog, fogAmount());
  gl_FragColor = vec4(col, 1.0);
}`;

const haloVert = /* glsl */ `
attribute float side;
attribute vec3 tangentDir;
varying float vSide;
varying vec3 vW;
void main() {
  vec3 p = position;
  vec3 s = normalize(cross(tangentDir, normalize(cameraPosition - p)));
  p += s * side * 3.2;
  vSide = side;
  vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const haloFrag = /* glsl */ `
uniform float uTime;
uniform float uBeat;
varying float vSide;
varying vec3 vW;
void main() {
  float f = exp(-vSide * vSide * 5.0);
  float ends = smoothstep(${(SPINE_TOP + 0.5).toFixed(1)}, 4.5, vW.y) * smoothstep(${SPINE_BOTTOM.toFixed(1)}, -26.0, vW.y);
  float w = pow(0.5 + 0.5 * sin(vW.y * 0.85 + uTime * 2.4), 6.0);
  vec3 col = mix(vec3(0.42, 0.12, 0.85), vec3(0.95, 0.1, 0.35), w) * f * ends * (0.16 + w * 0.22 + uBeat * 0.12);
  gl_FragColor = vec4(col, 1.0);
}`;

export interface SpineUniforms {
  uTime: { value: number };
  uBeat: { value: number };
  uFog: { value: THREE.Color };
  uFogDensity: { value: number };
}

export function useSpine(fog: SpineUniforms) {
  return useMemo(() => {
    const geo = build();
    const u = fog as unknown as Record<string, THREE.IUniform>;
    const mk = (frag: string, side: THREE.Side = THREE.FrontSide) =>
      new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, side });
    const group = new THREE.Group();
    const bones = new THREE.Mesh(geo.bones, mk(boneFrag, THREE.DoubleSide));
    const discs = new THREE.Mesh(geo.discs, mk(discFrag));
    const cord = new THREE.Mesh(geo.cord, mk(cordFrag));
    const halo = new THREE.Mesh(
      haloGeo(),
      new THREE.ShaderMaterial({
        vertexShader: haloVert,
        fragmentShader: haloFrag,
        uniforms: { uTime: fog.uTime, uBeat: fog.uBeat },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    halo.renderOrder = 1;
    for (const m of [bones, discs, cord, halo]) m.frustumCulled = false;
    group.add(halo, bones, discs, cord);
    return { group };
  }, [fog]);
}
