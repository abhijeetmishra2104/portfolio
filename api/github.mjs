// What "Live from GitHub" on the site shows: the public repositories, newest
// push first, and the last year's contribution calendar. Vercel's CDN keeps an
// answer for an hour, so GitHub is asked at most about once an hour.
//
// Either half can fail on its own (a rate limit, a changed page): it then comes
// back as null, and the site shows the copy saved at its last deploy instead.

const USER = 'abhijeetmishra2104';
/** Repositories that are not projects: the profile page and the old site. */
const NOT_PROJECTS = new Set([USER.toLowerCase(), `${USER.toLowerCase()}.github.io`]);
const CLIENT = 'portfolio-site';
const wait = () => AbortSignal.timeout(8000);

async function repositories() {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': CLIENT };
  // Optional: with a token in the project's settings the hourly allowance is far larger.
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/users/${USER}/repos?type=owner&sort=pushed&per_page=100`, { headers, signal: wait() });
  if (!res.ok) throw new Error(`repositories: ${res.status}`);
  const all = await res.json();
  if (!Array.isArray(all)) throw new Error('repositories: not a list');
  const list = all
    .filter((r) => !r.fork && !r.archived && !r.private && !NOT_PROJECTS.has(String(r.name).toLowerCase()))
    .slice(0, 8)
    .map((r) => ({
      name: String(r.name),
      description: r.description ? String(r.description) : null,
      language: r.language ? String(r.language) : null,
      pushedAt: String(r.pushed_at),
      url: String(r.html_url),
      stars: Number(r.stargazers_count) || 0,
    }));
  if (!list.length) throw new Error('repositories: none');
  return { count: all.length, list };
}

/** The calendar on the profile page, a day at a time: there is no public API for it without a token. */
async function calendar() {
  const res = await fetch(`https://github.com/users/${USER}/contributions`, { headers: { Accept: 'text/html', 'User-Agent': CLIENT }, signal: wait() });
  if (!res.ok) throw new Error(`calendar: ${res.status}`);
  const html = await res.text();
  // Each day is a cell with its date and an id; its count is in the tooltip written for that id.
  const said = new Map();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="(contribution-day-component-\d+-\d+)"[^>]*>\s*(No|[\d,]+)\s+contributions?\b/g)) {
    said.set(m[1], m[2] === 'No' ? 0 : Number(m[2].replace(/,/g, '')));
  }
  const days = [];
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d\d-\d\d)"[^>]*>/g)) {
    const id = m[0].match(/\bid="([^"]+)"/)?.[1];
    if (id && said.has(id)) days.push([m[1], said.get(id)]);
  }
  days.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  // A year of days, one after the other: anything else means the page has changed.
  if (days.length < 300 || days.length > 380) throw new Error(`calendar: ${days.length} days`);
  for (let i = 1; i < days.length; i++) {
    if (Date.parse(days[i][0]) - Date.parse(days[i - 1][0]) !== 86_400_000) throw new Error('calendar: days missing');
  }
  return { from: days[0][0], counts: days.map((d) => d[1]) };
}

export async function GET() {
  const [repos, year] = await Promise.allSettled([repositories(), calendar()]);
  const failed = [repos, year].filter((r) => r.status === 'rejected').map((r) => String(r.reason?.message ?? r.reason));
  const body = {
    at: new Date().toISOString(),
    repos: repos.status === 'fulfilled' ? repos.value : null,
    year: year.status === 'fulfilled' ? year.value : null,
    ...(failed.length ? { failed } : {}),
  };
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      // A full answer is kept for an hour, and served a day longer while a fresh one is fetched. A partial one is retried soon.
      'Cache-Control': failed.length ? 'public, max-age=0, s-maxage=300' : 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
