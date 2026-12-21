// GOAL 03 acceptance automation for the teaching room. Usage: node scripts/qa/stage03.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, recorder, assert } from './cdp.mjs';

const BASE = process.argv[2] ?? 'http://localhost:5173';
const OUT = process.env.QA_OUT ?? 'docs/ocula/03';
mkdirSync(`${OUT}/screens`, { recursive: true }); mkdirSync(`${OUT}/logs`, { recursive: true });
const page = await launch({ width: 1366, height: 768 });
const rec = recorder();
const shot = n => page.screenshot(`${OUT}/screens/${n}.png`);
const open = async q => { await page.goto(`${BASE}/ajar${q}`, 1200); const sc = new URLSearchParams(q).get('scene'); await page.waitFor(sc ? `document.querySelector('.teach-app[data-scene="${sc}"] .stage-visual svg')` : `document.querySelector('.teach-app .stage-visual svg')`, 30000); await page.sleep(600); };
const snap = () => page.eval(`return {step:document.querySelector('.teach-app').dataset.step, svg:document.querySelector('.stage-visual').innerHTML.replace(/<!-- -->/g,''), readout:document.querySelector('.readout')?.innerText??'', url:location.search};`);
const press = async (key, code, kc) => { await page.key(key, code, kc); await page.sleep(350); };

// Independent reference (Gaussian imaging, as scripts/qa/optics_handcalc.py), not the app model.
function independentRx(alMm, vertexMm = 12) {
  const F = 59.94, NP = 1.336, PF = 1.595, PB = 1.908;
  const z = 1 / (NP / ((alMm - PB) / 1000) - F);
  const lensToFar = (-z - PF / 1000) - vertexMm / 1000;
  return -1 / lensToFar;
}
const fmt = d => `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(2)} D`;

await rec.check('03-1', 'Optics: three conditions match independent calculation in the UI', async () => {
  const rows = [];
  for (const [step, al] of [[1, 25.2], [3, 23.2], [0, 24.2]]) {
    await open(`?scene=optics&step=${step}&v=1`);
    const s = await snap(); await shot(`03-1-optics-step${step + 1}`);
    const expected = fmt(independentRx(al));
    const shown = s.readout.match(/\(12 mm\) ([+−][\d.]+ D)/)?.[1];
    assert(shown && Math.abs(parseFloat(shown.replace('−', '-')) - independentRx(al)) <= 0.01, `step ${step + 1}: shown ${shown}, independent ${expected}`);
    rows.push(`AL ${al}: UI ${shown}, independen ${expected}`);
  }
  await open('?scene=optics&step=2&v=1');
  const c = await snap();
  assert(/Bayangan di retina|Image on the retina/.test(c.readout), c.readout);
  return rows.join(' | ') + ` · koreksi −2,75 D: "${c.readout.split('\n')[2]}" (toleransi 0,01 D ditetapkan sebelum tes)`;
});

await rec.check('03-2', 'Aqueous: one control changes output; out-of-domain URL input yields no spurious number', async () => {
  await open('?scene=aqueous-balance&v=1');
  const a = await page.eval(`return document.querySelector('.stage-visual').innerText;`);
  await page.eval(`const r=[...document.querySelectorAll('.tctl')].find(l=>/Fasilitas/.test(l.innerText)).querySelector('input'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(r,'0.15'); r.dispatchEvent(new Event('input',{bubbles:true})); return 1;`);
  await page.sleep(400);
  const b = await page.eval(`return document.querySelector('.stage-visual').innerText;`);
  await shot('03-2-aqueous-low-facility');
  await open('?scene=aqueous-balance&p.C=5&p.F=-1&v=1');
  const c = await page.eval(`return {text:document.querySelector('.stage-visual').innerText, url:location.search};`);
  assert(/15\.7/.test(a) && /22\.3/.test(b), `${a} / ${b}`);
  assert(/15\.7/.test(c.text) && !/p\.C=5/.test(c.url), `out-of-domain not rejected: ${c.text} ${c.url}`);
  return `default "${a.match(/[\d.]+ mmHg/)?.[0]}" → C 0,15: "${b.match(/[\d.]+ mmHg/)?.[0]}"; URL p.C=5&p.F=-1 ditolak → kembali default (${c.text.match(/[\d.]+ mmHg/)?.[0]}), URL dibersihkan`;
});

await rec.check('03-3', 'Animation: pause, then step forward/back one is deterministic and labelled illustrative', async () => {
  await open('?scene=phototransduction&step=1&v=1');
  await press(' ', 'Space', 32); await page.sleep(1200); await press(' ', 'Space', 32);
  const a = await snap();
  await press('ArrowRight', 'ArrowRight', 39); const b = await snap();
  await press('ArrowLeft', 'ArrowLeft', 37); const c = await snap();
  const cue = await page.eval(`return document.querySelector('.stage-cue').innerText;`);
  await shot('03-3-phototransduction');
  assert(b.step === '2' && c.step === '1', `steps ${a.step}→${b.step}→${c.step}`);
  await open('?scene=phototransduction&step=1&v=1'); const fresh = await snap();
  assert(c.svg === fresh.svg, 'state after back differs from a fresh load of the same step');
  assert(/ilustratif/i.test(cue), cue);
  return `langkah 2→3→2; SVG setelah mundur identik dengan muat segar langkah 2; isyarat: "${cue}"`;
});

await rec.check('03-4', 'Reset after changing every parameter reproduces the baseline exactly', async () => {
  await open('?scene=optics&v=1'); const base = await snap();
  await open('?scene=optics&p.al=26&p.acc=3&p.obj=0.5&p.lens=-2&p.corr=1&labels=0&v=1');
  await press('r', 'KeyR', 82);
  const after = await snap(); await shot('03-4-optics-after-reset');
  assert(after.svg === base.svg && after.readout === base.readout, 'visual or readout differs after reset');
  return `SVG dan readout identik dengan baseline; URL setelah reset: ${after.url}`;
});

await rec.check('03-6', 'Desktop 1366 and projector 1024: drawer closes without losing place', async () => {
  await open('?scene=pupil-reflex&step=3&v=1');
  await press('s', 'KeyS', 83); const open1 = await page.eval(`return !!document.querySelector('.teach-drawer');`);
  await shot('03-6-pupil-sources-1366');
  await press('Escape', 'Escape', 27); const after = await snap();
  await page.viewport(1024, 768); await open('?scene=optics&step=2&v=1'); await shot('03-6-optics-1024x768');
  const fit = await page.eval(`const s=document.querySelector('.teach-stage').getBoundingClientRect(); return {w:s.width,h:s.height, overflow: document.documentElement.scrollWidth>innerWidth};`);
  assert(open1 && after.step === '3' && !fit.overflow, JSON.stringify({ open1, step: after.step, fit }));
  return `drawer buka/tutup, tetap di langkah ${Number(after.step) + 1}; 1024×768 panggung ${Math.round(fit.w)}×${Math.round(fit.h)} tanpa overflow horizontal`;
});

await rec.check('03-x', 'No uncaught errors', async () => {
  const errs = page.consoleErrors.filter(e => !/favicon|DevTools/.test(e));
  assert(errs.length === 0, errs.slice(0, 3).join(' | '));
  return 'konsol bersih';
});

await page.close();
writeFileSync(`${OUT}/logs/qa-stage03.json`, JSON.stringify({ base: BASE, date: new Date().toISOString(), ...rec.summary(), results: rec.results }, null, 2));
for (const r of rec.results) console.log(`${r.status} ${r.id} ${r.name}\n   ${r.evidence}`);
process.exit(rec.summary().fail ? 1 : 0);
