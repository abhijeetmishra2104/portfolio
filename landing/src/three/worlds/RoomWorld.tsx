import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import { director } from '../../lib/director';
import { FONT_DISPLAY_BOLD } from '../../lib/fonts';
import { hash, lerp, seg, smooth, span } from '../../lib/math';
import { fitFov } from '../../lib/screens';
import { T } from '../../lib/timeline';
import { driveAvatar, makeLook, useAvatarInstance } from '../avatar';
import { AvatarLights } from '../AvatarLights';
import { useWorld, World } from '../World';

const FOV = 42;
const W = 9; // room width
const H = 5.6; // room height
// Night violet, to match the space the robot has just left.
const BG = '#07061a';
const WALL = '#151036';
const WALL_B = '#1c1647';
const FLOOR = '#0c0a22';
const VIOLET = '#9b7bff';
const CYAN = '#5ce1ff';
const AMBER = '#ffc93c';
const LIME = '#c8ff4d';

/** A colour pushed past 1 so the bloom pass picks it up as light. */
const neon = (c: string, k = 1.6) => new THREE.Color(c).multiplyScalar(k);

export function RoomWorld() {
  return (
    <World id="room" background={BG} fov={FOV}>
      <RoomContent />
    </World>
  );
}

/** A wall slice with an arched doorway cut through it. */
function archGeometry(holeW: number, holeH: number, depth: number) {
  const s = new THREE.Shape();
  s.moveTo(-W / 2, 0);
  s.lineTo(W / 2, 0);
  s.lineTo(W / 2, H);
  s.lineTo(-W / 2, H);
  s.closePath();
  const r = holeW / 2;
  const hole = new THREE.Path();
  hole.moveTo(-r, 0);
  hole.lineTo(-r, holeH - r);
  hole.absarc(0, holeH - r, r, Math.PI, 0, true);
  hole.lineTo(r, 0);
  hole.closePath();
  s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 });
}

