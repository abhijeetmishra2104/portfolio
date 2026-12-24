import * as THREE from 'three';
import { useMemo } from 'react';
import { SUN_RADIUS } from './Hero';

// The sun of the opening screen: a small bright disc with its glow, drawn on
// one large card that always faces the camera from far away. The planet in
// front of it hides whatever is below the horizon.

/** How far the card reaches from the sun's centre, as an angle. */
const REACH = THREE.MathUtils.degToRad(17);
const DISTANCE = 420;

const vert = /* glsl */ `
varying vec2 vC;
void main() {
  vC = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const frag = /* glsl */ `
uniform float uPower;  // the whole thing, 0..1
uniform float uDisc;   // the disc itself, 0..1
uniform float uCore;   // disc radius, in card half-widths
varying vec2 vC;
void main() {
  float r = length(vC);
  float edge = smoothstep(1.0, 0.55, r); // nothing reaches the card's border

  float disc = smoothstep(uCore, uCore * 0.8, r);
  float q = r / uCore;
  float corona = 1.0 / (1.0 + q * q * 0.55);            // tight glow round the disc
  float bloom = exp(-r * 13.0);                         // the warm air near it
  float blush = exp(-r * 6.0);                          // rose further out
  float sky = exp(-r * 3.0);                            // the wide dawn glow, violet
  // A thin streak along the horizon and a short ray upward, like a long lens gives.
  float streak = exp(-abs(vC.y) / (uCore * 0.34)) * exp(-abs(vC.x) * 2.8);
  float ray = exp(-abs(vC.x) / (uCore * 0.26)) * exp(-max(vC.y, 0.0) * 15.0) * step(0.0, vC.y);

  vec3 white = vec3(1.0, 0.975, 0.9);
  vec3 amber = vec3(1.0, 0.66, 0.36);
  vec3 rose = vec3(0.9, 0.27, 0.5);
  vec3 violet = vec3(0.3, 0.16, 0.8);

  vec3 col = white * disc * 7.0 * uDisc;
  col += mix(amber, white, 0.35) * corona * 1.5 * uDisc;
  col += amber * bloom * 0.62;
  col += rose * blush * 0.3;
  col += violet * sky * 0.22;
  col += mix(amber, white, 0.5) * (streak * 0.6 + ray * 0.22) * uDisc;

  gl_FragColor = vec4(col * edge * uPower, 1.0);
}`;

export function useSun() {
  return useMemo(() => {
    const uniforms = { uPower: { value: 0 }, uDisc: { value: 0 }, uCore: { value: Math.tan(SUN_RADIUS) / Math.tan(REACH) } };
    const half = DISTANCE * Math.tan(REACH);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(half * 2, half * 2),
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = -5; // behind every other see-through thing
    /** Put the card `dir` away from the camera, facing it. */
    const place = (camera: THREE.Camera, dir: THREE.Vector3) => {
      mesh.position.copy(camera.position).addScaledVector(dir, DISTANCE);
      mesh.quaternion.copy(camera.quaternion);
    };
    return { mesh, uniforms, place };
  }, []);
}
