import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { content } from './content';
import { caseSlugIn } from './lib/caseLinks';
import { isPaletteKey, PALETTE_OPEN } from './lib/keys';
import { initScroll, stopScroll } from './lib/scroll';
import { SEQUENCE_SCREENS } from './lib/timeline';
import { detectTier, QUALITY, type Tier } from './lib/tier';
import { FORCED_VIEW, viewHref } from './lib/view';
import { Loader } from './ui/Loader';
import { Nav } from './ui/Nav';
import { FinalOverlay } from './ui/FinalOverlay';
import { CareerOverlay } from './ui/CareerOverlay';
import { ScrollBar } from './ui/ScrollBar';
import { Sections } from './ui/Sections';

const Experience = lazy(() => import('./three/Experience').then((m) => ({ default: m.Experience })));
const StaticHero = lazy(() => import('./ui/StaticHero').then((m) => ({ default: m.StaticHero })));
// Neither is needed to draw the page, so each arrives the first time it is asked for.
const loadCaseStudy = () => import('./ui/CaseStudy');
const loadPalette = () => import('./ui/Palette');
const CaseStudyLayer = lazy(() => loadCaseStudy().then((m) => ({ default: m.CaseStudyLayer })));
const Palette = lazy(() => loadPalette().then((m) => ({ default: m.Palette })));

/**
 * Whether a case study has been asked for yet ("#case/<slug>" in the address):
 * 'link' when the page was opened on one, 'page' when a link on the page asked.
 */
function useCaseStudyAsked() {
  const [asked, setAsked] = useState<'' | 'link' | 'page'>(() => (caseSlugIn(location.hash) ? 'link' : ''));
  useEffect(() => {
    if (asked) return;
    const check = () => caseSlugIn(location.hash) && setAsked('page');
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, [asked]);
  return asked;
}

/** Whether the command palette has been asked for yet: by ⌘K (Ctrl K), or from the menu. */
function usePaletteAsked(enabled: boolean) {
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (asked || !enabled) return;
    const ask = () => setAsked(true);
    const onKey = (e: KeyboardEvent) => {
      if (!isPaletteKey(e)) return;
      e.preventDefault();
      ask();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(PALETTE_OPEN, ask);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(PALETTE_OPEN, ask);
    };
  }, [asked, enabled]);
  return asked;
}

/**
 * True for the simple view: asked for in the address, or, when the address
 * does not say, by a system that prefers reduced motion.
 */
function useSimpleView() {
  const [reduced, setReduced] = useState(() =>
    FORCED_VIEW ? FORCED_VIEW === 'simple' : matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (FORCED_VIEW) return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function App() {
  const reduced = useSimpleView();
  const [tier, setTier] = useState<Tier>(() => detectTier());
  const quality = useMemo(() => QUALITY[tier], [tier]);
  const [ready, setReady] = useState(false);
  // The loader has lifted.
  const [opened, setOpened] = useState(false);
  const markOpened = useCallback(() => setOpened(true), []);
  const sequence = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const caseAsked = useCaseStudyAsked();
  const paletteAsked = usePaletteAsked(opened || reduced);

  // Once the page is up and the browser is idle, fetch both scripts, so the
  // first case study or ⌘K opens without a wait.
  useEffect(() => {
    if (!(opened || reduced)) return;
    const warm = () => {
      void loadCaseStudy();
      void loadPalette();
    };
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(warm, { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 2500);
    return () => clearTimeout(id);
  }, [opened, reduced]);

  useEffect(() => {
    document.documentElement.dataset.mode = reduced ? 'static' : 'sequence';
    if (reduced || !sequence.current) return;
    return initScroll(sequence.current, { smooth: true });
  }, [reduced]);

  useEffect(() => {
    stopScroll(!(ready && opened) && !reduced);
  }, [ready, opened, reduced]);

  // A link to a section (say /?view=simple#work, from the not-found page): the
  // browser looked for it before React had drawn anything, so go there now.
  useEffect(() => {
    if (!reduced || location.hash.length < 2) return;
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }, [reduced]);

  return (
    <>
      <Loader ready={ready || reduced} onOpen={markOpened} simpleHref={reduced ? undefined : viewHref('simple')} />
      <Nav reduced={reduced} />

      {reduced ? (
        <Suspense fallback={null}>
          <StaticHero />
        </Suspense>
      ) : (
        <>
          <div className="stage" ref={stage} aria-hidden="true">
            <Suspense fallback={null}>
              <Experience
                quality={quality}
                container={stage}
                onReady={() => setReady(true)}
                onDecline={() => setTier('low')}
              />
            </Suspense>
          </div>
          <CareerOverlay />
          <FinalOverlay />
          <ScrollBar />
          {/* Covers the view for the instant a jump (skip to the work) takes. */}
          <div id="veil" className="veil" aria-hidden="true" />
        </>
      )}

      <main>
        {!reduced && (
          <section
            id="sequence"
            ref={sequence}
            className="sequence"
            style={{ height: `${SEQUENCE_SCREENS * 100}lvh` }}
            aria-label="Introduction"
          >
            {/* The visuals are drawn in WebGL; this is the same story as text. */}
            <div className="sr-only">
              <h1>{content.name}</h1>
              <p>{content.role}</p>
              <p>{content.hero.heading}</p>
              <blockquote>{content.hero.quote}</blockquote>
              {content.intro.map((t) => (
                <p key={t}>{t}</p>
              ))}
              <p>{content.headline.join(' ')}</p>
              <h2>{content.experience.title}</h2>
              <ol>
                {content.experience.stops.map((s) => (
                  <li key={s.role}>
                    <h3>
                      {s.role}, {s.org}
                    </h3>
                    <p>{s.period}</p>
                    {s.highlights.length > 0 && (
                      <ul>
                        {s.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}
        <Sections spiral={!reduced} />
        <Suspense fallback={null}>
          {caseAsked && <CaseStudyLayer fromPage={caseAsked === 'page'} />}
          {paletteAsked && <Palette simple={reduced} />}
        </Suspense>
      </main>
    </>
  );
}
