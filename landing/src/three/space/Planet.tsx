import * as THREE from 'three';
import { useMemo } from 'react';

const vert = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
void main() {
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const planetFrag = /* glsl */ `
uniform float uOpacity;
uniform vec3 uSun;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 2.5);
  float sun = max(dot(n, uSun), 0.0);
  vec3 col = vec3(0.004, 0.008, 0.02) + vec3(0.01, 0.035, 0.11) * sun;
  // A grid of tiny lights on the night side: an original, schematic world.
  vec2 g = vec2(vUv.x * 520.0, vUv.y * 260.0);
  vec2 cell = fract(g) - 0.5;
  float id = fract(sin(dot(floor(g), vec2(12.9898, 78.233))) * 43758.5453);
  float dotMask = smoothstep(0.16, 0.05, length(cell)) * step(0.55, id);
  col += vec3(0.35, 0.75, 1.0) * dotMask * (0.25 + 0.75 * (1.0 - sun)) * 0.5;
  col += vec3(0.2, 0.5, 1.0) * fres * (0.25 + sun * 1.8);
  gl_FragColor = vec4(col, uOpacity);
}`;

const atmoFrag = /* glsl */ `
uniform float uOpacity;
uniform vec3 uSun;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float rim = pow(clamp(1.0 + dot(n, v) * 1.0, 0.0, 1.0), 6.0);
  float lit = 0.35 + 0.65 * max(dot(-n, uSun) * 0.5 + 0.5, 0.0);
  vec3 col = mix(vec3(0.55, 0.3, 1.0), vec3(0.95, 0.8, 1.0), rim * rim) * rim * lit * 2.4;
  gl_FragColor = vec4(col * uOpacity, 1.0);
}`;

export function usePlanet() {
  return useMemo(() => {
    const sun = { value: new THREE.Vector3(0.1, 0.55, -1).normalize() };
    const opacity = { value: 1 };
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(30, 160, 100),
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: planetFrag,
        uniforms: { uOpacity: opacity, uSun: sun },
        transparent: true,
      }),
    );
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(31.4, 128, 80),
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: atmoFrag,
        uniforms: { uOpacity: opacity, uSun: sun },
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    group.add(body, atmo);
    return { group, body, atmo, opacity };
  }, []);
}
