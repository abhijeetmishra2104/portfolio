import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { director } from '../../lib/director';
import { approachAt } from '../../lib/hero';
import { hash, lerp, seg, smooth } from '../../lib/math';
import { T } from '../../lib/timeline';
import type { Quality } from '../../lib/tier';
import { avatarZ, cameraZ, careerTravel } from './path';

// Models from Quaternius' Ultimate Space Kit (CC0), packed by scripts/build-spacekit.mjs.
export const KIT_URL = '/models/spacekit.glb';

const PLANET_R = 30; // radius of the horizon planet (see usePlanet)
const HORIZON = 'Planet_8';

/** Things that live on the horizon planet: [model, angle from the view (deg), azimuth (deg), size]. */
const SURFACE: [string, number, number, number][] = [
  ['GeodesicDome', 37.5, 17, 2.6],
  ['Rover_Round', 37, 27, 1.5],
  ['Tree_Light_1', 38, -12, 2.1],
  ['Tree_Light_2', 37.5, -16, 1.3],
  ['Tree_Floating_2', 38.5, -27, 2.6],
  ['Tree_Floating_1', 38, -32, 1.8],
  ['Tree_Spiral_1', 38.5, 33, 2.4],
  ['Plant_2', 37, 8, 1.1],
  ['Plant_1', 37.5, -5, 1.2],
  ['Tree_Swirl_1', 39, 40, 2.8],
  ['Tree_Blob_1', 39, -40, 2.6],
  ['Plant_3', 37, 22, 1.0],
  ['Tree_Floating_3', 38.5, 45, 2.2],
  ['Tree_Lava_1', 38, -21, 1.4],
];

/** Planets in the sky: [model, position, size, spin]. */
const SKY: [string, [number, number, number], number, number][] = [
  ['Planet_7', [-17, 10, -46], 8, 0.05],
  ['Planet_10', [27, 17, -78], 10, -0.03],
  ['Planet_3', [12.5, 7.2, -28], 1.8, 0.12],
  ['Planet_5', [-11, 15.5, -64], 3.2, 0.08],
  ['Planet_4', [14, -13, -84], 4.5, 0.1],
  ['Planet_2', [-30, -4, -104], 6, 0.06],
  ['Planet_6', [31, -7, -126], 16, 0.03],
  ['Planet_1', [-34, 13, -160], 12, 0.05],
  ['Planet_9', [28, 21, -196], 10, -0.05],
  ['Planet_11', [-30, -17, -236], 14, 0.04],
];

const ROCKS = ['Rock_1', 'Rock_2', 'Rock_3', 'Rock_4'];
const PICKUPS = ['Pickup_Crate', 'Pickup_Thunder', 'Pickup_Jar', 'Pickup_Sphere', 'Pickup_Health', 'Pickup_KeyCard'];

interface Ship {
  name: string;
  size: number;
  /** Extra yaw on the model; every kit ship already points its nose along +Z. */
  yaw: number;
}
const SHIPS: Record<'cruise' | 'swoopA' | 'swoopB' | 'buddy', Ship> = {
  cruise: { name: 'Spaceship_RaeTheRedPanda', size: 6, yaw: 0 },
  swoopA: { name: 'Spaceship_FernandoTheFlamingo', size: 4.2, yaw: 0 },
  swoopB: { name: 'Spaceship_FinnTheFrog', size: 4.6, yaw: 0 },
  buddy: { name: 'Spaceship_BarbaraTheBee', size: 1.6, yaw: 0 },
};

/** A centred copy of a kit model whose largest side is `size`. */
export function makeFactory(scene: THREE.Object3D) {
  const byName = new Map(scene.children.map((c) => [c.name, c]));
  const bounds = new Map<string, { center: THREE.Vector3; max: number }>();
  return (name: string, size: number) => {
    const src = byName.get(name);
    if (!src) throw new Error(`spacekit.glb has no ${name}`);
    let b = bounds.get(name);
    if (!b) {
      const box = new THREE.Box3().setFromObject(src);
      const s = box.getSize(new THREE.Vector3());
      b = { center: box.getCenter(new THREE.Vector3()), max: Math.max(s.x, s.y, s.z) };
      bounds.set(name, b);
    }
    const inner = src.clone(true);
    inner.position.set(0, 0, 0);
    inner.position.sub(b.center);
    const outer = new THREE.Group();
    outer.name = name;
    const scaler = new THREE.Group();
    scaler.scale.setScalar(size / b.max);
    scaler.add(inner);
    outer.add(scaler);
    return outer;
  };
}

