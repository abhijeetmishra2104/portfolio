import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onProgress } from '../lib/director';

/** A thin progress track on the right edge while the sequence plays. */
export function ScrollBar() {
  const thumb = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sections = document.getElementById('sections');
    if (!sections) return;
    const st = ScrollTrigger.create({
      trigger: sections,
      start: 'top bottom',
      onToggle: (self) => track.current?.classList.toggle('scrollbar--off', self.isActive),
    });
    return () => st.kill();
  }, []);
  useEffect(
    () =>
      onProgress((p) => {
        if (thumb.current) thumb.current.style.transform = `translateY(${(p * 100 * 4).toFixed(2)}%)`;
      }),
    [],
  );
  return (
    <div className="scrollbar" ref={track} aria-hidden="true">
      <span ref={thumb} />
    </div>
  );
}
