// Gallery thumbnails and the no-WebGL fallback, captured from the built app itself
// so they can never drift from what the lecturer sees. Transparent, so they sit on either canvas.
//   npm run build:static && node scripts/qa/static-server.mjs &   then   node scripts/assets/posters.mjs [port] [topic ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from '../qa/cdp.mjs';
import { allScenes } from '../../content/scenes/index.ts';

const port = process.argv[2] ?? 4173, W = 1280, H = 800, OUT = 'public/posters', BEST = { pathology: 3, 'pupil-block': 1, 'dr-mechanism': 1, 'pupil-reflex': 1, 'visual-pathway': 0, interventions: 2, glaucoma: 1, 'patient-view': 0, 'retinal-flow': 3, 'pupil-dynamics': 3, 'eye-movement': 0, 'live-retina': 2 }, only = process.argv.slice(3);
// own-eyes is drawn outside the canvas, so its poster is a hand-made picture of the blind spot test
const jobs = [...allScenes.filter(s => s.id !== 'own-eyes').map(s => [s.id, s.id === 'atlas' ? '/' : '/ajar', s.id === 'atlas' ? '?v=1' : `?scene=${s.id}&step=${BEST[s.id] ?? 0}&v=1`]), ['orbit', '/', '?p.ctx=orbit&v=1']].filter(([id]) => !only.length || only.includes(id));
mkdirSync(OUT, { recursive: true });
const p = await launch({ width: W, height: H });
await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await p.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
await p.goto(`http://localhost:${port}/?v=1`, 30); await p.waitFor('document.querySelector(".oc")?.dataset.status==="ready"', 30000);
await p.eval(`const s=document.createElement('style');s.textContent='html,body,.oc,.oc-stage{background:none!important}.oc>*:not(.oc-stage),.oc-stage>*:not(canvas),.lb,.oc-lines{visibility:hidden!important}';document.head.append(s)`);
let total = 0;
for (const [name, path, search] of jobs) {
  const id = name === 'orbit' ? 'atlas' : name;
  await p.eval(`ocula.open('${path}','${search}&labels=0')`); await p.sleep(400);
  await p.waitFor(`document.querySelector(".oc").dataset.status==="ready"&&ocula.id==="${id}"`, 20000);
  // fill the frame: no labels or panels to leave room for
  await p.eval(`const s=ocula.stage;s.setInsets({left:24,right:24,top:24,bottom:24},{l:0,r:0},0);ocula.recentre()`); await p.sleep(250);
  await p.waitFor('ocula.stage.samplesDone>=40', 20000);
  for (const [suffix, scale, quality] of [['', 1, 82], ['-s', .375, 80]]) { const r = await p.send('Page.captureScreenshot', { format: 'webp', quality, clip: { x: 0, y: 0, width: W, height: H, scale } }), b = Buffer.from(r.data, 'base64'); total += b.length; writeFileSync(`${OUT}/${name}${suffix}.webp`, b); }
}
await p.close(); console.log(`${jobs.length} posters, ${Math.round(total / 1024)} KB`); process.exit(0);
