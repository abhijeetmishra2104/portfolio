import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdirSync, writeFileSync } from 'node:fs';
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

export default defineConfig({
  plugins: [react(), saveRenders()],
  server: { port: 5180 },
  build: { chunkSizeWarningLimit: 1600 },
});
