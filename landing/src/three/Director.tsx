import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { director, worldsAt, type WorldId } from '../lib/director';
import { damp } from '../lib/math';
import { deviceAspect, monitorAspect, screenFov } from '../lib/screens';
import { storyAt, T } from '../lib/timeline';
import type { Quality } from '../lib/tier';
import { worlds } from './World';

/** Render targets and screen shapes, shared with the worlds that show them. */
export const screens = {
  main: null as THREE.WebGLRenderTarget | null,
  device: null as THREE.WebGLRenderTarget | null,
  monitor: null as THREE.WebGLRenderTarget | null,
  viewAspect: 1,
  deviceAspect: 1,
  monitorAspect: 1,
  /** Set by the composite: whether this frame samples the main target's mip chain. */
  needMips: false,
  /** Bumped whenever sizes change, so worlds can rebuild layout. */
  version: 0,
};

const ALL: WorldId[] = ['intro', 'space', 'room', 'stage', 'spine'];

function screenTargetSize(sA: number, W: number, H: number, scale: number) {
  const vA = W / H;
  // Match the pixel density the screen will have when it covers the viewport.
  const w = sA >= vA ? W : H * sA;
  const h = sA >= vA ? W / sA : H;
  return [Math.max(2, Math.round(w * scale)), Math.max(2, Math.round(h * scale))] as const;
}

export function Director({ quality, onReady }: { quality: Quality; onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

  const targets = useMemo(() => {
    const hdr = quality.bloom;
    const base = {
      type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
      samples: quality.msaa,
      depthBuffer: true,
    } satisfies THREE.RenderTargetOptions;
    const main = new THREE.WebGLRenderTarget(2, 2, {
      ...base,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
    });
    const device = new THREE.WebGLRenderTarget(2, 2, base);
    const monitor = new THREE.WebGLRenderTarget(2, 2, base);
    const scratch = new THREE.WebGLRenderTarget(64, 64, { ...base, samples: 0 });
    if (!hdr) for (const t of [main, device, monitor]) t.texture.colorSpace = THREE.SRGBColorSpace;
    return { main, device, monitor, scratch };
  }, [quality]);

  const rtCamera = useMemo(() => new THREE.PerspectiveCamera(), []);

  useEffect(() => {
    screens.main = targets.main;
    screens.device = targets.device;
    screens.monitor = targets.monitor;
    return () => {
      for (const t of Object.values(targets)) t.dispose();
    };
  }, [targets]);

  useEffect(() => {
    const W = Math.max(2, Math.floor(size.width * dpr));
    const H = Math.max(2, Math.floor(size.height * dpr));
    const vA = size.width / size.height;
    screens.viewAspect = vA;
    screens.deviceAspect = deviceAspect(vA);
    screens.monitorAspect = monitorAspect(vA);
    screens.version++;
    targets.main.setSize(W, H);
    mipsDirty = true;
    targets.device.setSize(...screenTargetSize(screens.deviceAspect, W, H, 1));
    targets.monitor.setSize(...screenTargetSize(screens.monitorAspect, W, H, 0.85));
    for (const w of worlds.values()) {
      w.camera.aspect = vA;
      w.camera.updateProjectionMatrix();
    }
    director.snap = true;
  }, [size.width, size.height, dpr, targets]);

  // 1. Smooth the progress and decide which worlds are needed.
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    director.dt = dt;
    director.time += dt;
    const prev = director.p;
    if (director.snap) {
      director.s = director.target;
      director.snap = false;
    } else {
      director.s = damp(director.s, director.target, director.lambda, dt);
      if (Math.abs(director.s - director.target) < 1e-5) director.s = director.target;
    }
    const story = storyAt(director.s);
    director.p = story.p;
    director.career = story.career;
    director.velocity = dt > 0 ? (director.p - prev) / dt : 0;

    // The work section has its own progress. Its world takes over the instant its
    // curtain covers the view (raw value), while the camera follows the smoothed one.
    const w = director.work;
    if (!w.on) w.p = w.target;
    else w.p = damp(w.p, w.target, 4.2, dt);
    for (const fn of director.workListeners) fn(w.p);

    director.warming = warmFrames;
    const { main, active } = worldsAt(director.p, director.p < T.monitorExit[1], w.on);
    director.main = main;
    director.active.clear();
    if (warmFrames > 0) for (const id of ALL) director.active.add(id);
    else for (const id of active) director.active.add(id);
    for (const fn of director.listeners) fn(director.p);
  }, -3);

  // 3. (Worlds update at priority -2.) Render inner screens, then the main world.
  useFrame(() => {
    const vA = screens.viewAspect;
    const renderWorld = (id: WorldId, target: THREE.WebGLRenderTarget, screenAspect?: number) => {
      const w = worlds.get(id);
      if (!w) {
        // A world still loading (the work section's, on a slow connection): its
        // place stays dark rather than holding the last world's final frame.
        if (target === targets.main) {
          gl.setRenderTarget(target);
          gl.clear();
        }
        return;
      }
      let cam = w.camera;
      if (cam.aspect !== vA) {
        cam.aspect = vA;
        cam.updateProjectionMatrix();
      }
      if (screenAspect !== undefined) {
        rtCamera.copy(cam, false);
        rtCamera.aspect = screenAspect;
        rtCamera.fov = screenFov(cam.fov, screenAspect, vA);
        rtCamera.updateProjectionMatrix();
        cam = rtCamera;
      }
      gl.setRenderTarget(target);
      gl.clear();
      gl.render(w.scene, cam);
    };

    if (warmFrames > 0) {
      // Compile every world's shaders and let text lay itself out before the
      // loading screen lifts, so the first scroll never hitches.
      for (const id of ALL) {
        renderWorld(id, targets.scratch);
        if (worlds.has(id)) warmed.add(id);
      }
      warmFrames--;
      if (warmFrames === 0) onReadyRef.fn?.();
    } else {
      // A world that arrives after the loading screen has lifted gets the same
      // treatment: its shaders are compiled (off the main thread where the
      // browser can), then it is drawn once, so reaching it does not hitch.
      for (const [id, w] of worlds) {
        if (warmed.has(id)) continue;
        warmed.add(id);
        gl.compileAsync(w.scene, w.camera).then(
          () => late.push(id),
          () => late.push(id),
        );
      }
      const id = late.pop();
      if (id) renderWorld(id, targets.scratch);
    }

    if (director.main === 'intro') renderWorld('space', targets.device, screens.deviceAspect);
    if (director.main === 'stage' && director.active.has('room')) renderWorld('room', targets.monitor, screens.monitorAspect);
    // Storage for the mip chain is allocated on the first render after a resize,
    // so that frame must ask for mips; later frames generate them only when used.
    targets.main.texture.generateMipmaps = screens.needMips || mipsDirty;
    mipsDirty = false;
    renderWorld(director.main, targets.main);
    gl.setRenderTarget(null);
  }, -1);

  onReadyRef.fn = onReady;
  return null;
}

let warmFrames = 6;
/** Worlds whose shaders have been compiled, and late ones compiled and waiting for their one draw. */
const warmed = new Set<WorldId>();
const late: WorldId[] = [];
let mipsDirty = true;
const onReadyRef: { fn?: () => void } = {};
