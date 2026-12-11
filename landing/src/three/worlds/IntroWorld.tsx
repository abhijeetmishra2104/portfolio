import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import { content } from '../../content';
import { director } from '../../lib/director';
import { FONT_BODY, FONT_DISPLAY } from '../../lib/fonts';
import { bell, clamp, easeInOut, lerp, seg, span } from '../../lib/math';
import { coverDistance, deviceAspect, visibleHeight } from '../../lib/screens';
import { T } from '../../lib/timeline';
import { screens } from '../Director';
import { useWorld, World } from '../World';

const FOV = 35;
/** The page is laid out on the z = 0 plane, 10 units tall at rest. */
const PAGE_H = 10;
const REST_Z = PAGE_H / 2 / Math.tan((FOV * Math.PI) / 360);
const INK = '#0c0d11';
const DEVICE_DEPTH = 0.18;

export function IntroWorld() {
  return (
    <World id="intro" background="#f2f3f5" fov={FOV}>
      <IntroContent />
    </World>
  );
}

interface Layout {
  W: number;
  sw: number;
  sh: number;
  bezel: number;
  device: [number, number];
  name: { x: number; y: number; size: number; maxWidth: number };
  role: { x: number; y: number; size: number };
  paras: { x: number; y: number; size: number; maxWidth: number; count: number };
}

function layoutFor(vA: number): Layout {
  const W = PAGE_H * vA;
  const sA = deviceAspect(vA);
  const m = clamp(W * 0.035, 0.3, 0.55);
  const top = PAGE_H / 2;
  if (vA >= 1.05) {
    const nameSize = Math.min(1.7, W * 0.088);
    const nameY = top - m * 0.5;
    const roleY = nameY - nameSize * 0.98 - 0.1;
    const bezel = 0.2;
    const availTop = roleY - 0.5;
    const availBottom = -top + m + 0.15;
    let sw = W * 0.5;
    let sh = sw / sA;
    const maxH = availTop - availBottom - bezel * 2;
    if (sh > maxH) {
      sh = maxH;
      sw = sh * sA;
    }
    const cx = -W / 2 + m + bezel + sw / 2;
    const cy = (availTop + availBottom) / 2;
    const px = cx + sw / 2 + bezel + clamp(W * 0.06, 0.5, 1.2);
    return {
      W,
      sw,
      sh,
      bezel,
      device: [cx, cy],
      name: { x: -W / 2 + m - nameSize * 0.04, y: nameY, size: nameSize, maxWidth: W },
      role: { x: -W / 2 + m, y: roleY, size: clamp(W * 0.0105, 0.13, 0.19) },
      paras: {
        x: px,
        y: cy + sh / 2 - 0.05,
        size: clamp(W * 0.0118, 0.15, 0.22),
        maxWidth: Math.min(W / 2 - m - px, 4.4),
        count: 2,
      },
    };
  }
  // Portrait: name, device and one paragraph, stacked.
  const nameSize = W * 0.16;
  const nameY = top - m - 0.6;
  const roleY = nameY - nameSize * 1.85 - 0.1;
  const bezel = 0.13;
  const sw = W - 2 * m - 2 * bezel;
  const sh = sw / sA;
  const cy = roleY - 0.35 - bezel - sh / 2;
  return {
    W,
    sw,
    sh,
    bezel,
    device: [0, cy],
    name: { x: -W / 2 + m, y: nameY, size: nameSize, maxWidth: W - 2 * m },
    role: { x: -W / 2 + m, y: roleY, size: W * 0.03 },
    paras: { x: -W / 2 + m, y: cy - sh / 2 - bezel - 0.3, size: W * 0.034, maxWidth: W - 2 * m, count: 1 },
  };
}

