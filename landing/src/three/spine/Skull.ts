import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { clamp, damp } from '../../lib/math';
import { spineZ } from '../../lib/work';
import { SPINE_TOP } from './Spine';

// The skull on top of the spine: the shape of Khronos' CC0 "ScatteringSkull"
// sample (jaw and teeth included), drawn with the spine's own bone shader.
// Fireballs burn in its eye sockets, a glow rises behind it, and it turns its
// head, slowly, to follow the camera.

export const SKULL_URL = '/models/skull.glb';

/** Model units → world: the skull stands about 7 units tall, jaw included. */
const K = 27.7;
/** Where the skull meets the atlas (the foramen magnum), in model units. */
const SEAT = new THREE.Vector3(0, 0.085, -0.02);
/** Centres of the eye sockets, a little way in, in model units. */
const EYE = new THREE.Vector3(0.034, 0.152, 0.1);
/** Middle of the whole skull, crown to jaw, in model units. */
const MID = new THREE.Vector3(0, 0.125, 0.02);

const BASE = new THREE.Vector3(0, SPINE_TOP - 0.18, spineZ(SPINE_TOP - 0.18));
/** Pitch that sets the face level, looking straight out to the front. */
const TILT = 0.17;

const pivotMatrix = (yaw: number) =>
  new THREE.Matrix4().compose(
    BASE,
    new THREE.Quaternion().setFromEuler(new THREE.Euler(TILT, yaw, 0, 'YXZ')),
    new THREE.Vector3(1, 1, 1),
  );
const toPivot = (p: THREE.Vector3) => p.clone().sub(SEAT).multiplyScalar(K);

/** World position of the middle of the skull (at rest), for framing it. */
export const SKULL_CENTER = toPivot(MID).applyMatrix4(pivotMatrix(0));

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  r.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A ball of fire on a camera-facing quad: a hot core, flames licking upward. */
const fireVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const fireFrag = /* glsl */ `
uniform float uTime;
uniform float uBeat;
uniform float uSeed;
uniform float uOpacity;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 3.1; a *= 0.5; }
  return v;
}
void main() {
  // -1..1, the ball sits in the lower part of the quad so its flames can rise.
  vec2 p = (vUv - 0.5) * 2.0;
  p.y += 0.32;
  float t = uTime * (2.2 + uBeat * 1.5);
  // Turbulence that streams upward; stronger toward the top so the flames tear into tongues.
  vec2 q = vec2(p.x * 2.4, p.y * 1.8 - t) + uSeed;
  float n = fbm(q + fbm(q * 1.6 + vec2(0.0, -t * 0.5)));
  float up = max(p.y, 0.0);
  // Round below, stretched into a teardrop above.
  float r = length(vec2(p.x * (1.05 + up * 0.5), p.y > 0.0 ? p.y * 0.68 : p.y * 1.05));
  float heat = 1.0 - smoothstep(0.12, 0.8 + uBeat * 0.1, r + (n - 0.5) * (0.5 + up * 0.7));
  heat *= 1.0 - smoothstep(0.75, 1.0, p.y * 0.55 + 0.25); // fade before the top of the quad
  vec3 col = vec3(0.55, 0.02, 0.0);
  col = mix(col, vec3(1.0, 0.22, 0.02), smoothstep(0.05, 0.35, heat));
  col = mix(col, vec3(1.0, 0.62, 0.12), smoothstep(0.35, 0.62, heat));
  col = mix(col, vec3(1.0, 0.88, 0.5), smoothstep(0.7, 0.92, heat));
  col = mix(col, vec3(1.0), smoothstep(0.96, 1.0, heat));
  float a = smoothstep(0.02, 0.32, heat) * uOpacity;
  // Brighter than 1 at the core so the bloom pass catches it.
  gl_FragColor = vec4(col * a * (0.7 + heat * 0.7 + uBeat * 0.35), 1.0);
}`;

