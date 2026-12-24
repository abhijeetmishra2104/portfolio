import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { content } from '../../content';
import { director } from '../../lib/director';
import { approachAt, heroView, tickHero } from '../../lib/hero';
import { clamp, damp, lerp, seg, smooth, span } from '../../lib/math';
import { fitFov, visibleHeight } from '../../lib/screens';
import { CAREER_AT, T } from '../../lib/timeline';
import type { Quality } from '../../lib/tier';
import { driveAvatar, makeLook, setTranslucent, useAvatarInstance, type AvatarInstance } from '../avatar';
import { AvatarLights } from '../AvatarLights';
import { useWorld, World } from '../World';
import { avatarZ, cameraZ, careerPace, careerTravel } from '../space/path';
import { CareerLayer } from '../space/Career';
import { heroFrame, SUN_RADIUS } from '../space/Hero';
import { usePlanet } from '../space/Planet';
import { useSun } from '../space/Sun';
import { useStars } from '../space/Stars';
import { Headline } from '../space/Headline';
import { paletteAt, useTunnel } from '../space/Tunnel';
import { KitLayer } from '../space/KitLayer';
import { useNebula } from '../space/Nebula';

const FOV = 40;
const RAD = Math.PI / 180;
const GHOST_OFFSETS: [number, number, number][] = [
  [-1.1, 0.35, -2.2],
  [1.0, -0.45, -4.4],
  [0.25, 0.8, -6.6],
];
const BG_SPACE = new THREE.Color('#020306');
type Rig = { key: THREE.DirectionalLight; rim1: THREE.DirectionalLight; rim2: THREE.DirectionalLight; hemi?: THREE.HemisphereLight };

