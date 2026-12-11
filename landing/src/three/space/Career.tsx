import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { activeStop, careerView, STOP_COUNT, stopAt, STOPS } from '../../lib/career';
import { director } from '../../lib/director';
import { clamp, damp, seg, smooth } from '../../lib/math';
import { CAREER_AT } from '../../lib/timeline';
import type { Quality } from '../../lib/tier';
import { useWorld } from '../World';
import { KIT_URL, kitSolid, makeFactory, setMaterial } from './KitLayer';
import { cameraZ, careerPace, careerTravel } from './path';
import { useWarp } from './Warp';
import { fitFov } from '../../lib/screens';

// The career journey's stops: small moons with outposts for the campus roles,
// planets for the jobs, the current one a ringed giant. They sit still in
// space; the camera cruises past them while the story holds (see SpaceWorld).

/** How far ahead of the camera a stop is when its panel is centred. */
const AHEAD = 30;

interface Look {
  body: string;
  /** Diameter, world units. */
  size: number;
  /** Outpost parts on top: [model, angle around the pole (rad), size as a share of the diameter]. */
  outpost: [string, number, number][];
  color: string;
  /** The broad ring of the current planet. */
  rings?: boolean;
}

/** Everything a little bigger than life: the stops are passed from further off during the dive. */
const SCALE = 1.2;

