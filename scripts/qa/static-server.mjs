// Serves dist/static the way Vercel does with `cleanUrls: true`, so the exact
// deployable output can be tested locally. Usage: node scripts/qa/static-server.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const ROOT = resolve(process.env.OCULA_ROOT ?? 'dist/static');
const PORT = Number(process.argv[2] ?? 4173);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.rsc': 'text/x-component', '.woff2': 'font/woff2', '.txt': 'text/plain' };

async function file(p) { try { const s = await stat(p); return s.isFile() ? p : null; } catch { return null; } }

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const rel = normalize(decodeURIComponent(url.pathname)).replace(/^([\\/])+/, '');
  if (rel.includes('..')) { res.writeHead(400).end(); return; }
  const base = join(ROOT, rel);
  const hit = (await file(base)) ?? (!extname(rel) ? (await file(`${base}.html`)) ?? (await file(join(base, 'index.html'))) : null);
  const target = hit ?? join(ROOT, '404.html');
  const body = await readFile(target).catch(() => Buffer.from('not found'));
  res.writeHead(hit ? 200 : 404, { 'content-type': TYPES[extname(target)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(body);
}).listen(PORT, () => console.log(`static server on http://localhost:${PORT} (root ${ROOT})`));
