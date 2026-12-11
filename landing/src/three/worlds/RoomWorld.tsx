import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { useMemo, useRef } from 'react';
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
const CORAL = '#ff6a45';
const CORAL_DEEP = '#e2492c';
const CREAM = '#fff1df';

export function RoomWorld() {
  return (
    <World id="room" background={CORAL_DEEP} fov={FOV}>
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

function RoomContent() {
  const { camera } = useWorld();
  const size = useThree((s) => s.size);
  const look = useMemo(() => makeLook('#ffffff', 0.9, 2.4), []);
  const avatar = useAvatarInstance(look);
  const anchor = useMemo(() => new THREE.Group(), []);
  const props = useRef<THREE.Group>(null);

  const arches = useMemo(() => {
    const geo = archGeometry(3.4, 4.1, 0.5);
    return [-3, -9, -15, -21, -27].map((z, i) => ({ z, geo, color: i % 2 ? CREAM : '#ffe2c9' }));
  }, []);

  const floating = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        return {
          kind: i % 3,
          pos: new THREE.Vector3(side * (2.2 + hash(i) * 1.6), 0.7 + hash(i * 3.3) * 3.8, -1 - i * 1.9),
          rot: new THREE.Euler(hash(i * 2) * 3, hash(i * 5) * 3, 0),
          s: 0.25 + hash(i * 7) * 0.35,
          color: [CREAM, '#c8ff4d', '#2b2d6e'][i % 3],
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
      <hemisphereLight args={['#fff6ea', '#ff7a55', 1.05]} />
      <directionalLight position={[3, 8, 6]} intensity={1.7} color="#fff3e2" />
      <pointLight position={[0, 3.5, -24]} intensity={60} distance={30} color="#fff2d6" />
      <primitive object={anchor} />
      <AvatarLights target={anchor} rimA="#ffffff" rimB="#ffe0c2" rimIntensity={4} keyIntensity={2} fill={0.4} ground="#ff7a55" />
      <primitive object={avatar.root} />

      {/* Shell */}
      <mesh position={[0, 0, -12]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, 44]} />
        <meshStandardMaterial color="#ffd9bd" roughness={0.9} />
      </mesh>
      <mesh position={[0, H, -12]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, 44]} />
        <meshStandardMaterial color={CORAL} emissive={CORAL} emissiveIntensity={0.45} roughness={1} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[(sd * W) / 2, H / 2, -12]} rotation={[0, -sd * (Math.PI / 2), 0]}>
          <planeGeometry args={[44, H]} />
          <meshStandardMaterial color={CORAL} roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, H / 2, -33]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial color="#fff6e6" />
      </mesh>

      {/* Floor stripes give the corridor depth. */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[0, 0.005, 4 - i * 3.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, 0.5]} />
          <meshStandardMaterial color={i % 2 ? CORAL : '#ffb48f'} roughness={0.9} />
        </mesh>
      ))}

      {arches.map((a) => (
        <mesh key={a.z} geometry={a.geo} position={[0, 0, a.z]}>
          <meshStandardMaterial color={a.color} roughness={0.85} />
        </mesh>
      ))}

      {/* Giant brace glyphs on the side walls. */}
      <Text font={FONT_DISPLAY_BOLD} fontSize={3.4} position={[-W / 2 + 0.02, 2.6, -6]} rotation={[0, Math.PI / 2, 0]} color={CREAM}>
        {'{'}
      </Text>
      <Text font={FONT_DISPLAY_BOLD} fontSize={3.4} position={[W / 2 - 0.02, 2.6, -6]} rotation={[0, -Math.PI / 2, 0]} color={CREAM}>
        {'}'}
      </Text>
      <Text font={FONT_DISPLAY_BOLD} fontSize={2.2} position={[-W / 2 + 0.02, 2.4, -18]} rotation={[0, Math.PI / 2, 0]} color="#2b2d6e">
        {'</>'}
      </Text>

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
            <meshStandardMaterial color={f.color} roughness={0.45} />
          </mesh>
        ))}
      </group>
    </>
  );
}
