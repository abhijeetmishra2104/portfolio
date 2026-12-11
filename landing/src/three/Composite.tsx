import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import type { BloomEffect } from 'postprocessing';
import { useMemo, useRef } from 'react';
import { director } from '../lib/director';
import { bell, clamp, easeIn, lerp, seg, smooth, span } from '../lib/math';
import { T } from '../lib/timeline';
import { careerPace } from './space/path';
import type { Quality } from '../lib/tier';
import { screens } from './Director';

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragment = /* glsl */ `
uniform sampler2D tScene;
uniform vec2 uRes;
uniform float uTime;
uniform float uCA;
uniform float uRing;
uniform float uRingRadius;
uniform float uWhite;
uniform float uBlur;
uniform float uGlow;
uniform float uVignette;
uniform float uGrain;
uniform float uToneMap;
uniform float uExposure;
varying vec2 vUv;

vec3 tap(vec2 uv, float lod) { return textureLod(tScene, uv, lod).rgb; }

vec3 blurred(vec2 uv, float lod) {
  // Always level 0 here: the ring's warped UVs would otherwise make the GPU pick
  // a higher mip level, and those hold stale frames when mips are not regenerated.
  if (lod < 0.02) return textureLod(tScene, uv, 0.0).rgb;
  vec2 px = exp2(lod) / uRes;
  vec3 c = tap(uv, lod) * 0.25;
  c += (tap(uv + vec2(px.x, 0.0), lod) + tap(uv - vec2(px.x, 0.0), lod)
      + tap(uv + vec2(0.0, px.y), lod) + tap(uv - vec2(0.0, px.y), lod)) * 0.125;
  c += (tap(uv + px, lod) + tap(uv - px, lod)
      + tap(uv + vec2(px.x, -px.y), lod) + tap(uv + vec2(-px.x, px.y), lod)) * 0.0625;
  return c;
}

vec3 spectrum(float x) {
  return clamp(vec3(abs(x * 6.0 - 3.0) - 1.0, 2.0 - abs(x * 6.0 - 2.0), 2.0 - abs(x * 6.0 - 4.0)), 0.0, 1.0);
}

// Khronos PBR Neutral tone mapping.
vec3 neutral(vec3 color) {
  const float startCompression = 0.8 - 0.04;
  const float desaturation = 0.15;
  float x = min(color.r, min(color.g, color.b));
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < startCompression) return color;
  const float d = 1.0 - startCompression;
  float newPeak = 1.0 - d * d / (peak + d - startCompression);
  color *= newPeak / peak;
  float g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
  return mix(color, newPeak * vec3(1.0), g);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = vUv;
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 c = (uv - 0.5) * asp;
  float r = length(c);
  vec2 dir = r > 1e-4 ? c / r : vec2(0.0);

  // The lens ring: thin and faint at first, thicker as it builds. It bends
  // what is behind it a little.
  float ringW = 0.008 + 0.03 * uRing;
  float ringD = r - uRingRadius;
  float ringBody = exp(-ringD * ringD / (ringW * ringW));
  uv += dir / asp * ringBody * uRing * 0.012;

  // Radial chromatic aberration, stronger toward the edges.
  vec2 ca = dir / asp * uCA * (0.0015 + 0.016 * r * r);
  vec3 col;
  col.r = blurred(uv + ca, uBlur).r;
  col.g = blurred(uv, uBlur).g;
  col.b = blurred(uv - ca, uBlur).b;

  // Cheap wide glow from the mip chain (works without the bloom pass).
  if (uGlow > 0.0) col += (tap(uv, 4.0) * 0.5 + tap(uv, 6.0) * 0.5) * uGlow;

  // Rainbow lens ring.
  float band = clamp(ringD / (ringW * 3.0) + 0.5, 0.0, 1.0);
  vec3 rainbow = spectrum(fract(0.9 - band * 0.75));
  float ang = atan(c.y, c.x);
  float shimmer = 0.55 + 0.45 * sin(ang * 3.0 + uTime * 0.7) * sin(ang * 5.0 - uTime * 0.4);
  col += rainbow * ringBody * uRing * 0.35 * shimmer;
  // The disc inside the ring is very slightly brighter, like a lens.
  col += vec3(0.5, 0.6, 1.0) * smoothstep(uRingRadius, uRingRadius - 0.25, r) * uRing * 0.02;

  col *= mix(1.0, smoothstep(1.25, 0.2, r), uVignette);

  col = mix(col, neutral(col * uExposure), uToneMap);
  col += (hash12(gl_FragCoord.xy + fract(uTime) * 917.0) - 0.5) * uGrain;
  col = mix(col, vec3(1.0), clamp(uWhite, 0.0, 1.0));

  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <colorspace_fragment>
}`;

