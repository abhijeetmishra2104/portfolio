import { readFileSync } from 'node:fs';
import process from 'node:process';
import type { HtmlTagDescriptor, Plugin } from 'vite';
import { caseStudyOf } from './src/caseStudies';
import { content, featuredProjects, moreProjects } from './src/content';

/**
 * The site's public address, used for the canonical link, the link-preview
 * tags and the sitemap. On Vercel it follows the project's production domain
 * by itself, so attaching a custom domain needs no change here. SITE_URL
 * overrides it; the last value is for builds made anywhere else.
 */
export const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://portfolio-gamma-coral-23.vercel.app')
).replace(/\/+$/, '');

/** The link-preview image: public/og.jpg, 1200 × 630. */
const OG_IMAGE = { path: '/og.jpg', width: 1200, height: 630 };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The page's content as plain HTML, placed inside #root. The app replaces it
 * when it starts; until then (and for crawlers and readers that never run the
 * script) the address serves real text and links instead of an empty page.
 */
function pageText() {
  const c = content;
  const items = (list: readonly string[]) => list.map((t) => `<li>${esc(t)}</li>`).join('');
  const project = (p: (typeof c.projects)[number]) => {
    const study = caseStudyOf(p.caseStudy);
    return (
      `<li><h3><a href="${esc(p.live || p.github)}">${esc(p.title)}</a></h3><p>${esc(p.kind)}. ${esc(p.line)}</p>` +
      (study
        ? `<p>${esc(study.summary)}</p><ul>${study.figures.map((f) => `<li>${esc(f.value)}: ${esc(f.label)}</li>`).join('')}</ul>` +
          `<p>${esc(study.hardPart.title)}. ${study.hardPart.text.map(esc).join(' ')}</p>`
        : '') +
      `<p>${esc(p.tech.join(', '))}. <a href="${esc(p.github)}">Source</a></p></li>`
    );
  };
  const work = featuredProjects.map(project).join('');
  // GitHub as it stood when this build was made: the copy in src/data/github.json.
  const gh = JSON.parse(readFileSync(new URL('./src/data/github.json', import.meta.url), 'utf8')) as {
    repos: { count: number; list: { name: string; description: string | null; url: string }[] };
    year: { counts: number[] };
  };
  const pushes = gh.repos.list
    .slice(0, 6)
    .map((r) => `<li><a href="${esc(r.url)}">${esc(r.name)}</a>${r.description ? `: ${esc(r.description)}` : ''}</li>`)
    .join('');
  const contributions = gh.year.counts.reduce((sum, n) => sum + n, 0).toLocaleString('en-US');
  const more = moreProjects.map(project).join('');
  const skills = c.skills.groups.map((g) => `<li>${esc(g.label)}: ${esc(g.items.join(', '))}</li>`).join('');
  const school = c.education.school;
  const certs = c.education.certifications
    .map((x) => `<li><a href="${esc(x.href)}">${esc(x.title)}</a>, ${esc(x.issuer)}, ${esc(x.year)}</li>`)
    .join('');
  const experience = c.experience.stops
    .map((s) => `<li><h3>${esc(s.role)}, ${esc(s.org)}</h3><p>${esc(s.period)}</p>${s.highlights.length ? `<ul>${items(s.highlights)}</ul>` : ''}</li>`)
    .join('');
  const achievements = c.achievements.items
    .map(
      (a) =>
        `<li><h3>${esc(a.metric)} · ${esc(a.title)}</h3><p>${esc(a.description)}</p>` +
        (a.link ? `<p><a href="${esc(a.link.href)}">${esc(a.link.label)}</a></p>` : '') +
        '</li>',
    )
    .join('');
  const links = c.contact.links.map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('');
  return (
    '<div class="prerender">' +
    `<header><h1>${esc(c.name)}</h1><p>${esc(c.role)}</p><p>${esc(c.hero.heading)}</p>${c.intro.map((t) => `<p>${esc(t)}</p>`).join('')}</header>` +
    `<section><h2>Selected work</h2><ul>${work}</ul></section>` +
    `<section><h2>More work</h2><ul>${more}</ul></section>` +
    `<section><h2>Live from GitHub</h2><p>${contributions} contributions in the last year, across ${gh.repos.count} public repositories.</p><h3>Latest pushes</h3><ul>${pushes}</ul></section>` +
    `<section><h2>${esc(c.experience.title)}</h2><ol>${experience}</ol></section>` +
    `<section><h2>${esc(c.skills.title)}</h2><ul>${skills}</ul></section>` +
    `<section><h2>${esc(c.education.title)}</h2><p>${esc(school.degree)}, ${esc(school.name)}. ${esc(school.period)}. ${esc(school.detail)}.</p><h3>${esc(c.education.certificationsTitle)}</h3><ul>${certs}</ul></section>` +
    `<section><h2>${esc(c.achievements.title)}</h2><ul>${achievements}</ul></section>` +
    `<section><h2>${esc(c.contact.title)}</h2><p><a href="mailto:${esc(c.contact.email)}">${esc(c.contact.email)}</a></p><ul>${links}</ul></section>` +
    '</div>'
  );
}

