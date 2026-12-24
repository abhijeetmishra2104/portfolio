import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { director } from '../../lib/director';
import { clamp, easeOut, lerp, seg, smooth, span } from '../../lib/math';
import { fitFov } from '../../lib/screens';
import { T } from '../../lib/timeline';
import { driveAvatar, makeLook, useAvatarInstance } from '../avatar';
import { AvatarLights } from '../AvatarLights';
import { roundRect, UI_FONT } from '../room/canvas';
import { DESKTOP_WINDOWS, WINDOW_PX } from '../room/windows';
import { KIT_URL, kitSolid, makeFactory, setMaterial } from '../space/KitLayer';
import { useNebula } from '../space/Nebula';
import { useStars } from '../space/Stars';
import { useWorld, World } from '../World';

// Beat 5: a computer whose wallpaper is deep space. The robot that dove into
// space earlier flies back out of it, toward the glass, and (on the stage)
// smashes through the screen to land.

const FOV = 42;
const FAR_Z = -70; // where the robot first appears, a speck in the nebula
const NEAR_Z = 3.2; // right behind the glass when the screen breaks

export function RoomWorld() {
  return (
    <World id="room" background="#05040f" fov={FOV}>
      <WallpaperContent />
    </World>
  );
}

// ---------------------------------------------------------------------------
// The desktop: a menu bar, a dock and the open windows, drawn in screen space
// over the wallpaper. Sizes are in units of screen height (2 = full height), so
// they keep their proportions full screen and on the monitor alike.

const hudVert = /* glsl */ `
uniform vec2 uAnchor;  // -1, 0 or 1 on each axis
uniform vec2 uMargin;  // x: gap from the anchored edge; y: distance of the centre from it (uEdge: of the near edge)
uniform vec2 uSize;    // size, in screen-height units
uniform vec2 uMaxW;    // the widest it may be, as a share of the screen width: on a wide screen, on a tall one
uniform float uFull;   // 1: stretch across the full width
uniform float uEdge;   // 1: a window. Both margins are gaps from the anchored corner, and the side gap shrinks with it
uniform float uScale;  // grows from its own centre
varying vec2 vUv;
void main() {
  vUv = uv;
  float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  // Narrow screens shrink an element rather than let it run off the edge.
  float maxW = mix(uMaxW.y, uMaxW.x, smoothstep(0.55, 0.85, aspect));
  float k = min(1.0, maxW * 2.0 * aspect / uSize.x);
  float w = uSize.x * k / aspect;
  float h = uSize.y * mix(k, 1.0, uFull);
  float gap = uMargin.x * mix(1.0, k, uEdge) / aspect;
  float cx = uAnchor.x - uAnchor.x * (gap + w * 0.5);
  float cy = uAnchor.y * (1.0 - uMargin.y - uEdge * h * 0.5);
  float x = mix(cx + position.x * w * uScale, position.x * 2.0, uFull);
  float y = cy + position.y * h * uScale;
  gl_Position = vec4(x, y, 0.0, 1.0);
}`;
const hudFrag = /* glsl */ `
uniform sampler2D tMap;
uniform float uUseMap;
uniform vec4 uColor;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  vec4 c = mix(uColor, texture2D(tMap, vUv), uUseMap);
  gl_FragColor = vec4(c.rgb, c.a * uOpacity);
}`;

