// Which version of the page to show. The full one is the 3D scroll story; the
// simple one is the same content as a plain page, and is also what visitors
// who ask their system for reduced motion get. `?view=simple` or `?view=full`
// in the address picks one explicitly and wins over the system setting.

export type View = 'simple' | 'full';

const params = new URLSearchParams(location.search);
const asked = params.get('view');

/** The view the address asks for, if any. `?motion=reduce` is the older spelling of simple. */
export const FORCED_VIEW: View | null =
  asked === 'simple' || params.get('motion') === 'reduce' ? 'simple' : asked === 'full' ? 'full' : null;

/** Address of this page in the given view. */
export function viewHref(view: View) {
  const p = new URLSearchParams(location.search);
  p.delete('motion');
  p.set('view', view);
  return `${location.pathname}?${p}`;
}
