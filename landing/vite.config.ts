import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { seo } from './vite.seo';

/** Dev only: lets the /?portrait page save its render to scripts/out/. */
function saveRenders(): Plugin {
  return {
    name: 'save-renders',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__save', (req, res) => {
        if (req.method !== 'POST') return void res.writeHead(405).end();
        const name = basename(new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? 'render.png');
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          const dir = resolve(import.meta.dirname, 'scripts/out');
          mkdirSync(dir, { recursive: true });
          writeFileSync(resolve(dir, name), Buffer.concat(chunks));
          res.writeHead(200).end('ok');
        });
      });
    },
  };
}

/** Builds never ship the dev test tones, even though they sit in public/. */
function dropLocalAudio(): Plugin {
  let outDir = 'dist';
  return {
    name: 'drop-local-audio',
    apply: 'build',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      for (const d of ['audio/dev']) rmSync(resolve(outDir, d), { recursive: true, force: true });
    },
  };
}

/**
 * Tells index.html which scripts each view loads after the first one (the 3D
 * story's, or the simple view's hero), so the page can start fetching them at
 * once instead of after the first script has run. See the script in index.html.
 */
function preloadChunks(): Plugin {
  return {
    name: 'preload-chunks',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const chunks = Object.values(ctx.bundle ?? {}).filter((c) => c.type === 'chunk');
        const entry = chunks.find((c) => c.isEntry);
        // A lazily loaded module's own script, and every script it imports that the page has not loaded already.
        const needs = (module: string) => {
          const start = chunks.find((c) => c.isDynamicEntry && c.facadeModuleId?.endsWith(module));
          if (!start) throw new Error(`preload-chunks: no script for ${module}`);
          const seen = new Set<string>();
          const walk = (name: string) => {
            if (seen.has(name) || name === entry?.fileName) return;
            seen.add(name);
            for (const dep of chunks.find((c) => c.fileName === name)?.imports ?? []) walk(dep);
          };
          walk(start.fileName);
          return [...seen].map((name) => `/${name}`);
        };
        const lists = { story: needs('/three/Experience.tsx'), simple: needs('/ui/StaticHero.tsx') };
        if (!html.includes('/*@chunks*/ { story: [], simple: [] }')) throw new Error('preload-chunks: index.html has no place for the list');
        return html.replace('/*@chunks*/ { story: [], simple: [] }', JSON.stringify(lists));
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), seo(), saveRenders(), dropLocalAudio(), preloadChunks()],
  server: { port: 5180 },
  build: { chunkSizeWarningLimit: 1600 },
});
