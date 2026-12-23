import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import { featuredProjects } from '../../content';
import { director } from '../../lib/director';
import { clamp, damp, lerp, smooth, smoother } from '../../lib/math';
import { fitFov } from '../../lib/screens';
import type { Quality } from '../../lib/tier';
import { activeCard, CARD_ANGLE, CARD_RADIUS, CARD_STEP, cardAt, S0, spineOffset, spineZ } from '../../lib/work';
import { useWorld, World } from '../World';
import { makeCards, scrambleTitle } from '../spine/Cards';
import { useGrowths } from '../spine/Growths';
import { SPINE_BOTTOM, SPINE_TOP, useSpine, type SpineUniforms } from '../spine/Spine';
import { SKULL_CENTER, updateSkull, useSkull } from '../spine/Skull';

const FOV = 38;
const FOG = '#05060b';
const IMAGES = featuredProjects.map((p) => p.image);
const UP = new THREE.Vector3(0, 1, 0);

const backdropFrag = /* glsl */ `
varying vec3 vDir;
uniform float uTime;
void main() {
  vec3 d = normalize(vDir);
  // Deep teal welling up from below-left, violet from above-right, near-black between.
  float teal = smoothstep(0.9, -0.2, dot(d, normalize(vec3(-0.6, -0.55, 0.3))) * -1.0 + 0.6);
  float vio = smoothstep(0.2, 1.0, dot(d, normalize(vec3(0.7, 0.5, -0.2))));
  vec3 col = vec3(0.012, 0.014, 0.024);
  col += vec3(0.01, 0.11, 0.12) * pow(clamp(dot(d, normalize(vec3(-0.6, -0.5, 0.4))) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  col += vec3(0.09, 0.025, 0.14) * pow(clamp(dot(d, normalize(vec3(0.6, 0.6, -0.3))) * 0.5 + 0.5, 0.0, 1.0), 4.0);
  col *= 0.9 + 0.1 * sin(uTime * 0.3 + d.y * 3.0);
  gl_FragColor = vec4(col + 0.0 * (teal + vio), 1.0);
}`;

export function SpineWorld(props: { quality: Quality }) {
  return (
    <World id="spine" background={FOG} fov={FOV}>
      <SpineContent {...props} />
    </World>
  );
}

/** Heartbeat: a strong beat and a softer echo, roughly every 1.7 s. */
function beat(t: number) {
  const x = t % 1.7;
  return Math.exp(-x * x * 90) + 0.55 * Math.exp(-(x - 0.27) * (x - 0.27) * 90);
}

