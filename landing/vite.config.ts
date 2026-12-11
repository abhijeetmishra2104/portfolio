import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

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

/**
 * Builds never ship the local-only playlist or the dev test tones, even though
 * they sit in public/ on this machine.
 */
function dropLocalAudio(): Plugin {
  let outDir = 'dist';
  return {
    name: 'drop-local-audio',
    apply: 'build',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      for (const d of ['audio/local', 'audio/dev']) rmSync(resolve(outDir, d), { recursive: true, force: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), saveRenders(), dropLocalAudio()],
  server: { port: 5180 },
  build: { chunkSizeWarningLimit: 1600 },
});
