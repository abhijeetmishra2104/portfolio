import { content, projectLink } from "../content";
import { scrollToElement } from "../lib/scroll";
import { CopyButton } from "./CopyButton";
import { WorkSpiral } from "./WorkSpiral";

/**
 * The page after the sequence. With the 3D experience the work section is the
 * spine; without it (reduced motion) it is a plain list.
 */
export function Sections({ spiral }: { spiral: boolean }) {
  return (
    <div
      id="sections"
      className={spiral ? "sections sections--spiral" : "sections"}
    >
      {spiral && <WorkSpiral />}
      <div className="sections__rest">
        {!spiral && (
          <section id="work" className="block" aria-labelledby="work-title">
            <header className="block__head">
              <span className="eyebrow">01</span>
              <h2 id="work-title">Selected work</h2>
            </header>
            <ol className="work">
              {content.projects.map((p, i) => (
                <li key={p.title}>
                  <a
                    className="work__row"
                    href={projectLink(p)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="work__index">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="work__title">{p.title}</span>
                    <span className="work__line">{p.kind}</span>
                    <span className="work__arrow" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}

        {!spiral && (
          <section id="experience" className="block" aria-labelledby="experience-title">
            <header className="block__head">
              <span className="eyebrow">02</span>
              <h2 id="experience-title">{content.experience.title}</h2>
            </header>
            <ol className="experience">
              {content.experience.stops.map((s) => (
                <li key={s.role} className="experience__row">
                  <span className="experience__period">{s.period}</span>
                  <div>
                    <h3>{s.role}</h3>
                    <p className="experience__org">{s.org}</p>
                    {s.highlights.length > 0 && (
                      <ul>
                        {s.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section id="achievements" className="block" aria-labelledby="achievements-title">
          <header className="block__head">
            <span className="eyebrow">{spiral ? "02" : "03"}</span>
            <h2 id="achievements-title">{content.achievements.title}</h2>
          </header>
          <ol className="wins">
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
            <span className="eyebrow">{spiral ? "03" : "04"}</span>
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
