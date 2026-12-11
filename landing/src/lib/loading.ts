// Load progress, published by the (lazily loaded) 3D chunk and read by the
// loader, so the loader itself does not pull three.js into the first bundle.
type Fn = (progress: number) => void;
let progress = 0;
const subs = new Set<Fn>();

export function setLoadProgress(p: number) {
  progress = p;
  for (const fn of subs) fn(p);
}

export function onLoadProgress(fn: Fn) {
  subs.add(fn);
  fn(progress);
  return () => {
    subs.delete(fn);
  };
}
