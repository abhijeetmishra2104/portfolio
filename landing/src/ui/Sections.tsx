import { useCallback, useEffect, useRef } from "react";
import { caseHref } from "../lib/caseLinks";
import { content, featuredProjects, projectLink } from "../content";
import { statusOf } from "../lib/career";
import { scrollToElement } from "../lib/scroll";
import type { SectionsMotion } from "../lib/sectionsMotion";
import { CopyButton } from "./CopyButton";
import { Education, MoreWork, Skills, Space } from "./SpaceSections";
import { WorkSpiral } from "./WorkSpiral";

/**
 * The sections' movement is a script of its own, fetched as the reader gets
 * near them. Returns the way to run a change to the "More work" grid: with
 * the cards moving once the script is here, at once before.
 */
function useSectionsMotion(root: React.RefObject<HTMLDivElement | null>) {
  const motion = useRef<SectionsMotion | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let gone = false;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void import("../lib/sectionsMotion").then((m) => {
          if (!gone) motion.current = m.initSectionsMotion(el);
        });
      },
      { rootMargin: "300% 0px" },
    );
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      motion.current?.destroy();
      motion.current = null;
    };
  }, [root]);
  return useCallback((change: () => void) => (motion.current ? motion.current.regrid(change) : change()), []);
}

/**
 * The page after the sequence. With the 3D experience the work section is the
 * spine; without it (reduced motion) it is a plain list.
 */
export function Sections({ spiral }: { spiral: boolean }) {
  // Sections are numbered in the order they appear; the spine is the first.
  let n = spiral ? 1 : 0;
  const number = () => String(++n).padStart(2, "0");
  const rest = useRef<HTMLDivElement>(null);
  const regrid = useSectionsMotion(rest);
  return (
    <div
      id="sections"
      className={spiral ? "sections sections--spiral" : "sections"}
    >
      {spiral && <WorkSpiral />}
      <div className="sections__rest" ref={rest}>
        {!spiral && (
          <section id="work" className="block" aria-labelledby="work-title">
            <header className="block__head">
              <span className="eyebrow">{number()}</span>
              <h2 id="work-title">Selected work</h2>
            </header>
            <ol className="work">
              {featuredProjects.map((p, i) => (
                <li key={p.title}>
                  {/* A project with a case study opens it here; the others go to the project itself. */}
                  <a
                    className="work__row"
                    href={p.caseStudy ? caseHref(p.caseStudy) : projectLink(p)}
                    {...(p.caseStudy ? {} : { target: "_blank", rel: "noreferrer" })}
                  >
                    <span className="work__index">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="work__title">{p.title}</span>
                    <span className="work__line">
                      {p.kind}
                      {p.caseStudy && <span className="work__tag">Case study</span>}
                    </span>
                    <span className="work__arrow" aria-hidden="true">
                      {p.caseStudy ? "→" : "↗"}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* One sky runs behind More work, Skills and Education. In the simple
            view the experience list sits between them, so there are two runs. */}
        {spiral ? (
          <Space>
            <MoreWork n={number()} regrid={regrid} />
            <Skills n={number()} />
            <Education n={number()} />
          </Space>
        ) : (
          <Space>
            <MoreWork n={number()} regrid={regrid} />
          </Space>
        )}

        {!spiral && (
          <section id="experience" className="block" aria-labelledby="experience-title">
            <header className="block__head">
              <span className="eyebrow">{number()}</span>
              <h2 id="experience-title">{content.experience.title}</h2>
            </header>
            {/* Newest first: the journey's order is the other way round. */}
            <ol className="log">
              {[...content.experience.stops].reverse().map((s) => {
                const status = statusOf(s.period);
                return (
                  <li key={s.role} className="log__row" data-kind={s.kind}>
                    <div className="log__meta">
                      <span className="log__kind">{s.kind === "job" ? "Work" : "Campus"}</span>
                      <b>{s.period}</b>
                      {status.label && (
                        <span className="log__status" data-now={status.now}>
                          {status.label}
                        </span>
                      )}
                    </div>
                    <div className="log__body">
                      <h3>{s.role}</h3>
                      <p className="log__org">{s.org}</p>
                      {s.highlights.length > 0 && (
                        <ul className="log__lines">
                          {s.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      )}
                      {s.stack.length > 0 && (
                        <ul className="chips chips--small">
                          {s.stack.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    {s.figures.length > 0 && (
                      <dl className="log__figures">
                        {s.figures.map((f) => (
                          <div key={f.label}>
                            <dt>{f.value}</dt>
                            <dd>{f.label}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {!spiral && (
          <Space>
            <Skills n={number()} />
            <Education n={number()} />
          </Space>
        )}

        <section id="achievements" className="block" aria-labelledby="achievements-title">
          <header className="block__head">
            <span className="eyebrow">{number()}</span>
            <h2 id="achievements-title">{content.achievements.title}</h2>
          </header>
          <ol className={content.achievements.items.length % 3 === 0 ? "wins" : "wins wins--pairs"}>
            {content.achievements.items.map((a, i) => (
              <li key={a.title} className="win" style={{ ["--i" as string]: i }}>
                <span className="win__metric" aria-hidden="true">{a.metric}</span>
                <div className="win__body">
                  <h3 className="win__title">
                    <span className="sr-only">{a.metric} · </span>
                    {a.title}
                  </h3>
                  <p className="win__text">{a.description}</p>
                  <p className="win__meta">
                    <span className="win__tag">{a.tag}</span>
                    <span>{a.date}</span>
                    {a.link && (
                      <a className="win__link" href={a.link.href} target="_blank" rel="noreferrer">
                        {a.link.label} <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="contact"
          className="block block--contact"
          aria-labelledby="contact-title"
        >
          <header className="block__head">
            <span className="eyebrow">{number()}</span>
            <h2 id="contact-title">{content.contact.title}</h2>
          </header>
          <div className="contact__row">
            <a
              className="contact__email"
              href={`mailto:${content.contact.email}`}
            >
              {content.contact.email}
            </a>
            <CopyButton text={content.contact.email} label="Copy email" />
          </div>
          <ul className="contact__links">
            {content.contact.links.map((l) => (
              <li key={l.href}>
                <a
                  className="pill pill--ghost"
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {l.label} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <footer className="footer">
          <span>
            © {new Date().getFullYear()} {content.name}
          </span>
          <button
            className="pill pill--ghost"
            onClick={() => scrollToElement("#top")}
          >
            Back to top <span aria-hidden="true">↑</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
