import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useMemo } from 'react';
import { hash } from '../../lib/math';
import { spineOffset } from '../../lib/work';

// A long, glassy, faintly alive spine: instanced vertebrae with glowing discs
// between them and a nerve cord running through the arches. All procedural.

export const SPINE_TOP = 11;
export const VERTEBRA_GAP = 0.6;

/** One vertebra, centred on its body, spinous process pointing to -Z. */
function vertebraGeometry() {
  const parts: THREE.BufferGeometry[] = [];

  // Body: a waisted drum.
  const profile = [
    [0.0, -0.2], [0.42, -0.2], [0.49, -0.17], [0.45, -0.09], [0.41, 0.0],
    [0.45, 0.09], [0.49, 0.17], [0.42, 0.2], [0.0, 0.2],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(profile, 40);
  // Kidney-shaped in plan: wider than deep, flattened at the back.
  const pa = body.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i);
    const z = pa.getZ(i);
    pa.setXYZ(i, x * 1.18, pa.getY(i), z < 0 ? z * 0.72 : z * 0.95);
  }
  body.computeVertexNormals();
  parts.push(body);

  // Arch behind the body, opening toward it.
  const arch = new THREE.TorusGeometry(0.27, 0.075, 8, 22, Math.PI);
  arch.rotateX(-Math.PI / 2);
  arch.translate(0, 0.02, -0.4);
  parts.push(arch);

  const spike = (len: number, r0: number, r1: number, base: THREE.Vector3, dir: THREE.Vector3) => {
    const g = new THREE.CylinderGeometry(r1, r0, len, 10, 4);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    g.applyQuaternion(q);
    const c = base.clone().addScaledVector(dir.clone().normalize(), len / 2);
    g.translate(c.x, c.y, c.z);
    return g;
  };
  // Spinous process: back and down, like a thorn.
  parts.push(spike(1.1, 0.11, 0.004, new THREE.Vector3(0, 0.02, -0.6), new THREE.Vector3(0, -0.55, -1)));
  // Transverse processes: out to the sides, a little back and up.
  parts.push(spike(0.85, 0.09, 0.006, new THREE.Vector3(0.24, 0.02, -0.4), new THREE.Vector3(1, 0.22, -0.45)));
  parts.push(spike(0.85, 0.09, 0.006, new THREE.Vector3(-0.24, 0.02, -0.4), new THREE.Vector3(-1, 0.22, -0.45)));
  // Small articular hooks above and below the arch.
  parts.push(spike(0.22, 0.05, 0.02, new THREE.Vector3(0.18, 0.08, -0.5), new THREE.Vector3(0.2, 1, -0.2)));
  parts.push(spike(0.22, 0.05, 0.02, new THREE.Vector3(-0.18, 0.08, -0.5), new THREE.Vector3(-0.2, 1, -0.2)));

  for (const p of parts) p.deleteAttribute('uv');
  // Each part keeps its own smooth normals; recomputing on the merged soup would facet it.
  return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false)!;
}

const common = /* glsl */ `
uniform float uTime;
uniform float uBeat;
uniform vec3 uFog;
uniform float uFogDensity;
varying vec3 vW;
varying vec3 vN;
float fogAmount() {
  float d = length(cameraPosition - vW);
  return 1.0 - exp(-d * d * uFogDensity * uFogDensity);
}`;

