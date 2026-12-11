import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { hash, lerp, smooth } from '../../lib/math';
import type { Quality } from '../../lib/tier';

// ---------------------------------------------------------------------------
// Palettes: the tunnel shifts through three schemes.
// ---------------------------------------------------------------------------
export interface Palette {
  a: THREE.Color; // beam colour
  b: THREE.Color; // second beam colour
  glint: THREE.Color; // particles and travelling highlights
  bg: THREE.Color; // scene background
  rim: THREE.Color; // avatar rim
}
const P = (a: string, b: string, glint: string, bg: string, rim: string): Palette => ({
  a: new THREE.Color(a),
  b: new THREE.Color(b),
  glint: new THREE.Color(glint),
  bg: new THREE.Color(bg),
  rim: new THREE.Color(rim),
});
export const PALETTES = [
  P('#8d9bb8', '#3f4a63', '#e8f3ff', '#030409', '#d4e4ff'), // ice and steel
  P('#ff9a3c', '#2b46ff', '#ffe2a8', '#0b0603', '#ffc27a'), // amber and ultramarine
  P('#ff2f86', '#7a3dff', '#ffd1ec', '#0d0310', '#ff8fd0'), // magenta and violet
];

const scratch = P('#000', '#000', '#000', '#000', '#000');
/** Palette at progress p, crossfading around the two change points. */
export function paletteAt(p: number, changes: readonly [number, number]): Palette {
  const w = 0.035;
  const t1 = smooth(Math.min(1, Math.max(0, (p - changes[0] + w) / (2 * w))));
  const t2 = smooth(Math.min(1, Math.max(0, (p - changes[1] + w) / (2 * w))));
  for (const k of ['a', 'b', 'glint', 'bg', 'rim'] as const) {
    scratch[k].copy(PALETTES[0][k]).lerp(PALETTES[1][k], t1).lerp(PALETTES[2][k], t2);
  }
  return scratch;
}

// ---------------------------------------------------------------------------
// Lattice
// ---------------------------------------------------------------------------
const Z_START = -16;
const Z_END = -262;
const RADIUS = 5.4;

const beamVert = /* glsl */ `
varying vec3 vW;
varying vec3 vN;
varying float vSeed;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(m) * normal);
  vSeed = float(gl_InstanceID);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const beamFrag = /* glsl */ `
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uGlint;
uniform float uCamZ;
uniform float uTravel; // world z is this much behind the story frame (career journey)
uniform float uReveal;
uniform float uTime;
uniform float uBoost;
varying vec3 vW;
varying vec3 vN;
varying float vSeed;
void main() {
  float h = fract(sin(vSeed * 91.7) * 43758.5);
  vec3 v = normalize(cameraPosition - vW);
  float facing = abs(dot(normalize(vN), v));
  float fres = pow(1.0 - facing, 2.0);
  float ahead = uCamZ - (vW.z + uTravel);
  float fade = exp(-max(ahead, 0.0) / 42.0) * smoothstep(-0.6, 2.4, ahead);
  // The tunnel assembles itself ahead of the camera as it is revealed.
  float front = mix(-2.0, 120.0, uReveal);
  float built = smoothstep(front + 6.0, front, ahead);
  vec3 base = mix(uColA, uColB, step(0.62, h));
  float glint = smoothstep(0.93, 1.0, sin(vW.z * 0.31 + uTime * 2.2 + h * 6.283));
  vec3 col = base * (0.18 + 0.55 * facing + 1.1 * fres) + uGlint * glint * 1.4;
  col *= fade * built * uBoost;
  gl_FragColor = vec4(col, 1.0);
}`;

function beamsFor(q: Quality) {
  const S = q.beamsPerRing;
  const step = q.ringStep;
  const rings = Math.floor((Z_START - Z_END) / step);
  const twist = 0.11;
  const vtx = (ring: number, j: number) => {
    const a = (j / S) * Math.PI * 2 + ring * twist;
    // Slightly irregular radius keeps the lattice from looking machined.
    const r = RADIUS * (1 + (hash(ring * 13 + j) - 0.5) * 0.12);
    return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Z_START - ring * step);
  };
  const segs: [THREE.Vector3, THREE.Vector3, number][] = [];
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < S; j++) {
      const a = vtx(i, j);
      segs.push([a, vtx(i, j + 1), 0.05]);
      if (i < rings - 1) {
        segs.push([a, vtx(i + 1, j), 0.04]);
        if (q.beamsPerRing > 8 && (i + j) % 2 === 0) segs.push([a, vtx(i + 1, j + 1), 0.03]);
      }
      // Spokes reaching inward, like struts of a crystal.
      const hs = hash(i * 7.3 + j * 1.7);
      if (hs > 0.72) {
        const inward = a.clone().multiplyScalar(1 - (0.2 + hash(i + j * 9.1) * 0.3));
        inward.z += (hash(i * 3 + j) - 0.5) * step;
        segs.push([a, inward, 0.03]);
      }
    }
    // A sparse inner lattice, rotating the other way, for depth.
    if (i % 3 === 0 && i < rings - 3) {
      const inner = (ring: number, j: number) => {
        const v = vtx(ring, j);
        const ang = Math.atan2(v.y, v.x) - ring * twist * 2.2 + 0.4;
        const r = RADIUS * 0.62;
        return new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, v.z);
      };
      for (let j = 0; j < S; j += 2) {
        segs.push([inner(i, j), inner(i, j + 2), 0.025]);
        if (hash(i * 2.1 + j) > 0.4) segs.push([inner(i, j), inner(i + 3, j), 0.025]);
      }
    }
  }
  return segs;
}

const particleVert = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uCamZ;
uniform float uPx;
uniform float uReveal;
varying float vA;
varying float vRot;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float ahead = uCamZ - position.z;
  float fade = exp(-max(ahead, 0.0) / 34.0) * smoothstep(0.0, 3.0, ahead);
  float front = mix(-2.0, 120.0, uReveal);
  fade *= smoothstep(front + 4.0, front, ahead);
  float tw = pow(0.5 + 0.5 * sin(uTime * (1.5 + aSeed * 5.0) + aSeed * 60.0), 5.0);
  vA = fade * (0.45 + 3.2 * tw);
  vRot = aSeed * 6.283 + uTime * (aSeed - 0.5);
  gl_PointSize = clamp(uPx * (1.6 + aSeed * aSeed * 5.5) * 26.0 / -mv.z, 1.5, 56.0);
}`;

