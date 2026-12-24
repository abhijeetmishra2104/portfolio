import * as THREE from 'three';
import { useMemo } from 'react';
import { PLANET_R } from './Hero';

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

// What the opening screen adds to both shells: where the planet and the sun
// are, how far the sun is up, and how much of the opening is still showing.
const dawnUniforms = /* glsl */ `
uniform float uHero;
uniform float uDawn;
uniform vec3 uCenter;
uniform vec3 uSunDir;
uniform float uRadius;
/** How close the sun is to this line of sight: 1 on it, 0 a few degrees off. */
float towardSun(vec3 rd, float width) {
  float a = acos(clamp(dot(rd, uSunDir), -1.0, 1.0));
  return exp(-a * a / (width * width));
}`;

const atmoFrag = /* glsl */ `
uniform float uOpacity;
uniform vec3 uSun;
${dawnUniforms}
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float rim = pow(clamp(1.0 + dot(n, v) * 1.0, 0.0, 1.0), 6.0);
  float lit = 0.35 + 0.65 * max(dot(-n, uSun) * 0.5 + 0.5, 0.0);
  vec3 col = mix(vec3(0.55, 0.3, 1.0), vec3(0.95, 0.8, 1.0), rim * rim) * rim * lit * 2.4;

  // The opening, seen through a long lens: a thin bright line on the limb
  // with soft air above it, and warm light where the sun is coming up.
  if (uHero > 0.001) {
    vec3 rd = -v;
    vec3 oc = uCenter - cameraPosition;
    float clear = length(oc - rd * dot(oc, rd)) - uRadius; // how high this sight line clears the ground
    float alt = max(clear, 0.0);
    // A sight line that meets the ground has no air behind it. Without this the
    // glow shows through wherever the low-poly world dips under its own radius.
    float open = smoothstep(-0.09, 0.0, clear);
    float line = exp(-alt / 0.035);
    float air = exp(-alt / 0.3);
    float high = exp(-alt / 0.8) * (1.0 - smoothstep(0.7, 1.35, alt)); // gone before the shell's own edge
    float day = 0.22 + 0.78 * uDawn;
    vec3 cool = mix(vec3(0.42, 0.28, 1.0), vec3(0.9, 0.86, 1.0), line);
    vec3 warm = mix(vec3(1.0, 0.56, 0.3), vec3(1.0, 0.9, 0.74), line);
    float sunny = towardSun(rd, 0.05) + towardSun(rd, 0.16) * 0.4;
    vec3 dawn = cool * (line * 1.5 + air * 0.3 + high * 0.07) * day
              + warm * (line * 2.4 + air * 0.9 + high * 0.25) * sunny * uDawn;
    col = mix(col, dawn * open, uHero);
  }
  gl_FragColor = vec4(col * uOpacity, 1.0);
}`;

// A smooth dark cover for the opening: through a long lens the low-poly world
// underneath would show its facets along the horizon. It fades away as the
// camera comes in, and the world underneath takes over.
const coverFrag = /* glsl */ `
uniform float uCover;
${dawnUniforms}
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  // Through the opening's long lens the ground is seen almost edge on. This
  // runs 0 at the horizon to 1 at the bottom of that view, evenly down the screen.
  float nv = max(dot(n, v), 0.0);
  float d = clamp(nv * nv / 0.17, 0.0, 1.0);
  float day = 0.3 + 0.7 * uDawn;
  vec3 c0 = vec3(0.34, 0.25, 0.94) * day; // lit air at the horizon
  vec3 c1 = vec3(0.13, 0.07, 0.56) * mix(0.55, 1.0, uDawn);
  vec3 c2 = vec3(0.034, 0.014, 0.19);
  vec3 c3 = vec3(0.008, 0.004, 0.045);
  vec3 col = d < 0.14 ? mix(c0, c1, d / 0.14) : d < 0.46 ? mix(c1, c2, (d - 0.14) / 0.32) : mix(c2, c3, (d - 0.46) / 0.54);
  // The sun's warmth spills over the ground just under it.
  col += vec3(1.0, 0.56, 0.32) * towardSun(-v, 0.085) * pow(1.0 - d, 5.0) * 0.8 * uDawn;
  gl_FragColor = vec4(col, uCover);
}`;

export function usePlanet() {
  return useMemo(() => {
    const sun = { value: new THREE.Vector3(0.1, 0.55, -1).normalize() };
    const opacity = { value: 1 };
    /** The opening screen: how much of it shows, how far the sun is up, and where things are. */
    const hero = { value: 0 };
    const dawn = { value: 0 };
    const center = { value: new THREE.Vector3() };
    const sunDir = { value: new THREE.Vector3(0, 0, -1) };
    const cover = { value: 0 };
    const shared = { uHero: hero, uDawn: dawn, uCenter: center, uSunDir: sunDir, uRadius: { value: PLANET_R } };
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(PLANET_R, 160, 100),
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
        uniforms: { uOpacity: opacity, uSun: sun, ...shared },
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(PLANET_R, 256, 128),
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: coverFrag,
        uniforms: { uCover: cover, ...shared },
        transparent: true,
      }),
    );
    shell.renderOrder = 1; // over the world it covers
    shell.visible = false;
    group.add(body, atmo, shell);
    return { group, body, atmo, shell, opacity, hero, dawn, center, sunDir, cover };
  }, []);
}
