import { preloadFont } from 'troika-three-text';

export const FONT_DISPLAY = '/fonts/display-500.woff';
export const FONT_DISPLAY_BOLD = '/fonts/display-700.woff';
export const FONT_BODY = '/fonts/body-400.woff';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?\'"’—–-()&/@#%+';

let pending: Promise<void> | null = null;

/** Resolve once the 3D-text fonts are parsed and their glyph atlases built. */
export function preloadFonts() {
  pending ??= Promise.all(
    [FONT_DISPLAY, FONT_DISPLAY_BOLD, FONT_BODY].map(
      (font) => new Promise<void>((resolve) => preloadFont({ font, characters: CHARS }, resolve)),
    ),
  ).then(() => undefined);
  return pending;
}
