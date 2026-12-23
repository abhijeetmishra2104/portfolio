import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, Text, useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import { content } from '../../content';
import { director } from '../../lib/director';
import { FONT_BODY, FONT_DISPLAY, FONT_DISPLAY_BOLD } from '../../lib/fonts';
import { bell, clamp, damp, easeInOut, lerp, seg, smooth, span } from '../../lib/math';
import { coverDistance, deviceAspect, visibleHeight } from '../../lib/screens';
import { T } from '../../lib/timeline';
import { screens } from '../Director';
import { KIT_URL, kitSolid, makeFactory, setMaterial } from '../space/KitLayer';
import { useWorld, World } from '../World';

const FOV = 35;
/** The page is laid out on the z = 0 plane, 10 units tall at rest. */
const PAGE_H = 10;
const REST_Z = PAGE_H / 2 / Math.tan((FOV * Math.PI) / 360);
const INK = '#0c0d11';
const GREY = '#5b5f6b';
const RULE = '#cfd2da';
const VIOLET = '#6c4dff';
const AMBER = '#ffc93c';
const LIME = '#8fd11f';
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
  m: number;
  wide: boolean;
  sw: number;
  sh: number;
  bezel: number;
  device: [number, number];
  name: { x: number; y: number; size: number };
  role: { x: number; y: number; size: number };
  rule: number | null;
  paras: { x: number; y: number; size: number; maxWidth: number; count: number; room: number };
  stats: { x: number; y: number; width: number } | null;
  cue: { x: number; y: number } | null;
  marquee: { y: number; size: number };
  chip: number;
}

