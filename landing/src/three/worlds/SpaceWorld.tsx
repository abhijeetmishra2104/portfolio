import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { content } from '../../content';
import { director } from '../../lib/director';
import { clamp, lerp, seg, smooth, span } from '../../lib/math';
import { fitFov, visibleHeight } from '../../lib/screens';
import { CAREER_AT, T } from '../../lib/timeline';
import type { Quality } from '../../lib/tier';
import { driveAvatar, makeLook, setTranslucent, useAvatarInstance, type AvatarInstance } from '../avatar';
import { AvatarLights } from '../AvatarLights';
import { useWorld, World } from '../World';
import { avatarZ, cameraZ, careerPace, careerTravel } from '../space/path';
import { CareerLayer } from '../space/Career';
import { usePlanet } from '../space/Planet';
import { useStars } from '../space/Stars';
import { Headline } from '../space/Headline';
import { paletteAt, useTunnel } from '../space/Tunnel';
import { KitLayer } from '../space/KitLayer';
import { useNebula } from '../space/Nebula';

const FOV = 40;
const GHOST_OFFSETS: [number, number, number][] = [
  [-1.1, 0.35, -2.2],
  [1.0, -0.45, -4.4],
  [0.25, 0.8, -6.6],
];
const BG_SPACE = new THREE.Color('#020306');
type Rig = { key: THREE.DirectionalLight; rim1: THREE.DirectionalLight; rim2: THREE.DirectionalLight };

export function SpaceWorld(props: { quality: Quality }) {
  return (
    <World id="space" background="#020306" fov={FOV}>
      <SpaceContent {...props} />
    </World>
  );
}

