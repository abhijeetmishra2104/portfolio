declare module 'troika-three-text' {
  import type { Mesh, Material, Color } from 'three';
  export class Text extends Mesh {
    text: string;
    font: string | null;
    fontSize: number;
    color: string | number | Color;
    fillOpacity: number;
    anchorX: number | 'left' | 'center' | 'right' | string;
    anchorY: number | 'top' | 'top-baseline' | 'middle' | 'bottom-baseline' | 'bottom' | string;
    maxWidth: number;
    lineHeight: number | 'normal';
    letterSpacing: number;
    textAlign: 'left' | 'right' | 'center' | 'justify';
    whiteSpace: 'normal' | 'nowrap';
    overflowWrap: 'normal' | 'break-word';
    depthOffset: number;
    material: Material;
    textRenderInfo: { blockBounds: [number, number, number, number]; visibleBounds: [number, number, number, number] } | null;
    sync(cb?: () => void): void;
    dispose(): void;
  }
  export function preloadFont(opts: { font?: string; characters?: string | string[] }, cb: () => void): void;
}
