import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { director } from '../../lib/director';
import { lerp, seg } from '../../lib/math';
import type { Quality } from '../../lib/tier';
import { driveAvatar, useAvatarInstance } from '../avatar';
import { AvatarLights } from '../AvatarLights';
import { useWorld, World } from '../World';

// Milestone 1: the avatar, lit, with scroll driving a simple camera move and
// clip crossfades across the whole sequence.
export function SpaceWorld(props: { quality: Quality }) {
  return (
    <World id="space" background="#07080c">
      <SpaceContent {...props} />
    </World>
  );
}

function SpaceContent(_props: { quality: Quality }) {
  const { camera } = useWorld();
  const avatar = useAvatarInstance();
  const anchor = useMemo(() => new THREE.Group(), []);

  useFrame(() => {
    if (!director.active.has('space')) return;
    const p = director.p;
    const landT = seg(p, 0.7, 0.85);
    driveAvatar(
      avatar,
      {
        Float: 1 - seg(p, 0.25, 0.3),
        Fall: seg(p, 0.25, 0.3) * (1 - seg(p, 0.42, 0.47)),
        Tumble: seg(p, 0.42, 0.47) * (1 - seg(p, 0.66, 0.7)),
        Land: seg(p, 0.66, 0.7) * (1 - seg(p, 0.86, 0.88)),
        Idle: seg(p, 0.86, 0.88) * (1 - seg(p, 0.9, 0.92)),
        Wave: seg(p, 0.9, 0.92),
      },
      director.dt,
      { landT },
    );
    const a = lerp(-0.5, 0.5, p) * Math.PI;
    camera.position.set(Math.sin(a) * 4.2, 1.2 + Math.sin(p * Math.PI) * 0.8, Math.cos(a) * 4.2);
    camera.lookAt(0, 0.95, 0);
  }, -2);

  return (
    <>
      <primitive object={avatar.root} />
      <primitive object={anchor} />
      <AvatarLights target={anchor} />
      <gridHelper args={[6, 12, '#3a3f4d', '#1c1f27']} />
    </>
  );
}
