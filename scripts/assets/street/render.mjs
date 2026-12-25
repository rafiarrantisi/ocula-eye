// Renders the street scene by path tracing on the GPU of this machine, headless.
//   STREET_TOOLS=<folder> node scripts/assets/street/render.mjs <job.json>
// Needs three (0.187 or later), three-mesh-bvh and esbuild. They are asset tools, not project dependencies:
// install them in any folder (npm i three three-mesh-bvh esbuild) and point STREET_TOOLS at it.
// job: { work: folder with scene files, also receives raw float images, shots: [{ scene, out, ...options of Tracer.render }] }
import { createServer } from 'node:http';
import { createReadStream, createWriteStream, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from '../../qa/cdp.mjs';
const here = dirname(fileURLToPath(import.meta.url)), tools = resolve(process.env.STREET_TOOLS ?? '.'), req = createRequire(join(tools, 'x.js')), esbuild = await import(pathToFileURL(req.resolve('esbuild')).href), job = JSON.parse(readFileSync(process.argv[2], 'utf8')), font = join(here, '../../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2');
const js = (await esbuild.build({ entryPoints: [join(here, 'page.js')], bundle: true, write: false, format: 'iife', nodePaths: [join(tools, 'node_modules')] })).outputFiles[0].text;
const html = `<!doctype html><meta charset=utf-8><style>@font-face{font-family:"Plus Jakarta Sans Variable";src:url(/font.woff2);font-weight:200 800}</style><canvas width=64 height=64></canvas><span style="font-family:'Plus Jakarta Sans Variable'">x</span><script src=/page.js></script>`;
const srv = createServer((q, r) => { const u = decodeURIComponent(q.url); if (q.method === 'POST' && u.startsWith('/save/')) { q.pipe(createWriteStream(join(job.work, u.slice(6) + '.f32'))).on('finish', () => r.end('ok')); return; } if (u === '/') r.end(html); else if (u === '/page.js') { r.setHeader('content-type', 'text/javascript; charset=utf-8'); r.end(js); } else if (u === '/font.woff2') r.end(readFileSync(font)); else if (u.startsWith('/work/')) createReadStream(join(job.work, u.slice(6))).on('error', () => { r.statusCode = 404; r.end(); }).pipe(r); else { r.statusCode = 404; r.end(); } }).listen(0);
await new Promise(r => srv.on('listening', r)); const p = await launch({ width: 400, height: 300, extraArgs: ['--disable-gpu-watchdog', `--use-angle=${process.env.STREET_ANGLE ?? 'gl'}`] }); let code = 0;
try {
  await p.goto(`http://localhost:${srv.address().port}/`, 300); let cur = '';
  for (const s of job.shots ?? []) { if (s.scene !== cur) { const t = Date.now(); console.log(s.scene, await p.eval(`return await load(${JSON.stringify(s.scene)})`), Date.now() - t, 'ms'); cur = s.scene; } await p.eval(`window.done=null;shoot(${JSON.stringify(s)},${JSON.stringify(s.out)}).then(r=>{window.done=r},e=>{window.done={error:String(e)}});return 1`); let last = Date.now(); for (;;) { await p.sleep(400); const d = await p.eval('return window.done'); if (d) { if (d.error) throw new Error(d.error); writeFileSync(join(job.work, s.out + '.meta'), JSON.stringify({ ...s, ...d })); console.log(s.out, JSON.stringify(d)); break; } if (Date.now() - last > 12000) { last = Date.now(); console.log('  ', await p.eval('return window.progress')); } } }
  for (const c of job.clean ?? []) { const t = Date.now(), d = await p.eval(`return await clean(${JSON.stringify(c.a)},${JSON.stringify(c.b)},${JSON.stringify(c.out)},${JSON.stringify(c.opt ?? {})})`); writeFileSync(join(job.work, c.out + '.meta'), JSON.stringify(d)); console.log(c.out, 'denoised', Date.now() - t, 'ms'); }
} catch (e) { console.error(String(e).slice(0, 3000)); code = 1; }
for (const e of new Set(p.consoleErrors)) console.error('console ·', String(e).slice(0, 1500)); await p.close(); srv.close(); process.exit(code);
