import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { content } from '../../content';
import { director } from '../../lib/director';
import { clamp, lerp, seg, smooth, span } from '../../lib/math';
import { visibleHeight } from '../../lib/screens';
import { T } from '../../lib/timeline';
import type { Quality } from '../../lib/tier';
import { driveAvatar, makeLook, useAvatarInstance } from '../avatar';
import { AvatarLights } from '../AvatarLights';
import { useWorld, World } from '../World';
import { avatarZ, cameraZ } from '../space/path';
import { usePlanet } from '../space/Planet';
import { useStars } from '../space/Stars';
import { Headline } from '../space/Headline';

const FOV = 40;
type Rig = { key: THREE.DirectionalLight; rim1: THREE.DirectionalLight; rim2: THREE.DirectionalLight };

export function SpaceWorld(props: { quality: Quality }) {
  return (
    <World id="space" background="#020306" fov={FOV}>
      <SpaceContent {...props} />
    </World>
  );
}

function SpaceContent({ quality }: { quality: Quality }) {
  const { camera } = useWorld();
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const look = useMemo(() => makeLook('#c9dbff', 1.25, 2.6), []);
  const avatar = useAvatarInstance(look);
  const anchor = useMemo(() => new THREE.Group(), []);
  const rig = useRef<Rig | null>(null);
  const planet = usePlanet();
  const stars = useStars(quality.particles > 2000 ? 1600 : 700);
  const headline = useMemo(() => new Headline(content.headline), []);
  useEffect(() => () => headline.dispose(), [headline]);

  // Headline size: fill a comfortable share of the view at the distance it is read from.
  useEffect(() => {
    const vA = size.width / size.height;
    const d = cameraZ(T.headlineIn[1]) - headline.z;
    const visH = visibleHeight(d, FOV);
    const longest = Math.max(...content.headline.map((l) => l.length));
    headline.size = Math.min(visH * 0.17, (visH * vA * 0.82) / (longest * 0.7));
  }, [size, headline]);

  useFrame(() => {
    if (!director.active.has('space')) return;
    const p = director.p;
    const dt = director.dt;

    // Camera
    const cz = cameraZ(p);
    const drift = smooth(seg(p, T.swapIntro, 0.3));
    camera.position.set(0, lerp(0.12, 0.3, drift), cz);
    camera.rotation.set(lerp(0, -0.03, drift), 0, 0);
    if (camera.fov !== FOV) {
      camera.fov = FOV;
      camera.updateProjectionMatrix();
    }

    // Avatar: floats, turns away, falls into the distance, tumbles down the tunnel.
    const turn = smooth(span(p, T.turn));
    const fall = span(p, T.fall);
    const inTunnel = seg(p, 0.37, 0.43);
    const r = avatar.root;
    const az = avatarZ(p);
    const sway = Math.sin(director.time * 0.7) * 0.18 * inTunnel;
    r.position.set(sway, lerp(-0.98, -1.35, Math.sin(Math.PI * fall)) + lerp(0, 0.05, inTunnel), az);
    r.rotation.order = 'YXZ';
    r.rotation.set(0.55 * smooth(seg(p, 0.25, 0.32)) * (1 - inTunnel), Math.PI * turn + inTunnel * p * 9, 0);
    anchor.position.set(r.position.x, r.position.y + 0.95, r.position.z);

    driveAvatar(
      avatar,
      {
        Float: 1 - seg(p, T.fall[0], T.fall[0] + 0.02),
        Fall: seg(p, T.fall[0], T.fall[0] + 0.02) * (1 - seg(p, 0.37, 0.4)),
        Tumble: seg(p, 0.37, 0.4),
      },
      dt,
    );

    // Planet sinks out of view as we arrive in space.
    const sink = smooth(span(p, T.planetSink));
    planet.group.position.set(0, -32.6 - sink * 9, -16 - sink * 6);
    planet.group.rotation.set(0.3, director.time * 0.004, 0);
    planet.opacity.value = 1 - sink;
    planet.group.visible = sink < 1;

    stars.uniforms.uTime.value = director.time;
    stars.uniforms.uPx.value = dpr;
    stars.points.position.z = cz * 0.6; // stars drift slower than the camera: deep parallax

    headline.update(span(p, T.headlineIn), span(p, T.spread), cz);

    if (rig.current) {
      rig.current.rim1.intensity = 5.5;
      rig.current.key.intensity = lerp(2.4, 1.6, clamp(fall));
    }
  }, -2);

  return (
    <>
      <primitive object={stars.points} />
      <primitive object={planet.group} />
      <primitive object={headline.group} />
      <primitive object={avatar.root} />
      <primitive object={anchor} />
      <AvatarLights target={anchor} rig={rig} rimA="#8fb4ff" rimB="#ffffff" rimIntensity={5.5} ground="#0a1020" fill={0.55} />
    </>
  );
}
