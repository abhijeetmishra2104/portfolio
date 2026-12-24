import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { SplitText } from 'gsap/SplitText';
import { ARC, onArc } from './arc';
import { startSky } from './sky';

gsap.registerPlugin(Flip, SplitText);

// The movement of the page sections: headings whose letters rise, cards and
// panels that arrive as they scroll in, the skills' worlds flying along their
// arc, the degree's flight line drawing itself, and the sky behind it all.
//
// None of it runs under reduced motion, and the page is complete without it:
// this script arrives late, so it only ever hides what is still below the
// window, and shows it again as it scrolls in.
//
// What has scrolled in is measured live (IntersectionObserver) rather than
// with ScrollTrigger's remembered positions, which go stale when the page
// above changes height, as it does when the work filter is used.

export interface SectionsMotion {
  /** Run a change to the "More work" grid, moving the cards from the old layout to the new. */
  regrid(change: () => void): void;
  destroy(): void;
}

const CLEAR = 'transform,opacity';
const all = <T extends Element = HTMLElement>(selector: string, from: ParentNode) => Array.from(from.querySelectorAll<T>(selector));

export function initSectionsMotion(root: HTMLElement): SectionsMotion {
  let regrid = (change: () => void) => change();
  const media = gsap.matchMedia();

  media.add('(prefers-reduced-motion: no-preference)', (context) => {
    const undo: (() => void)[] = [];
    const below = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.9;
    /** Tweens made later (as things scroll in) still belong to this context, so that they are undone with it. */
    const later = (make: () => void) => context.add(make);

    // ---------- arriving: what to do with elements as they scroll into view ----------
    /** Every element still waiting, with the way to bring it in at once or to stop waiting for it. */
    const waiting = new Map<HTMLElement, { play: () => void; drop: () => void }>();
    const arrive = (els: HTMLElement[], play: (hit: HTMLElement[]) => void) => {
      const io = new IntersectionObserver(
        (entries) => {
          const hit = entries.filter((e) => e.isIntersecting && waiting.has(e.target as HTMLElement)).map((e) => e.target as HTMLElement);
          if (!hit.length) return;
          for (const el of hit) waiting.get(el)?.drop();
          later(() => play(hit));
        },
        { rootMargin: '0px 0px -8% 0px' },
      );
      for (const el of els) {
        const drop = () => {
          waiting.delete(el);
          io.unobserve(el);
        };
        waiting.set(el, {
          drop,
          play: () => {
            drop();
            later(() => play([el]));
          },
        });
        io.observe(el);
      }
      undo.push(() => io.disconnect());
    };
    // Keyboard focus can land in something that has not scrolled in yet: show it.
    const onFocus = (e: FocusEvent) => {
      for (let n = e.target as HTMLElement | null; n && n !== root; n = n.parentElement) waiting.get(n)?.play();
    };
    root.addEventListener('focusin', onFocus);
    undo.push(() => root.removeEventListener('focusin', onFocus));

    /** The plain arrival: fade in and rise. */
    const rise = (els: HTMLElement[], y = 40, stagger = 0.08) => {
      const todo = els.filter(below);
      if (!todo.length) return;
      gsap.set(todo, { opacity: 0, y });
      arrive(todo, (hit) => gsap.to(hit, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger, clearProps: CLEAR }));
    };

    /** Count a figure up from zero to what it says. */
    const counted: [Text, string][] = [];
    const count = (el: Element | null, delay = 0, duration = 1.3) => {
      const node = el?.firstChild;
      if (!(node instanceof Text)) return;
      const text = node.nodeValue ?? '';
      const m = text.match(/^(\d[\d,]*(?:\.(\d+))?)(.*)$/s);
      if (!m) return;
      const places = m[2]?.length ?? 0;
      const grouped = m[1].includes(',');
      const at = { v: 0 };
      const show = () => (node.nodeValue = (grouped ? at.v.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places }) : at.v.toFixed(places)) + m[3]);
      counted.push([node, text]);
      show();
      gsap.to(at, { v: Number(m[1].replace(/,/g, '')), duration, delay, ease: 'power2.out', onUpdate: show, onComplete: () => (node.nodeValue = text) });
    };
    undo.push(() => counted.forEach(([node, text]) => (node.nodeValue = text)));

    // ---------- the sky ----------
    for (const run of all('.space', root)) undo.push(startSky(run));

    // ---------- headings: the letters rise one by one, then the number and the readouts ----------
    for (const head of all('.sec__head, .block__head', root)) {
      const h2 = head.querySelector('h2');
      if (!h2 || !below(head)) continue;
      const n = head.querySelector<HTMLElement>('.sec__n, .eyebrow');
      const reads = all('.read', head);
      const split = SplitText.create(h2, { type: 'chars', charsClass: 'char' });
      h2.classList.add('is-split');
      undo.push(() => {
        split.revert();
        h2.classList.remove('is-split');
      });
      gsap.set(split.chars, { yPercent: 122 });
      if (n) gsap.set(n, { opacity: 0, x: -14 });
      gsap.set(reads, { opacity: 0, y: 20 });
      arrive([head], () => {
        gsap.to(split.chars, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.04 });
        if (n) gsap.to(n, { opacity: 1, x: 0, duration: 0.6, delay: 0.15, ease: 'power2.out', clearProps: CLEAR });
        gsap.to(reads, { opacity: 1, y: 0, duration: 0.8, delay: 0.3, stagger: 0.12, ease: 'power3.out', clearProps: CLEAR });
        reads.forEach((read, i) => count(read.querySelector('b'), 0.3 + i * 0.12));
      });
    }

    // ---------- More work: the cards arrive in rows, and move when the filter changes ----------
    const grid = root.querySelector<HTMLElement>('.worlds');
    if (grid) {
      const cards = all('.world', grid);
      const planetsOf = (els: HTMLElement[]) => els.map((el) => el.querySelector<HTMLElement>('.planet')).filter((el) => el !== null);
      rise(all('.filters', root), 16);
      const todo = cards.filter(below);
      gsap.set(todo, { opacity: 0, y: 64, scale: 0.94, transformOrigin: '50% 100%' });
      gsap.set(planetsOf(todo), { scale: 0.2, rotation: -80 });
      arrive(todo, (hit) => {
        gsap.to(hit, { opacity: 1, y: 0, scale: 1, duration: 0.95, ease: 'power3.out', stagger: 0.09, clearProps: `${CLEAR},transformOrigin` });
        gsap.to(planetsOf(hit), { scale: 1, rotation: 0, duration: 1.2, delay: 0.15, ease: 'back.out(1.8)', stagger: 0.09, clearProps: 'transform' });
      });

      /** Put every card in its finished state: no arrival pending, nothing mid-flight. */
      const settle = () => {
        for (const card of cards) waiting.get(card)?.drop();
        Flip.killFlipsOf(cards, true);
        const things = [...cards, ...planetsOf(cards), grid];
        gsap.killTweensOf(things);
        gsap.set(things, { clearProps: `${CLEAR},transformOrigin,height` });
      };
      regrid = (change) =>
        later(() => {
          settle();
          const state = Flip.getState(cards);
          const before = grid.offsetHeight;
          change();
          const after = grid.offsetHeight;
          // The grid is handed back once the cards have landed and its height has arrived, whichever is later.
          let flip: gsap.core.Animation | undefined;
          let hold: gsap.core.Animation | undefined;
          const release = () => {
            // Flip measures through the grid, which leaves it marked as GSAP's: that goes back with the height.
            if (flip?.progress() === 1 && hold?.progress() === 1) gsap.set(grid, { clearProps: 'transform,height' });
          };
          // Flip measures where the cards land as it starts, so the new layout must still be untouched here:
          // a height on the grid at this point would stretch the cards it measures.
          flip = Flip.from(state, {
            duration: 0.75,
            ease: 'power3.inOut',
            absolute: true,
            stagger: 0.02,
            onComplete: release,
            onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.5, delay: 0.25, ease: 'power2.out', clearProps: CLEAR }),
            onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.8, duration: 0.3, ease: 'power2.in' }),
          });
          // The cards leave the page's flow while they move, so the grid's height is carried across by hand until
          // the last one lands. That holds when the height stays the same too: the grid would close up under them.
          hold = gsap.fromTo(grid, { height: before }, { height: after, duration: 0.75, ease: 'power3.inOut', onComplete: release });
        });
      undo.push(() => (regrid = (change) => change()));

      // A light follows the pointer across a card.
      const onMove = (e: PointerEvent) => {
        const card = (e.target as Element).closest<HTMLElement>('.world');
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
        card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
      };
      grid.addEventListener('pointermove', onMove);
      undo.push(() => {
        grid.removeEventListener('pointermove', onMove);
        for (const card of cards) {
          card.style.removeProperty('--mx');
          card.style.removeProperty('--my');
        }
      });
    }

    // ---------- Skills: the worlds fly out along the arc, then the panels arrive ----------
    const chart = root.querySelector<HTMLElement>('.chart');
    if (chart && below(chart)) {
      const stops = all('.chart__stop', chart);
      const line = chart.querySelector<SVGElement>('svg');
      gsap.set(stops, { opacity: 0 });
      arrive([chart], () => {
        // On a narrow screen the arc is a plain strip: the worlds just pop in.
        if (!line || getComputedStyle(line).display === 'none') {
          gsap.fromTo(stops, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(2)', stagger: 0.06, clearProps: CLEAR });
          return;
        }
        const width = chart.clientWidth;
        gsap.fromTo(line, { clipPath: 'inset(-40% 100% -40% 0%)' }, { clipPath: 'inset(-40% 0% -40% 0%)', duration: 1.4, ease: 'power2.inOut', clearProps: 'clipPath' });
        stops.forEach((stop, i) => {
          const end = Number(stop.dataset.t);
          const at = { t: 0 };
          // A stop is centred on its point with CSS `translate`, which GSAP folds into the
          // transform it manages: the flight is measured from there, not from zero.
          const x0 = Number(gsap.getProperty(stop, 'x'));
          const y0 = Number(gsap.getProperty(stop, 'y'));
          // Each world starts at the arc's near end and rides the curve to its own place.
          const place = () => gsap.set(stop, { x: x0 + ((onArc(at.t, 0) - onArc(end, 0)) / ARC.w) * width, y: y0 + onArc(at.t, 1) - onArc(end, 1) });
          const labels = all('b, small', stop);
          place();
          gsap.set(labels, { opacity: 0, y: 8 });
          gsap.to(stop, { opacity: 1, duration: 0.4, delay: 0.15 });
          gsap.fromTo(stop.querySelector('.planet'), { scale: 0.3 }, { scale: 1, duration: 1.5, delay: 0.15, ease: 'power2.out', clearProps: 'transform' });
          gsap.to(at, { t: end, duration: 1.7, delay: 0.15, ease: 'power3.out', onUpdate: place, onComplete: () => gsap.set(stop, { clearProps: CLEAR }) });
          gsap.to(labels, { opacity: 1, y: 0, duration: 0.5, delay: 1 + i * 0.07, ease: 'power2.out', clearProps: CLEAR });
        });
      });
    }
    const systems = all('.system', root).filter(below);
    gsap.set(systems, { opacity: 0, y: 52 });
    for (const system of systems) gsap.set(all('.chips li', system), { opacity: 0, y: 10 });
    arrive(systems, (hit) => {
      gsap.to(hit, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.1, clearProps: CLEAR });
      hit.forEach((system, i) => {
        gsap.to(all('.chips li', system), { opacity: 1, y: 0, duration: 0.45, delay: 0.3 + i * 0.1, ease: 'power2.out', stagger: 0.03, clearProps: CLEAR });
        count(system.querySelector('.gold'), 0.2 + i * 0.1, 1);
      });
    });

    // ---------- Education: the degree arrives, and its flight line draws from launch to today ----------
    const school = root.querySelector<HTMLElement>('.school');
    if (school && below(school)) {
      const world = school.querySelector<HTMLElement>('.school__world');
      const parts = all(':scope > .school__tag, :scope > h3, :scope > .school__name, :scope > .school__score, :scope > .school__course', school);
      gsap.set(school, { opacity: 0, y: 56 });
      gsap.set(parts, { opacity: 0, y: 18 });
      gsap.set(world, { opacity: 0, scale: 0.4, rotation: -30 });
      arrive([school], () => {
        gsap.to(school, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', clearProps: CLEAR });
        gsap.to(world, { opacity: 1, scale: 1, rotation: 0, duration: 1.3, delay: 0.1, ease: 'back.out(1.5)', clearProps: CLEAR });
        gsap.to(parts, { opacity: 1, y: 0, duration: 0.7, delay: 0.25, stagger: 0.08, ease: 'power3.out', clearProps: CLEAR });
        count(school.querySelector('.school__score .gold'), 0.45, 1.6);
      });
    }
    const line = root.querySelector<HTMLElement>('.flight__line');
    if (line && line.parentElement && below(line)) {
      const flight = line.parentElement;
      const done = line.querySelector<HTMLElement>('.flight__done');
      const now = line.querySelector<HTMLElement>('.flight__now');
      const chip = flight.querySelector<HTMLElement>('.flight__chip');
      const ticks = all('.flight__tick', line);
      gsap.set(done, { scaleX: 0 });
      // The marker starts at launch: back from its own place, which is today's, by its distance along the line.
      const back = now ? now.offsetLeft : 0;
      if (now) gsap.set(now, { x: `-=${back}`, scale: 0.4 });
      gsap.set(chip, { opacity: 0, y: 8, scale: 0.8 });
      gsap.set(ticks, { opacity: 0.25 });
      arrive([line], () => {
        const share = parseFloat(getComputedStyle(flight).getPropertyValue('--done')) / 100 || 0;
        const T = 1.9;
        gsap.to(done, { scaleX: 1, duration: T, ease: 'power2.inOut', clearProps: 'transform' });
        if (now) gsap.to(now, { x: `+=${back}`, scale: 1, duration: T, ease: 'power2.inOut', clearProps: 'transform' });
        for (const tick of ticks) {
          // A tick lights as the line reaches it: when, under the same ease, the line is that far.
          const far = share > 0 ? parseFloat(tick.style.getPropertyValue('--at')) / 100 / share : 2;
          const when = far >= 1 ? 1 : far < 0.5 ? Math.sqrt(far / 2) : 1 - Math.sqrt((1 - far) / 2);
          gsap.to(tick, { opacity: 1, duration: 0.35, delay: when * T, clearProps: 'opacity' });
        }
        gsap.to(chip, { opacity: 1, y: 0, scale: 1, duration: 0.6, delay: T - 0.3, ease: 'back.out(2)', clearProps: CLEAR });
      });
    }

    // ---------- Certifications: each patch spins into place, and leans toward the pointer ----------
    rise(all('.sub', root), 24);
    const patchOf = (cert: HTMLElement) => cert.querySelector<SVGElement>('.patch');
    const certs = all('.cert', root).filter(below);
    gsap.set(certs, { opacity: 0, y: 48 });
    gsap.set(certs.map(patchOf), { rotation: -110, scale: 0.5 });
    arrive(certs, (hit) => {
      gsap.to(hit, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.09, clearProps: CLEAR });
      gsap.to(hit.map(patchOf), { rotation: 0, scale: 1, duration: 1.2, delay: 0.1, ease: 'back.out(1.6)', stagger: 0.09 });
    });
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      for (const cert of all('.cert', root)) {
        const patch = patchOf(cert);
        if (!patch) continue;
        const tiltX = gsap.quickTo(patch, 'rotationX', { duration: 0.6, ease: 'power3.out' });
        const tiltY = gsap.quickTo(patch, 'rotationY', { duration: 0.6, ease: 'power3.out' });
        const onMove = (e: PointerEvent) => {
          const r = cert.getBoundingClientRect();
          tiltY(((e.clientX - r.left) / r.width - 0.5) * 36);
          tiltX(-((e.clientY - r.top) / r.height - 0.5) * 36);
        };
        const onLeave = () => {
          tiltX(0);
          tiltY(0);
        };
        cert.addEventListener('pointermove', onMove);
        cert.addEventListener('pointerleave', onLeave);
        undo.push(() => {
          cert.removeEventListener('pointermove', onMove);
          cert.removeEventListener('pointerleave', onLeave);
        });
      }
    }

    // ---------- Live from GitHub: the card rises, its stars come out week by week, the figures count up ----------
    rise(all('.pulse', root), 40);
    const map = root.querySelector<HTMLElement>('.map');
    if (map && below(map)) {
      // The stars themselves are lit in CSS, a week after a week from the first one in view.
      map.dataset.stars = 'wait';
      arrive([map], () => {
        const week = map.querySelector<HTMLElement>('.map__week');
        const pitch = week ? week.offsetWidth + (parseFloat(getComputedStyle(week.parentElement!).columnGap) || 0) : 0;
        const weeks = map.querySelectorAll('.map__week').length;
        map.style.setProperty('--first', String(pitch ? Math.max(0, weeks - Math.ceil(map.clientWidth / pitch)) : 0));
        map.dataset.stars = 'out';
      });
      undo.push(() => {
        delete map.dataset.stars;
        map.style.removeProperty('--first');
      });
    }
    const figs = all('.pulse__figs dt', root).filter(below);
    arrive(figs, (hit) => hit.forEach((fig, i) => count(fig, 0.25 + i * 0.1, 1.5)));
    rise(all('.push', root), 40, 0.07);
    rise(all('.pushes__all', root), 20);

    // ---------- Achievements: the cards rise in rows and their figures count up ----------
    const wins = all('.win', root).filter(below);
    gsap.set(wins, { opacity: 0, y: 48 });
    arrive(wins, (hit) => {
      gsap.to(hit, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.09, clearProps: CLEAR });
      hit.forEach((win, i) => count(win.querySelector('.win__metric'), 0.15 + i * 0.09, 1.4));
    });

    // ---------- Contact: the address, then the links ----------
    rise(all('.contact__row, .contact__links li', root), 28, 0.06);

    return () => {
      for (const step of undo) step();
      waiting.clear();
    };
  });

  return { regrid: (change) => regrid(change), destroy: () => media.revert() };
}
