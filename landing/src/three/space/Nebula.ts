import * as THREE from 'three';
import { useMemo } from 'react';

// A soft, colourful nebula on a sky sphere that follows the camera.
const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // always at the far plane
}`;

const frag = /* glsl */ `
uniform float uOpacity;
uniform float uTime;
uniform float uFlow; // how far the camera has come: the clouds stream past
uniform int uOctaves;
varying vec3 vDir;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
                 mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
                 mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= uOctaves) break;
    s += a * noise(p);
    p = p * 2.03 + 11.7;
    a *= 0.5;
  }
  return s;
}
void main() {
  vec3 d = normalize(vDir);
  vec3 q = d * 2.2 + vec3(0.0, 0.0, uTime * 0.004 + uFlow);
  float warp = fbm(q + fbm(q * 1.7) * 1.6);
  float band = smoothstep(0.62, 0.0, abs(d.y + 0.15 + 0.35 * (warp - 0.5)));
  float clouds = smoothstep(0.38, 0.85, warp) * (0.35 + 0.65 * band);
  float hue = fbm(d * 1.3 + 4.0);
  vec3 violet = vec3(0.32, 0.12, 0.62);
  vec3 magenta = vec3(0.72, 0.16, 0.48);
  vec3 teal = vec3(0.06, 0.45, 0.58);
  vec3 col = mix(mix(violet, magenta, smoothstep(0.35, 0.65, hue)), teal, smoothstep(0.55, 0.8, warp) * 0.7);
  col *= clouds * 0.55;
  col += vec3(0.9, 0.55, 1.0) * pow(clouds, 4.0) * 0.25; // brighter cores
  gl_FragColor = vec4(col * uOpacity, 1.0);
}`;

export function useNebula(octaves: number) {
  return useMemo(() => {
    const opacity = { value: 1 };
    const time = { value: 0 };
    const flow = { value: 0 };
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(100, 48, 24),
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { uOpacity: opacity, uTime: time, uFlow: flow, uOctaves: { value: octaves } },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    mesh.renderOrder = -10;
    mesh.frustumCulled = false;
    return { mesh, opacity, time, flow };
  }, [octaves]);
}