function hudMaterial(opts: {
  anchor: [number, number];
  margin: [number, number];
  size: [number, number];
  maxW?: number;
  /** The share of the width it may take on a tall screen; maxW when not given. */
  maxWTall?: number;
  full?: boolean;
  /** A window: see uEdge. */
  edge?: boolean;
  map?: THREE.Texture;
  color?: [number, number, number, number];
}) {
  return new THREE.ShaderMaterial({
    vertexShader: hudVert,
    fragmentShader: hudFrag,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uAnchor: { value: new THREE.Vector2(...opts.anchor) },
      uMargin: { value: new THREE.Vector2(...opts.margin) },
      uSize: { value: new THREE.Vector2(...opts.size) },
      uMaxW: { value: new THREE.Vector2(opts.maxW ?? 1, opts.maxWTall ?? opts.maxW ?? 1) },
      uFull: { value: opts.full ? 1 : 0 },
      uEdge: { value: opts.edge ? 1 : 0 },
      uScale: { value: 1 },
      tMap: { value: opts.map ?? null },
      uUseMap: { value: opts.map ? 1 : 0 },
      uColor: { value: new THREE.Vector4(...(opts.color ?? [0, 0, 0, 0])) },
      uOpacity: { value: 1 },
    },
  });
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const menuLeftTex = () =>
  canvasTex(1024, 64, (g) => {
    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    g.beginPath();
    g.arc(22, 32, 11, 0, Math.PI * 2);
    g.fill();
    g.font = `700 30px ${UI_FONT}`;
    g.fillText('abhijeet.os', 50, 33);
    g.font = `400 28px ${UI_FONT}`;
    g.globalAlpha = 0.85;
    let x = 240;
    for (const item of ['Files', 'Edit', 'View', 'Go', 'Window']) {
      g.fillText(item, x, 33);
      x += g.measureText(item).width + 34;
    }
  });

const menuRightTex = (time: string) =>
  canvasTex(512, 64, (g) => {
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#ffffff';
    g.textBaseline = 'middle';
    g.textAlign = 'right';
    g.font = `500 28px ${UI_FONT}`;
    g.fillText(time, 500, 33);
    // Battery and signal glyphs.
    g.globalAlpha = 0.85;
    g.lineWidth = 2.5;
    const bx = 500 - g.measureText(time).width - 80;
    roundRect(g, bx, 22, 44, 22, 5);
    g.stroke();
    g.fillRect(bx + 4, 26, 30, 14);
    g.fillRect(bx + 46, 28, 4, 10);
    for (let i = 0; i < 4; i++) g.fillRect(bx - 52 + i * 9, 42 - i * 6, 6, 6 + i * 6);
  });

const DOCK_APPS: { bg: [string, string]; draw: (g: CanvasRenderingContext2D, s: number) => void }[] = [
  {
    bg: ['#1d1f2b', '#0b0c12'],
    draw: (g, s) => {
      g.fillStyle = '#7dff9a';
      g.font = `700 ${s * 0.36}px ui-monospace, Menlo, monospace`;
      g.fillText('>_', s * 0.2, s * 0.62);
    },
  },
  {
    bg: ['#8a6bff', '#4b2fd1'],
    draw: (g, s) => {
      g.fillStyle = '#fff';
      g.font = `700 ${s * 0.34}px ${UI_FONT}`;
      g.fillText('</>', s * 0.14, s * 0.62);
    },
  },
  {
    bg: ['#5ce1ff', '#1b8fd6'],
    draw: (g, s) => {
      g.strokeStyle = '#fff';
      g.lineWidth = s * 0.05;
      g.beginPath();
      g.arc(s / 2, s / 2, s * 0.26, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.ellipse(s / 2, s / 2, s * 0.11, s * 0.26, 0, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 0.24, s / 2);
      g.lineTo(s * 0.76, s / 2);
      g.stroke();
    },
  },
  {
    bg: ['#ffd76a', '#ff9f1c'],
    draw: (g, s) => {
      g.fillStyle = '#fff';
      roundRect(g, s * 0.2, s * 0.3, s * 0.6, s * 0.44, s * 0.06);
      g.fill();
      g.fillStyle = 'rgba(255,159,28,0.9)';
      g.fillRect(s * 0.2, s * 0.4, s * 0.6, s * 0.05);
    },
  },
  {
    bg: ['#ff7ac6', '#d6337f'],
    draw: (g, s) => {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(s * 0.4, s * 0.66, s * 0.1, 0, Math.PI * 2);
      g.fill();
      g.fillRect(s * 0.47, s * 0.24, s * 0.05, s * 0.43);
      g.fillRect(s * 0.47, s * 0.24, s * 0.2, s * 0.06);
    },
  },
  {
    bg: ['#c8ff4d', '#7cc90f'],
    draw: (g, s) => {
      g.strokeStyle = '#1b2a05';
      g.lineWidth = s * 0.06;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(s * 0.28, s * 0.52);
      g.lineTo(s * 0.44, s * 0.68);
      g.lineTo(s * 0.72, s * 0.34);
      g.stroke();
    },
  },
];

const dockTex = () =>
  canvasTex(1024, 192, (g) => {
    // A frosted shelf with the apps on it.
    g.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(g, 4, 20, 1016, 168, 44);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = 2;
    g.stroke();
    const s = 132;
    const gap = (1016 - 40 - DOCK_APPS.length * s) / (DOCK_APPS.length - 1);
    DOCK_APPS.forEach((app, i) => {
      const x = 24 + i * (s + gap);
      g.save();
      g.translate(x, 38);
      const grad = g.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, app.bg[0]);
      grad.addColorStop(1, app.bg[1]);
      g.fillStyle = grad;
      roundRect(g, 0, 0, s, s, s * 0.24);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.18)';
      g.lineWidth = 2;
      g.stroke();
      app.draw(g, s);
      g.restore();
      if (i < 2) {
        g.fillStyle = 'rgba(255,255,255,0.8)';
        g.beginPath();
        g.arc(x + s / 2, 182, 4, 0, Math.PI * 2);
        g.fill();
      }
    });
  });