const particleFrag = /* glsl */ `
uniform vec3 uGlint;
uniform vec3 uColA;
varying float vA;
varying float vRot;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float cs = cos(vRot), sn = sin(vRot);
  c = mat2(cs, -sn, sn, cs) * c;
  // A small glass chip with a four-point flare.
  float chip = step(abs(c.x), 0.2) * step(abs(c.y), 0.12);
  float flare = smoothstep(0.06, 0.0, abs(c.x)) * smoothstep(0.5, 0.0, abs(c.y))
              + smoothstep(0.06, 0.0, abs(c.y)) * smoothstep(0.5, 0.0, abs(c.x));
  float a = (chip * 1.2 + flare * 0.9) * vA;
  if (a < 0.003) discard;
  gl_FragColor = vec4(mix(uColA, uGlint, 0.7) * a, 1.0);
}`;

export function useTunnel(quality: Quality) {
  const t = useMemo(() => {
    const uniforms = {
      uColA: { value: new THREE.Color() },
      uColB: { value: new THREE.Color() },
      uGlint: { value: new THREE.Color() },
      uCamZ: { value: 0 },
      uTravel: { value: 0 },
      uReveal: { value: 0 },
      uTime: { value: 0 },
      uBoost: { value: 1 },
      uPx: { value: 1 },
    };

    const segs = beamsFor(quality);
    const beams = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.ShaderMaterial({ vertexShader: beamVert, fragmentShader: beamFrag, uniforms }),
      segs.length,
    );
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const zAxis = new THREE.Vector3(0, 0, 1);
    segs.forEach(([a, b, th], i) => {
      dir.subVectors(b, a);
      const len = dir.length();
      q.setFromUnitVectors(zAxis, dir.normalize());
      mid.addVectors(a, b).multiplyScalar(0.5);
      s.set(th, th, len + th);
      beams.setMatrixAt(i, m.compose(mid, q, s));
    });
    beams.instanceMatrix.needsUpdate = true;
    beams.frustumCulled = false;

    const n = quality.particles;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    let i = 0;
    while (i < n) {
      // Glitter gathers in clusters near the walls.
      const cz = lerp(Z_START, Z_END, hash(i * 0.37 + 1));
      const ca = hash(i * 1.91) * Math.PI * 2;
      const cr = RADIUS * lerp(0.45, 0.95, hash(i * 2.3));
      const size = 6 + Math.floor(hash(i * 5.1) * 30);
      for (let k = 0; k < size && i < n; k++, i++) {
        const spread = 0.9;
        pos[i * 3] = Math.cos(ca) * cr + (hash(i * 3.3) - 0.5) * spread * 2;
        pos[i * 3 + 1] = Math.sin(ca) * cr + (hash(i * 4.4) - 0.5) * spread * 2;
        pos[i * 3 + 2] = cz + (hash(i * 6.6) - 0.5) * 3;
        seed[i] = hash(i * 8.8);
      }
    }
    const pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pgeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const particles = new THREE.Points(
      pgeo,
      new THREE.ShaderMaterial({
        vertexShader: particleVert,
        fragmentShader: particleFrag,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    particles.frustumCulled = false;

    const group = new THREE.Group();
    group.add(beams, particles);
    return { group, uniforms, beams, particles };
  }, [quality]);

  useEffect(
    () => () => {
      t.beams.geometry.dispose();
      (t.beams.material as THREE.Material).dispose();
      t.particles.geometry.dispose();
      (t.particles.material as THREE.Material).dispose();
    },
    [t],
  );
  return t;
}