// The opening screen's light: the sun behind the horizon, and what it does to the astronaut's edge.
const DAWN_RIM = new THREE.Color('#ffc98a');
const DAWN_RIM_A = new THREE.Color('#ff9d5c');
const DAWN_RIM_B = new THREE.Color('#ffd9ad');
const STORY_RIM = new THREE.Color('#c9dbff');
const STORY_RIM_A = new THREE.Color('#8fb4ff');
const STORY_RIM_B = new THREE.Color('#ffffff');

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

  // The opening screen: its camera and the astronaut's place for this viewport,
  // the sun, the light it throws along the ground, and a little parallax from the pointer.
  const frame = useMemo(() => heroFrame(size.width / size.height), [size.width, size.height]);
  const sun = useSun();
  const sunLight = useMemo(() => {
    const l = new THREE.DirectionalLight('#ffb070', 0);
    l.target.position.copy(frame.stand);
    return l;
  }, [frame]);
  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      stand: new THREE.Quaternion(),
      m: new THREE.Matrix4(),
      x: new THREE.Vector3(),
      z: new THREE.Vector3(),
      sun: new THREE.Vector3(),
      pointer: new THREE.Vector2(),
      sway: new THREE.Vector2(),
    }),
    [],
  );
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      tmp.pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [tmp]);

  // Headline size: fill a comfortable share of the view at the distance it is read from.
  useEffect(() => {
    const vA = size.width / size.height;
    const d = cameraZ(T.headlineIn[1]) - headline.z;
    const visH = visibleHeight(d, fitFov(FOV, vA, 0.9));
    const longest = Math.max(...content.headline.map((l) => l.length));
    headline.size = Math.min(visH * 0.21, (visH * vA * 0.82) / (longest * 0.56));
  }, [size, headline]);

  useFrame(() => {
    if (!director.active.has('space')) return;
    const p = director.p;
    const dt = director.dt;

    // The opening screen: `a` runs 0 → 1 as the camera reaches the astronaut,
    // and the sun comes up by itself once the loader has lifted.
    const warm = director.warming;
    const a = warm ? 1 : approachAt(p);
    tickHero(dt);
    const rise = heroView.rise;
    const lit = smooth(seg(a, 0.3, 0.95)); // the story's own light takes over
    const sunOn = 1 - smooth(seg(a, 0.4, 0.84));
    // It ends a little over half up, so the rise in the land beside it never hides the whole disc.
    frame.sunDir(lerp(-SUN_RADIUS * 2.6, SUN_RADIUS * 0.8, rise), tmp.sun);

    // Camera (cz is in the story's frame; the world camera is `travel` further on).
    const travel = careerTravel(director.career);
    track.position.z = -travel;
    const cz = cameraZ(p);
    const drift = smooth(seg(p, T.arrive, 0.3));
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
    const storyFov = fitFov(FOV, size.width / size.height, 0.9) + pace * 10;
    // The opening's long lens opens up to the story's as the camera comes in.
    const lens = a < 1 ? 2 * Math.atan(lerp(Math.tan((frame.fov * RAD) / 2), Math.tan((storyFov * RAD) / 2), a)) / RAD : storyFov;
    const fov = Math.round(lens * 100) / 100;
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

    // The opening: he stands small on the horizon, watching the sun come up,
    // then turns and lifts off toward the camera.
    const liftOff = smooth(seg(a, 0.1, 1));
    if (liftOff < 1) {
      tmp.z.copy(tmp.sun).addScaledVector(frame.up, -tmp.sun.dot(frame.up)).normalize();
      tmp.x.crossVectors(frame.up, tmp.z).normalize();
      tmp.stand.setFromRotationMatrix(tmp.m.makeBasis(tmp.x, frame.up, tmp.z));
      r.quaternion.slerpQuaternions(tmp.stand, tmp.quat.copy(r.quaternion), liftOff);
      r.position.lerpVectors(frame.stand, tmp.pos.copy(r.position), liftOff);
      r.position.y += Math.sin(Math.PI * liftOff) * 0.5;
    }
    const grown = lerp(frame.scale, 1, liftOff);
    r.scale.setScalar(grown);
    anchor.position.set(r.position.x, r.position.y + 0.95 * grown, r.position.z);

    const afloat = smooth(seg(a, 0.06, 0.42));
    driveAvatar(
      avatar,
      {
        Idle: 1 - afloat,
        Float: (1 - seg(p, T.fall[0], T.fall[0] + 0.02)) * afloat,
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
    // The opening's horizon: a smooth dark cover over the low-poly world, a thin
    // bright line of air on the limb, and the sun's warmth where it is coming up.
    const cover = 1 - smooth(seg(a, 0.18, 0.7));
    planet.cover.value = cover;
    planet.shell.visible = cover > 0.001;
    planet.hero.value = 1 - smooth(seg(a, 0.25, 0.9));
    planet.dawn.value = rise;
    planet.center.value.set(planet.group.position.x, planet.group.position.y, planet.group.position.z - travel);
    planet.sunDir.value.copy(tmp.sun);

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
    nebula.time.value = director.time;
    nebula.flow.value = -(cz - travel - 5) * 0.012;
    // On the opening screen the clouds stay back, so the dawn and the words carry it.
    nebula.opacity.value = (1 - reveal * 0.6) * lerp(0.16, 1, a);

    // Avatar look: translucent in the tunnel, rim takes the palette colour.
    const glass = smooth(span(p, T.translucent));
    look.glass.value = glass * 0.8;
    look.rimColor.value.copy(STORY_RIM).lerp(pal.rim, inTunnel);
    look.rimStrength.value = 0.9 + inTunnel * 1.1;
    const dawn = 0.18 + 0.82 * rise;
    if (lit < 1) {
      // Against the sunrise he is a dark shape with a warm edge.
      look.rimColor.value.lerp(DAWN_RIM, 1 - lit);
      look.rimStrength.value = lerp(3.4 * dawn, look.rimStrength.value, lit);
    }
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
      const { key, rim1, rim2, hemi } = rig.current;
      rim1.color.copy(STORY_RIM_A).lerp(pal.a, inTunnel);
      rim2.color.copy(STORY_RIM_B).lerp(pal.glint, inTunnel);
      rim1.intensity = 5.5 + inTunnel * 3;
      rim2.intensity = 5.5 * 0.7;
      key.intensity = lerp(2.4, 1.2, clamp(fall));
      if (hemi) hemi.intensity = 0.55;
      if (lit < 1) {
        // The opening has one light, the sun behind the horizon: no key, and warm, weaker rims.
        key.intensity *= lit;
        if (hemi) hemi.intensity = lerp(0.07, 0.55, lit);
        rim1.color.lerp(DAWN_RIM_A, 1 - lit);
        rim2.color.lerp(DAWN_RIM_B, 1 - lit);
        rim1.intensity = lerp(1.3 * dawn, rim1.intensity, lit);
        rim2.intensity = lerp(0.9 * dawn, rim2.intensity, lit);
      }
    }
    // The sun's own light skims the ground toward the camera.
    sunLight.position.copy(frame.stand).addScaledVector(tmp.sun, 80).addScaledVector(frame.up, 2.4);
    // It is for the opening only: by the time the lens has opened, the story's key light has the ground.
    sunLight.intensity = 2.4 * rise * (1 - smooth(seg(a, 0.08, 0.5)));

    camera.position.z = cz - travel;

    // The opening's camera: a long lens further back, easing into the story's.
    tmp.sway.x = damp(tmp.sway.x, tmp.pointer.x, 2.2, dt);
    tmp.sway.y = damp(tmp.sway.y, tmp.pointer.y, 2.2, dt);
    if (a < 1) {
      camera.position.lerpVectors(frame.camera, tmp.pos.copy(camera.position), a);
      camera.quaternion.slerpQuaternions(frame.quaternion, tmp.quat.copy(camera.quaternion), a);
      // A little parallax from the pointer: the near horizon moves against the far sun.
      camera.position.x += tmp.sway.x * 0.45 * (1 - a);
      camera.position.y -= tmp.sway.y * 0.16 * (1 - a);
    }
    nebula.mesh.position.set(camera.position.x, camera.position.y, camera.position.z + travel);

    sun.mesh.visible = sunOn > 0.001;
    sun.uniforms.uPower.value = (0.2 + 0.8 * rise) * sunOn;
    sun.uniforms.uDisc.value = smooth(seg(rise, 0.02, 0.45));
    sun.place(camera, tmp.sun);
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
      <primitive object={sun.mesh} />
      <primitive object={sunLight} />
      <primitive object={sunLight.target} />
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