/** The full-screen pass: shows the main world and does the lens work. */
export function Composite({ quality }: { quality: Quality }) {
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const bloom = useRef<BloomEffect>(null);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tScene: { value: null },
          uRes: { value: new THREE.Vector2(1, 1) },
          uTime: { value: 0 },
          uCA: { value: 0 },
          uRing: { value: 0 },
          uRingRadius: { value: 0.42 },
          uWhite: { value: 0 },
          uBlur: { value: 0 },
          uGlow: { value: 0 },
          uVignette: { value: 0 },
          uGrain: { value: 0 },
          uToneMap: { value: 1 },
          uExposure: { value: 1 },
        },
      }),
    [],
  );

  useFrame(() => {
    const p = director.p;
    const u = material.uniforms;
    u.tScene.value = screens.main?.texture ?? null;
    u.uRes.value.set(size.width * dpr, size.height * dpr);
    u.uTime.value = director.time;

    const inSpace = p >= T.swapIntro && p < T.swapRoom;
    const lens = easeIn(span(p, T.lens));
    const white = span(p, T.white);
    const whiteOut = span(p, T.whiteOut);

    // Ring and aberration: a faint halo in the headline beat, building in the tunnel.
    const halo = seg(p, T.swapIntro, T.headlineIn[1]) * (1 - seg(p, T.flyThrough[0], T.tunnelIn[1]) * 0.6);
    // The faint halo steps aside while the career journey runs.
    const c = director.career;
    const journey = smooth(seg(c, 0, 0.05)) * (1 - smooth(seg(c, 0.95, 1)));
    u.uRing.value = inSpace ? clamp(halo * 0.18 * (1 - journey) + lens * 1.0) * (1 - white * 0.6) : 0;
    u.uRingRadius.value = lerp(0.46, 0.36, lens) + Math.sin(director.time * 0.5) * 0.004;
    u.uCA.value = inSpace ? 0.25 + lens * 2.6 + white * 2 : p >= T.swapRoom ? (1 - span(p, T.blurOut)) * 1.5 : 0;
    // Colour fringing at the edges builds with the career dive's speed.
    if (inSpace) u.uCA.value += careerPace(c) * 0.45;

    // Bloom ramp and the white frame between the tunnel and the room.
    const bloomRamp = easeIn(span(p, T.bloom));
    u.uGlow.value = inSpace ? bloomRamp * (quality.bloom ? 0.9 : 2.2) : 0;
    u.uWhite.value = p < T.swapRoom ? easeIn(white) : 1 - whiteOut * whiteOut * (3 - 2 * whiteOut);
    u.uBlur.value = p >= T.swapRoom ? lerp(6.5, 0, span(p, T.blurOut)) : 0;
    u.uExposure.value = inSpace ? 1 + bloomRamp * 1.5 : 1;

    // The inner world's look fades in while its screen fills the view, so the swap has no jump.
    const into = p < T.swapIntro ? smooth(seg(span(p, T.push), 0.55, 1)) : 1;
    u.uVignette.value = into * (p < T.swapRoom ? 0.55 : lerp(0.2, 0.5, span(p, T.pullBack)));
    u.uToneMap.value = into;
    u.uGrain.value = into * 0.018;

    // The work section's spine world: a darker frame, a little fringing, grain.
    const spine = director.main === 'spine';
    if (spine) {
      u.uRing.value = 0;
      u.uCA.value = 0.3;
      u.uGlow.value = quality.bloom ? 0 : 0.6;
      u.uWhite.value = 0;
      u.uBlur.value = 0;
      u.uExposure.value = 1.05;
      u.uVignette.value = 0.75;
      u.uToneMap.value = 1;
      u.uGrain.value = 0.03;
    }

    screens.needMips = u.uBlur.value > 0.01 || u.uGlow.value > 0.001;

    if (bloom.current) {
      const base = p < T.swapIntro ? 0 : p < T.swapRoom ? 0.55 : lerp(0.25, 0.7, span(p, T.pullBack));
      bloom.current.intensity = spine ? 0.75 : base + (inSpace ? bloomRamp * 3.5 + bell(span(p, T.lens)) * 0.4 : 0);
    }
  }, -2);

  // Without a composer, draw the pass ourselves.
  useFrame(({ gl, scene, camera }) => {
    if (quality.bloom) return;
    gl.setRenderTarget(null);
    gl.render(scene, camera);
  }, 1);

  return (
    <>
      <mesh frustumCulled={false} material={material} renderOrder={-1}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      {quality.bloom && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom ref={bloom} mipmapBlur intensity={0.5} luminanceThreshold={0.72} luminanceSmoothing={0.25} radius={0.78} />
        </EffectComposer>
      )}
    </>
  );
}
