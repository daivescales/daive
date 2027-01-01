import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fill } from './src/parts.js';

// `npm run dev` answers /api/apply with the same function Vercel runs
const api = { name: 'api', configureServer(s) { s.middlewares.use('/api/apply', (req, res) => {
  let raw = ''; req.on('data', d => raw += d); req.on('end', async () => {
    try { req.body = JSON.parse(raw || '{}'); } catch { req.body = {}; }
    res.status = c => (res.statusCode = c, res); res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    (await import('./api/apply.js')).default(req, res);
  });
}); s.middlewares.use((req, _, n) => { if (req.url === '/privacy') req.url = '/privacy.html'; if (req.url === '/apply') req.url = '/'; n(); }); } };
const pieces = { name: 'pieces', transformIndexHtml: { order: 'pre', handler: fill } };
export default defineConfig({ plugins: [api, pieces], build: { target: 'es2022', rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), privacy: resolve(import.meta.dirname, 'privacy.html'), missing: resolve(import.meta.dirname, '404.html') } } } });
