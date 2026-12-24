import { Accent } from './Accent';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { Suspense, useLayoutEffect, useMemo } from 'react';
import { content } from '../content';
import { scrollToElement } from '../lib/scroll';
import { viewHref } from '../lib/view';
import { makeLook, useAvatarInstance } from '../three/avatar';
import { AvatarLights } from '../three/AvatarLights';

/** One still frame of the avatar, mid-wave. Rendered on demand, never animated. */
function StillAvatar() {
  const look = useMemo(() => makeLook('#b9cfff', 0.75, 3.2), []);
  const avatar = useAvatarInstance(look);
  const anchor = useMemo(() => {
    const g = new THREE.Group();
    g.position.set(0, 0.95, 0);
    return g;
  }, []);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    for (const a of Object.values(avatar.actions)) a.setEffectiveWeight(0);
    avatar.actions.Wave.setEffectiveWeight(1);
    avatar.mixer.setTime(0.55);
    invalidate();
  }, [avatar, invalidate]);

  return (
    <>
      <primitive object={avatar.root} />
      <primitive object={anchor} />
      <AvatarLights target={anchor} rimA="#8fb4ff" rimB="#ffffff" rimIntensity={4.2} keyIntensity={2.6} fill={0.45} ground="#0b1020" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.6, 64]} />
        <meshBasicMaterial color="#0c1326" />
      </mesh>
    </>
  );
}

export function StaticHero() {
  return (
    <section className="static-hero" aria-labelledby="static-name">
      <div className="static-hero__art" aria-hidden="true">
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ position: [0, 1.15, 4.6], fov: 34 }}
          onCreated={({ camera, gl }) => {
            camera.lookAt(0, 0.98, 0);
            gl.setClearColor('#05060a');
          }}
        >
          <Suspense fallback={null}>
            <StillAvatar />
          </Suspense>
        </Canvas>
      </div>
      <div className="static-hero__text">
        <h1 id="static-name">
          <Accent text={content.name} />
        </h1>
        <p className="static-hero__role">{content.role}</p>
        <p>
          <strong>{content.hero.heading}</strong> {content.hero.quote}
        </p>
        {content.intro.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <p className="cta__kicker static-hero__kicker">
          <span className="cta__rule" aria-hidden="true" />
          {content.cta.kicker}
        </p>
        <h2 className="static-hero__cta">
          <Accent text={content.cta.headline} />
        </h2>
        <div className="static-hero__actions">
          <button className="pill pill--light" onClick={() => scrollToElement('#work')}>
            {content.cta.continueLabel} <span aria-hidden="true">↓</span>
          </button>
          <a className="pill pill--ghost" href={viewHref('full')}>
            Full 3D experience <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}
