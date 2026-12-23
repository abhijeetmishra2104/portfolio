// Keys the page acts on itself: the arrows that step through the career stops
// and the project cards, and the shortcut that opens the command palette.

/**
 * True when a key press is the page's to act on: no modifier held, not typed
 * into a field, and no dialog or menu open over the page.
 */
export function plainKey(e: KeyboardEvent) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return false;
  const t = e.target;
  if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return false;
  return !document.querySelector('dialog[open], .menu--open');
}

/**
 * Steps along a row of places, from `min` to `max`, by key. Presses that come
 * faster than the scroll can follow add up, so two quick presses move two places.
 */
export function stepper(min: number, max: number) {
  let aim = 0;
  let at = -Infinity;
  return (from: number, by: number) => {
    const now = performance.now();
    const base = now - at < 900 ? aim : from;
    at = now;
    aim = Math.max(min, Math.min(max, base + by));
    return aim;
  };
}

// The command palette (src/ui/Palette.tsx) loads the first time it is asked
// for, so what opens it lives here.

export const PALETTE_OPEN = 'palette:open';
/** Opens the palette from anywhere (the menu has an entry for it). */
export const openPalette = () => window.dispatchEvent(new Event(PALETTE_OPEN));
/** ⌘K on a Mac, Ctrl K elsewhere. */
export const isPaletteKey = (e: KeyboardEvent) => (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k';
/** The shortcut as this machine writes it. */
export const PALETTE_KEYS = /Mac|iPhone|iPad/.test(navigator.platform) ? ['⌘', 'K'] : ['Ctrl', 'K'];