export function setMaterial(o: THREE.Object3D, m: THREE.Material) {
  o.traverse((c) => {
    const mesh = c as THREE.Mesh;
    if (mesh.isMesh) mesh.material = m;
  });
}

/** The kit's shared look: matte, slightly lifted so the palette colours stay bright in the dark. */
export function kitSolid(scene: THREE.Object3D) {
  let base: THREE.MeshStandardMaterial | null = null;
  scene.traverse((c) => {
    const mesh = c as THREE.Mesh;
    if (mesh.isMesh && !base) base = mesh.material as THREE.MeshStandardMaterial;
  });
  const solid = (base as unknown as THREE.MeshStandardMaterial).clone();
  solid.roughness = 0.72;
  solid.metalness = 0;
  solid.side = THREE.FrontSide;
  solid.emissive.set('#ffffff');
  solid.emissiveMap = solid.map;
  solid.emissiveIntensity = 0.12;
  return solid;
}

export function KitLayer({
  quality,
  planet,
}: {
  quality: Quality;
  planet: { group: THREE.Group; body: THREE.Mesh; opacity: { value: number } };
}) {
  const gltf = useGLTF(KIT_URL);
  const high = quality.particles > 2000;

  const kit = useMemo(() => {
    const make = makeFactory(gltf.scene);

    const solid = kitSolid(gltf.scene);
    // The horizon fades out as it sinks; it gets its own copy to do that.
    const horizonMat = solid.clone();
    // Pickups glow a little so they read against the tunnel.
    const glowMat = solid.clone();
    glowMat.emissiveIntensity = 0.55;

    const root = new THREE.Group();

    // Horizon planet, replacing the schematic one, with a little settlement on top.
    // (Attached to the planet group in an effect below, not here.)
    const horizon = make(HORIZON, PLANET_R * 2);
    setMaterial(horizon, horizonMat);
    const surface = new THREE.Group(); // does not spin with the planet
    // Directions in the planet's frame: c points at the intro camera, h away over the horizon.
    const c = new THREE.Vector3(0, 0.84, 0.54).normalize();
    const h = new THREE.Vector3(0, 0.54, -0.84).normalize();
    const x = new THREE.Vector3(1, 0, 0);
    const up = new THREE.Vector3(0, 1, 0);
    for (const [name, theta, phi, size] of SURFACE) {
      const t = THREE.MathUtils.degToRad(theta);
      const f = THREE.MathUtils.degToRad(phi);
      const side = h.clone().multiplyScalar(Math.cos(f)).addScaledVector(x, Math.sin(f));
      const n = c.clone().multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t)).normalize();
      const o = make(name, size);
      setMaterial(o, horizonMat);
      o.quaternion.setFromUnitVectors(up, n);
      o.rotateY(hash(theta * 7 + phi) * Math.PI * 2);
      o.position.copy(n).multiplyScalar(PLANET_R * 0.985 + size * 0.42);
      surface.add(o);
    }

    // Planets in the sky.
    const sky = SKY.map(([name, pos, size, spin], i) => {
      const o = make(name, size);
      setMaterial(o, solid);
      o.position.set(...pos);
      o.rotation.set(0.3 + hash(i) * 0.5, hash(i + 3) * 6, (hash(i + 7) - 0.5) * 0.6);
      root.add(o);
      return { o, spin, z: pos[2] };
    });

    // Asteroids drifting along the fall and outside the tunnel.
    const rockCount = high ? 34 : 14;
    const rocks = Array.from({ length: rockCount }, (_, i) => {
      const z = lerp(-14, -175, hash(i * 3.1));
      const early = z > -40;
      // Keep a clear zone around the avatar: early rocks sit well off the view axis.
      const r = early ? lerp(9.5, 16, hash(i * 5.7)) : lerp(8, 17, hash(i * 5.7));
      // Before the tunnel keep them out of the horizon planet (upper half only).
      const a = early ? lerp(0.15, Math.PI - 0.15, hash(i * 9.3)) : hash(i * 9.3) * Math.PI * 2;
      const o = make(ROCKS[i % ROCKS.length], lerp(0.6, 2.4, hash(i * 2.2)));
      setMaterial(o, solid);
      o.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
      o.rotation.set(hash(i) * 6, hash(i + 1) * 6, hash(i + 2) * 6);
      root.add(o);
      return { o, z, spin: new THREE.Vector3(hash(i + 4) - 0.5, hash(i + 5) - 0.5, hash(i + 6) - 0.5).multiplyScalar(0.5) };
    });

    // Glowing pickups tumbling through the tunnel.
    const pickCount = high ? 18 : 9;
    const pickups = Array.from({ length: pickCount }, (_, i) => {
      const z = lerp(-34, -205, (i + hash(i * 1.7) * 0.8) / pickCount);
      const r = lerp(1.9, 3.7, hash(i * 4.4));
      const a = hash(i * 6.1) * Math.PI * 2;
      const o = make(PICKUPS[i % PICKUPS.length], lerp(0.55, 0.85, hash(i * 8.8)));
      setMaterial(o, glowMat);
      o.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
      root.add(o);
      return { o, spin: 0.8 + hash(i * 3.3) * 1.4, phase: hash(i) * 6 };
    });

    // Spaceships.
    const ship = (s: Ship) => {
      const o = make(s.name, s.size);
      setMaterial(o, solid);
      const holder = new THREE.Group();
      o.rotation.y = s.yaw;
      holder.add(o);
      root.add(holder);
      return holder;
    };
    const ships = {
      cruise: ship(SHIPS.cruise),
      swoopA: ship(SHIPS.swoopA),
      swoopB: ship(SHIPS.swoopB),
      buddy: ship(SHIPS.buddy),
    };

    return { root, horizon, surface, horizonMat, sky, rocks, pickups, ships };
  }, [gltf, planet, high]);

  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { __kit: unknown }).__kit = kit;
    planet.body.visible = false;
    planet.group.add(kit.horizon, kit.surface);
    return () => {
      planet.group.remove(kit.horizon, kit.surface);
      planet.body.visible = true;
    };
  }, [kit, planet]);

  const tmp = useMemo(
    () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0) }),
    [],
  );

  /** Place a ship on a path and point it along the path. */
  const fly = (o: THREE.Object3D, pos: THREE.Vector3, ahead: THREE.Vector3, bank: number) => {
    o.position.copy(pos);
    tmp.m.lookAt(ahead, pos, tmp.up); // +Z of the ship points from pos toward ahead
    o.quaternion.setFromRotationMatrix(tmp.m);
    o.rotateZ(bank);
  };

  useFrame(() => {
    if (!director.active.has('space')) return;
    const p = director.p;
    const t = director.time;
    const dt = director.dt;
    const warm = director.warming > 0;

    // Horizon fades with the planet it replaced.
    const op = planet.opacity.value;
    const fading = op < 0.999;
    if (kit.horizonMat.transparent !== fading) {
      kit.horizonMat.transparent = fading;
      kit.horizonMat.needsUpdate = true;
    }
    kit.horizonMat.opacity = op;
    // Against the opening's sunrise the land and what stands on it are dark shapes.
    const day = warm ? 1 : smooth(seg(approachAt(p), 0.22, 0.85));
    kit.horizonMat.color.setScalar(lerp(0.26, 1, day));
    kit.horizonMat.emissiveIntensity = lerp(0.03, 0.12, day);
    kit.horizon.rotation.y = t * 0.01;
    // Undo the planet group's tilt and spin so the settlement stays on the horizon line.
    kit.surface.quaternion.copy(planet.group.quaternion).invert();

    // Far things grow in as the camera approaches, so the view around the avatar stays clear.
    const cz = cameraZ(p);
    const grow = (z: number, near: number, far: number) => (warm ? 1 : smooth(Math.min(1, Math.max(0, (far - (cz - z)) / (far - near)))));
    // This layer rides with the story's camera, which holds still during the
    // career dive while the real camera travels on. Planets and rocks stay put
    // in space instead, so the dive flies past them; once well behind the
    // camera they come round again far ahead (beyond where they grow in), so
    // the field never runs out.
    const travel = careerTravel(director.career);
    // The opening screen keeps its sky to the sunrise: the planets, rocks and
    // pickups come in as the camera sets off.
    const a = warm ? 1 : approachAt(p);
    const sky = smooth(seg(a, 0.12, 0.7));
    const near = smooth(seg(a, 0.3, 0.9));
    const place = (z0: number, behind: number, loop: number) => {
      const z = z0 + travel;
      const d = cz - z;
      return d < -behind ? z - loop * Math.ceil((-behind - d) / loop) : z;
    };
    for (const s of kit.sky) {
      s.o.rotation.y += s.spin * dt;
      s.o.position.z = place(s.z, 40, 210);
      s.o.scale.setScalar(Math.max(1e-3, grow(s.o.position.z, 115, 150) * sky));
    }
    for (const r of kit.rocks) {
      r.o.rotation.x += r.spin.x * dt;
      r.o.rotation.y += r.spin.y * dt;
      const z = (r.o.position.z = place(r.z, 12, 175));
      const g = grow(z, 55, 80) * sky;
      r.o.scale.setScalar(Math.max(1e-3, g));
      r.o.visible = (g > 0.001 && z < cz + 8) || warm;
    }
    for (const k of kit.pickups) {
      k.o.rotation.set(t * k.spin * 0.6 + k.phase, t * k.spin + k.phase, 0);
      const g = grow(k.o.position.z, 45, 70) * near;
      k.o.scale.setScalar(Math.max(1e-3, g));
      k.o.visible = (g > 0.001 && k.o.position.z < cz + 4) || warm;
    }

    const { cruise, swoopA, swoopB, buddy } = kit.ships;

    // Cruiser: drifts across the intro sky, on its own clock.
    const cx = ((t * 2.4 + 30) % 90) - 45;
    cruise.visible = (sky > 0.001 && p < T.planetSink[1]) || warm;
    fly(cruise, tmp.a.set(cx, 7.5 + Math.sin(t * 0.6) * 0.4, -44), tmp.b.set(cx + 5, 7.9, -44), 0.75 + Math.sin(t * 0.8) * 0.1);

    // Two ships pass the headline: one banks across the frame, one overtakes the camera.
    const sa = seg(p, 0.2, 0.33);
    swoopA.visible = (sa > 0 && sa < 1) || warm;
    const pathA = (u: number, v: THREE.Vector3) =>
      v.set(lerp(-24, 22, u), lerp(-0.5, 5.5, u) + Math.sin(u * Math.PI) * 2.2, lerp(-12, -30, u) + Math.sin(u * Math.PI) * -4);
    pathA(sa, tmp.a);
    pathA(sa + 0.01, tmp.b);
    fly(swoopA, tmp.a, tmp.b, -0.55 + Math.sin(sa * Math.PI * 2) * 0.25);

    const sb = smooth(seg(p, 0.255, 0.37));
    swoopB.visible = (sb > 0 && sb < 1) || warm;
    const pathB = (u: number, v: THREE.Vector3) => v.set(lerp(7, 1.8, u), lerp(-3.2, 1.6, u), lerp(9, -75, u));
    pathB(sb, tmp.a);
    pathB(sb + 0.01, tmp.b);
    fly(swoopB, tmp.a, tmp.b, 0.5 - sb * 0.9);

    // The bee ship keeps the avatar company down the tunnel, then pulls ahead.
    const bu = seg(p, 0.43, 0.66);
    buddy.visible = (bu > 0 && bu < 1) || warm;
    const az = avatarZ(p);
    const pathC = (u: number, v: THREE.Vector3) => {
      const ang = 1.1 + u * 4.2;
      const rad = lerp(3.2, 2.4, smooth(u));
      return v.set(Math.cos(ang) * rad, Math.sin(ang) * rad - 0.2, az + lerp(5, -22, u * u));
    };
    pathC(bu, tmp.a);
    pathC(bu + 0.01, tmp.b);
    tmp.b.z = Math.min(tmp.b.z, tmp.a.z - 0.4); // always nose-forward down the tunnel
    fly(buddy, tmp.a, tmp.b, Math.sin(t * 2) * 0.2);

  }, -2);

  return <primitive object={kit.root} />;
}

useGLTF.preload(KIT_URL);