function clockText() {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })
    .format(new Date())
    .replace(',', '');
}

/** How many times a second each window is redrawn. */
const WINDOW_FPS = 8;
/** The least space between the two windows on a side, in screen-height units. */
const WINDOW_SPACE = 0.02;

function useDesktop() {
  return useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const BAR = 0.062;
    const group = new THREE.Group();
    const add = (m: THREE.ShaderMaterial, order: number) => {
      const mesh = new THREE.Mesh(quad, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      group.add(mesh);
      return mesh;
    };

    // The open windows, under the menu bar and the dock. On a wide screen they
    // keep to the sides; on a tall one they are smaller, in a row top and bottom.
    const windows = DESKTOP_WINDOWS.map((w, i) => {
      const canvas = document.createElement('canvas');
      canvas.width = WINDOW_PX.w;
      canvas.height = WINDOW_PX.h;
      const g = canvas.getContext('2d')!;
      w.draw(g, 0);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      const mat = hudMaterial({
        anchor: w.anchor,
        margin: w.gap,
        size: [w.width, (w.width * WINDOW_PX.h) / WINDOW_PX.w],
        maxW: 0.31,
        maxWTall: 0.47,
        edge: true,
        map,
      });
      return { spec: w, height: (w.width * WINDOW_PX.h) / WINDOW_PX.w, g, map, mat, mesh: add(mat, 10 + i) };
    });
    /**
     * Keep the windows clear of what sits over the desktop's top corners (the
     * site's own nav, while the desktop is full screen): `top` is how far down
     * each side has to start, in screen-height units. A side's windows shrink
     * together when they no longer fit between that and the dock.
     */
    const layout = (top: { left: number; right: number }) => {
      for (const side of [-1, 1]) {
        const col = windows.filter((w) => w.spec.anchor[0] === side);
        const gaps = col.map((w) => (w.spec.anchor[1] > 0 ? Math.max(w.spec.gap[1], side < 0 ? top.left : top.right) : w.spec.gap[1]));
        const room = 2 - WINDOW_SPACE - gaps.reduce((a, b) => a + b, 0);
        const s = Math.min(1, room / col.reduce((a, w) => a + w.height, 0));
        col.forEach((w, i) => {
          w.mat.uniforms.uSize.value.set(w.spec.width * s, w.height * s);
          w.mat.uniforms.uMargin.value.y = gaps[i];
        });
      }
    };
    let turn = 0;
    let drawn = -1;
    /** Redraw the windows, one a call in turn, so their clocks and meters move. */
    const animate = (time: number) => {
      if (time - drawn < 1 / (WINDOW_FPS * windows.length)) return;
      drawn = time;
      const w = windows[turn];
      turn = (turn + 1) % windows.length;
      w.spec.draw(w.g, time);
      w.map.needsUpdate = true;
    };
    /** Open the windows one after another: k runs 0..1. */
    const open = (k: number) => {
      windows.forEach((w, i) => {
        const o = smooth(clamp(k * (1 + 0.45 * (windows.length - 1)) - i * 0.45));
        w.mesh.visible = o > 0.001;
        w.mat.uniforms.uOpacity.value = o;
        w.mat.uniforms.uScale.value = lerp(0.9, 1, easeOut(o));
      });
    };

    const mats = {
      bar: hudMaterial({ anchor: [0, 1], margin: [0, BAR / 2], size: [1, BAR], full: true, color: [0.04, 0.03, 0.1, 0.42] }),
      left: hudMaterial({ anchor: [-1, 1], margin: [0.04, BAR / 2], size: [0.96, 0.06], maxW: 0.55, map: menuLeftTex() }),
      right: hudMaterial({ anchor: [1, 1], margin: [0.04, BAR / 2], size: [0.48, 0.06], maxW: 0.32, map: menuRightTex(clockText()) }),
      dock: hudMaterial({ anchor: [0, -1], margin: [0, 0.03 + 0.12], size: [1.28, 0.24], maxW: 0.9, map: dockTex() }),
    };
    Object.values(mats).forEach((m, i) => add(m, 20 + i));
    const tick = () => {
      (mats.right.uniforms.tMap.value as THREE.Texture).dispose();
      mats.right.uniforms.tMap.value = menuRightTex(clockText());
    };
    const setOpacity = (o: number) => {
      group.visible = o > 0.001;
      Object.values(mats).forEach((m) => (m.uniforms.uOpacity.value = o));
    };
    const dispose = () => {
      quad.dispose();
      [...Object.values(mats), ...windows.map((w) => w.mat)].forEach((m) => {
        (m.uniforms.tMap.value as THREE.Texture | null)?.dispose();
        m.dispose();
      });
    };
    return { group, tick, setOpacity, open, animate, layout, dispose };
  }, []);
}