/** A neon tube tracing the inside edge of a doorway. */
function archRim(holeW: number, holeH: number, inset: number) {
  const r = holeW / 2 - inset;
  const pts: THREE.Vector3[] = [];
  const legs = 8;
  for (let i = 0; i <= legs; i++) pts.push(new THREE.Vector3(-r, ((holeH - holeW / 2) * i) / legs, 0));
  for (let i = 1; i < 40; i++) {
    const a = Math.PI - (Math.PI * i) / 40;
    pts.push(new THREE.Vector3(Math.cos(a) * r, holeH - holeW / 2 + Math.sin(a) * r, 0));
  }
  for (let i = legs; i >= 0; i--) pts.push(new THREE.Vector3(r, ((holeH - holeW / 2) * i) / legs, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.035, 8, false);
}

/** The far end of the corridor opens onto space: nebula and stars. */
const portalMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * n(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        vec2 p = vUv * vec2(1.6, 1.0) * 3.0;
        float t = uTime * 0.03;
        float a = fbm(p + vec2(t, -t));
        float b = fbm(p * 1.7 - vec2(t * 1.3, 0.0) + a);
        vec3 col = vec3(0.03, 0.02, 0.09);
        col = mix(col, vec3(0.42, 0.24, 0.95), smoothstep(0.35, 0.85, a) * 0.85);
        col = mix(col, vec3(1.0, 0.36, 0.72), smoothstep(0.55, 0.9, b) * 0.55);
        col += vec3(1.0, 0.75, 0.3) * pow(smoothstep(0.62, 1.0, b * a * 1.9), 2.0) * 0.6;
        vec2 g = vUv * vec2(160.0, 100.0);
        float s = h(floor(g));
        float star = step(0.985, s) * smoothstep(0.5, 0.0, length(fract(g) - 0.5)) * (0.6 + 0.4 * sin(uTime * 2.0 + s * 40.0));
        col += vec3(star);
        // A bright core where the doorways line up.
        col += vec3(0.75, 0.6, 1.0) * smoothstep(0.45, 0.0, length((vUv - vec2(0.5, 0.42)) * vec2(1.6, 1.0))) * 0.55;
        gl_FragColor = vec4(col * 1.15, 1.0);
      }`,
  });

/** Dust drifting through the corridor. */
function useDust(count: number) {
  return useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (hash(i * 1.7) - 0.5) * (W - 0.6);
      pos[i * 3 + 1] = hash(i * 2.9) * H;
      pos[i * 3 + 2] = 6 - hash(i * 4.3) * 36;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: neon('#d9ccff', 1.2),
      size: 0.035,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Points(geo, mat);
  }, [count]);
}

function RoomContent() {
  const { camera } = useWorld();
  const size = useThree((s) => s.size);
  const look = useMemo(() => makeLook('#c9b8ff', 1.1, 2.4), []);
  const avatar = useAvatarInstance(look);
  const anchor = useMemo(() => new THREE.Group(), []);
  const props = useRef<THREE.Group>(null);

  const arches = useMemo(() => {
    const geo = archGeometry(3.4, 4.1, 0.5);
    const rim = archRim(3.4, 4.1, 0.02);
    return [-3, -9, -15, -21, -27].map((z, i) => ({ z, geo, rim, wall: i % 2 ? WALL_B : WALL, glow: neon(i % 2 ? CYAN : VIOLET, 1.8) }));
  }, []);
  const portal = useMemo(portalMaterial, []);
  const dust = useDust(420);
  useEffect(
    () => () => {
      portal.dispose();
      dust.geometry.dispose();
      (dust.material as THREE.Material).dispose();
    },
    [portal, dust],
  );

  const floating = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        return {
          kind: i % 3,
          pos: new THREE.Vector3(side * (2.2 + hash(i) * 1.6), 0.7 + hash(i * 3.3) * 3.8, -1 - i * 1.9),
          rot: new THREE.Euler(hash(i * 2) * 3, hash(i * 5) * 3, 0),
          s: 0.25 + hash(i * 7) * 0.35,
          color: [VIOLET, CYAN, LIME][i % 3],
          spin: (hash(i * 9) - 0.5) * 0.6,
        };
      }),
    [],
  );

  useFrame(() => {
    if (!director.active.has('room')) return;
    const p = director.p;
    const dt = director.dt;

    // Camera: drifts forward while the room comes into focus, then holds;
    // after the swap the same view plays on the stage's monitor.
    const settle = smooth(seg(p, T.swapRoom, T.swapStage));
    camera.position.set(Math.sin(director.time * 0.3) * 0.04, lerp(1.9, 1.75, settle), lerp(7.6, 6.4, settle));
    camera.lookAt(0, 1.55, -10);
    const fov = fitFov(FOV, size.width / size.height, 0.72);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // The avatar floats up the corridor toward the screen and leaves it at the burst.
    const approach = smooth(span(p, T.roomFloat));
    const r = avatar.root;
    r.visible = p < T.burst[0];
    r.position.set(Math.sin(approach * 3) * 0.35, lerp(0.4, 0.75, approach), lerp(-12, 3.4, approach * approach));
    r.rotation.set(lerp(0, 0.35, seg(p, 0.78, T.burst[0])), Math.sin(director.time * 0.4) * 0.15, 0);
    anchor.position.set(r.position.x, r.position.y + 0.95, r.position.z);
    driveAvatar(avatar, { Float: 1 - seg(p, 0.785, 0.8), Fall: seg(p, 0.785, 0.8) }, dt);

    portal.uniforms.uTime.value = director.time;
    dust.position.y = Math.sin(director.time * 0.2) * 0.1;
    dust.position.z = (director.time * 0.25) % 3;

    if (props.current) {
      props.current.children.forEach((c, i) => {
        c.rotation.x += floating[i].spin * dt;
        c.rotation.y += floating[i].spin * 0.7 * dt;
        c.position.y = floating[i].pos.y + Math.sin(director.time * 0.6 + i) * 0.08;
      });
    }
  }, -2);

  return (
    <>
      <hemisphereLight args={['#6f5bd6', '#120c33', 0.9]} />
      <directionalLight position={[3, 8, 6]} intensity={0.9} color="#d8ccff" />
      <pointLight position={[0, 2.6, -24]} intensity={90} distance={34} color="#b48cff" />
      <pointLight position={[0, 1.2, 2]} intensity={10} distance={9} color="#c9a8ff" />
      <primitive object={anchor} />
      <AvatarLights target={anchor} rimA={VIOLET} rimB="#ff9ad5" rimIntensity={4.5} keyIntensity={2.2} fill={0.45} ground="#3a2a8f" />
      <primitive object={avatar.root} />

      {/* Shell */}
      <mesh position={[0, 0, -12]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, 44]} />
        <meshStandardMaterial color={FLOOR} roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[0, H, -12]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, 44]} />
        <meshStandardMaterial color="#0b0920" roughness={1} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[(sd * W) / 2, H / 2, -12]} rotation={[0, -sd * (Math.PI / 2), 0]}>
          <planeGeometry args={[44, H]} />
          <meshStandardMaterial color={WALL} roughness={0.85} />
        </mesh>
      ))}
      {/* Neon strips where the walls meet the floor and ceiling. */}
      {[-1, 1].flatMap((sd) =>
        [0.02, H - 0.02].map((y) => (
          <mesh key={`${sd}${y}`} position={[(sd * W) / 2 - sd * 0.03, y, -12]}>
            <boxGeometry args={[0.04, 0.04, 44]} />
            <meshBasicMaterial color={neon(y < 1 ? VIOLET : CYAN, 1.4)} toneMapped={false} />
          </mesh>
        )),
      )}
      <mesh position={[0, H / 2, -33]} material={portal}>
        <planeGeometry args={[W, H]} />
      </mesh>

      {/* Light lines across the floor give the corridor depth. */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[0, 0.006, 4 - i * 3.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, 0.05]} />
          <meshBasicMaterial color={neon(i % 2 ? CYAN : VIOLET, 1.2)} toneMapped={false} transparent opacity={0.85} />
        </mesh>
      ))}
      {/* A runway down the middle. */}
      <mesh position={[0, 0.005, -12]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.2, 44]} />
        <meshStandardMaterial color="#1a1450" roughness={0.75} metalness={0.15} />
      </mesh>

      {arches.map((a) => (
        <group key={a.z} position={[0, 0, a.z]}>
          <mesh geometry={a.geo}>
            <meshStandardMaterial color={a.wall} roughness={0.7} metalness={0.15} />
          </mesh>
          <mesh geometry={a.rim} position={[0, 0, 0.51]}>
            <meshBasicMaterial color={a.glow} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Giant brace glyphs on the side walls, lit like signs. */}
      <Text font={FONT_DISPLAY_BOLD} fontSize={3.4} position={[-W / 2 + 0.02, 2.6, -6]} rotation={[0, Math.PI / 2, 0]} color={neon(VIOLET, 1.3)}>
        {'{'}
      </Text>
      <Text font={FONT_DISPLAY_BOLD} fontSize={3.4} position={[W / 2 - 0.02, 2.6, -6]} rotation={[0, -Math.PI / 2, 0]} color={neon(VIOLET, 1.3)}>
        {'}'}
      </Text>
      <Text font={FONT_DISPLAY_BOLD} fontSize={2.2} position={[-W / 2 + 0.02, 2.4, -18]} rotation={[0, Math.PI / 2, 0]} color={neon(CYAN, 1.3)}>
        {'</>'}
      </Text>
      <Text font={FONT_DISPLAY_BOLD} fontSize={1.6} position={[W / 2 - 0.02, 2.5, -20]} rotation={[0, -Math.PI / 2, 0]} color={neon(AMBER, 1.2)}>
        {'( )'}
      </Text>

      <primitive object={dust} />

      <group ref={props}>
        {floating.map((f, i) => (
          <mesh key={i} position={f.pos} rotation={f.rot} scale={f.s}>
            {f.kind === 0 ? (
              <torusGeometry args={[1, 0.32, 20, 48]} />
            ) : f.kind === 1 ? (
              <capsuleGeometry args={[0.45, 1.2, 8, 20]} />
            ) : (
              <icosahedronGeometry args={[0.9, 0]} />
            )}
            <meshStandardMaterial color={f.color} emissive={f.color} emissiveIntensity={0.35} roughness={0.3} metalness={0.25} />
          </mesh>
        ))}
      </group>
    </>
  );
}
