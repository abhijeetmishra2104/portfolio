import * as THREE from 'three';
import { useEffect, useMemo } from 'react';

/**
 * Key, fill and two strong rim lights. The suit and hair are nearly black, so
 * the rims do most of the work of separating the figure from the background.
 * The lights are parented to `target`, an unrotated anchor that the world
 * keeps at the avatar's position, so the rims stay behind the figure as seen
 * from the camera however the figure turns.
 */
export function AvatarLights({
  target,
  keyColor = '#ffffff',
  keyIntensity = 2.6,
  rimA = '#9fc0ff',
  rimB = '#ffffff',
  rimIntensity = 5,
  fill = 0.9,
  ground = '#30343f',
  rig,
}: {
  target: THREE.Object3D;
  keyColor?: string;
  keyIntensity?: number;
  rimA?: string;
  rimB?: string;
  rimIntensity?: number;
  fill?: number;
  ground?: string;
  /** Receives the lights, for worlds that animate their colours. */
  rig?: React.MutableRefObject<{
    key: THREE.DirectionalLight;
    rim1: THREE.DirectionalLight;
    rim2: THREE.DirectionalLight;
    hemi?: THREE.HemisphereLight;
  } | null>;
}) {
  const lights = useMemo(() => {
    const key = new THREE.DirectionalLight(keyColor, keyIntensity);
    key.position.set(2.2, 3.2, 4.5);
    const rim1 = new THREE.DirectionalLight(rimA, rimIntensity);
    rim1.position.set(-3.5, 2.6, -3.2);
    const rim2 = new THREE.DirectionalLight(rimB, rimIntensity * 0.7);
    rim2.position.set(3.4, 1.4, -2.6);
    for (const l of [key, rim1, rim2]) l.target = target;
    const hemi = new THREE.HemisphereLight('#ffffff', ground, fill);
    return { key, rim1, rim2, hemi };
  }, [target, keyColor, keyIntensity, rimA, rimB, rimIntensity, ground, fill]);

  useEffect(() => {
    // Directional lights are positioned relative to the avatar each frame by
    // parenting them to it; their targets point back at it.
    const { key, rim1, rim2 } = lights;
    target.add(key, rim1, rim2);
    if (rig) rig.current = lights;
    return () => {
      target.remove(key, rim1, rim2);
    };
  }, [lights, target]);

  return <primitive object={lights.hemi} />;
}
