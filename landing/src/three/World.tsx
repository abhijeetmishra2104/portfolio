import * as THREE from 'three';
import { createPortal } from '@react-three/fiber';
import { createContext, useContext, useLayoutEffect, useMemo, type ReactNode } from 'react';
import type { WorldId } from '../lib/director';

export interface WorldEntry {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

const WorldContext = createContext<WorldEntry | null>(null);

/** The scene and camera of the world a component is rendered inside. */
export function useWorld() {
  const w = useContext(WorldContext);
  if (!w) throw new Error('useWorld must be used inside <World>');
  return w;
}

/** Every world registers itself here; the director renders them. */
export const worlds = new Map<WorldId, WorldEntry>();

export function World({ id, background, fov = 40, children }: { id: WorldId; background: string; fov?: number; children: ReactNode }) {
  const scene = useMemo(() => {
    const s = new THREE.Scene();
    s.name = id;
    return s;
  }, [id]);
  const camera = useMemo(() => {
    const c = new THREE.PerspectiveCamera(fov, 1, 0.05, 800);
    c.name = `${id}-camera`;
    return c;
  }, [id, fov]);

  useLayoutEffect(() => {
    scene.background = new THREE.Color(background);
  }, [scene, background]);

  useLayoutEffect(() => {
    worlds.set(id, { scene, camera });
    return () => {
      worlds.delete(id);
    };
  }, [id, scene, camera]);

  const value = useMemo(() => ({ scene, camera }), [scene, camera]);
  return createPortal(<WorldContext.Provider value={value}>{children}</WorldContext.Provider>, scene, {
    camera,
    events: { enabled: false, priority: 0 },
  });
}
