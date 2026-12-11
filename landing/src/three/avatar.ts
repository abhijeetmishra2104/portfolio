import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { damp } from '../lib/math';

export const AVATAR_URL = '/models/avatar.glb';
export type Clip = 'Idle' | 'Wave' | 'Float' | 'Fall' | 'Tumble' | 'Land';
export const CLIPS: Clip[] = ['Idle', 'Wave', 'Float', 'Fall', 'Tumble', 'Land'];
export const LAND_DURATION = 2.6;

/** Uniforms shared by every material of one avatar instance. */
export interface AvatarLook {
  rimColor: { value: THREE.Color };
  rimStrength: { value: number };
  rimPower: { value: number };
  /** 0 = normal, 1 = fully lit by rim only (glassy / ghost). */
  glass: { value: number };
  opacity: { value: number };
}

export interface AvatarInstance {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Record<Clip, THREE.AnimationAction>;
  weights: Record<Clip, number>;
  look: AvatarLook;
  materials: THREE.MeshStandardMaterial[];
}

/**
 * Inject a fresnel rim term into the avatar's standard material, so the
 * near-black suit and hair always keep a readable silhouette.
 */
function patchMaterial(mat: THREE.MeshStandardMaterial, look: AvatarLook) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = look.rimColor;
    shader.uniforms.uRimStrength = look.rimStrength;
    shader.uniforms.uRimPower = look.rimPower;
    shader.uniforms.uGlass = look.glass;
    shader.uniforms.uOpacityMul = look.opacity;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uRimColor; uniform float uRimStrength; uniform float uRimPower; uniform float uGlass; uniform float uOpacityMul;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float avNdv = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
float avRim = pow(1.0 - avNdv, uRimPower);
totalEmissiveRadiance += uRimColor * uRimStrength * avRim;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight = mix(outgoingLight, uRimColor * (0.08 + avRim * uRimStrength * 1.4), uGlass);
diffuseColor.a *= uOpacityMul * mix(1.0, 0.18 + 0.82 * avRim, uGlass);
#include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'avatar-rim';
}

export function makeLook(rim = '#bcd2ff', strength = 1.6, power = 2.4): AvatarLook {
  return {
    rimColor: { value: new THREE.Color(rim) },
    rimStrength: { value: strength },
    rimPower: { value: power },
    glass: { value: 0 },
    opacity: { value: 1 },
  };
}

/** A fresh, independently animated copy of the avatar. */
export function useAvatarInstance(look?: AvatarLook): AvatarInstance {
  const gltf = useGLTF(AVATAR_URL);
  return useMemo(() => {
    const root = cloneSkinned(gltf.scene) as THREE.Group;
    const l = look ?? makeLook();
    const materials: THREE.MeshStandardMaterial[] = [];
    const cache = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    root.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false; // skinned bounds are stale; the avatar is always framed anyway
      const swap = (m: THREE.Material) => {
        let c = cache.get(m);
        if (!c) {
          c = (m as THREE.MeshStandardMaterial).clone();
          c.vertexColors = true;
          patchMaterial(c, l);
          cache.set(m, c);
          materials.push(c);
        }
        return c;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
    });

    const mixer = new THREE.AnimationMixer(root);
    const actions = {} as Record<Clip, THREE.AnimationAction>;
    const weights = {} as Record<Clip, number>;
    for (const name of CLIPS) {
      const clip = gltf.animations.find((a) => a.name === name);
      if (!clip) throw new Error(`avatar.glb is missing clip ${name}`);
      const a = mixer.clipAction(clip);
      a.setLoop(THREE.LoopRepeat, Infinity);
      a.enabled = true;
      a.setEffectiveWeight(0);
      a.play();
      actions[name] = a;
      weights[name] = 0;
    }
    // Land is scrubbed by scroll, never advanced by time.
    actions.Land.timeScale = 0;
    weights.Idle = 1;
    actions.Idle.setEffectiveWeight(1);
    return { root, mixer, actions, weights, look: l, materials };
  }, [gltf, look]);
}

/** Make every material of an instance see-through (or not). */
export function setTranslucent(inst: AvatarInstance, on: boolean, additive = false) {
  for (const m of inst.materials) {
    if (m.transparent !== on || (m.blending === THREE.AdditiveBlending) !== additive) {
      m.transparent = on;
      m.depthWrite = !on;
      m.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
      m.needsUpdate = true;
    }
  }
}

/**
 * Crossfade toward the target clip weights (they need not sum to 1; they are
 * normalised so the rig never falls back into its T-pose), then advance time.
 *
 * @param landT 0..1 position inside the scrubbed Land clip.
 */
export function driveAvatar(
  inst: AvatarInstance,
  targets: Partial<Record<Clip, number>>,
  dt: number,
  opts: { landT?: number; fade?: number; timeScale?: number } = {},
) {
  let sum = 0;
  for (const c of CLIPS) sum += Math.max(0, targets[c] ?? 0);
  if (sum <= 0) {
    targets = { Idle: 1 };
    sum = 1;
  }
  const lambda = opts.fade ?? 7;
  let total = 0;
  for (const c of CLIPS) {
    const goal = Math.max(0, targets[c] ?? 0) / sum;
    inst.weights[c] = damp(inst.weights[c], goal, lambda, dt);
    if (inst.weights[c] < 0.001 && goal === 0) inst.weights[c] = 0;
    total += inst.weights[c];
  }
  for (const c of CLIPS) inst.actions[c].setEffectiveWeight(inst.weights[c] / (total || 1));

  if (opts.landT !== undefined) {
    inst.actions.Land.time = Math.min(opts.landT, 0.999) * LAND_DURATION;
  }
  inst.mixer.update(dt * (opts.timeScale ?? 1));
}

useGLTF.preload(AVATAR_URL);
