// Dev-only: renders the robot's head-and-shoulders portrait for the logo.
// Open /?portrait to look; /?portrait&save&px=1024 writes scripts/out/robot-portrait.png
// through the dev server (see vite.config.ts).
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useMemo, useRef } from 'react';
import { driveAvatar, makeLook, useAvatarInstance } from '../three/avatar';

const params = new URLSearchParams(location.search);
const num = (k: string, d: number) => (params.has(k) ? Number(params.get(k)) : d);

function Bust() {
  const look = useMemo(() => makeLook('#b49bff', 0.9, 2.6), []);
  const avatar = useAvatarInstance(look);
  const { camera, gl } = useThree();
  const frames = useRef(0);
  const head = useMemo(() => {
    let h: THREE.Object3D | null = null;
    avatar.root.traverse((o) => {
      if (!h && /head/i.test(o.name) && !/end|top/i.test(o.name)) h = o;
    });
    return h as THREE.Object3D | null;
  }, [avatar]);

  useFrame(() => {
    frames.current++;
    // Hold a fixed moment of the idle clip so the portrait is the same every time.
    driveAvatar(avatar, { Idle: 1 }, frames.current === 1 ? num('t', 0.6) : 0);
    avatar.root.rotation.y = num('yaw', -0.32);
    // Lift the chin: the idle pose looks slightly down.
    if (head) {
      head.userData.base ??= head.rotation.clone();
      const base = head.userData.base as THREE.Euler;
      head.rotation.set(base.x + num('hx', 0), base.y + num('hy', 0), base.z + num('hz', 0));
    }
    avatar.root.updateMatrixWorld(true);
    const p = new THREE.Vector3();
    head?.getWorldPosition(p);
    const cam = camera as THREE.PerspectiveCamera;
    const yaw = num('cyaw', 0);
    const dist = num('dist', 1.05);
    cam.position.set(p.x + Math.sin(yaw) * dist, p.y + num('cy', 0.02), p.z + Math.cos(yaw) * dist);
    cam.lookAt(p.x, p.y + num('ly', -0.14), p.z);
    if (frames.current === 30) {
      (window as unknown as { __head: string }).__head = head?.name ?? 'none';
      if (params.has('save')) {
        gl.domElement.toBlob((b) => {
          if (b) fetch('/__save?name=robot-portrait.png', { method: 'POST', body: b }).then((r) => ((window as unknown as { __saved: number }).__saved = r.status));
        }, 'image/png');
      }
    }
  });
  return <primitive object={avatar.root} />;
}

export function Portrait() {
  return (
    <div style={{ width: num('px', 760), height: num('px', 760), background: params.has('bg') ? '#14102e' : 'transparent' }}>
      <Canvas
        dpr={1}
        gl={{ alpha: true, preserveDrawingBuffer: true, antialias: true }}
        camera={{ fov: num('fov', 30), near: 0.01, far: 50 }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.toneMapping = THREE.NoToneMapping;
        }}
      >
        <hemisphereLight args={['#efe8ff', '#3a2a8f', 1.0]} />
        <directionalLight position={[1.5, 2.5, 3]} intensity={2.6} color="#fff4e2" />
        <directionalLight position={[-3, 1.5, -2]} intensity={3.2} color="#9b7bff" />
        <directionalLight position={[3, 0.5, -2.5]} intensity={2.4} color="#ff9ad5" />
        <Suspense fallback={null}>
          <Bust />
        </Suspense>
      </Canvas>
    </div>
  );
}
