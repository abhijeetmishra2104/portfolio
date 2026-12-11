import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { clamp, damp } from '../../lib/math';
import { spineZ } from '../../lib/work';
import { SPINE_TOP } from './Spine';

// The skull on top of the spine: the shape of Khronos' CC0 "ScatteringSkull"
// sample (jaw and teeth included), drawn with the spine's own bone shader.
// Embers burn in its eye sockets, a glow rises behind it, and it turns its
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
    const eyes = [-1, 1].map((sx) => {
      const s = sprite('#ff2a6d', 1);
      s.position.copy(toPivot(EYE.clone().setX(EYE.x * sx)));
      s.renderOrder = 2;
      return s;
    });
    const aura = sprite('#7a2cff', 0.32);
    aura.position.copy(toPivot(MID)).add(new THREE.Vector3(0, 0.3, -2.2));
    aura.scale.setScalar(15);
    aura.renderOrder = -1;

    const pivot = new THREE.Group();
    pivot.position.copy(BASE);
    pivot.rotation.order = 'YXZ';
    pivot.rotation.x = TILT;
    pivot.add(aura, mesh, ...eyes);
    return { pivot, eyes, aura, tex, yaw: 0 };
  }, [gltf, material]);

  useEffect(
    () => () => {
      skull.tex.dispose();
      for (const s of [...skull.eyes, skull.aura]) s.material.dispose();
    },
    [skull],
  );
  return skull;
}

export type Skull = ReturnType<typeof useSkull>;

/** Per frame: the head follows the camera; the eyes smoulder on the heartbeat. */
export function updateSkull(skull: Skull, camera: THREE.Camera, t: number, beat: number, dt: number) {
  const p = camera.position;
  // Only part of the way round: enough to feel watched, not enough to lose the three-quarter view.
  const want = clamp(Math.atan2(p.x - BASE.x, p.z - BASE.z) * 0.45, -0.35, 0.35);
  skull.yaw = damp(skull.yaw, want, 1.2, dt);
  skull.pivot.rotation.y = skull.yaw + Math.sin(t * 0.37) * 0.025;
  skull.pivot.rotation.x = TILT + Math.sin(t * 0.29) * 0.015;
  const flicker = 0.75 + 0.25 * Math.sin(t * 13.0) * Math.sin(t * 7.3 + 1.0);
  for (const e of skull.eyes) {
    e.scale.setScalar(0.95 + beat * 0.55 + flicker * 0.2);
    e.material.opacity = 0.7 + beat * 0.3;
  }
  skull.aura.material.opacity = 0.26 + beat * 0.14;
}

useGLTF.preload(SKULL_URL);
