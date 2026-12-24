import { Accent } from './Accent';
import { useCallback, useEffect, useRef } from "react";
import { caseHref } from "../lib/caseLinks";
import { content, featuredProjects, projectLink } from "../content";
import { statusOf } from "../lib/career";
import { scrollToElement } from "../lib/scroll";
import type { SectionsMotion } from "../lib/sectionsMotion";
import { Github } from "./GithubSection";
import { Achievements, Contact, Education, MoreWork, Skills, Space } from "./SpaceSections";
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
              <h2 id="work-title">
                <Accent text="Selected work" />
              </h2>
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

        {/* One sky runs behind everything from More work to the contact lines.
            In the simple view the experience list sits in it, so there are two runs. */}
        {spiral ? (
          <Space>
            <MoreWork n={number()} regrid={regrid} />
            <Github n={number()} />
            <Skills n={number()} />
            <Education n={number()} />
            <Achievements n={number()} />
            <Contact n={number()} />
          </Space>
        ) : (
          <Space>
            <MoreWork n={number()} regrid={regrid} />
            <Github n={number()} />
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
            <Achievements n={number()} />
            <Contact n={number()} />
          </Space>
        )}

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
