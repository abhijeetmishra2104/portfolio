import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import { director } from '../../lib/director';
import { easeIn, easeInOut, easeOut, hash, lerp, seg, smooth, span } from '../../lib/math';
import { coverDistance, fitFov, monitorAspect } from '../../lib/screens';
import { T } from '../../lib/timeline';
import type { Quality } from '../../lib/tier';
import { driveAvatar, makeLook, useAvatarInstance } from '../avatar';
import { AvatarLights } from '../AvatarLights';
import { screens } from '../Director';
import { useWorld, World } from '../World';

const FOV = 40;
const MON = new THREE.Vector3(0, 2.3, -2.2); // monitor screen centre
const MON_W = 3.4;
const BEZEL = 0.12;
const DEPTH = 0.22;
const LAND = new THREE.Vector3(0, 0, 1.15);
const FLIGHT_END = 0.852;
const CAM_B = new THREE.Vector3(0, 2.1, 5.3);
const CAM_C = new THREE.Vector3(0, 1.2, 5.6);
const LOOK_B = new THREE.Vector3(0, 2.0, MON.z);
const LOOK_C = new THREE.Vector3(0, 1.05, LAND.z);

export function StageWorld({ quality }: { quality: Quality }) {
  return (
    <World id="stage" background="#040509" fov={FOV}>
      <StageContent quality={quality} />
    </World>
  );
}

const screenFrag = /* glsl */ `
uniform sampler2D tMap;
uniform float uCrack;
uniform float uHole;
uniform vec2 uSize;
varying vec2 vUv;
float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec3 col = texture2D(tMap, vUv).rgb;
  vec2 c = (vUv - vec2(0.5, 0.46)) * uSize;
  float r = length(c);
  float a = atan(c.y, c.x);
  // Radial cracks, jittered per spoke, plus a few concentric rings.
  float spokes = 17.0;
  float id = floor(a / 6.2831 * spokes);
  float jitter = (h21(vec2(id, 1.0)) - 0.5) * 0.25 + sin(r * 9.0 + id) * 0.03;
  float fa = abs(fract(a / 6.2831 * spokes + jitter) - 0.5);
  float spoke = smoothstep(0.035, 0.0, fa * r * 2.0) * step(r, uCrack * 2.6);
  float rings = smoothstep(0.02, 0.0, abs(fract(r * 1.6 + h21(vec2(id, 4.0)) * 0.3) - 0.5) - 0.47) * step(r, uCrack * 1.8);
  float crack = clamp(spoke + rings * 0.7, 0.0, 1.0) * step(0.001, uCrack);
  col += vec3(1.0, 0.95, 0.9) * crack * 1.6;
  // After the burst the glass is gone: a dark hole with glowing edges.
  float hole = smoothstep(uHole * 2.2, uHole * 2.2 - 0.25, r + h21(vec2(id, 9.0)) * 0.2);
  col = mix(col, vec3(0.012, 0.014, 0.02), hole * step(0.001, uHole));
  gl_FragColor = vec4(col, 1.0);
}`;

const shardVert = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
varying float vSeed;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(m) * normal);
  vSeed = float(gl_InstanceID);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const shardFrag = /* glsl */ `
uniform float uFade;
varying vec3 vN;
varying vec3 vW;
varying float vSeed;
void main() {
  float h = fract(sin(vSeed * 12.9898) * 43758.5453);
  vec3 v = normalize(cameraPosition - vW);
  float f = abs(dot(normalize(vN), v));
  float edge = pow(1.0 - f, 2.0);
  // Screen glass: mostly clear, some catching the wallpaper's violet and cyan.
  vec3 tint = mix(vec3(0.62, 0.48, 1.0), vec3(0.92, 0.94, 1.0), step(0.45, h));
  tint = mix(tint, vec3(0.36, 0.88, 1.0), step(0.85, h));
  vec3 col = tint * (0.12 + edge * 1.6) + pow(f, 24.0) * 2.5;
  gl_FragColor = vec4(col * uFade, (0.35 + edge * 0.6) * uFade);
}`;

