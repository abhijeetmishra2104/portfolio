import * as THREE from 'three';
import { useMemo } from 'react';
import { hash } from '../../lib/math';
import { spineOffset } from '../../lib/work';
import type { SpineUniforms } from './Spine';

// Spore-like growths clinging to the spine (dense, coral-shaped clusters of
// glowing points) and a slow drift of dust around it.

const vert = /* glsl */ `
attribute vec3 color;
attribute vec2 seed; // x: twinkle phase, y: size
uniform float uTime;
uniform float uPx;
uniform float uBeat;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = position;
  // Breathe: clusters swell a little and their points shiver.
  p += normal * (sin(uTime * 0.9 + seed.x * 6.28) * 0.03 + uBeat * 0.04);
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.55 + 0.45 * sin(uTime * (1.5 + seed.x * 2.5) + seed.x * 40.0);
  gl_PointSize = seed.y * uPx * (40.0 / -mv.z) * (0.75 + 0.5 * tw);
  vColor = color * (0.7 + 0.6 * tw);
  float d = -mv.z;
  vAlpha = smoothstep(0.3, 1.2, d) * exp(-d * 0.035);
}`;

const frag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float a = smoothstep(0.5, 0.05, r);
  gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
}`;

const PALETTE = ['#ff4fa3', '#a35cff', '#ff7ad9', '#38e0d0', '#6f8bff', '#ff6a5c', '#d14cff'].map((c) => new THREE.Color(c));

export function useGrowths(top: number, bottom: number, count: number, fog: SpineUniforms) {
  return useMemo(() => {
    const clusters = Math.round((top - bottom) / 2.4);
    const dust = Math.round(count * 0.22);
    const total = count + dust;
    const pos = new Float32Array(total * 3);
    const nrm = new Float32Array(total * 3);
    const col = new Float32Array(total * 3);
    const seed = new Float32Array(total * 2);
    const off = { x: 0, z: 0 };
    const per = Math.floor(count / clusters);
    const v = new THREE.Vector3();
    const c = new THREE.Color();
    let k = 0;

    for (let ci = 0; ci < clusters; ci++) {
      // A cluster sits against the spine, often wrapping around it.
      const cy = top - 1.5 - ci * 2.4 - hash(ci * 7.1) * 1.4;
      spineOffset(cy, off);
      const ang = hash(ci * 3.3) * Math.PI * 2;
      // Against the bone: outside the bodies, among the processes and ribs.
      const dist = 1.15 + hash(ci * 5.9) * 1.3;
      const center = new THREE.Vector3(off.x + Math.cos(ang) * dist, cy, off.z + Math.sin(ang) * dist);
      const size = 0.5 + hash(ci * 1.9) * 0.8;
      const ca = PALETTE[ci % PALETTE.length];
      const cb = PALETTE[(ci * 3 + 2) % PALETTE.length];
      // Several lobes per cluster: a coral / spore head shape.
      const lobes = 3 + Math.floor(hash(ci * 2.2) * 4);
      for (let j = 0; j < per; j++) {
        const lobe = j % lobes;
        const la = hash(ci * 13 + lobe) * Math.PI * 2;
        const lr = size * 0.55 * hash(ci * 17 + lobe * 3);
        const lc = new THREE.Vector3(Math.cos(la) * lr, (hash(ci * 19 + lobe) - 0.5) * size, Math.sin(la) * lr);
        // Points on the surface of the lobe, roughened.
        const u = hash(ci * 131 + j * 1.7) * 2 - 1;
        const t = hash(ci * 71 + j * 3.1) * Math.PI * 2;
        const sq = Math.sqrt(1 - u * u);
        v.set(sq * Math.cos(t), u, sq * Math.sin(t));
        const rad = size * (0.2 + 0.1 * hash(ci + j * 0.37)) * (0.85 + 0.3 * Math.sin(t * 5 + u * 7));
        const inner = hash(j * 9.7 + ci) < 0.15 ? hash(j * 2.1) : 1; // a few points inside
        const px = center.x + lc.x + v.x * rad * inner;
        const py = center.y + lc.y + v.y * rad * inner;
        const pz = center.z + lc.z + v.z * rad * inner;
        pos.set([px, py, pz], k * 3);
        nrm.set([v.x, v.y, v.z], k * 3);
        c.copy(ca).lerp(cb, hash(j * 0.71 + ci));
        if (hash(j * 4.4 + ci) < 0.06) c.set('#ffffff');
        col.set([c.r, c.g, c.b], k * 3);
        seed.set([hash(j * 1.3 + ci * 0.7), 0.5 + hash(j * 2.9) * 0.9], k * 2);
        k++;
      }
    }
    // Dust in a wide column around the spine.
    for (let j = 0; j < dust; j++) {
      const y = top - hash(j * 1.1) * (top - bottom);
      const a = hash(j * 2.3) * Math.PI * 2;
      const r = 1.5 + Math.pow(hash(j * 3.7), 0.7) * 11;
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r], k * 3);
      nrm.set([0, 1, 0], k * 3);
      c.copy(PALETTE[j % PALETTE.length]).lerp(new THREE.Color('#9fe8ff'), 0.5);
      col.set([c.r * 0.6, c.g * 0.6, c.b * 0.6], k * 3);
      seed.set([hash(j * 5.3), 0.25 + hash(j * 6.1) * 0.35], k * 2);
      k++;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, k * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm.subarray(0, k * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col.subarray(0, k * 3), 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed.subarray(0, k * 2), 2));
    const uniforms = { uTime: fog.uTime, uBeat: fog.uBeat, uPx: { value: 1 } };
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    return { points, uniforms };
  }, [top, bottom, count, fog]);
}
