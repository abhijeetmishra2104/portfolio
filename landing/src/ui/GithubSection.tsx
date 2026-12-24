import { Accent } from './Accent';
import { useMemo, type CSSProperties } from 'react';
import { content } from '../content';
import { agoOf, calendarOf, pushedOf, shortDate, useGithub, type Repo } from '../lib/github';
import { Head, Orbits } from './SpaceSections';

// Live from GitHub: the year's contribution calendar drawn as a sky, what it
// adds up to, and the repositories pushed to most recently. Complete and still
// on its own; lib/sectionsMotion.ts brings the stars out when motion is allowed.

const USER = 'abhijeetmishra2104';
/** GitHub's own colour for each language. */
const LANGUAGE: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572a5',
  'Jupyter Notebook': '#da5b0b',
  Solidity: '#aa6746',
  'C++': '#f34b7d',
  HTML: '#e34c26',
  CSS: '#663399',
  Shell: '#89e051',
};
const number = new Intl.NumberFormat('en-US');
const firstSentence = (text: string) => text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
/** What this site already says about a repository, for one that has no description on GitHub. */
const SAID = new Map<string, string>(content.projects.map((p) => [p.github.split('/').pop()!.toLowerCase(), firstSentence(p.line)]));
const lineOf = (r: Repo) => r.description ?? SAID.get(r.name.toLowerCase()) ?? '';

export function Github({ n }: { n: string }) {
  const { data, live } = useGithub();
  const cal = useMemo(() => calendarOf(data.year), [data.year]);
  const latest = data.repos.list.slice(0, 6);
  const figures: [value: string, label: string][] = [
    [number.format(cal.total), 'contributions in the last year'],
    [String(cal.active), 'active days'],
    [String(cal.streak), 'days, longest streak'],
    [String(data.repos.count), 'public repos'],
  ];
  return (
    <section id="github" className="sec" aria-labelledby="github-title" data-neb="14,20 92,76 52,48">
      <Orbits
        height={1000}
        rings={[
          [180, 80, 620, 250, 10],
          [180, 80, 940, 400, 10],
        ]}
      />
      <div className="sec__in">
        <Head n={n} id="github-title" title="Live from GitHub" />
        <article className="pulse glass">
          <div className="pulse__map">
            <p className="pulse__cap">
              A star a day · newest on the right
              {/* Live once GitHub has answered this visit; until then, when the saved copy was made. */}
              <span className="live" data-live={live}>
                <i />
                {live ? `Live · read ${agoOf(data.at)}` : `Saved ${shortDate(data.at.slice(0, 10))}`}
              </span>
            </p>
            <div
              className="map"
              role="img"
              aria-label={`${number.format(cal.total)} contributions in the last year, on ${cal.active} days. The busiest was ${shortDate(cal.busiest.date)}, with ${number.format(cal.busiest.count)}.`}
            >
              <div className="map__in">
                <div className="map__days">
                  {cal.weeks.map((week, w) => (
                    <div key={week.key} className="map__week" style={{ '--w': w } as CSSProperties}>
                      {week.days.map((d, i) => (d ? <i key={d.date} data-l={d.level} title={`${number.format(d.count)} on ${shortDate(d.date)}`} /> : <i key={i} data-l="-" />))}
                    </div>
                  ))}
                </div>
                <div className="map__months" aria-hidden="true">
                  {cal.months.map((m) => (
                    <span key={m.column} style={{ gridColumn: m.column }}>
                      {m.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <p className="map__key" aria-hidden="true">
              Quiet
              {[0, 1, 2, 3, 4].map((l) => (
                <i key={l} data-l={l} />
              ))}
              Busy
            </p>
          </div>
          <dl className="pulse__figs">
            {figures.map(([value, label]) => (
              <div key={label}>
                {/* Keyed by its value: a new figure is a new element, so a count-up never writes over it. */}
                <dt key={value}>{value}</dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </article>

        <div className="sub">
          <h3 id="pushes-title">
            <Accent text="Latest pushes" />
          </h3>
          <span className="kicker">Most recent first</span>
        </div>
        <ul className="pushes" aria-labelledby="pushes-title">
          {latest.map((r) => (
            <li key={r.name}>
              <a className="push glass" href={r.url} target="_blank" rel="noreferrer">
                <p className="push__top">
                  <span className="lang" style={{ '--c': LANGUAGE[r.language ?? ''] ?? '#9a9ca6' } as CSSProperties}>
                    {r.language ?? 'Code'}
                  </span>
                  <time dateTime={r.pushedAt}>{pushedOf(r.pushedAt)}</time>
                </p>
                <h4>{r.name}</h4>
                <p className="push__line">{lineOf(r)}</p>
                <span className="push__go">
                  Open on GitHub <span aria-hidden="true">↗</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="pushes__all">
          <a className="pill pill--ghost" href={`https://github.com/${USER}?tab=repositories`} target="_blank" rel="noreferrer">
            All {data.repos.count} repositories <span aria-hidden="true">↗</span>
          </a>
        </p>
      </div>
    </section>
  );
}
