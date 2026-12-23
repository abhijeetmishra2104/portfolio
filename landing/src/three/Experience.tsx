import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor, useProgress } from '@react-three/drei';
import { Suspense, use, useEffect, useState } from 'react';
import { preloadFonts } from '../lib/fonts';
import { setLoadProgress } from '../lib/loading';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Quality } from '../lib/tier';
import { Director } from './Director';
import { Composite } from './Composite';
import { IntroWorld } from './worlds/IntroWorld';
import { SpaceWorld } from './worlds/SpaceWorld';
import { RoomWorld } from './worlds/RoomWorld';
import { StageWorld } from './worlds/StageWorld';
import { SpineWorld } from './worlds/SpineWorld';

/** Publishes loader progress for the HTML loading screen. */
function ProgressBridge() {
  const { progress } = useProgress();
  useEffect(() => setLoadProgress(progress), [progress]);
  return null;
}

/** Suspends until the 3D-text fonts are ready. */
function FontGate() {
  use(preloadFonts());
  return null;
}

/** Stop drawing once the opaque page sections (after the work spiral) cover the canvas. */
function Pauser({ container }: { container: React.RefObject<HTMLDivElement | null> }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.sections__rest');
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
  // Resolution adapts first; only if that is not enough do we drop a tier.
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, quality.dpr));
  // The work section is some twenty screens down. Its world (a skull model and
  // the project images, about a third of everything the 3D loads) is fetched
  // once the story is ready to show, so the loading screen does not wait for it.
  const [storyReady, setStoryReady] = useState(false);
  useEffect(() => setDpr(Math.min(window.devicePixelRatio || 1, quality.dpr)), [quality]);

  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
      camera={{ position: [0, 0, 1] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping;
        gl.setClearColor('#000000', 1);
      }}
    >
      <Suspense fallback={null}>
        <FontGate />
        <Director
          quality={quality}
          onReady={() => {
            setStoryReady(true);
            onReady();
          }}
        />
        <IntroWorld />
        <SpaceWorld quality={quality} />
        <RoomWorld />
        <StageWorld quality={quality} />
        <Composite quality={quality} />
      </Suspense>
      <Suspense fallback={null}>{storyReady && <SpineWorld quality={quality} />}</Suspense>
      <ProgressBridge />
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => {
          if (dpr > 1.05) setDpr((d) => Math.max(1, +(d - 0.25).toFixed(2)));
          else onDecline();
        }}
        onIncline={() => setDpr((d) => Math.min(Math.min(window.devicePixelRatio || 1, quality.dpr), +(d + 0.25).toFixed(2)))}
      />
      <Pauser container={container} />
    </Canvas>
  );
}