function SpaceContent({ quality }: { quality: Quality }) {
  const { camera, scene } = useWorld();
  const tunnel = useTunnel(quality);
  const ghosts = useRef<(AvatarInstance | null)[]>([]);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const look = useMemo(() => makeLook('#c9dbff', 0.9, 3), []);
  const avatar = useAvatarInstance(look);
  const anchor = useMemo(() => new THREE.Group(), []);
  // Everything in the story rides in this group. During the career journey the
  // story holds still while the camera travels on: the group travels with it,
  // so the story's scene is unchanged around the camera, while the career stops
  // (outside the group) and the rocks stream past.
  const track = useMemo(() => new THREE.Group(), []);
  const rig = useRef<Rig | null>(null);
  const planet = usePlanet();
  const stars = useStars(quality.particles > 2000 ? 1600 : 700);
  const nebula = useNebula(quality.particles > 2000 ? 5 : 3);
  const headline = useMemo(() => new Headline(content.headline), []);
  useEffect(() => () => headline.dispose(), [headline]);

  // Headline size: fill a comfortable share of the view at the distance it is read from.
  useEffect(() => {
    const vA = size.width / size.height;
    const d = cameraZ(T.headlineIn[1]) - headline.z;
    const visH = visibleHeight(d, fitFov(FOV, vA, 0.9));
    const longest = Math.max(...content.headline.map((l) => l.length));
    headline.size = Math.min(visH * 0.17, (visH * vA * 0.82) / (longest * 0.7));
  }, [size, headline]);

  useFrame(() => {
    if (!director.active.has('space')) return;
    const p = director.p;
    const dt = director.dt;

    // Camera (cz is in the story's frame; the world camera is `travel` further on).
    const travel = careerTravel(director.career);
    track.position.z = -travel;
    const cz = cameraZ(p);
    const drift = smooth(seg(p, T.swapIntro, 0.3));
    camera.position.set(0, lerp(0.12, 0.3, drift), cz);
    const roll = seg(p, 0.38, T.swapRoom);
    // The career dive: the camera sways and banks a little, and its view
    // widens with speed.
    const c = director.career;
    const t = director.time;
    const journey = smooth(seg(c, 0, 0.08)) * (1 - smooth(seg(c, 0.92, 1)));
    const pace = careerPace(c);
    camera.position.x += Math.sin(t * 0.43) * 0.3 * journey;
    camera.position.y += Math.sin(t * 0.61 + 1) * 0.18 * journey;
    camera.rotation.set(
      lerp(0, -0.03, drift) * (1 - roll),
      0,
      roll * roll * 2.4 + Math.sin(roll * 9) * 0.06 + Math.sin(t * 0.37) * 0.045 * journey,
    );
    const fov = Math.round((fitFov(FOV, size.width / size.height, 0.9) + pace * 10) * 100) / 100;
    if (camera.fov !== fov) {
      camera.fov = fov;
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
    // Diving through the career journey: closer to the camera, head first into
    // the depth, swaying. It hands back to the story's fall as the tunnel opens.
    const dive = journey;
    const closer = 17 * smooth(seg(c, 0, 0.1)) * (1 - smooth(seg(p, CAREER_AT, 0.42)));
    r.position.z += closer;
    r.position.x += Math.sin(t * 0.45) * 0.45 * dive;
    r.position.y += lerp(0, 0.45, dive) + Math.sin(t * 0.8) * 0.12 * dive;
    r.rotation.x = lerp(r.rotation.x, 1.2, dive);
    r.rotation.z = Math.sin(t * 0.6) * 0.22 * dive;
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
    stars.points.position.z = cz * 0.6 + travel * 0.4; // stars drift slower than the camera: deep parallax

    headline.update(span(p, T.headlineIn), span(p, T.spread), cz);

    // Tunnel
    const reveal = smooth(span(p, T.tunnelIn));
    const pal = paletteAt(p, T.palette);
    const tu = tunnel.uniforms;
    tunnel.group.visible = reveal > 0.001;
    tu.uReveal.value = reveal;
    tu.uCamZ.value = cz;
    tu.uTravel.value = travel;
    tu.uTime.value = director.time;
    tu.uPx.value = dpr;
    tu.uColA.value.copy(pal.a);
    tu.uColB.value.copy(pal.b);
    tu.uGlint.value.copy(pal.glint);
    tu.uBoost.value = 1 + smooth(span(p, T.bloom)) * 2.5;
    (scene.background as THREE.Color).copy(BG_SPACE).lerp(pal.bg, reveal);
    stars.uniforms.uOpacity.value = 1 - reveal * 0.7;
    nebula.mesh.position.set(camera.position.x, camera.position.y, cz);
    nebula.time.value = director.time;
    nebula.flow.value = -(cz - travel - 5) * 0.012;
    nebula.opacity.value = 1 - reveal * 0.6;

    // Avatar look: translucent in the tunnel, rim takes the palette colour.
    const glass = smooth(span(p, T.translucent));
    look.glass.value = glass * 0.8;
    look.rimColor.value.set('#c9dbff').lerp(pal.rim, inTunnel);
    look.rimStrength.value = 0.9 + inTunnel * 1.1;
    const warm = director.warming;
    setTranslucent(avatar, warm ? warm % 2 === 0 : glass > 0.01);

    const ghostAmt = smooth(span(p, T.ghosts));
    ghosts.current.forEach((g, i) => {
      if (!g) return;
      const vis = ghostAmt > 0.01 || warm > 0;
      g.root.visible = vis;
      if (!vis) return;
      const o = GHOST_OFFSETS[i];
      const lag = 0.6 + i * 0.45;
      g.root.position.set(
        r.position.x + o[0] * ghostAmt + Math.sin(director.time * 0.9 + i * 2) * 0.25,
        r.position.y + o[1] * ghostAmt,
        r.position.z + o[2] * ghostAmt,
      );
      g.root.rotation.order = 'YXZ';
      g.root.rotation.set(0, r.rotation.y - lag * 0.6, 0);
      g.look.rimColor.value.copy(pal.rim);
      g.look.opacity.value = ghostAmt * (0.55 - i * 0.12);
      driveAvatar(g, { Tumble: 1 }, dt, { fade: 30 });
    });

    if (rig.current) {
      rig.current.rim1.color.set('#8fb4ff').lerp(pal.a, inTunnel);
      rig.current.rim2.color.set('#ffffff').lerp(pal.glint, inTunnel);
      rig.current.rim1.intensity = 5.5 + inTunnel * 3;
      rig.current.key.intensity = lerp(2.4, 1.2, clamp(fall));
    }

    camera.position.z = cz - travel;
  }, -2);

  return (
    <>
      <CareerLayer quality={quality} />
      <primitive object={track}>
      <primitive object={nebula.mesh} />
      <primitive object={stars.points} />
      <KitLayer quality={quality} planet={planet} />
      <primitive object={planet.group} />
      <primitive object={headline.group} />
      <primitive object={tunnel.group} />
      <primitive object={avatar.root} />
      {Array.from({ length: quality.ghosts }, (_, i) => (
        <Ghost key={i} index={i} out={ghosts} />
      ))}
      <primitive object={anchor} />
      <AvatarLights target={anchor} rig={rig} rimA="#8fb4ff" rimB="#ffffff" rimIntensity={5.5} ground="#0a1020" fill={0.55} />
      </primitive>
    </>
  );
}

/** A see-through echo of the avatar that trails it down the tunnel. */
function Ghost({ index, out }: { index: number; out: React.MutableRefObject<(AvatarInstance | null)[]> }) {
  const look = useMemo(() => {
    const l = makeLook('#ffffff', 2.2, 1.6);
    l.glass.value = 1;
    return l;
  }, []);
  const g = useAvatarInstance(look);
  useEffect(() => {
    setTranslucent(g, true, true);
    g.mixer.setTime(0.7 + index * 0.55); // out of step with the original
    g.root.visible = false;
    out.current[index] = g;
    return () => {
      out.current[index] = null;
    };
  }, [g, index, out]);
  return <primitive object={g.root} />;
}
