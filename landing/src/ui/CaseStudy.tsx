import { useEffect, useRef, useState } from 'react';
import { caseStudies, caseStudyOf } from '../caseStudies';
import { caseHref, caseSlugIn } from '../lib/caseLinks';
import { content } from '../content';

/**
 * A project's case study, opened over the page by a "#case/<slug>" address.
 * Links to one are plain anchors, so it can be shared, and Back closes it.
 *
 * It is a modal <dialog>: the browser keeps focus inside, makes the page
 * behind inert, and closes it on Escape.
 */
export function CaseStudyLayer({ fromPage }: { fromPage: boolean }) {
  const [slug, setSlug] = useState(() => caseSlugIn(location.hash));
  const dialog = useRef<HTMLDialogElement>(null);
  // Whether a case study was opened from the page itself, which added a step
  // to the history: then closing is a step Back. Opened straight from a link
  // there is no step to take. Moving on to the next one replaces the entry.
  // (This script loads on the first one asked for, and `fromPage` says which it was.)
  const arrived = useRef(fromPage);
  const shown = useRef(slug);

  useEffect(() => {
    const sync = () => {
      const now = caseSlugIn(location.hash);
      if (!now) arrived.current = false;
      else if (!shown.current) arrived.current = true;
      shown.current = now;
      setSlug(now);
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const study = caseStudyOf(slug);
  const project = study && content.projects.find((p) => p.title === study.project);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (study && !d.open) d.showModal();
    if (!study && d.open) d.close();
    if (study) d.scrollTop = 0;
  }, [study]);

  const close = () => {
    if (arrived.current) return history.back();
    history.replaceState(null, '', location.pathname + location.search);
    shown.current = '';
    setSlug('');
  };

  const at = study ? caseStudies.indexOf(study) : -1;
  const next = at >= 0 ? caseStudies[(at + 1) % caseStudies.length] : undefined;

  return (
    <dialog
      ref={dialog}
      className="case"
      aria-labelledby="case-title"
      data-lenis-prevent
      // Escape: close by the address, so the two never disagree.
      onCancel={(e) => (e.preventDefault(), close())}
    >
      {study && project && (
        <article className="case__page">
          <header className="case__bar">
            <span className="eyebrow">Case study</span>
            <button type="button" className="pill pill--light" onClick={close}>
              Close <span aria-hidden="true">✕</span>
            </button>
          </header>

          <div className="case__hero">
            <div>
              <p className="eyebrow case__kind">{project.kind}</p>
              <h2 id="case-title">{project.title}</h2>
              <p className="case__summary">{study.summary}</p>
              <ul className="chips">
                {project.tech.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <div className="case__links">
                {project.live && (
                  <a className="pill pill--light" href={project.live} target="_blank" rel="noreferrer">
                    Visit site <span aria-hidden="true">↗</span>
                  </a>
                )}
                <a className={project.live ? 'pill pill--ghost' : 'pill pill--light'} href={project.github} target="_blank" rel="noreferrer">
                  Source <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
            <img className="case__image" src={project.image} alt="" loading="lazy" />
          </div>

          <ul className="case__figures">
            {study.figures.map((f) => (
              <li key={f.label}>
                <strong>{f.value}</strong>
                <span>{f.label}</span>
              </li>
            ))}
          </ul>

          <section className="case__section">
            <h3>The problem</h3>
            <div className="case__text">
              {study.problem.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          </section>

          <section className="case__section">
            <h3>How it works</h3>
            <ol className="case__steps">
              {study.steps.map((s, i) => (
                <li key={s.name}>
                  <span className="case__n">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h4>{s.name}</h4>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="case__section">
            <h3>The hard part</h3>
            <div className="case__text">
              <p className="case__lead">{study.hardPart.title}</p>
              {study.hardPart.text.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          </section>

          <section className="case__section">
            <h3>Limits</h3>
            <ul className="case__limits">
              {study.limits.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>

          <footer className="case__foot">
            {next && next !== study && (
              // Replaces this entry rather than adding one, so Back still leaves the case studies.
              <a className="case__next" href={caseHref(next.slug)} onClick={(e) => (e.preventDefault(), location.replace(caseHref(next.slug)))}>
                <span className="eyebrow">Next case study</span>
                <span>
                  {next.project} <span aria-hidden="true">→</span>
                </span>
              </a>
            )}
            <button type="button" className="pill pill--ghost" onClick={close}>
              Back to the site
            </button>
          </footer>
        </article>
      )}
    </dialog>
  );
}