function layoutFor(vA: number): Layout {
  const W = PAGE_H * vA;
  const sA = deviceAspect(vA);
  const m = clamp(W * 0.035, 0.3, 0.55);
  const top = PAGE_H / 2;
  if (vA >= 1.05) {
    const marqueeH = 0.5;
    const nameSize = Math.min(1.7, W * 0.088);
    const nameY = top - m * 0.5;
    const roleY = nameY - nameSize * 0.98 - 0.1;
    const rule = roleY - 0.38;
    const bezel = 0.2;
    const availTop = rule - 0.42;
    const availBottom = -top + m * 0.6 + marqueeH + 0.25;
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
    const maxWidth = Math.min(W / 2 - m - px, 4.4);
    return {
      W,
      m,
      wide: true,
      sw,
      sh,
      bezel,
      device: [cx, cy],
      name: { x: -W / 2 + m - nameSize * 0.04, y: nameY, size: nameSize },
      role: { x: -W / 2 + m, y: roleY, size: clamp(W * 0.0105, 0.13, 0.19) },
      rule,
      // room: from below the kicker down to the figures' rule
      paras: { x: px, y: cy + sh / 2 + bezel, size: clamp(W * 0.0108, 0.15, 0.2), maxWidth, count: 1, room: sh + bezel - 0.45 - 1.58 - 0.4 },
      stats: { x: px, y: cy - sh / 2 + 1.5, width: maxWidth },
      cue: { x: px, y: cy - sh / 2 - bezel + 0.02 },
      marquee: { y: -top + m * 0.6 + marqueeH / 2, size: 0.15 },
      chip: 0.125,
    };
  }
  // Portrait: name on two lines, device, one paragraph, the ticker.
  const nameSize = W * 0.16;
  const nameY = top - m - 0.6;
  const roleY = nameY - nameSize * 1.85 - 0.12;
  const bezel = 0.13;
  // Leave room under the device for the paragraph and the ticker.
  const marqueeY = -top + m + 0.15;
  const screenTop = roleY - 0.55 - bezel;
  const lowest = marqueeY + W * 0.03 * 1.9 + 0.35 + 1.5 + bezel;
  let sw = W - 2 * m - 2 * bezel;
  let sh = sw / sA;
  if (sh > screenTop - lowest) {
    sh = screenTop - lowest;
    sw = sh * sA;
  }
  const cy = screenTop - sh / 2;
  return {
    W,
    m,
    wide: false,
    sw,
    sh,
    bezel,
    device: [0, cy],
    name: { x: -W / 2 + m, y: nameY, size: nameSize },
    role: { x: -W / 2 + m, y: roleY, size: W * 0.03 },
    rule: null,
    paras: { x: -W / 2 + m, y: cy - sh / 2 - bezel - 0.45, size: W * 0.034, maxWidth: W - 2 * m, count: 1, room: cy - sh / 2 - bezel - 0.45 - (marqueeY + W * 0.03 * 2.2) - 0.3 },
    stats: null,
    cue: null,
    marquee: { y: marqueeY, size: W * 0.03 },
    chip: W * 0.027,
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

/** A faint dot grid that fades out toward the edges of the page. */
const gridMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uSize: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec2 uSize; varying vec2 vUv;
      void main() {
        vec2 p = vUv * uSize / 0.42;
        vec2 f = fract(p) - 0.5;
        float aa = fwidth(p.x) * 1.2;
        float dot = 1.0 - smoothstep(0.06 - aa, 0.06 + aa, length(f));
        vec2 c = (vUv - 0.5) * 2.0;
        float fade = smoothstep(1.15, 0.2, length(c * vec2(0.9, 1.1)));
        gl_FragColor = vec4(vec3(0.62, 0.64, 0.72), dot * fade * 0.55);
      }`,
  });

function canvasTexture(draw: (g: CanvasRenderingContext2D, s: number) => void, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ShapeGeometry(s, 12);
}

const widthOf = (t: unknown) => {
  const b = (t as { textRenderInfo?: { blockBounds: number[] } }).textRenderInfo?.blockBounds;
  return b ? b[2] - b[0] : 0;
};

/** A floating pill: a dot and one line of text, sized to the text. */
function Chip({ text, dot, size }: { text: string; dot: string; size: number }) {
  const [w, setW] = useState(0);
  const h = size * 2.6;
  const pad = size * 1.2;
  const full = Math.max(w + pad * 2 + size * 1.1, 0.1);
  const geo = useMemo(() => roundedRect(full, h, h / 2), [full, h]);
  const edge = useMemo(() => roundedRect(full + 0.024, h + 0.024, h / 2 + 0.012), [full, h]);
  useEffect(
    () => () => {
      geo.dispose();
      edge.dispose();
    },
    [geo, edge],
  );
  const x0 = full / 2; // anchored at its left end
  return (
    <group visible={w > 0}>
      <mesh geometry={edge} position={[x0, 0, -0.002]}>
        <meshBasicMaterial color="#dfe1e8" />
      </mesh>
      <mesh geometry={geo} position={[x0, 0, 0]}>
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[pad + size * 0.3, 0, 0.003]}>
        <circleGeometry args={[size * 0.3, 20]} />
        <meshBasicMaterial color={dot} />
      </mesh>
      <Text
        font={FONT_DISPLAY}
        fontSize={size}
        position={[pad + size * 1.1, 0, 0.004]}
        anchorX="left"
        anchorY="middle"
        letterSpacing={0.01}
        color={INK}
        onSync={(t) => setW(widthOf(t))}
      >
        {text}
      </Text>
    </group>
  );
}

/** The tech stack, scrolling along the bottom of the page. */
function Marquee({ x0, y, size }: { x0: number; y: number; size: number }) {
  // Trailing spaces have no measured width, so the line ends on its separator
  // and each copy is set one gap further on.
  const line = useMemo(() => content.hero.stack.map((s) => s.toUpperCase()).join('   ·   ') + '   ·', []);
  const gap = size * 1.25;
  const [w, setW] = useState(0);
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!director.active.has('intro') || !g.current || !w) return;
    g.current.position.x = x0 - ((director.time * 0.45) % (w + gap));
  });
  return (
    <group ref={g} position={[x0, 0, 0]}>
      {[0, 1, 2].map((i) => (
        <Text
          key={i}
          font={FONT_DISPLAY}
          fontSize={size}
          position={[i * (w + gap), y, 0]}
          anchorX="left"
          anchorY="middle"
          letterSpacing={0.14}
          color={GREY}
          onSync={i === 0 ? (t) => setW(widthOf(t)) : undefined}
        >
          {line}
        </Text>
      ))}
    </group>
  );
}

const heightOf = (t: unknown) => {
  const b = (t as { textRenderInfo?: { blockBounds: number[] } }).textRenderInfo?.blockBounds;
  return b ? b[3] - b[1] : 0;
};

/**
 * Heading, quote and (on wide screens) the paragraph, stacked by their measured
 * heights and scaled down together if they would run into what is below.
 */
function AboutColumn({ x, y, width, size, room, paragraph }: { x: number; y: number; width: number; size: number; room: number; paragraph: string | null }) {
  const [h, setH] = useState({ head: 0, quote: 0, para: 0 });
  const set = (k: keyof typeof h) => (t: unknown) => {
    const v = heightOf(t);
    setH((o) => (Math.abs(o[k] - v) < 1e-4 ? o : { ...o, [k]: v }));
  };
  const gap = size * 1.3;
  const total = h.head + gap + h.quote + (paragraph ? gap + h.para : 0);
  const k = total > 0 ? Math.min(1, room / total) : 1;
  const ready = h.head > 0 && h.quote > 0 && (!paragraph || h.para > 0);
  return (
    <group position={[x, y, 0]} scale={k} visible={ready}>
      <Text font={FONT_DISPLAY} fontSize={size * 2.1} maxWidth={width} lineHeight={1.05} letterSpacing={-0.025} anchorX="left" anchorY="top" color={INK} onSync={set('head')}>
        {content.hero.heading}
      </Text>
      <Text
        font={FONT_BODY}
        fontSize={size * 1.08}
        maxWidth={width}
        lineHeight={1.45}
        position={[0, -h.head - gap, 0]}
        anchorX="left"
        anchorY="top"
        color={VIOLET}
        onSync={set('quote')}
      >
        {content.hero.quote}
      </Text>
      {paragraph && (
        <Text
          font={FONT_BODY}
          fontSize={size}
          maxWidth={width}
          lineHeight={1.5}
          position={[0, -h.head - gap - h.quote - gap, 0]}
          anchorX="left"
          anchorY="top"
          color="#23252c"
          onSync={set('para')}
        >
          {paragraph}
        </Text>
      )}
    </group>
  );
}

function useClock(timeZone: string) {
  const fmt = useMemo(() => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }), [timeZone]);
  const [now, setNow] = useState(() => fmt.format(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setNow(fmt.format(new Date())), 15000);
    return () => window.clearInterval(id);
  }, [fmt]);
  return now;
}

function IntroContent() {
  const { camera } = useWorld();
  const size = useThree((s) => s.size);
  const vA = size.width / size.height;
  const L = useMemo(() => layoutFor(vA), [vA]);
  const group = useRef<THREE.Group>(null);
  const popGroup = useRef<THREE.Group>(null);
  const chips = useRef<THREE.Group>(null);
  const sats = useRef<THREE.Mesh[]>([]);
  const cueDot = useRef<THREE.Mesh>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const [first, setFirst] = useState(0);
  const [second, setSecond] = useState(0);
  const clock = useClock(content.hero.timeZone);
  const { hero } = content;
  const [firstName, ...rest] = content.name.split(' ');
  const lastName = rest.join(' ');

  useEffect(() => {
    const on = (e: PointerEvent) => {
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, []);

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
  const grid = useMemo(gridMaterial, []);

  const shadowTex = useMemo(
    () =>
      canvasTexture((g, s) => {
        const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        grad.addColorStop(0, 'rgba(12,13,17,0.5)');
        grad.addColorStop(1, 'rgba(12,13,17,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, s, s);
      }, 128),
    [],
  );
  // Backlight: the space inside the device spills violet and amber onto the page.
  const glowTex = useMemo(
    () =>
      canvasTexture((g, s) => {
        const blob = (x: number, y: number, r: number, c: string) => {
          const grad = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s);
          grad.addColorStop(0, c);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = grad;
          g.fillRect(0, 0, s, s);
        };
        blob(0.3, 0.32, 0.42, 'rgba(108,77,255,0.55)');
        blob(0.72, 0.7, 0.4, 'rgba(255,201,60,0.5)');
        blob(0.55, 0.45, 0.3, 'rgba(255,106,193,0.28)');
      }),
    [],
  );
  useEffect(
    () => () => {
      shadowTex.dispose();
      glowTex.dispose();
      grid.dispose();
    },
    [shadowTex, glowTex, grid],
  );
  useEffect(() => {
    grid.uniforms.uSize.value.set(L.W * 1.25, PAGE_H * 1.25);
  }, [grid, L]);

  // Things from the space kit breaking out of the screen.
  const gltf = useGLTF(KIT_URL);
  const pops = useMemo(() => {
    const make = makeFactory(gltf.scene);
    const solid = kitSolid(gltf.scene);
    solid.emissiveIntensity = 0.06;
    const item = (name: string) => {
      const o = make(name, 1);
      setMaterial(o, solid);
      return o;
    };
    return { planet: item('Planet_7'), ship: item('Spaceship_BarbaraTheBee'), rock: item('Rock_2'), solid };
  }, [gltf]);
  useEffect(() => () => pops.solid.dispose(), [pops]);

  const k = L.wide ? 1 : 0.62;
  const popBase = useMemo(
    () => ({
      // Portrait: lower on the device's corner, clear of the role line just above it.
      planet: new THREE.Vector3(L.sw / 2 - 0.15 * k, L.sh / 2 - (L.wide ? 0.05 : 0.55), 0.9),
      ship: new THREE.Vector3(-L.sw / 2 + 1.35 * k, -L.sh / 2 + 0.4 * k, 1.2),
      rock: new THREE.Vector3(L.sw / 2 + 0.35 * k, -L.sh * 0.18, 0.6),
    }),
    [L, k],
  );
  const chipAt = useMemo(
    () => [
      { x: -L.sw / 2 + 0.15 * k, y: L.sh / 2 - 0.42 * k },
      { x: L.sw * 0.06, y: -L.sh / 2 - L.bezel + 0.02 },
    ],
    [L, k],
  );

  useFrame(() => {
    if (!director.active.has('intro')) return;
    const p = director.p;
    const time = director.time;
    const dt = director.dt;
    const t = span(p, T.push);
    const e = easeInOut(t);
    const b = bell(t);
    const g = group.current!;

    // Pointer parallax, at rest only.
    const ptr = pointer.current;
    ptr.x = damp(ptr.x, ptr.tx, 3, dt);
    ptr.y = damp(ptr.y, ptr.ty, 3, dt);
    const still = 1 - smooth(seg(t, 0, 0.35));

    // The page (device and text together) leans, rolls and swells a little as
    // the camera pushes in, and is square again when the screen fills the view.
    g.position.set(L.device[0], L.device[1], 0);
    g.rotation.set(-b * 0.13 + ptr.y * 0.03 * still, b * 0.17 + ptr.x * 0.045 * still, -b * 0.065);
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

    // The pop-outs drift and bob, then scatter outward as the camera pushes in.
    const scatter = smooth(seg(t, 0.05, 0.75));
    const gone = 1 - smooth(seg(t, 0.3, 0.65));
    const chipsGone = 1 - smooth(seg(t, 0.12, 0.45));
    const { planet, ship, rock } = pops;
    planet.position.copy(popBase.planet);
    planet.position.x += scatter * 5;
    planet.position.y += scatter * 3 + Math.sin(time * 0.7) * 0.06;
    planet.position.z += scatter * 2;
    planet.rotation.set(0.35, time * 0.25, -0.25);
    planet.scale.setScalar(Math.max(1e-3, 2.1 * k * gone));
    ship.position.copy(popBase.ship);
    ship.position.x += -scatter * 6 + Math.sin(time * 0.6) * 0.07;
    ship.position.y += -scatter * 2.5 + Math.sin(time * 1.3) * 0.09;
    ship.position.z += scatter * 2;
    ship.rotation.set(-0.25 + Math.sin(time * 1.3) * 0.05, -0.9, 0.35 + Math.sin(time * 0.9) * 0.08);
    ship.scale.setScalar(Math.max(1e-3, 1.25 * k * gone));
    rock.position.copy(popBase.rock);
    rock.position.x += scatter * 5;
    rock.position.y += -scatter * 1.5;
    rock.position.z += scatter;
    rock.rotation.set(time * 0.3, time * 0.4, 0);
    rock.scale.setScalar(Math.max(1e-3, 0.62 * k * gone));
    if (popGroup.current) popGroup.current.visible = gone > 0.001;

    // Chips float, and part like the pop-outs.
    if (chips.current) {
      chips.current.children.forEach((c, i) => {
        const at = chipAt[i];
        const dir = i === 0 ? -1 : 1;
        c.position.set(
          at.x + dir * scatter * 2.5,
          at.y + Math.sin(time * 0.8 + i * 1.7) * 0.04 + dir * scatter * 1.5,
          0.35 + Math.sin(time * 0.9 + i * 2) * 0.03,
        );
        c.scale.setScalar(Math.max(1e-3, chipsGone));
      });
    }

    // Satellites on the orbit lines, and the scroll cue's travelling dot.
    sats.current.forEach((m, i) => {
      if (!m) return;
      const a = time * (i ? -0.11 : 0.16) + i * 2.4;
      const R = m.userData.R as number;
      m.position.set(Math.cos(a) * R, Math.sin(a) * R, 0.001);
    });
    if (cueDot.current) cueDot.current.position.y = 0.42 - ((time * 0.55) % 1) * 0.42;
  }, -2);

  const ox = -L.device[0];
  const oy = -L.device[1];
  const paragraphs = content.intro.slice(0, L.paras.count).join('\n\n');
  const orbitR = visibleHeight(REST_Z, FOV) * 0.42;
  const nameSecondX = L.wide ? L.name.x + first + L.name.size * 0.26 : L.name.x;
  const nameSecondY = L.wide ? L.name.y : L.name.y - L.name.size * 0.92;
  const stats = L.stats;

  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[-4, 6, 8]} intensity={2.2} />
      <directionalLight position={[6, -2, 5]} intensity={0.6} color="#dfe6ff" />

      <group ref={group}>
        {/* Backdrop: dot grid, orbit lines with satellites, the device's coloured backlight. */}
        <mesh position={[ox, oy, -1.4]} material={grid}>
          <planeGeometry args={[L.W * 1.25, PAGE_H * 1.25]} />
        </mesh>
        {[
          { R: orbitR, x: L.W * 0.2, y: 0.3, rot: 0.5, sy: 0.62, color: VIOLET, sat: AMBER },
          { R: orbitR * 0.72, x: L.W * 0.27, y: -0.4, rot: -0.35, sy: 0.5, color: '#b3a6ff', sat: VIOLET },
        ].map((o, i) => (
          <group key={i} position={[o.x + ox, o.y + oy, -1.2]} rotation={[0, 0, o.rot]} scale={[1, o.sy, 1]}>
            <mesh>
              <torusGeometry args={[o.R, 0.011, 8, 220]} />
              <meshBasicMaterial color={o.color} transparent opacity={i ? 0.28 : 0.4} />
            </mesh>
            <mesh
              ref={(m) => {
                if (m) {
                  m.userData.R = o.R;
                  sats.current[i] = m;
                }
              }}
              scale={[1, 1 / o.sy, 1]}
            >
              <circleGeometry args={[0.06, 24]} />
              <meshBasicMaterial color={o.sat} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0, -0.3]} scale={[L.sw * 1.75, L.sh * 1.9, 1]}>
          <planeGeometry />
          <meshBasicMaterial map={glowTex} transparent depthWrite={false} />
        </mesh>

        {/* The device. */}
        <RoundedBox args={[L.sw + L.bezel * 2, L.sh + L.bezel * 2, DEVICE_DEPTH]} radius={Math.min(0.26, L.bezel * 1.3)} smoothness={5}>
          <meshStandardMaterial color="#15171c" roughness={0.38} metalness={0.55} />
        </RoundedBox>
        <mesh position={[0, 0, DEVICE_DEPTH / 2 + 0.001]} material={screenMat}>
          <planeGeometry args={[L.sw, L.sh]} />
        </mesh>
        <mesh position={[0.25, -0.45, -0.35]} scale={[L.sw * 1.45, L.sh * 1.25, 1]}>
          <planeGeometry />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.45} />
        </mesh>

        {/* Out of the screen. */}
        <group ref={popGroup}>
          <primitive object={pops.planet} />
          <primitive object={pops.ship} />
          <primitive object={pops.rock} />
        </group>

        {/* Status chips at the device's corners. */}
        <group ref={chips}>
          <group>
            <Chip text={L.wide ? hero.now : hero.nowShort} dot={LIME} size={L.chip} />
          </group>
          {L.wide && (
            <group>
              <Chip text={hero.latest} dot={VIOLET} size={L.chip} />
            </group>
          )}
        </group>

        {/* Name: first name solid, last name in outline, and an edition mark. */}
        <Text
          font={FONT_DISPLAY}
          fontSize={L.name.size}
          position={[L.name.x + ox, L.name.y + oy, 0]}
          anchorX="left"
          anchorY="top"
          letterSpacing={-0.045}
          lineHeight={0.92}
          color={INK}
          onSync={(t) => setFirst(widthOf(t))}
        >
          {firstName}
        </Text>
        <Text
          font={FONT_DISPLAY}
          fontSize={L.name.size}
          position={[nameSecondX + ox, nameSecondY + oy, 0]}
          anchorX="left"
          anchorY="top"
          letterSpacing={-0.045}
          lineHeight={0.92}
          color={INK}
          fillOpacity={0}
          strokeWidth="1.6%"
          strokeColor={INK}
          onSync={(t) => setSecond(widthOf(t))}
        >
          {lastName}
        </Text>
        {L.wide && first > 0 && second > 0 && (
          <Text
            font={FONT_DISPLAY}
            fontSize={L.role.size}
            position={[nameSecondX + second + 0.2 + ox, L.name.y - L.name.size * 0.16 + oy, 0]}
            anchorX="left"
            anchorY="top"
            letterSpacing={0.06}
            color={GREY}
          >
            {hero.edition.toUpperCase()}
          </Text>
        )}

        {/* Role on the left, place and local time on the right, a rule beneath. */}
        <Text
          font={FONT_DISPLAY}
          fontSize={L.role.size}
          maxWidth={L.W - 2 * L.m}
          position={[L.role.x + ox, L.role.y + oy, 0]}
          anchorX="left"
          anchorY="top"
          letterSpacing={0.08}
          color={GREY}
        >
          {content.role.toUpperCase()}
        </Text>
        {L.wide && (
          <Text
            font={FONT_DISPLAY}
            fontSize={L.role.size}
            position={[L.W / 2 - L.m + ox, L.role.y + oy, 0]}
            anchorX="right"
            anchorY="top"
            letterSpacing={0.08}
            color={GREY}
          >
            {`${hero.location.toUpperCase()}   —   ${clock} ${hero.timeZoneLabel}`}
          </Text>
        )}
        {L.rule !== null && (
          <mesh position={[ox, L.rule + oy, 0]}>
            <planeGeometry args={[L.W - 2 * L.m, 0.01]} />
            <meshBasicMaterial color={RULE} />
          </mesh>
        )}

        {/* The right-hand column: kicker, heading, quote, paragraph; then figures and the scroll cue. */}
        {L.wide && (
          <Text
            font={FONT_DISPLAY}
            fontSize={L.role.size * 0.9}
            position={[L.paras.x + ox, L.paras.y + oy, 0]}
            anchorX="left"
            anchorY="top"
            letterSpacing={0.1}
            color={VIOLET}
          >
            {hero.kicker.toUpperCase()}
          </Text>
        )}
        <AboutColumn
          x={L.paras.x + ox}
          y={L.paras.y - (L.wide ? 0.45 : 0) + oy}
          width={L.paras.maxWidth}
          size={L.paras.size}
          room={L.paras.room}
          paragraph={L.wide ? paragraphs : null}
        />

        {stats && (
          <group position={[stats.x + ox, stats.y + oy, 0]}>
            <mesh position={[stats.width / 2, 0.08, 0]}>
              <planeGeometry args={[stats.width, 0.01]} />
              <meshBasicMaterial color={RULE} />
            </mesh>
            {hero.stats.map((st, i) => (
              <group key={st.label} position={[(stats.width / hero.stats.length) * i, -0.12, 0]}>
                <Text font={FONT_DISPLAY_BOLD} fontSize={0.52} anchorX="left" anchorY="top" letterSpacing={-0.03} color={INK}>
                  {st.value}
                </Text>
                <Text
                  font={FONT_BODY}
                  fontSize={0.12}
                  maxWidth={stats.width / hero.stats.length - 0.2}
                  position={[0, -0.62, 0]}
                  anchorX="left"
                  anchorY="top"
                  lineHeight={1.35}
                  color={GREY}
                >
                  {st.label}
                </Text>
              </group>
            ))}
          </group>
        )}

        {L.cue && (
          <group position={[L.cue.x + ox, L.cue.y + oy, 0]}>
            <mesh position={[0.006, 0.21, 0]}>
              <planeGeometry args={[0.012, 0.42]} />
              <meshBasicMaterial color={RULE} />
            </mesh>
            {/* A dot runs down the line, over and over. */}
            <mesh ref={cueDot} position={[0.006, 0.42, 0.001]}>
              <circleGeometry args={[0.035, 16]} />
              <meshBasicMaterial color={INK} />
            </mesh>
            <Text
              font={FONT_DISPLAY}
              fontSize={L.role.size * 0.9}
              position={[0.22, 0.03, 0]}
              anchorX="left"
              anchorY="bottom"
              letterSpacing={0.12}
              color={INK}
            >
              {hero.scrollCue.toUpperCase()}
            </Text>
          </group>
        )}

        {/* The stack ticker along the bottom, under a rule. */}
        <mesh position={[ox, L.marquee.y + L.marquee.size * 2.2 + oy, 0.002]}>
          <planeGeometry args={[L.W - 2 * L.m, 0.01]} />
          <meshBasicMaterial color={RULE} depthTest={false} />
        </mesh>
        <group position={[0, oy, 0]}>
          <Marquee x0={-L.W / 2 + ox - 0.5} y={L.marquee.y} size={L.marquee.size} />
        </group>
      </group>
    </>
  );
}
