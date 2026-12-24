// Saves what GitHub says now into src/data/github.json: the copy the site shows
// before the live answer arrives, when it cannot be had, and to readers without
// scripts. Run at every deploy (see vercel.json) and by hand with
// `node scripts/snapshot-github.mjs`. It never fails a build: if GitHub cannot
// be read in full, the copy already saved is kept.
import { writeFileSync } from 'node:fs';
import { GET } from '../../api/github.mjs';

const file = new URL('../src/data/github.json', import.meta.url);
try {
  const fresh = await (await GET()).json();
  if (fresh.repos && fresh.year) {
    writeFileSync(file, JSON.stringify({ at: fresh.at, repos: fresh.repos, year: fresh.year }) + '\n');
    console.log(`github snapshot: ${fresh.repos.count} repositories, ${fresh.year.counts.length} days from ${fresh.year.from}`);
  } else {
    console.warn(`github snapshot kept as it was: ${(fresh.failed ?? []).join('; ')}`);
  }
} catch (e) {
  console.warn(`github snapshot kept as it was: ${e instanceof Error ? e.message : e}`);
}