// ---------------------------------------------------------------------------

/** A soft glow that trails the robot as it rushes toward the glass. */
const glowTex = () =>
  canvasTex(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(200,170,255,0.9)');
    grad.addColorStop(0.35, 'rgba(140,100,255,0.35)');
    grad.addColorStop(1, 'rgba(140,100,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });

function WallpaperContent() {
  const { camera } = useWorld();
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const look = useMemo(() => makeLook('#c9b8ff', 1.2, 2.4), []);
  const avatar = useAvatarInstance(look);
  const anchor = useMemo(() => new THREE.Group(), []);
  const nebula = useNebula(4);
  const stars = useStars(2400);
  const desktop = useDesktop();

  const trail = useMemo(
    () => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })),
    [],
  );

  const gltf = useGLTF(KIT_URL);
  const kit = useMemo(() => {
    const make = makeFactory(gltf.scene);
    const solid = kitSolid(gltf.scene);
    const item = (name: string, s: number, pos: [number, number, number]) => {
      const o = make(name, s);
      setMaterial(o, solid);
      o.position.set(...pos);
      return o;
    };
    return {
      solid,
      items: [
        item('Planet_7', 13, [-19, 9, -48]),
        item('Planet_3', 6, [17, -3.5, -40]),
        item('Rock_2', 1.4, [7, 5.5, -22]),
        item('Rock_3', 0.9, [-8, -1.5, -16]),
      ],
    };
  }, [gltf]);

  useEffect(() => {
    desktop.tick();
    const id = window.setInterval(desktop.tick, 20000);
    return () => {
      window.clearInterval(id);
      desktop.dispose();
      kit.solid.dispose();
      trail.material.map?.dispose();
      trail.material.dispose();
    };
  }, [desktop, kit, trail]);

  // The site's nav lies over the top corners of the desktop while it fills the
  // view: start the windows below it. Measured in px, used in screen heights.
  useEffect(() => {
    const below = (selector: string) => {
      const bottom = document.querySelector(selector)?.getBoundingClientRect().bottom ?? 0;
      return bottom > 0 ? (bottom / size.height) * 2 + 0.03 : 0;
    };
    desktop.layout({ left: below('.nav__mark'), right: below('.player') });
  }, [desktop, size]);

  useFrame(() => {
    if (!director.active.has('room')) return;
    const p = director.p;
    const dt = director.dt;
    const time = director.time;

    // Camera: drifts forward while the screen comes into focus, then holds;
    // after the swap the same view plays on the stage's monitor.
    const settle = smooth(seg(p, T.swapRoom, T.swapStage));
    camera.position.set(Math.sin(time * 0.3) * 0.04, lerp(1.9, 1.75, settle), lerp(7.6, 6.4, settle));
    camera.lookAt(0, 1.55, -10);
    const fov = fitFov(FOV, size.width / size.height, 0.72);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    nebula.time.value = time;
    nebula.opacity.value = 0.62; // deep space: darker than the dive
    nebula.mesh.position.copy(camera.position);
    stars.uniforms.uTime.value = time;
    stars.uniforms.uPx.value = dpr;
    kit.items.forEach((o, i) => o.rotation.set(0.3 + i * 0.4, time * (0.03 + i * 0.012), -0.2));

    // The robot comes back out of deep space: a speck at first, then rushing
    // at the glass. It leaves this scene at the burst, where the stage takes over.
    const approach = smooth(span(p, T.roomFloat));
    const r = avatar.root;
    r.visible = p < T.burst[0];
    r.position.set(Math.sin(approach * 3) * 0.35, lerp(0.35, 0.75, approach), lerp(FAR_Z, NEAR_Z, Math.pow(approach, 2.2)));
    r.rotation.set(lerp(0, 0.35, seg(p, 0.78, T.burst[0])), Math.sin(time * 0.4) * 0.15, Math.sin(time * 0.7) * 0.06 * (1 - approach));
    anchor.position.set(r.position.x, r.position.y + 0.95, r.position.z);
    driveAvatar(avatar, { Float: 1 - seg(p, 0.785, 0.8), Fall: seg(p, 0.785, 0.8) }, dt);

    // A glow behind it, strongest while it is far off and fast.
    trail.visible = r.visible;
    trail.position.set(r.position.x, r.position.y + 0.9, r.position.z - 0.8);
    const sz = 3.2 + (1 - approach) * 2;
    trail.scale.set(sz, sz, 1);
    trail.material.opacity = 0.55 * (1 - seg(p, 0.77, 0.8));

    // The desktop fades up with the room, then its windows open one by one as
    // the screen comes into focus. While the scenes warm up it shows faintly,
    // so its textures are on the GPU before the first real frame.
    const warm = director.warming > 0;
    desktop.setOpacity(warm ? 0.01 : smooth(seg(p, T.swapRoom, T.swapRoom + 0.012)));
    desktop.open(warm ? 1 : seg(p, T.swapRoom + 0.006, T.blurOut[1] - 0.008));
    if (p >= T.swapRoom && p < T.monitorExit[1]) desktop.animate(time);
  }, -2);

  return (
    <>
      <primitive object={nebula.mesh} />
      <primitive object={stars.points} />
      <hemisphereLight args={['#8c78ff', '#1a1040', 0.9]} />
      <directionalLight position={[-6, 8, 4]} intensity={1.6} color="#ffe6c4" />
      <pointLight position={[0, 1.2, 2]} intensity={10} distance={9} color="#c9a8ff" />
      {kit.items.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
      <primitive object={trail} />
      <primitive object={anchor} />
      <AvatarLights target={anchor} rimA="#9b7bff" rimB="#ff9ad5" rimIntensity={4.5} keyIntensity={2.2} fill={0.45} ground="#2a1d70" />
      <primitive object={avatar.root} />
      <primitive object={desktop.group} />
    </>
  );
}
