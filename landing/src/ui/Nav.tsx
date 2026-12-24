import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { content } from '../content';
import { director, onProgress } from '../lib/director';
import { stopAt } from '../lib/career';
import { jumpToCareer, jumpToElement, scrollToElement } from '../lib/scroll';
import { T } from '../lib/timeline';
import { viewHref } from '../lib/view';
import { Turntable } from './Turntable';
import { openPalette, PALETTE_KEYS } from '../lib/keys';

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
      // The page is dark from its first frame. The logo and name come in once
      // the big name has left the opening screen's sky.
      const t = 'dark';
      const m = p >= T.heroText[1] || inSections ? 'on' : 'off';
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

  // Once the page's text sections are under the nav, the record player makes
  // room (see .player in styles.css): on a laptop it shrinks, to clear the
  // figures beside each heading; on a phone, silent, it steps aside.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      const rest = document.querySelector('.sections__rest');
      const on = rest && rest.getBoundingClientRect().top < 150 ? 'on' : 'off';
      if (el.dataset.reading !== on) el.dataset.reading = on;
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  const go = (id: string) => {
    setOpen(false);
    scrollToElement(id);
  };
  // In the story the career is a flight through space, a long way up the page
  // from most places: jump there. In the simple view it is a section like the rest.
  const toExperience = () => {
    setOpen(false);
    if (reduced) scrollToElement('#experience');
    else jumpToCareer(stopAt(0));
  };

  return (
    <header className="nav" ref={ref} data-theme="light" data-mark="off" data-skip="off" data-menu={open ? 'open' : 'closed'}>
      <a className="nav__mark" href="#top" aria-label={`${content.name}, back to top`} onClick={(e) => (e.preventDefault(), scrollToElement('#top'))}>
        <img className="nav__logo" src="/brand/logo-96.png" alt="" width={40} height={40} />
        <span className="nav__name">{content.name}</span>
      </a>
      {/* The pills, and the record player under them. */}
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
        <Turntable hidden={open} />
        {!reduced && (
          <button className="pill skip" onClick={() => jumpToElement('#work')}>
            Skip to work <span aria-hidden="true">↓</span>
          </button>
        )}
      </div>
      <nav id="site-menu" className={`menu ${open ? 'menu--open' : ''}`} aria-label="Site" hidden={!open}>
        <ul>
          {!reduced && <li><button onClick={toExperience}>{content.experience.title}</button></li>}
          <li><button onClick={() => go('#work')}>Selected work</button></li>
          {reduced && <li><button onClick={toExperience}>{content.experience.title}</button></li>}
          <li><button onClick={() => go('#skills')}>{content.skills.title}</button></li>
          <li><button onClick={() => go('#achievements')}>Achievements</button></li>
          <li><button onClick={() => go('#contact')}>Contact</button></li>
        </ul>
        <button
          type="button"
          className="menu__find"
          onClick={() => {
            setOpen(false);
            openPalette();
          }}
        >
          Jump to anything
          <span className="menu__keys" aria-hidden="true">
            {PALETTE_KEYS.map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
          </span>
        </button>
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