const vert = /* glsl */ `
varying vec3 vW;
varying vec3 vN;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(m) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const boneFrag = /* glsl */ `
${common}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  if (!gl_FrontFacing) n = -n;
  float ndv = abs(dot(n, v));
  float fr = pow(1.0 - ndv, 2.0);
  // Thin-film colour that shifts with angle, height and time: wet, glassy bone.
  float film = fr * 1.7 + vW.y * 0.06 + uTime * 0.03 + n.x * 0.25;
  vec3 irid = 0.5 + 0.5 * cos(6.2831 * (film + vec3(0.0, 0.33, 0.67)));
  irid = mix(irid, vec3(0.75, 0.55, 1.0), 0.25);
  float key = max(dot(n, normalize(vec3(0.35, 0.8, 0.5))), 0.0);
  float under = max(dot(n, normalize(vec3(-0.4, -0.6, 0.3))), 0.0);
  // Old bone under smoked glass: dim ivory, teal light from below, colour only at grazing angles.
  float grain = 0.85 + 0.15 * sin(vW.y * 40.0 + n.x * 13.0) * sin(n.z * 17.0 + vW.x * 9.0);
  vec3 col = vec3(0.07, 0.062, 0.058) * (0.25 + key * 0.9) * grain + vec3(0.0, 0.06, 0.07) * under;
  col *= 1.0 - fr * 0.6;
  col += irid * pow(fr, 1.6) * 0.95;
  // A specular glint.
  vec3 h = normalize(v + normalize(vec3(0.35, 0.8, 0.5)));
  col += pow(max(dot(n, h), 0.0), 90.0) * vec3(1.0, 0.95, 1.0) * 0.6;
  // Pulses of light that run down the spine, quicker on the heartbeat.
  float band = pow(0.5 + 0.5 * sin(vW.y * 1.15 + uTime * 2.2), 14.0);
  col += mix(vec3(0.55, 0.25, 1.0), vec3(1.0, 0.3, 0.6), 0.5 + 0.5 * sin(vW.y * 0.2)) * band * (0.12 + fr * 0.9) * (0.7 + uBeat);
  // Light trapped inside.
  col += vec3(0.25, 0.65, 1.0) * pow(ndv, 4.0) * 0.06 * (1.0 + uBeat);
  col = mix(col, uFog, fogAmount());
  gl_FragColor = vec4(col, 1.0);
}`;

const discFrag = /* glsl */ `
${common}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float fr = pow(1.0 - abs(dot(n, v)), 1.5);
  float t = 0.5 + 0.5 * sin(vW.y * 0.7 - uTime * 1.3);
  vec3 a = vec3(1.0, 0.25, 0.7);
  vec3 b = vec3(0.2, 0.9, 1.0);
  // Mostly dark, flaring on the heartbeat and where the pulse passes.
  float pulse = pow(0.5 + 0.5 * sin(vW.y * 1.15 + uTime * 2.2), 10.0);
  vec3 col = mix(a, b, t) * (0.03 + fr * 0.18 + pulse * 0.85) * (0.5 + uBeat * 1.5);
  col = mix(col, uFog, fogAmount());
  gl_FragColor = vec4(col, 1.0);
}`;

const cordFrag = /* glsl */ `
${common}
void main() {
  float pulse = pow(0.5 + 0.5 * sin(vW.y * 2.4 + uTime * 5.0), 6.0);
  vec3 col = vec3(0.35, 0.85, 1.0) * (0.25 + pulse * 1.6) * (0.7 + uBeat);
  col = mix(col, uFog, fogAmount());
  gl_FragColor = vec4(col, 1.0);
}`;

export interface SpineUniforms {
  uTime: { value: number };
  uBeat: { value: number };
  uFog: { value: THREE.Color };
  uFogDensity: { value: number };
}

export function useSpine(bottom: number, fog: SpineUniforms) {
  return useMemo(() => {
    const group = new THREE.Group();
    const count = Math.ceil((SPINE_TOP - bottom) / VERTEBRA_GAP);
    const mk = (frag: string) =>
      new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: fog as unknown as Record<string, THREE.IUniform> });

    const vertebrae = new THREE.InstancedMesh(vertebraGeometry(), mk(boneFrag), count);
    (vertebrae.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
    const discs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.4, 0.11, 24, 1), mk(discFrag), count - 1);

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const off = { x: 0, z: 0 };
    const cordPts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      const y = SPINE_TOP - i * VERTEBRA_GAP;
      spineOffset(y, off);
      // Lower vertebrae are a little larger; each is slightly twisted, like a living thing.
      const k = 0.88 + (i / count) * 0.3 + (hash(i * 3.7) - 0.5) * 0.06;
      e.set((hash(i) - 0.5) * 0.08, Math.sin(i * 0.31) * 0.12, (hash(i + 9) - 0.5) * 0.08);
      q.setFromEuler(e);
      s.set(k, k * 0.95, k);
      p.set(off.x, y, off.z);
      m.compose(p, q, s);
      vertebrae.setMatrixAt(i, m);
      if (i < count - 1) {
        const y2 = y - VERTEBRA_GAP / 2;
        spineOffset(y2, off);
        p.set(off.x, y2, off.z);
        s.set(k * 0.98, 1, k * 0.98);
        m.compose(p, q, s);
        discs.setMatrixAt(i, m);
      }
      cordPts.push(new THREE.Vector3(off.x, y, off.z - 0.4 * k));
    }
    vertebrae.instanceMatrix.needsUpdate = true;
    discs.instanceMatrix.needsUpdate = true;
    vertebrae.frustumCulled = false;
    discs.frustumCulled = false;

    const cord = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), count * 2, 0.065, 8, false),
      mk(cordFrag),
    );
    cord.frustumCulled = false;

    group.add(vertebrae, discs, cord);
    return { group, count };
  }, [bottom, fog]);
}
