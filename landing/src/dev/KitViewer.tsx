// Dev-only contact sheet of the packed space kit: open /?kit
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls, useGLTF } from '@react-three/drei';
import { Suspense, useMemo } from 'react';

function Sheet() {
  const gltf = useGLTF('/models/spacekit.glb');
  const items = useMemo(() => {
    const only = new URLSearchParams(location.search).get('kit');
    const nodes = gltf.scene.children.filter((n) => !only || n.name.includes(only));
    const cols = 8;
    return nodes.map((n, i) => {
      const o = n.clone(true);
      const box = new THREE.Box3().setFromObject(o);
      const size = box.getSize(new THREE.Vector3());
      const s = 1.6 / Math.max(size.x, size.y, size.z);
      const c = box.getCenter(new THREE.Vector3());
      o.position.sub(c).multiplyScalar(s);
      o.scale.setScalar(s);
      const g = new THREE.Group();
      g.add(o);
      g.position.set((i % cols) * 2.2 - (cols - 1) * 1.1, -Math.floor(i / cols) * 2.4 + 5.5, 0);
      if (new URLSearchParams(location.search).has('top')) g.rotation.set(Math.PI / 2, 0, 0); // +X right, +Z down the screen
      else g.rotation.set(0.25, -0.6, 0);
      g.add(new THREE.AxesHelper(1.1)); // red +X, green +Y, blue +Z
      return { g, name: n.name };
    });
  }, [gltf]);
  return (
    <>
      {items.map(({ g, name }) => (
        <group key={name}>
          <primitive object={g} />
          <Html position={[g.position.x, g.position.y - 1.05, 0]} center style={{ color: '#ccc', font: '11px system-ui', whiteSpace: 'nowrap' }}>
            {name}
          </Html>
        </group>
      ))}
    </>
  );
}

export function KitViewer() {
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#14151c' }}>
      <Canvas camera={{ position: [0, 0, 19], fov: 45 }}>
        <hemisphereLight args={['#ffffff', '#445', 1.4]} />
        <directionalLight position={[4, 6, 8]} intensity={2.2} />
        <Suspense fallback={null}>
          <Sheet />
        </Suspense>
        <OrbitControls />
      </Canvas>
    </div>
  );
}
