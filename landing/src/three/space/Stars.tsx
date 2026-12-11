import * as THREE from 'three';
import { useMemo } from 'react';
import { hash } from '../../lib/math';

/** Distant stars on a shell around the camera's path. */
export function useStars(count: number) {
  return useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = hash(i * 3.1) * 2 - 1;
      const th = hash(i * 7.7) * Math.PI * 2;
      const r = 90 + hash(i * 1.3) * 120;
      const s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(th) * s * r, u * r, Math.sin(th) * s * r - 120], i * 3);
      seed[i] = hash(i * 9.1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const uniforms = { uTime: { value: 0 }, uOpacity: { value: 1 }, uPx: { value: 1 } };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime; uniform float uPx; varying float vA;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vA = (0.35 + 0.65 * aSeed) * (0.65 + 0.35 * sin(uTime * (0.6 + aSeed * 2.0) + aSeed * 40.0));
          gl_PointSize = (1.0 + aSeed * aSeed * 2.4) * uPx;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vA * uOpacity;
          gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * a, 1.0);
        }`,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return { points, uniforms };
  }, [count]);
}
