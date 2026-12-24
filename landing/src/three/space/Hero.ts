import * as THREE from 'three';

// The opening frame: a long lens on the horizon of the planet the story
// starts above, the astronaut standing small on its limb and the sun coming
// up behind it. Everything here is the same scene the story then plays in;
// only the camera, the light and the astronaut's place are different.

/** The horizon planet (see usePlanet and SpaceWorld). */
export const PLANET_AT = new THREE.Vector3(0, -32.6, -16);
export const PLANET_R = 30;

/** How tall the astronaut model stands, in world units. */
const AVATAR_HEIGHT = 1.9;
/**
 * Where the opening camera sits. It lies on the line that grazes the planet
 * and runs on to the story's first camera position, so the horizon keeps its
 * height in the sky for the whole approach and the sun stays on it.
 */
const CAMERA_AT = new THREE.Vector3(0, 1.2, 14);
/** The sun's disc, as an angle seen from the camera. */
export const SUN_RADIUS = THREE.MathUtils.degToRad(0.52);

const RAD = Math.PI / 180;
const X = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

export interface HeroFrame {
  camera: THREE.Vector3;
  quaternion: THREE.Quaternion;
  fov: number;
  /** Where the astronaut stands, which way is up there, and how big it is drawn. */
  stand: THREE.Vector3;
  up: THREE.Vector3;
  scale: number;
  /** Direction to the sun (from the camera) at `lift` radians above the horizon line. */
  sunDir: (lift: number, out: THREE.Vector3) => THREE.Vector3;
}

/** The opening frame for a viewport of aspect `vA`. */
export function heroFrame(vA: number): HeroFrame {
  const portrait = vA < 0.85;
  // A long lens; on a narrow screen it opens up so the horizon keeps some width.
  const fov = Math.min(30, Math.max(16, (2 * Math.atan(Math.tan(6.2 * RAD) / vA)) / RAD));
  const tanH = Math.tan((fov * RAD) / 2) * vA; // half the view's width, as a tangent
  const limbY = portrait ? 0.565 : 0.61; // where the horizon crosses the screen, from the top
  const figureX = portrait ? 0.06 : 0.1; // the astronaut, right of centre (in half-widths)
  const sunX = portrait ? 0.3 : 0.2;
  const figureH = portrait ? 0.066 : 0.088; // the astronaut's height, as a share of the screen's

  // The planet's disc as the camera sees it: a cone of half-angle rho around `axis`.
  const toPlanet = PLANET_AT.clone().sub(CAMERA_AT);
  const D = toPlanet.length();
  const axis = toPlanet.clone().divideScalar(D);
  const rho = Math.asin(PLANET_R / D);
  const top = UP.clone().addScaledVector(axis, -UP.dot(axis)).normalize(); // toward the top of the disc
  /** Direction from the camera to the limb, `psi` round from its top, `lift` above it. */
  const limbDir = (psi: number, lift: number, out: THREE.Vector3) =>
    out
      .copy(axis)
      .multiplyScalar(Math.cos(rho + lift))
      .addScaledVector(top, Math.sin(rho + lift) * Math.cos(psi))
      .addScaledVector(X, Math.sin(rho + lift) * Math.sin(psi));
  const psiAt = (x: number) => Math.asin(Math.min(0.9, (x * tanH) / Math.sqrt(1 + x * x * tanH * tanH) / Math.sin(rho)));

  // The camera looks at the top of the limb, tipped up so that it sits at limbY.
  const toTop = limbDir(0, 0, new THREE.Vector3());
  const tip = Math.atan((2 * limbY - 1) * Math.tan((fov * RAD) / 2));
  const look = toTop.clone().applyAxisAngle(X, tip);
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().lookAt(CAMERA_AT, CAMERA_AT.clone().add(look), UP),
  );

  // The astronaut stands on the surface just this side of the horizon.
  const reach = Math.sqrt(D * D - PLANET_R * PLANET_R); // camera to the horizon
  const dir = limbDir(psiAt(figureX), 0, new THREE.Vector3());
  const horizon = CAMERA_AT.clone().addScaledVector(dir, reach);
  const up = horizon.clone().sub(PLANET_AT).normalize();
  // Step back toward the camera along the ground by a couple of degrees.
  const back = CAMERA_AT.clone().sub(horizon).addScaledVector(up, -CAMERA_AT.clone().sub(horizon).dot(up)).normalize();
  up.addScaledVector(back, Math.tan(2.2 * RAD)).normalize();
  const stand = PLANET_AT.clone().addScaledVector(up, PLANET_R - 0.02);
  const scale = (figureH * 2 * stand.distanceTo(CAMERA_AT) * Math.tan((fov * RAD) / 2)) / AVATAR_HEIGHT;

  const psiSun = psiAt(sunX);
  return { camera: CAMERA_AT.clone(), quaternion, fov, stand, up, scale, sunDir: (lift, out) => limbDir(psiSun, lift, out) };
}