const sparkleVert = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uReveal;
uniform float uPx;
varying float vA;
varying float vKind;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float t = clamp((uReveal * 1.25 - aSeed) / 0.25, 0.0, 1.0);
  float pop = t <= 0.0 ? 0.0 : 1.0 + 2.7 * pow(t - 1.0, 3.0) + 1.7 * pow(t - 1.0, 2.0);
  float tw = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed * 2.5) + aSeed * 50.0);
  vA = t * tw;
  vKind = step(0.45, fract(aSeed * 13.7));
  gl_PointSize = clamp(uPx * pop * (6.0 + fract(aSeed * 7.3) * 26.0) * 6.0 / -mv.z, 0.0, 90.0);
}`;
const sparkleFrag = /* glsl */ `
varying float vA;
varying float vKind;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  // Soft bokeh discs, and some four-point stars.
  float disc = smoothstep(0.5, 0.4, d) * (0.15 + 0.85 * smoothstep(0.25, 0.48, d));
  float star = smoothstep(0.05, 0.0, abs(c.x)) * smoothstep(0.5, 0.0, abs(c.y))
             + smoothstep(0.05, 0.0, abs(c.y)) * smoothstep(0.5, 0.0, abs(c.x))
             + smoothstep(0.12, 0.0, d);
  float a = mix(disc * 0.28, star, vKind) * vA;
  if (a < 0.003) discard;
  vec3 tint = mix(vec3(0.55, 0.7, 1.0), vec3(1.0, 0.98, 0.95), vKind);
  gl_FragColor = vec4(tint * a * 1.4, 1.0);
}`;

const floorFrag = /* glsl */ `
uniform vec2 uAvatar;
uniform float uGlow;
varying vec2 vUv;
varying vec3 vW;
void main() {
  float r = length(vW.xz - vec2(0.0, 0.2));
  vec3 col = vec3(0.035, 0.05, 0.11) * pow(smoothstep(6.5, 0.0, r), 1.6) * uGlow;
  float shadow = smoothstep(0.95, 0.0, length(vW.xz - uAvatar));
  col *= 1.0 - shadow * 0.85;
  gl_FragColor = vec4(col, 1.0);
}`;

function StageContent({ quality }: { quality: Quality }) {
  const { camera } = useWorld();
  const dpr = useThree((s) => s.viewport.dpr);
  const size = useThree((s) => s.size);
  const mA = monitorAspect(size.width / size.height);
  const look = useMemo(() => makeLook('#b9cfff', 0.75, 3.2), []);
  const avatar = useAvatarInstance(look);
  const anchor = useMemo(() => new THREE.Group(), []);
  const monitor = useRef<THREE.Group>(null);
  const burstLight = useRef<THREE.PointLight>(null);

  const screenMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader:
          'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: screenFrag,
        uniforms: { tMap: { value: null }, uCrack: { value: 0 }, uHole: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) } },
      }),
    [],
  );

  const shards = useMemo(() => {
    const n = quality.shards;
    const geo = new THREE.CylinderGeometry(1, 1, 0.03, 3);
    const mat = new THREE.ShaderMaterial({
      vertexShader: shardVert,
      fragmentShader: shardFrag,
      uniforms: { uFade: { value: 1 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.frustumCulled = false;
    const data = Array.from({ length: n }, (_, i) => {
      const u = hash(i * 1.7) - 0.5;
      const v = hash(i * 2.9) - 0.5;
      const dir = new THREE.Vector3(u * 1.6 + (hash(i * 5.5) - 0.5) * 0.6, v * 1.3 + (hash(i * 6.1) - 0.2) * 0.5, 1.2 + hash(i * 3.3));
      dir.normalize();
      return {
        u,
        v,
        dir,
        dist: 2.5 + hash(i * 4.1) * 8,
        size: 0.06 + Math.pow(hash(i * 7.3), 2) * 0.32,
        axis: new THREE.Vector3(hash(i * 8) - 0.5, hash(i * 9) - 0.5, hash(i * 10) - 0.5).normalize(),
        spin: 4 + hash(i * 11) * 10,
      };
    });
    return { mesh, data };
  }, [quality.shards]);

  const sparkles = useMemo(() => {
    const n = quality.sparkles;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const ring = 1.6 + hash(i * 1.3) * 7;
      const a = hash(i * 2.1) * Math.PI * 2;
      pos.set([Math.cos(a) * ring * 1.2, 1.4 + Math.sin(a) * ring * 0.55 + (hash(i * 4.4) - 0.5) * 2, -1 - hash(i * 3.7) * 9], i * 3);
      seed[i] = hash(i * 5.9);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const uniforms = { uTime: { value: 0 }, uReveal: { value: 0 }, uPx: { value: 1 } };
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: sparkleVert,
        fragmentShader: sparkleFrag,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    return { points, uniforms };
  }, [quality.sparkles]);

  const floorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader:
          'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: floorFrag,
        uniforms: { uAvatar: { value: new THREE.Vector2() }, uGlow: { value: 0 } },
      }),
    [],
  );

  const mtx = useMemo(() => new THREE.Matrix4(), []);
  const tmp = useMemo(
    () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), look: new THREE.Vector3() }),
    [],
  );

  useFrame(() => {
    if (!director.active.has('stage')) return;
    const p = director.p;
    const dt = director.dt;
    const vA = screens.viewAspect;
    const sA = screens.monitorAspect;
    const sw = MON_W;
    const sh = MON_W / sA;

    // ---- monitor
    const exit = easeIn(span(p, T.monitorExit));
    const mg = monitor.current!;
    mg.position.set(0, exit * 7.5, -exit * 2);
    mg.rotation.set(-exit * 0.35, 0, exit * 0.08);
    mg.visible = exit < 0.999;
    const crack = smooth(seg(p, T.burst[0] - 0.006, T.burst[0] + 0.012));
    const hole = easeOut(seg(p, T.burst[0] + 0.004, T.burst[0] + 0.03));
    const u = screenMat.uniforms;
    u.tMap.value = screens.monitor?.texture ?? null;
    u.uCrack.value = crack;
    u.uHole.value = hole;
    u.uSize.value.set(sw, sh);

    // ---- camera: starts exactly covering the screen (the swap), pulls back,
    // then settles on the landing spot.
    const fov = fitFov(FOV, vA, 1.25);
    const cover = coverDistance(sw, sh, fov, vA) + DEPTH / 2 + 0.001;
    const e1 = easeInOut(span(p, T.pullBack));
    const e2 = easeInOut(seg(p, 0.815, 0.885));
    const camPos = camera.position.set(MON.x, MON.y, MON.z + cover).lerp(CAM_B, e1);
    camPos.z = Math.exp(lerp(Math.log(cover), Math.log(CAM_B.z - MON.z), e1)) + MON.z; // even zoom rate
    camPos.lerp(CAM_C, e2);
    const settle = seg(p, 0.9, 1);
    camPos.x += Math.sin(director.time * 0.35) * 0.05 * settle;
    camPos.y += Math.sin(director.time * 0.5) * 0.03 * settle;
    tmp.look.set(MON.x, MON.y, MON.z - 10).lerp(LOOK_B, e1).lerp(LOOK_C, e2);
    camera.lookAt(tmp.look);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // ---- avatar: leaps out of the monitor, lands (scrubbed), stands, waves.
    const r = avatar.root;
    const out = p >= T.burst[0];
    r.visible = out || director.warming > 0;
    const f = seg(p, T.burst[0], FLIGHT_END);
    const fe = easeOut(f);
    const startY = MON.y - 0.95;
    const fallW = avatar.weights.Fall;
    const flightY = lerp(startY, 0.9, fe) + Math.sin(Math.PI * f) * 0.7;
    r.position.set(lerp(0, LAND.x, fe), p < FLIGHT_END ? flightY : 0.9 * fallW, lerp(MON.z + 0.2, LAND.z, fe));
    r.rotation.set(lerp(-0.25, 0, fe), Math.sin(director.time * 0.3) * 0.08 * settle, 0);
    anchor.position.set(r.position.x, r.position.y + 0.95, r.position.z);
    driveAvatar(
      avatar,
      {
        Fall: 1 - seg(p, FLIGHT_END - 0.004, FLIGHT_END + 0.004),
        Land: seg(p, FLIGHT_END - 0.004, FLIGHT_END + 0.004) * (1 - seg(p, T.land[1], T.land[1] + 0.005)),
        Idle: seg(p, T.land[1], T.land[1] + 0.005) * (1 - seg(p, T.wave, T.wave + 0.008)),
        Wave: seg(p, T.wave, T.wave + 0.008),
      },
      dt,
      { landT: span(p, T.land), fade: 10 },
    );

    // ---- shards: their motion is a pure function of progress, so it reverses cleanly.
    const b = seg(p, T.burst[0], T.burst[0] + 0.07);
    shards.mesh.visible = b > 0 && b < 1;
    if (shards.mesh.visible) {
      const ease = easeOut(b);
      shards.data.forEach((d, i) => {
        tmp.p.set(MON.x + d.u * sw, MON.y + d.v * sh, MON.z + DEPTH / 2);
        tmp.p.addScaledVector(d.dir, d.dist * ease);
        tmp.p.y -= 1.8 * b * b;
        tmp.q.setFromAxisAngle(d.axis, d.spin * b + i);
        tmp.s.set(d.size, 1, d.size * 0.8).multiplyScalar(1 - b * 0.4);
        shards.mesh.setMatrixAt(i, mtx.compose(tmp.p, tmp.q, tmp.s));
      });
      shards.mesh.instanceMatrix.needsUpdate = true;
      (shards.mesh.material as THREE.ShaderMaterial).uniforms.uFade.value = 1 - seg(b, 0.6, 1);
    }

    if (burstLight.current) burstLight.current.intensity = 40 * Math.sin(Math.PI * seg(p, T.burst[0] - 0.01, T.burst[0] + 0.04));

    sparkles.uniforms.uTime.value = director.time;
    sparkles.uniforms.uReveal.value = span(p, T.stickers);
    sparkles.uniforms.uPx.value = dpr;
    floorMat.uniforms.uAvatar.value.set(r.position.x, r.position.z);
    floorMat.uniforms.uGlow.value = smooth(seg(p, 0.82, 0.88));
  }, -2);

  return (
    <>
      <primitive object={anchor} />
      <AvatarLights target={anchor} rimA="#8fb4ff" rimB="#ffffff" rimIntensity={4.2} keyIntensity={2.6} fill={0.45} ground="#0b1020" />
      <pointLight ref={burstLight} position={[0, MON.y, MON.z + 1]} color="#b99cff" intensity={0} distance={12} />

      <group ref={monitor}>
        <group position={MON}>
          <RoundedBox args={[MON_W + BEZEL * 2, MON_W / mA + BEZEL * 2, DEPTH]} radius={0.08} smoothness={4}>
            <meshStandardMaterial color="#121318" roughness={0.4} metalness={0.5} />
          </RoundedBox>
          <mesh position={[0, 0, DEPTH / 2 + 0.001]} material={screenMat}>
            <planeGeometry args={[MON_W, MON_W / mA]} />
          </mesh>
          <mesh position={[0, -(MON_W / mA) / 2 - 0.65, -0.18]}>
            <boxGeometry args={[0.36, 1.3, 0.1]} />
            <meshStandardMaterial color="#1a1c22" roughness={0.5} metalness={0.6} />
          </mesh>
        </group>
        <mesh position={[0, 0.03, MON.z - 0.15]}>
          <boxGeometry args={[1.5, 0.06, 0.8]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.5} metalness={0.6} />
        </mesh>
      </group>

      <primitive object={shards.mesh} />
      <primitive object={sparkles.points} />
      <primitive object={avatar.root} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floorMat}>
        <planeGeometry args={[40, 40]} />
      </mesh>
    </>
  );
}