// Out of sight while the app loads over it; a readable page when scripts are off.
const HIDE = '.prerender{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}';
const SHOW =
  '.prerender{position:static;width:auto;height:auto;overflow:visible;clip-path:none;max-width:44rem;margin:0 auto;padding:2rem 1.25rem;' +
  'font:16px/1.6 system-ui,sans-serif;color:#f4f4f1}.prerender a{color:#c8ff4d}.prerender h1{font-size:2.5rem;line-height:1.1}' +
  'body>noscript{display:block;max-width:44rem;margin:0 auto;padding:1.5rem 1.25rem 0;font:14px/1.5 system-ui,sans-serif;color:#9a9ca6}';

/** Link-preview tags, a canonical address, crawlable text, robots.txt and a sitemap. */
export function seo(): Plugin {
  return {
    name: 'seo',
    transformIndexHtml(html) {
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? content.name;
      const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? content.role;
      const image = SITE_URL + OG_IMAGE.path;
      const x = content.contact.links.find((l) => l.label === 'X')?.href.split('/').filter(Boolean).pop();
      const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: 'meta', attrs, injectTo: 'head' });
      const person = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: content.name,
        url: `${SITE_URL}/`,
        image,
        jobTitle: content.role.split('—')[0].trim(),
        description,
        knowsAbout: content.hero.stack,
        // Profiles only: the résumé is a document, not an identity.
        sameAs: content.contact.links.filter((l) => l.label !== 'Résumé').map((l) => l.href),
      };
      const tags: HtmlTagDescriptor[] = [
        { tag: 'link', attrs: { rel: 'canonical', href: `${SITE_URL}/` }, injectTo: 'head' },
        meta({ property: 'og:type', content: 'website' }),
        meta({ property: 'og:site_name', content: content.name }),
        meta({ property: 'og:title', content: title }),
        meta({ property: 'og:description', content: description }),
        meta({ property: 'og:url', content: `${SITE_URL}/` }),
        meta({ property: 'og:image', content: image }),
        meta({ property: 'og:image:width', content: String(OG_IMAGE.width) }),
        meta({ property: 'og:image:height', content: String(OG_IMAGE.height) }),
        meta({ property: 'og:image:alt', content: `${title}: the opening screen of the site` }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
        meta({ name: 'twitter:title', content: title }),
        meta({ name: 'twitter:description', content: description }),
        meta({ name: 'twitter:image', content: image }),
        ...(x ? [meta({ name: 'twitter:creator', content: `@${x}` })] : []),
        { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(person).replace(/</g, '\\u003c'), injectTo: 'head' },
        { tag: 'style', children: HIDE, injectTo: 'head' },
        { tag: 'noscript', children: [{ tag: 'style', children: SHOW }], injectTo: 'head' },
      ];
      return { html: html.replace('<div id="root"></div>', `<div id="root">${pageText()}</div>`), tags };
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n` });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          `  <url><loc>${SITE_URL}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n`,
      });
    },
  };
}
