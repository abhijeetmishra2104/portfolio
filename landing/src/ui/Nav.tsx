import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { content } from '../content';
import { director, onProgress } from '../lib/director';
import { jumpToElement, scrollToElement } from '../lib/scroll';
import { T } from '../lib/timeline';
import { viewHref } from '../lib/view';
import { MusicStudio } from './MusicStudio';

export function Nav({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      el.dataset.theme = 'dark';
      el.dataset.mark = 'on';
      el.dataset.skip = 'off';
      return;
    }
    let theme = '';
    let mark = '';
    let skip = '';
    // Past the 3D sequence the canvas may stop updating progress (say after a
    // jump to the bottom), so the page sections switch the logo on themselves.
    let inSections = false;
    let last = director.p;
    const apply = (p: number) => {
      last = p;
      const t = p >= T.navInvert || inSections ? 'dark' : 'light';
      const m = p >= T.swapIntro || inSections ? 'on' : 'off';
      if (t !== theme) el.dataset.theme = theme = t;
      if (m !== mark) el.dataset.mark = mark = m;
      // "Skip to work" is offered while the story plays, until its finale
      // starts: that runs straight to the closing screen, which has its own way on.
      const k = p < T.white[0] && !inSections ? 'on' : 'off';
      if (k !== skip) el.dataset.skip = skip = k;
    };
    apply(director.p);
    // Measured on every scroll rather than with a ScrollTrigger, whose cached
    // positions go stale when the 3D sequence above finishes laying out.
    const check = () => {
      const sections = document.getElementById('sections');
      const now = !!sections && sections.getBoundingClientRect().top < window.innerHeight;
      if (now !== inSections) {
        inSections = now;
        apply(last);
      }
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    const off = onProgress(apply);
    return () => {
      off();
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [reduced]);

  // Over the page sections the nav gets a soft backdrop so headings never clash with it.
  useEffect(() => {
    const el = ref.current;
    const sections = document.getElementById('sections');
    if (!el || !sections) return;
    const st = ScrollTrigger.create({
      trigger: sections,
      start: 'top 80px',
      onToggle: (self) => (el.dataset.solid = self.isActive || reduced ? 'on' : 'off'),
    });
    el.dataset.solid = reduced ? 'on' : 'off';
    return () => st.kill();
  }, [reduced]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    // A click or tap anywhere outside the menu (and its own button, which toggles) closes it.
    const away = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('#site-menu, [aria-controls="site-menu"]')) return;
      setOpen(false);
    };
    window.addEventListener('keydown', close);
    window.addEventListener('pointerdown', away);
    return () => {
      window.removeEventListener('keydown', close);
      window.removeEventListener('pointerdown', away);
    };
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    scrollToElement(id);
  };

  return (
    <header className="nav" ref={ref} data-theme="light" data-mark="off" data-skip="off" data-menu={open ? 'open' : 'closed'}>
      <a className="nav__mark" href="#top" aria-label={`${content.name}, back to top`} onClick={(e) => (e.preventDefault(), scrollToElement('#top'))}>
        <img className="nav__logo" src="/brand/logo-96.png" alt="" width={40} height={40} />
        <span className="nav__name">{content.name}</span>
      </a>
      {/* The pills, and the music studio under them at the same width. */}
      <div className="nav__right">
        <div className="nav__pills">
          <a className="pill pill--solid" href={`mailto:${content.contact.email}`}>
            {content.nav.talk}
            <span aria-hidden="true" className="pill__dot" />
          </a>
          <button
            className="pill"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {content.nav.menu}
            <span aria-hidden="true" className="pill__dots">
              <i />
              <i />
            </span>
          </button>
        </div>
        <MusicStudio hidden={open} />
        {!reduced && (
          <button className="pill skip" onClick={() => jumpToElement('#work')}>
            Skip to work <span aria-hidden="true">↓</span>
          </button>
        )}
      </div>
      <nav id="site-menu" className={`menu ${open ? 'menu--open' : ''}`} aria-label="Site" hidden={!open}>
        <ul>
          <li><button onClick={() => go('#work')}>Selected work</button></li>
          <li><button onClick={() => go('#achievements')}>Achievements</button></li>
          <li><button onClick={() => go('#contact')}>Contact</button></li>
        </ul>
        {/* A plain link (a reload): the two views set the page up differently from the start. */}
        {reduced ? (
          <a className="menu__view" href={viewHref('full')}>
            Full 3D experience <span>scroll-driven, with motion</span>
          </a>
        ) : (
          <a className="menu__view" href={viewHref('simple')}>
            Simple view <span>no 3D, straight to the content</span>
          </a>
        )}
        <ul className="menu__links">
          {content.contact.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