const screenFragment = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uSize;
uniform float uRadius;
uniform float uSheen;
varying vec2 vUv;
float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec3 col = texture2D(tMap, vUv).rgb;
  vec2 p = (vUv - 0.5) * uSize;
  float d = sdRound(p, uSize * 0.5, uRadius);
  float aa = fwidth(d);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  // A soft diagonal reflection on the glass, gone by the time we are inside.
  col += smoothstep(0.35, 0.0, abs(vUv.x - vUv.y * 0.6 - 0.25)) * 0.05 * uSheen;
  gl_FragColor = vec4(col, mask);
}`;

function IntroContent() {
  const { camera } = useWorld();
  const size = useThree((s) => s.size);
  const vA = size.width / size.height;
  const L = useMemo(() => layoutFor(vA), [vA]);
  const group = useRef<THREE.Group>(null);

  const screenMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader:
          'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: screenFragment,
        transparent: true,
        uniforms: {
          tMap: { value: null },
          uSize: { value: new THREE.Vector2(1, 1) },
          uRadius: { value: 0.14 },
          uSheen: { value: 1 },
        },
      }),
    [],
  );

  const shadowTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(12,13,17,0.5)');
    grad.addColorStop(1, 'rgba(12,13,17,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useFrame(() => {
    if (!director.active.has('intro')) return;
    const p = director.p;
    const t = span(p, T.push);
    const e = easeInOut(t);
    const b = bell(t);
    const g = group.current!;

    // The page (device and text together) leans, rolls and swells a little as
    // the camera pushes in, and is square again when the screen fills the view.
    g.position.set(L.device[0], L.device[1], 0);
    g.rotation.set(-b * 0.13, b * 0.17, -b * 0.065);
    g.scale.setScalar(1 + b * 0.05);

    const cover = coverDistance(L.sw, L.sh, FOV, screens.viewAspect) + DEVICE_DEPTH / 2 + 0.001;
    // Interpolating distance in log space keeps the perceived zoom rate even.
    const z = Math.exp(lerp(Math.log(REST_Z), Math.log(cover), e));
    camera.position.set(lerp(0, L.device[0], e), lerp(0, L.device[1], e), z);
    camera.rotation.set(0, 0, 0);
    if (camera.fov !== FOV) {
      camera.fov = FOV;
      camera.updateProjectionMatrix();
    }

    const u = screenMat.uniforms;
    u.tMap.value = screens.device?.texture ?? null;
    u.uSize.value.set(L.sw, L.sh);
    u.uRadius.value = 0.14 * (1 - seg(t, 0.7, 0.97));
    u.uSheen.value = 1 - seg(t, 0.4, 0.9);
  }, -2);

  const ox = -L.device[0];
  const oy = -L.device[1];
  const paragraphs = content.intro.slice(0, L.paras.count).join('\n\n');

  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[-4, 6, 8]} intensity={2.2} />
      <directionalLight position={[6, -2, 5]} intensity={0.6} color="#dfe6ff" />

      <group ref={group}>
        <RoundedBox args={[L.sw + L.bezel * 2, L.sh + L.bezel * 2, DEVICE_DEPTH]} radius={Math.min(0.26, L.bezel * 1.3)} smoothness={5}>
          <meshStandardMaterial color="#15171c" roughness={0.38} metalness={0.55} />
        </RoundedBox>
        <mesh position={[0, 0, DEVICE_DEPTH / 2 + 0.001]} material={screenMat}>
          <planeGeometry args={[L.sw, L.sh]} />
        </mesh>
        <mesh position={[0.25, -0.45, -0.35]} scale={[L.sw * 1.45, L.sh * 1.25, 1]}>
          <planeGeometry />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.5} />
        </mesh>

        {/* Page text, positioned relative to the device so it all moves as one. */}
        <Text
          font={FONT_DISPLAY}
          fontSize={L.name.size}
          maxWidth={L.name.maxWidth}
          position={[L.name.x + ox, L.name.y + oy, 0]}
          anchorX="left"
          anchorY="top"
          letterSpacing={-0.045}
          lineHeight={0.92}
          color={INK}
        >
          {content.name}
        </Text>
        <Text
          font={FONT_DISPLAY}
          fontSize={L.role.size}
          maxWidth={L.name.maxWidth}
          position={[L.role.x + ox, L.role.y + oy, 0]}
          anchorX="left"
          anchorY="top"
          letterSpacing={0.08}
          color="#5b5f6b"
        >
          {content.role.toUpperCase()}
        </Text>
        <Text
          font={FONT_BODY}
          fontSize={L.paras.size}
          maxWidth={L.paras.maxWidth}
          lineHeight={1.5}
          position={[L.paras.x + ox, L.paras.y + oy, 0]}
          anchorX="left"
          anchorY="top"
          color="#23252c"
        >
          {paragraphs}
        </Text>

        {/* A thin orbit line sweeping behind the layout. */}
        <mesh position={[L.W * 0.2 + ox, 0.3 + oy, -1.2]} rotation={[0, 0, 0.5]} scale={[1, 0.62, 1]}>
          <torusGeometry args={[visibleHeight(REST_Z, FOV) * 0.42, 0.012, 8, 200]} />
          <meshBasicMaterial color="#3d5afe" transparent opacity={0.35} />
        </mesh>
      </group>
    </>
  );
}
