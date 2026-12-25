// Rebuilds public/scene from nothing: node scripts/assets/street/make.mjs <work folder> [samples per half = 56] [--dry]
// STREET_TOOLS must point at a folder with three, three-mesh-bvh and esbuild (see render.mjs); python needs numpy, opencv and pillow.
// Takes roughly an hour on a Vega 8. Nothing is downloaded and no photograph is used.
//   build.mjs   scene geometry, materials and lights (scene.js, buildings.js, details.js, vehicles.js, people.js)
//   render.mjs  path tracing (tracer.js) and noise filter (denoise.js), linear float images in the work folder
//   finish.mjs  veiling luminance (veil.js) and street.json          post.py, walk.py  encoding
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMERA } from './scene.js';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../../..'), [work, n = '56'] = process.argv.slice(2).filter(a => !a.startsWith('--')), dry = process.argv.includes('--dry'), N = Number(n), OUT = join(root, 'public/scene'), EXPOSURE = { day: .00013, night: .16 }, SUN = [.58, .46, .67], tan = d => Math.tan(d * Math.PI / 180);
const run = (cmd, ...a) => { console.log('>', cmd, ...a.map(x => (x.length > 60 ? `...${x.slice(-50)}` : x))); if (!dry && spawnSync(cmd, a, { stdio: 'inherit', cwd: root }).status) process.exit(1); }, node = (f, ...a) => run(process.execPath, '--max-old-space-size=1300', join(here, f), ...a), job = (name, j) => { const f = join(work, `job-${name}.json`); if (!dry) writeFileSync(f, JSON.stringify({ work, ...j })); node('render.mjs', f); };
export const view = (t, hfov = CAMERA.hfov) => ({ night: t === 'night', eye: CAMERA.eye, pitch: CAMERA.pitch * Math.PI / 180, tanX: tan(hfov / 2), tanY: tan(hfov / 2) * 9 / 16, sun: SUN.map(x => x / Math.hypot(...SUN)), sunCol: [92000, 74000, 52000], bounce: 7 }), halves = (scene, out, o) => ['A', 'B'].map((h, i) => ({ scene, out: out + h, seed: i * 100000, ...o })), pair = (out, opt) => ({ a: out + 'A', b: out + 'B', out, opt });
for (const t of ['day', 'night']) { node('build.mjs', work, t); job(t, { shots: [...halves(t, `f-${t}`, { ...view(t), w: 2048, h: 1152, spp: t === 'night' ? Math.round(N * 1.3) : N }), { ...view(t, 120), scene: t, out: `f-${t}-wide`, w: 384, h: 216, spp: 48, only: ['color'] }], clean: [pair(`f-${t}`, { levels: 4, k: 2.2 })] }); run('python', join(here, 'post.py'), 'still', work, `f-${t}`, join(OUT, `street-${t}.webp`), String(EXPOSURE[t]), t === 'day' ? '87' : '84'); }
run('python', join(here, 'post.py'), 'depth', work, 'f-day', join(OUT, 'street-depth.webp')); node('finish.mjs', work, OUT, 'f-day', 'f-night', String(EXPOSURE.day), String(EXPOSURE.night));
for (const t of ['day', 'night']) {
  node('build.mjs', work, t, 'walk'); const names = [`${t}-lite`, ...Array.from({ length: 12 }, (_, i) => `${t}-walk${i}`)], mask = s => (dry || s.endsWith('lite') ? 1e9 : JSON.parse(readFileSync(join(work, `${s}.json`), 'utf8')).mask);
  job(`walk-${t}`, { shots: names.flatMap(s => halves(s, `w-${s}`, { ...view(t), w: 2048, h: 1152, crop: [1024 - 310, 1152 - (576 - 172 + 320), 420, 320], spp: 40, bounce: 6, mask: mask(s) })), clean: names.map(s => pair(`w-${s}`, { levels: 4, k: 1.8 })) });
  const foot = dry ? 0 : JSON.parse(readFileSync(join(OUT, 'street.json'), 'utf8')).walker.ground.inCell * 320; run('python', join(here, 'walk.py'), work, t, String(EXPOSURE[t]), join(OUT, `walker-${t}.webp`), foot.toFixed(1));
}
