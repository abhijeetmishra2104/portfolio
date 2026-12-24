import { Accent } from './Accent';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { content, featuredProjects, moreProjects, type Field } from '../content';
import { ARC, onArc } from '../lib/arc';
import { flightOf } from '../lib/career';
import { CopyButton } from './CopyButton';

// More work, Skills, Education, Certifications, Achievements and the way to
// get in touch: the sections that carry the space story on after the work. The markup here is complete and still on its
// own; lib/sectionsMotion.ts adds the movement when motion is allowed.

type Look = 'ring' | 'bands' | 'rock' | 'moon' | '';
const pad = (n: number) => String(n).padStart(2, '0');
const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** A small world. Its colours come from an `is-…` class on it or on an ancestor. */
function Planet({ look = '', tone = '' }: { look?: Look; tone?: string }) {
  const cls = ['planet', look && `planet--${look}`, tone && `is-${tone}`].filter(Boolean).join(' ');
  return (
    <span className={cls}>
      <i />
    </span>
  );
}

/**
 * A run of space sections with one sky behind it. The sky stays in the window
 * while the run scrolls over it; its stars are still until the script draws
 * moving ones on the canvas.
 */
export function Space({ children }: { children: ReactNode }) {
  return (
    <div className="space">
      <div className="space__sky" aria-hidden="true">
        <i className="neb neb--a" />
        <i className="neb neb--b" />
        <i className="neb neb--c" />
        <canvas />
      </div>
      {children}
    </div>
  );
}

