import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { hash } from '../../lib/math';

// Streaks of light that stream past the camera during the career dive. Each
// streak sits still in space; the shader wraps it to the far end of a fixed
// stretch ahead of the camera once the camera has passed it, so a few hundred
// lines fill an endless dive. Faster dive, longer streaks.

const DEPTH = 140; // the stretch ahead of the camera that the streaks fill

const vert = /* glsl */ `
attribute vec3 aSeed; // angle, radius, phase
attribute float aEnd;  // 0 head, 1 tail
uniform vec3 uCam;
uniform float uTravel;
uniform float uLen;
varying float vA;
varying vec3 vC;
void main() {
  float ang = aSeed.x * 6.2831853;
  float r = mix(3.2, 30.0, pow(aSeed.y, 0.85)); // a clear core around the diver
  float ahead = ${DEPTH.toFixed(1)} - mod(aSeed.z * ${DEPTH.toFixed(1)} + uTravel, ${DEPTH.toFixed(1)});
  float len = uLen * (0.5 + 0.8 * aSeed.y);
  ahead += aEnd * len;
  vec3 p = vec3(uCam.x + cos(ang) * r, uCam.y + sin(ang) * r * 0.8, uCam.z - ahead);
  // Fade in far away, out just before passing; the tail fades to nothing.
  vA = smoothstep(${DEPTH.toFixed(1)}, ${(DEPTH * 0.55).toFixed(1)}, ahead) * smoothstep(0.0, 5.0, ahead) * (1.0 - aEnd);
  vec3 cyan = vec3(0.45, 0.9, 1.0), pink = vec3(1.0, 0.45, 0.8), white = vec3(1.0);
  float h = fract(aSeed.x * 7.0 + aSeed.y * 3.0);
  vC = h < 0.55 ? white : h < 0.8 ? cyan : pink;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const frag = /* glsl */ `
uniform float uOpacity;
varying float vA;
varying vec3 vC;
void main() {
  gl_FragColor = vec4(vC * vA * uOpacity, 1.0);
}`;

export function useWarp(count: number) {
  const warp = useMemo(() => {
    const seed = new Float32Array(count * 2 * 3);
    const end = new Float32Array(count * 2);
    const pos = new Float32Array(count * 2 * 3); // unused: the shader places every vertex
    for (let i = 0; i < count; i++) {
      const s = [hash(i * 1.37), hash(i * 2.91 + 4), hash(i * 5.53 + 9)];
      seed.set(s, i * 6);
      seed.set(s, i * 6 + 3);
      end[i * 2] = 0;
      end[i * 2 + 1] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    const uniforms = {
      uCam: { value: new THREE.Vector3() },
      uTravel: { value: 0 },
      uLen: { value: 1 },
      uOpacity: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    lines.renderOrder = 2;
    return { lines, uniforms };
  }, [count]);
  useEffect(
    () => () => {
      warp.lines.geometry.dispose();
      (warp.lines.material as THREE.Material).dispose();
    },
    [warp],
  );
  return warp;
}