function makeFire(seed: number) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: fireVert,
    fragmentShader: fireFrag,
    uniforms: { uTime: { value: 0 }, uBeat: { value: 0 }, uSeed: { value: seed }, uOpacity: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.1), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

export function useSkull(material: THREE.Material) {
  const gltf = useGLTF(SKULL_URL);
  const skull = useMemo(() => {
    let geo: THREE.BufferGeometry | null = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !geo) geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    });
    const mesh = new THREE.Mesh(geo as unknown as THREE.BufferGeometry, material);
    mesh.scale.setScalar(K);
    mesh.position.copy(SEAT).multiplyScalar(-K);
    mesh.frustumCulled = false;

    const tex = glowTexture();
    const sprite = (color: string, opacity: number) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      s.frustumCulled = false;
      return s;
    };
    // A hot glow fills each socket; the fireball burns in front of it.
    const eyes = [-1, 1].map((sx) => {
      const s = sprite('#ff3d12', 1);
      s.position.copy(toPivot(EYE.clone().setX(EYE.x * sx)));
      s.renderOrder = 2;
      return s;
    });
    const fires = [-1, 1].map((sx, i) => {
      const f = makeFire(i * 17.3 + 4.1);
      // Centred on the socket, a touch forward, with room above for the flames.
      f.position.copy(toPivot(EYE.clone().setX(EYE.x * sx))).add(new THREE.Vector3(0, 0.3, 0.35));
      return f;
    });
    const aura = sprite('#7a2cff', 0.32);
    aura.position.copy(toPivot(MID)).add(new THREE.Vector3(0, 0.3, -2.2));
    aura.scale.setScalar(15);
    aura.renderOrder = -1;

    const pivot = new THREE.Group();
    pivot.position.copy(BASE);
    pivot.rotation.order = 'YXZ';
    pivot.rotation.x = TILT;
    pivot.add(aura, mesh, ...eyes, ...fires);
    return { pivot, eyes, fires, aura, tex, yaw: 0 };
  }, [gltf, material]);

  useEffect(
    () => () => {
      skull.tex.dispose();
      for (const s of [...skull.eyes, skull.aura]) s.material.dispose();
      for (const f of skull.fires) {
        f.geometry.dispose();
        (f.material as THREE.Material).dispose();
      }
    },
    [skull],
  );
  return skull;
}

export type Skull = ReturnType<typeof useSkull>;

const tmpQ = new THREE.Quaternion();

/** Per frame: the head follows the camera; the eye fires roar on the heartbeat. */
export function updateSkull(skull: Skull, camera: THREE.Camera, t: number, beat: number, dt: number) {
  const p = camera.position;
  // Only part of the way round: enough to feel watched, not enough to lose the three-quarter view.
  const want = clamp(Math.atan2(p.x - BASE.x, p.z - BASE.z) * 0.45, -0.35, 0.35);
  skull.yaw = damp(skull.yaw, want, 1.2, dt);
  skull.pivot.rotation.y = skull.yaw + Math.sin(t * 0.37) * 0.025;
  skull.pivot.rotation.x = TILT + Math.sin(t * 0.29) * 0.015;
  const flicker = 0.75 + 0.25 * Math.sin(t * 13.0) * Math.sin(t * 7.3 + 1.0);
  for (const e of skull.eyes) {
    e.scale.setScalar(1.6 + beat * 0.6 + flicker * 0.25);
    e.material.opacity = 0.55 + beat * 0.25;
  }
  // Fireballs always face the camera (undo the head's turn, then match the camera).
  skull.pivot.updateMatrixWorld();
  skull.pivot.getWorldQuaternion(tmpQ).invert().multiply(camera.quaternion);
  for (const f of skull.fires) {
    f.quaternion.copy(tmpQ);
    const u = (f.material as THREE.ShaderMaterial).uniforms;
    u.uTime.value = t;
    u.uBeat.value = beat;
    f.scale.setScalar(1 + beat * 0.12 + flicker * 0.05);
  }
  skull.aura.material.opacity = 0.26 + beat * 0.14;
}

useGLTF.preload(SKULL_URL);
