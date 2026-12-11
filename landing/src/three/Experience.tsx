import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Suspense, use, useEffect } from 'react';
import { preloadFonts } from '../lib/fonts';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Quality } from '../lib/tier';
import { Director } from './Director';
import { Composite } from './Composite';
import { IntroWorld } from './worlds/IntroWorld';
import { SpaceWorld } from './worlds/SpaceWorld';
import { RoomWorld } from './worlds/RoomWorld';
import { StageWorld } from './worlds/StageWorld';

/** Suspends until the 3D-text fonts are ready. */
function FontGate() {
  use(preloadFonts());
  return null;
}

/** Stop drawing once the page sections fully cover the canvas. */
function Pauser({ container }: { container: React.RefObject<HTMLDivElement | null> }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  useEffect(() => {
    const el = document.getElementById('sections');
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      onEnter: () => {
        setFrameloop('never');
        if (container.current) container.current.style.visibility = 'hidden';
      },
      onLeaveBack: () => {
        setFrameloop('always');
        if (container.current) container.current.style.visibility = '';
      },
    });
    return () => st.kill();
  }, [setFrameloop, container]);
  return null;
}

export function Experience({
  quality,
  onReady,
  onDecline,
  container,
}: {
  quality: Quality;
  onReady: () => void;
  onDecline: () => void;
  container: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <Canvas
      dpr={[1, quality.dpr]}
      gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
      camera={{ position: [0, 0, 1] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping;
        gl.setClearColor('#000000', 1);
      }}
    >
      <Suspense fallback={null}>
        <FontGate />
        <Director quality={quality} onReady={onReady} />
        <IntroWorld />
        <SpaceWorld quality={quality} />
        <RoomWorld />
        <StageWorld quality={quality} />
        <Composite quality={quality} />
      </Suspense>
      <PerformanceMonitor flipflops={2} onDecline={onDecline} />
      <Pauser container={container} />
    </Canvas>
  );
}