const LOOKS: Look[] = [
  { body: 'Planet_3', size: 3.4, outpost: [['GeodesicDome', 0.2, 0.34], ['Roof_Antenna', 1.5, 0.3]], color: '#6af0ff' },
  { body: 'Planet_9', size: 3.6, outpost: [['Roof_Radar', 0.4, 0.32], ['SolarPanel_Ground', -0.9, 0.22]], color: '#a9b8ff' },
  {
    body: 'Planet_1',
    size: 3.8,
    outpost: [['GeodesicDome', -0.4, 0.3], ['Roof_Antenna', 0.9, 0.28], ['SolarPanel_Ground', 2.2, 0.2]],
    color: '#7dffb0',
  },
  { body: 'Planet_11', size: 6.4, outpost: [], color: '#ff6a8a' },
  { body: 'Planet_8', size: 7, outpost: [], color: '#c08cff', rings: true },
];

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Banded, translucent planetary ring in the XY plane, from radius 1.3 to 2.15. */
function bandMaterial(color: string) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vP = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vP;
      void main() {
        float r = length(vP);
        float edge = smoothstep(1.3, 1.38, r) * smoothstep(2.15, 2.02, r);
        float bands = 0.55 + 0.45 * sin(r * 46.0) * sin(r * 13.0 + 1.3);
        float gap = smoothstep(0.02, 0.0, abs(r - 1.72)) ;
        vec3 col = mix(uColor, vec3(1.0, 0.75, 0.9), smoothstep(1.4, 2.1, r) * 0.6);
        gl_FragColor = vec4(col, edge * (0.22 + 0.4 * bands) * (1.0 - gap * 0.8) * uOpacity);
      }`,
  });
}

interface Stop {
  root: THREE.Group;
  spin: THREE.Group;
  radius: number;
  orbit: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  halo: THREE.Sprite;
  beacon: THREE.Sprite | null;
  band: THREE.Mesh<THREE.RingGeometry, THREE.ShaderMaterial> | null;
  act: number;
}

export function CareerLayer({ quality }: { quality: Quality }) {
  const gltf = useGLTF(KIT_URL);
  const { camera } = useWorld();
  const size = useThree((s) => s.size);
  const segs = quality.particles > 2000 ? 160 : 96;

  const layer = useMemo(() => {
    const make = makeFactory(gltf.scene);
    const solid = kitSolid(gltf.scene);
    const glow = glowTexture();
    const root = new THREE.Group();
    const orbitGeo = new THREE.RingGeometry(1, 1.035, segs);
    const bandGeo = new THREE.RingGeometry(1.3, 2.15, segs, 3);
    const up = new THREE.Vector3(0, 1, 0);

    const stops: Stop[] = LOOKS.slice(0, STOP_COUNT).map((look, i) => {
      const r = (look.size * SCALE) / 2;
      const stop = new THREE.Group();
      const spin = new THREE.Group();
      spin.rotation.z = (i % 2 ? -1 : 1) * 0.18;
      const body = make(look.body, look.size * SCALE);
      setMaterial(body, solid);
      spin.add(body);

      // Outposts near the north pole, leaning a little toward the viewer.
      let top: THREE.Vector3 | null = null;
      for (const [name, around, share] of look.outpost) {
        const n = new THREE.Vector3(Math.sin(around) * 0.42, 1, Math.cos(around) * 0.42 + 0.25).normalize();
        const s = look.size * SCALE * share;
        const part = make(name, s);
        setMaterial(part, solid);
        part.quaternion.setFromUnitVectors(up, n);
        part.position.copy(n).multiplyScalar(r * 0.94 + s * 0.42);
        spin.add(part);
        if (name === 'Roof_Antenna') top = n.clone().multiplyScalar(r * 0.94 + s * 0.95);
      }
      stop.add(spin);

      const color = new THREE.Color(look.color);
      const orbit = new THREE.Mesh(
        orbitGeo,
        new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      orbit.scale.setScalar(r * (look.rings ? 2.3 : 1.6));
      orbit.rotation.set(-Math.PI / 2 + 0.42, 0, (i % 2 ? 1 : -1) * 0.22);
      stop.add(orbit);

      let band: Stop['band'] = null;
      if (look.rings) {
        band = new THREE.Mesh(bandGeo, bandMaterial(look.color));
        band.scale.setScalar(r);
        band.rotation.set(-Math.PI / 2 + 0.3, 0, -0.32);
        stop.add(band);
      }

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: glow, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      halo.scale.setScalar(r * 4.2);
      halo.renderOrder = -1;
      stop.add(halo);

      let beacon: THREE.Sprite | null = null;
      if (top) {
        beacon = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: glow, color: '#ff5f9e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        beacon.scale.setScalar(0.55);
        beacon.position.copy(top);
        spin.add(beacon);
      }

      root.add(stop);
      return { root: stop, spin, radius: r, orbit, halo, beacon, band, act: 0 };
    });

    return { root, stops, glow, solid, orbitGeo, bandGeo };
  }, [gltf, segs]);

  useEffect(
    () => () => {
      layer.glow.dispose();
      layer.solid.dispose();
      layer.orbitGeo.dispose();
      layer.bandGeo.dispose();
      for (const s of layer.stops) {
        s.orbit.material.dispose();
        (s.halo.material as THREE.SpriteMaterial).dispose();
        (s.beacon?.material as THREE.SpriteMaterial | undefined)?.dispose();
        s.band?.material.dispose();
      }
    },
    [layer],
  );

  const warp = useWarp(quality.particles > 2000 ? 900 : 450);
  if (import.meta.env.DEV) (window as unknown as { __warp: unknown }).__warp = warp;
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const z0 = useMemo(() => cameraZ(CAREER_AT), []);

  useFrame(() => {
    const view = careerView;
    const inSpace = director.active.has('space');
    layer.root.visible = inSpace || director.warming > 0;
    if (!inSpace) {
      if (view.on) {
        view.on = false;
        for (const fn of view.listeners) fn();
      }
      return;
    }

    const t = director.time;
    const dt = director.dt;
    const c = director.career;
    const vA = size.width / size.height;
    const portrait = vA < 0.9;
    // Lay out against the resting field of view: the dive widens the real one.
    const halfH = AHEAD * Math.tan(THREE.MathUtils.degToRad(fitFov(40, vA, 0.9) / 2));
    const halfW = halfH * vA;
    // The stops come into being just before the journey starts.
    const pre = smooth(seg(director.p, CAREER_AT - 0.02, CAREER_AT));
    const active = activeStop(c);
    const camZ = camera.position.z;
    camera.updateMatrixWorld();

    layer.stops.forEach((s, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const k = portrait ? Math.min(1, (halfW * 2) / 9) : 1;
      const r = s.radius * k;
      const x = portrait ? side * (halfW * 0.12 + r * 0.35) : side * (halfW * 0.26 + r * 1.05);
      const y = portrait ? 0.3 + halfH * 0.34 : 0.3 + halfH * 0.06;
      const z = z0 - careerTravel(stopAt(i)) - AHEAD;
      // Once its turn is over a stop swings out of frame a little faster than
      // parallax alone would take it, so it does not loom behind the panel.
      const dist = camZ - z;
      const out = Math.max(0, AHEAD - 14 - dist);
      s.root.position.set(x + side * out * out * 0.12, y + (portrait ? out * out * 0.04 : 0), z);

      // One stop at a time: the next grows in as the current one passes.
      const grow = smooth(clamp((AHEAD + 28 - dist) / 12)) * pre;
      s.root.scale.setScalar(Math.max(1e-3, grow * k));
      s.root.visible = (grow > 0.001 && dist > -r * 3) || director.warming > 0;

      // The giant only sways, so its banded face stays toward the camera.
      if (s.band) s.spin.rotation.y = Math.sin(t * 0.07) * 0.45;
      else s.spin.rotation.y += dt * (0.06 + i * 0.012);
      s.act = damp(s.act, i === active ? 1 : 0, 3, dt);
      s.orbit.material.opacity = (0.18 + 0.62 * s.act) * grow;
      s.orbit.rotation.z += dt * 0.05 * side;
      (s.halo.material as THREE.SpriteMaterial).opacity = (0.08 + 0.32 * s.act) * grow;
      if (s.beacon) {
        const blink = Math.pow(0.5 + 0.5 * Math.sin(t * 3.1 + i * 2), 6);
        (s.beacon.material as THREE.SpriteMaterial).opacity = (0.25 + 0.75 * blink) * grow;
      }
      if (s.band) s.band.material.uniforms.uOpacity.value = grow;
    });

    // Light streaks: on for the dive, longer the faster it goes.
    const w = warp.uniforms;
    const pace = careerPace(c);
    w.uCam.value.copy(camera.position);
    w.uTravel.value = careerTravel(c);
    w.uLen.value = 0.6 + pace * 9;
    w.uOpacity.value = smooth(seg(c, 0, 0.06)) * (1 - smooth(seg(c, 0.9, 1))) * (0.3 + 0.5 * pace);
    warp.lines.visible = w.uOpacity.value > 0.001 || director.warming > 0;

    // Where the active stop is on screen, for the overlay's leader line.
    const on = active >= 0 && c > 0 && c < 1;
    if (on) {
      const s = layer.stops[active];
      s.root.getWorldPosition(tmp);
      const dist = Math.max(0.1, camZ - tmp.z);
      tmp.project(camera);
      view.x = ((tmp.x + 1) / 2) * size.width;
      view.y = ((1 - tmp.y) / 2) * size.height;
      view.r = ((s.radius * s.root.scale.x) / (dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * (size.height / 2);
      view.side = active % 2 === 0 ? 1 : -1;
    }
    if (on || view.on) {
      view.on = on;
      view.active = active;
      view.portrait = portrait;
      for (const fn of view.listeners) fn();
    }
  }, -1.5);

  return (
    <>
      <primitive object={layer.root} />
      <primitive object={warp.lines} />
    </>
  );
}

// Each stop's text is in content.ts; keep the looks in step with it.
if (import.meta.env.DEV && LOOKS.length < STOPS.length) console.warn('Career: fewer looks than stops');
