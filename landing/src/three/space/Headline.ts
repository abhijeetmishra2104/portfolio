import * as THREE from 'three';
import { Text } from 'troika-three-text';
import { clamp, easeOut, hash, smooth } from '../../lib/math';
import { FONT_DISPLAY, FONT_ITALIC } from '../../lib/fonts';

interface Letter {
  mesh: Text;
  line: number;
  /** Centre x of the letter in the un-spread layout, in em. */
  cx: number;
  width: number;
  seed: number;
}

/**
 * The beat-3 headline as real text in the scene: one SDF text mesh per
 * letter, so the gaps can open up and each letter can dim as the camera
 * passes it.
 */
export class Headline {
  group = new THREE.Group();
  private letters: Letter[] = [];
  private lineWidths: number[] = [];
  private synced = 0;
  private ready = false;
  size = 0.36;
  z = 1.4;

  constructor(private lines: readonly string[]) {
    lines.forEach((line, li) => {
      [...line].forEach((ch) => {
        const mesh = new Text();
        mesh.text = ch;
        // The last line is set in italic, as the name's last word is on the opening screen.
        mesh.font = lines.length > 1 && li === lines.length - 1 ? FONT_ITALIC : FONT_DISPLAY;
        mesh.fontSize = 1;
        mesh.anchorX = 'left';
        mesh.anchorY = 'middle';
        mesh.color = '#f6f6f2';
        mesh.fillOpacity = 0;
        (mesh.material as THREE.Material).depthWrite = false;
        mesh.renderOrder = 2;
        this.group.add(mesh);
        this.letters.push({ mesh, line: li, cx: 0, width: 0.6, seed: hash(this.letters.length * 4.7 + li) });
      });
    });
    for (const l of this.letters) l.mesh.sync(() => this.onSync());
  }

  private onSync() {
    this.synced++;
    if (this.synced < this.letters.length) return;
    // Lay letters out from their real advance widths.
    const tracking = 0.02;
    this.lineWidths = this.lines.map(() => 0);
    const cursor = this.lines.map(() => 0);
    for (const l of this.letters) {
      const info = l.mesh.textRenderInfo;
      l.width = info ? info.blockBounds[2] - info.blockBounds[0] : 0.6;
      l.cx = cursor[l.line] + l.width / 2;
      cursor[l.line] += l.width + tracking;
    }
    cursor.forEach((c, i) => (this.lineWidths[i] = c - tracking));
    this.ready = true;
  }

  /**
   * @param fadeIn 0..1 reveal
   * @param spread 0..1 how far the gaps have opened
   * @param camZ   camera z, for dimming letters as they pass
   */
  update(fadeIn: number, spread: number, camZ: number) {
    this.group.visible = this.ready && fadeIn > 0.001;
    if (!this.group.visible) return;
    const n = this.lines.length;
    const lineH = 1.08;
    const s = this.size;
    const sp = smooth(spread);
    for (const l of this.letters) {
      const w = this.lineWidths[l.line];
      const x0 = (l.cx - w / 2) * s;
      const y0 = ((n - 1) / 2 - l.line) * lineH * s;
      const z = this.z - l.line * 0.25 - sp * (0.3 + l.seed * 1.6);
      l.mesh.scale.setScalar(s);
      // Letters keep their own size; only the positions spread apart.
      l.mesh.position.set(x0 * (1 + sp * 1.5) - (l.width * s) / 2, y0 * (1 + sp * 1.15), z);
      const lineFade = clamp(fadeIn * n - l.line * 0.5);
      const ahead = camZ - z;
      const dim = clamp((ahead - 0.15) / 1.6);
      l.mesh.fillOpacity = easeOut(lineFade) * dim * (0.55 + 0.45 * dim);
    }
  }

  dispose() {
    for (const l of this.letters) l.mesh.dispose();
  }
}