/** Faint orbits behind a section, drawn on a 1440-wide sheet that stretches over it. */
export function Orbits({ height, rings }: { height: number; rings: [cx: number, cy: number, rx: number, ry: number, turn: number][] }) {
  return (
    <svg className="orbits" viewBox={`0 0 1440 ${height}`} preserveAspectRatio="none" aria-hidden="true">
      {rings.map(([cx, cy, rx, ry, turn]) => (
        <ellipse key={`${cx} ${cy} ${rx}`} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${turn} ${cx} ${cy})`} />
      ))}
    </svg>
  );
}

export function Head({ n, id, title, reads = [] }: { n: string; id: string; title: string; reads?: [value: number, label: string][] }) {
  return (
    <header className="sec__head">
      <span className="sec__n">{n}</span>
      <h2 id={id}>
        <Accent text={title} />
      </h2>
      {reads.length > 0 && (
        <div className="sec__read">
          {reads.map(([value, label]) => (
            <p key={label} className="read">
              <b>{value}</b> <span>{label}</span>
            </p>
          ))}
        </div>
      )}
    </header>
  );
}

// ---------- More work ----------

const FIELD_LABEL: Record<Field, string> = { ai: 'AI', ml: 'ML', web: 'Web', web3: 'Web3' };
/** The filter's choices: each takes one or more fields. */
const FILTERS: { key: string; label: string; fields: Field[] | null }[] = [
  { key: 'all', label: 'All', fields: null },
  { key: 'ai', label: 'AI & ML', fields: ['ai', 'ml'] },
  { key: 'web', label: 'Web', fields: ['web'] },
  { key: 'web3', label: 'Web3', fields: ['web3'] },
];
/** How each project's world is drawn, in turn. */
const WORLD_LOOKS: Look[] = ['bands', 'ring', 'moon', 'rock', 'ring', 'bands', 'moon', 'rock', 'ring'];

/**
 * The projects after the featured ones, a world each. `regrid` runs a change
 * to the grid, moving the cards between the two layouts when motion is on.
 */
export function MoreWork({ n, regrid }: { n: string; regrid: (change: () => void) => void }) {
  const [filter, setFilter] = useState('all');
  const fieldOf = (p: (typeof moreProjects)[number]): Field => p.field ?? 'web';
  const takes = (key: string, field: Field) => FILTERS.find((f) => f.key === key)?.fields?.includes(field) ?? true;
  const count = (key: string) => moreProjects.filter((p) => takes(key, fieldOf(p))).length;
  const shown = count(filter);
  const first = featuredProjects.length + 1;
  const total = content.projects.length;
  const live = moreProjects.filter((p) => p.live).length;
  // The grid has to change at once, so that the cards' old and new places can be compared.
  const pick = (key: string) => key !== filter && regrid(() => flushSync(() => setFilter(key)));

  return (
    <section id="more-work" className="sec" aria-labelledby="more-work-title" data-neb="90,18 4,84 58,56">
      <Orbits
        height={1200}
        rings={[
          [1310, 90, 560, 250, -14],
          [1310, 90, 820, 390, -14],
          [80, 1150, 520, 210, -10],
        ]}
      />
      <div className="sec__in">
        <Head
          n={n}
          id="more-work-title"
          title="More work"
          reads={[
            [moreProjects.length, 'more builds'],
            [live, 'live to visit'],
          ]}
        />
        <div className="filters" role="group" aria-label="Show projects by field">
          {FILTERS.filter((f) => count(f.key) > 0).map((f) => (
            <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => pick(f.key)}>
              {f.label} <b>{count(f.key)}</b>
            </button>
          ))}
        </div>
        <p className="sr-only" role="status">
          Showing {shown} of {moreProjects.length} projects
        </p>
        <ol className="worlds">
          {moreProjects.map((p, i) => {
            const field = fieldOf(p);
            return (
              <li key={p.title} className={`world glass is-${field}`} hidden={!takes(filter, field)}>
                <div className="world__top">
                  <div className="world__planet">
                    <Planet look={WORLD_LOOKS[i % WORLD_LOOKS.length]} />
                    <span className="world__orbit" aria-hidden="true">
                      <svg viewBox="0 0 112 104">
                        <ellipse cx="56" cy="52" rx="46" ry="40" transform="rotate(-18 56 52)" />
                      </svg>
                      <i />
                    </span>
                  </div>
                  <div className="world__meta">
                    <span className="world__n">
                      {pad(first + i)} / {pad(total)}
                    </span>
                    <span className="tag">{FIELD_LABEL[field]}</span>
                  </div>
                </div>
                <div className="world__body">
                  <h3>{p.title}</h3>
                  <p className="world__kind">{p.kind}</p>
                  <p className="world__stack">{p.tech.slice(0, 4).join(' · ')}</p>
                </div>
                <div className="world__links">
                  {p.live && (
                    <a className="go go--solid" href={p.live} target="_blank" rel="noreferrer">
                      Visit site<i className="sr-only">: {p.title}</i> <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  <a className="go" href={p.github} target="_blank" rel="noreferrer">
                    Source<i className="sr-only">: {p.title}</i> <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

// ---------- Skills ----------

/** Each system's colour, how its world is drawn, and how many of twelve columns its panel takes. */
const SYSTEM_TONES = ['ai', 'web', 'ml', 'web3', 'ops', 'lang', 'data'];
const SYSTEM_LOOKS: Look[] = ['ring', 'rock', 'bands', 'ring', 'moon', '', 'rock'];
const SYSTEM_SPANS = [6, 6, 5, 7, 5, 4, 3];

export function Skills({ n }: { n: string }) {
  const { title, groups } = content.skills;
  // The system picked out by the pointer, on the arc or among the panels.
  const [lit, setLit] = useState(-1);
  const sizes = groups.map((g) => g.items.length);
  const lo = Math.min(...sizes);
  const hi = Math.max(...sizes);
  // A world's width on the arc, from its count of tools.
  const sizeOf = (count: number) => Math.round(30 + ((count - lo) / Math.max(1, hi - lo)) * 44);
  const tools = sizes.reduce((a, b) => a + b, 0);
  // The spans fill three rows of twelve for seven systems; any other number falls back to thirds.
  const spans = groups.length === SYSTEM_SPANS.length ? SYSTEM_SPANS : groups.map(() => 4);
  const light = (i: number) => ({ onPointerEnter: () => setLit(i), onPointerLeave: () => setLit(-1) });

  return (
    <section id="skills" className="sec" aria-labelledby="skills-title" data-neb="8,14 96,86 50,44">
      <Orbits
        height={1100}
        rings={[
          [720, 1240, 980, 420, 0],
          [720, 1240, 1260, 620, 0],
        ]}
      />
      <div className="sec__in">
        <Head
          n={n}
          id="skills-title"
          title={title}
          reads={[
            [tools, 'tools I work with'],
            [groups.length, 'systems'],
          ]}
        />
        {/* The same seven systems as the panels below, so this picture is kept from screen readers. */}
        <div className="chart" aria-hidden="true" data-lit={lit >= 0 ? '' : undefined}>
          <svg viewBox={`0 0 ${ARC.w} ${ARC.h}`} preserveAspectRatio="none">
            <path d={`M ${ARC.p0.join(' ')} Q ${ARC.p1.join(' ')} ${ARC.p2.join(' ')}`} />
          </svg>
          {groups.map((g, i) => {
            const t = (i + 0.5) / groups.length;
            return (
              <div
                key={g.label}
                className={`chart__stop is-${SYSTEM_TONES[i % SYSTEM_TONES.length]}`}
                data-t={t}
                data-lit={lit === i ? '' : undefined}
                style={vars({ '--x': `${((onArc(t, 0) / ARC.w) * 100).toFixed(2)}%`, '--y': `${onArc(t, 1).toFixed(1)}px`, '--s': sizeOf(g.items.length), '--i': i })}
                {...light(i)}
              >
                <Planet look={SYSTEM_LOOKS[i % SYSTEM_LOOKS.length]} />
                <b>{g.label}</b>
                <small>{g.items.length} tools</small>
              </div>
            );
          })}
        </div>
        <ul className="systems">
          {groups.map((g, i) => (
            <li
              key={g.label}
              className={`system glass is-${SYSTEM_TONES[i % SYSTEM_TONES.length]}`}
              data-lit={lit === i ? '' : undefined}
              style={vars({ '--span': spans[i] })}
              {...light(i)}
            >
              <header className="system__head">
                <Planet look={SYSTEM_LOOKS[i % SYSTEM_LOOKS.length]} />
                <h3>{g.label}</h3>
                <p className="system__count">
                  <span className="gold">{g.items.length}</span> <small>tools</small>
                </p>
              </header>
              <ul className="chips">
                {g.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ---------- Education and certifications ----------

/** A colour per issuer, in the order the issuers first appear. */
const ISSUER_TONES = ['ops', 'ai', 'data', 'web', 'ml', 'web3', 'lang'];
const TONE_COLOURS: Record<string, [lit: string, shade: string]> = {
  ops: ['#8ff0c0', '#14705a'],
  ai: ['#c9a8ff', '#5a2fd0'],
  data: ['#ffb37a', '#a8431c'],
  web: ['#7fe9ff', '#1466b8'],
  ml: ['#ff8fc8', '#a01f6c'],
  web3: ['#ffd76a', '#b8601a'],
  lang: ['#e6e4ff', '#5a5c78'],
};

/** A certificate's patch: the issuer round the top, the date round the bottom, its letters in the middle. */
function Patch({ k, mark, issuer, date, tone }: { k: number; mark: string; issuer: string; date: string; tone: string }) {
  const [a, b] = TONE_COLOURS[tone];
  const size = mark.length <= 2 ? 27 : mark.length === 3 ? 22 : 17;
  return (
    <svg className="patch" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id={`patch-fill-${k}`} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor={a} stopOpacity=".55" />
          <stop offset=".55" stopColor={b} stopOpacity=".5" />
          <stop offset="1" stopColor="#090a12" />
        </radialGradient>
        <path id={`patch-top-${k}`} d="M 16 60 A 44 44 0 0 1 104 60" />
        <path id={`patch-foot-${k}`} d="M 9.5 60 A 50.5 50.5 0 0 0 110.5 60" />
      </defs>
      <circle cx="60" cy="60" r="58" fill="#0a0b13" stroke={a} strokeWidth="1.5" />
      <circle cx="60" cy="60" r="54" fill="none" stroke={a} strokeOpacity=".45" strokeDasharray="1 4" />
      <circle cx="60" cy="60" r="35" fill={`url(#patch-fill-${k})`} stroke={a} strokeOpacity=".6" />
      <ellipse className="patch__ring" cx="60" cy="60" rx="43" ry="11" fill="none" stroke={a} strokeOpacity=".8" transform="rotate(-18 60 60)" strokeDasharray="62 74 200" />
      <text fontSize="7.4" fontWeight="500" letterSpacing="1.6" fill={a} textAnchor="middle">
        <textPath href={`#patch-top-${k}`} startOffset="50%">
          {issuer.toUpperCase()}
        </textPath>
      </text>
      <text fontSize="7.4" fontWeight="500" letterSpacing="1.6" fill="#cfcde4" textAnchor="middle">
        <textPath href={`#patch-foot-${k}`} startOffset="50%">
          {date.toUpperCase()}
        </textPath>
      </text>
      <text x="60" y={60 + size * 0.36} fontSize={size} fontWeight="700" letterSpacing="-0.5" fill="#fff" textAnchor="middle">
        {mark}
      </text>
      <circle cx="19" cy="60" r="1.6" fill={a} />
      <circle cx="101" cy="60" r="1.6" fill={a} />
    </svg>
  );
}

/** A fallback for a certificate with no `mark`: its bracketed letters, else its initials. */
const markOf = (title: string) => title.match(/\(([A-Z]{2,4})\)/)?.[1] ?? (title.match(/\b[A-Za-z]/g) ?? []).join('').toUpperCase().slice(0, 4);

export function Education({ n }: { n: string }) {
  const { title, certificationsTitle, school, certifications } = content.education;
  const flight = flightOf(school.period);
  const cgpa = school.detail.match(/([\d.]+)\s*\/\s*([\d.]+)/);
  const issuers = [...new Set(certifications.map((c) => c.issuer))];
  const toneOf = (issuer: string) => ISSUER_TONES[issuers.indexOf(issuer) % ISSUER_TONES.length];

  return (
    <section id="education" className="sec" aria-labelledby="education-title" data-neb="88,36 4,92 30,12">
      <Orbits
        height={1100}
        rings={[
          [205, 330, 640, 250, -14],
          [205, 330, 980, 420, -14],
        ]}
      />
      <div className="sec__in">
        <Head n={n} id="education-title" title={title} />
        <article className="school glass is-web">
          <div className="school__world" aria-hidden="true">
            <span className="school__orbit">
              <svg viewBox="0 0 310 230">
                <ellipse cx="155" cy="115" rx="150" ry="62" transform="rotate(-14 155 115)" />
              </svg>
              <i />
              <i />
            </span>
            <Planet look="bands" />
          </div>
          <span className="tag school__tag">Degree</span>
          <h3>{school.degree}</h3>
          <p className="school__name">{school.name}</p>
          {cgpa ? (
            <p className="school__score">
              <span className="gold">{cgpa[1]}</span> <small>CGPA, of {cgpa[2]}</small>
            </p>
          ) : (
            <p className="school__score">
              <small>{school.detail}</small>
            </p>
          )}
          <div className="school__course">
            <span className="kicker">Coursework</span>
            <ul className="chips">
              {school.coursework.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          {flight ? (
            <div className="flight" style={vars({ '--done': `${(flight.done * 100).toFixed(1)}%` })}>
              {/* The line is a picture of the dates below it and of the chip's words. */}
              <div className="flight__line" aria-hidden="true">
                {Array.from({ length: flight.years - 1 }, (_, k) => (
                  <i key={k} className="flight__tick" style={vars({ '--at': `${(((k + 1) / flight.years) * 100).toFixed(2)}%` })}>
                    <span>Year {k + 2}</span>
                  </i>
                ))}
                <i className="flight__done" />
                <i className="flight__end" data-done="" style={{ left: 0 }} />
                <i className="flight__end" data-done={flight.done >= 1 ? '' : undefined} style={{ left: '100%' }} />
                {flight.done > 0 && flight.done < 1 && <i className="flight__now" />}
              </div>
              <p className="flight__chip">{flight.label}</p>
              <dl className="flight__labels">
                <div>
                  <dt className="kicker">Launch</dt>
                  <dd>{flight.from}</dd>
                </div>
                <div>
                  <dt className="kicker">{flight.expected ? 'Arrival, expected' : 'Arrival'}</dt>
                  <dd>{flight.to}</dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="flight kicker">{school.period}</p>
          )}
        </article>

        <div className="sub">
          <h3 id="certifications-title">
            <Accent text={certificationsTitle} />
          </h3>
          <span className="kicker">
            {certifications.length} earned · {issuers.length} issuers · each links to its proof
          </span>
        </div>
        <ul className="patches" aria-labelledby="certifications-title">
          {certifications.map((c, k) => {
            const tone = toneOf(c.issuer);
            return (
              <li key={c.title}>
                <a className={`cert glass is-${tone}`} href={c.href} target="_blank" rel="noreferrer">
                  <Patch k={k} mark={c.mark || markOf(c.title)} issuer={c.issuer} date={c.year} tone={tone} />
                  <div>
                    <span className="tag">
                      {c.issuer} · {c.year}
                    </span>
                    <h4>{c.title}</h4>
                    <span className="cert__verify">
                      Verify <span aria-hidden="true">↗</span>
                    </span>
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ---------- Achievements ----------

export function Achievements({ n }: { n: string }) {
  const { title, items } = content.achievements;
  return (
    <section id="achievements" className="sec" aria-labelledby="achievements-title" data-neb="10,22 94,70 62,96">
      <Orbits
        height={1000}
        rings={[
          [1250, 220, 560, 220, 12],
          [1250, 220, 860, 360, 12],
        ]}
      />
      <div className="sec__in">
        <Head n={n} id="achievements-title" title={title} />
        <ol className={items.length % 3 === 0 ? 'wins' : 'wins wins--pairs'}>
          {items.map((a) => (
            <li key={a.title} className="win">
              <span className="win__metric" aria-hidden="true">
                {a.metric}
              </span>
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
      </div>
    </section>
  );
}

// ---------- Contact ----------

export function Contact({ n }: { n: string }) {
  const { title, email, links } = content.contact;
  return (
    <section id="contact" className="sec sec--contact" aria-labelledby="contact-title" data-neb="84,58 12,80 40,8">
      <Orbits
        height={700}
        rings={[
          [300, 760, 620, 240, -8],
          [300, 760, 940, 400, -8],
        ]}
      />
      <div className="sec__in">
        <Head n={n} id="contact-title" title={title} />
        <div className="contact__row">
          <a className="contact__email" href={`mailto:${email}`}>
            {email}
          </a>
          <CopyButton text={email} label="Copy email" />
        </div>
        <ul className="contact__links">
          {links.map((l) => (
            <li key={l.href}>
              <a className="pill pill--ghost" href={l.href} target="_blank" rel="noreferrer">
                {l.label} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