function SpineContent({ quality }: { quality: Quality }) {
  const { camera } = useWorld();
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const textures = useTexture(IMAGES) as THREE.Texture[];

  const fog = useMemo<SpineUniforms>(
    () => ({
      uTime: { value: 0 },
      uBeat: { value: 0 },
      uFog: { value: new THREE.Color(FOG) },
      uFogDensity: { value: 0.05 },
    }),
    [],
  );
  const spine = useSpine(fog);
  const skull = useSkull(spine.boneMaterial);
  const growths = useGrowths(SPINE_TOP - 1, SPINE_BOTTOM + 1, Math.round(quality.particles * 3.6), fog);
  const cards = useMemo(() => makeCards(featuredProjects, textures, fog), [textures, fog]);
  useEffect(
    () => () => {
      for (const c of cards) for (const t of [c.title, c.meta, c.index]) t.dispose();
    },
    [cards],
  );

  const backdrop = useMemo(() => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(100, 32, 16),
      new THREE.ShaderMaterial({
        vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
        fragmentShader: backdropFrag,
        uniforms: { uTime: fog.uTime },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
      }),
    );
    m.renderOrder = -10;
    m.frustumCulled = false;
    return m;
  }, [fog]);

  const state = useRef({
    active: -1,
    look: new THREE.Vector3(),
    card: new THREE.Vector3(),
    pos: new THREE.Vector3(),
    skullLook: new THREE.Vector3(),
    fwd: new THREE.Vector3(),
    right: new THREE.Vector3(),
    off: { x: 0, z: 0 },
  });

  useFrame(() => {
    if (!director.active.has('spine')) return;
    const t = director.time;
    const dt = director.dt;
    fog.uTime.value = t;
    fog.uBeat.value = beat(t);
    growths.uniforms.uPx.value = dpr;

    // Camera: orbit and descend so card s sits in front, the spine just beside it.
    const w = director.work.p;
    const s = cardAt(w);
    const vA = size.width / size.height;
    const portrait = vA < 1;
    const fov = fitFov(FOV, vA, 1.25);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const st = state.current;
    // Aim beside a point so it lands where the overlay leaves room:
    // left of centre on wide screens, upper middle on tall ones.
    const aimAt = (target: THREE.Vector3, fx: number, fy: number, out: THREE.Vector3) => {
      const d = camera.position.distanceTo(target);
      const halfH = d * Math.tan(THREE.MathUtils.degToRad(fov / 2));
      st.fwd.subVectors(target, camera.position).normalize();
      st.right.crossVectors(st.fwd, UP).normalize();
      return out
        .copy(target)
        .addScaledVector(st.right, (0.5 - fx) * 2 * halfH * vA)
        .addScaledVector(UP, -(0.5 - fy) * 2 * halfH);
    };
    // On the helix: card s in front, seen a little from the side so the spine shows beside it.
    const sc = Math.max(0, s);
    const yCard = -sc * CARD_STEP;
    spineOffset(yCard, st.off);
    const camA = sc * CARD_ANGLE - (portrait ? 0.12 : 0.34);
    const camR = CARD_RADIUS + (portrait ? 4.1 : 5.9);
    camera.position.set(
      st.off.x + Math.sin(camA) * camR,
      yCard + 0.45 + Math.sin(t * 0.4) * 0.05,
      st.off.z + Math.cos(camA) * camR,
    );
    const cardA = sc * CARD_ANGLE;
    st.card.set(st.off.x + Math.sin(cardA) * CARD_RADIUS * 0.92, yCard, st.off.z + Math.cos(cardA) * CARD_RADIUS * 0.92);
    aimAt(st.card, portrait ? 0.5 : 0.41, portrait ? 0.37 : 0.48, st.look);

    // Before the first card: coming down from the skull, which faces the camera three-quarters on.
    const u = s < 0 ? smoother(clamp((s - S0) / -S0)) : 1;
    if (u < 1) {
      // Pull back first and let the gaze drop down the spine, then descend:
      // the camera never passes under the jaw.
      const down = smooth(clamp((u - 0.3) / 0.7));
      const a = lerp(0.0, camA, u);
      const r = lerp(portrait ? 14 : 15.5, camR, u) + Math.sin(Math.PI * u) * 5;
      const y = lerp(SKULL_CENTER.y + 0.6, camera.position.y, down);
      st.pos.set(Math.sin(a) * r, y + Math.sin(t * 0.4) * 0.05, spineZ(y) + Math.cos(a) * r);
      camera.position.copy(st.pos);
      aimAt(SKULL_CENTER, 0.5, portrait ? 0.42 : 0.5, st.skullLook);
      st.look.lerpVectors(st.skullLook, st.look, smooth(clamp(u / 0.85)));
    }
    fog.uFogDensity.value = lerp(0.03, 0.05, u);
    camera.lookAt(st.look);
    if (import.meta.env.DEV) {
      // Debug: __spineView = { pos: [x, y, z], look: [x, y, z] } overrides the camera.
      const view = (window as unknown as { __spineView?: { pos: number[]; look: number[] } }).__spineView;
      if (view) {
        camera.position.fromArray(view.pos);
        camera.lookAt(st.look.fromArray(view.look));
      }
    }

    updateSkull(skull, camera, t, fog.uBeat.value, dt);

    // Cards: the one in front wakes up (sharp, bright, its title decodes).
    const now = director.work.on ? activeCard(w) : -1;
    if (now !== st.active) {
      st.active = now;
      if (now >= 0) cards[now].decode = 0.75;
    }
    cards.forEach((c, i) => {
      const goal = 1 - smooth(clamp(Math.abs(s - i) * 1.25));
      c.active = damp(c.active, goal, 6, dt);
      c.uniforms.uActive.value = c.active;
      if (c.decode > 0) {
        c.decode = Math.max(0, c.decode - dt);
        scrambleTitle(c, t);
      }
      c.uniforms.uReveal.value = 1 - c.decode / 0.75;
      const o = 0.3 + 0.7 * c.active;
      c.title.fillOpacity = o;
      c.meta.fillOpacity = o * 0.85;
      c.index.fillOpacity = o * 0.8;
      // Cards breathe a little in place.
      c.group.position.y = -i * CARD_STEP + Math.sin(t * 0.6 + i * 1.7) * 0.04;
    });

    backdrop.position.copy(camera.position);
  }, -2);

  return (
    <>
      <primitive object={backdrop} />
      <primitive object={spine.group} />
      <primitive object={skull.pivot} />
      <primitive object={growths.points} />
      {cards.map((c) => (
        <primitive key={c.project.title} object={c.group} />
      ))}
    </>
  );
}

useTexture.preload(IMAGES);
