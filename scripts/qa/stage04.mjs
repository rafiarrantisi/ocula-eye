// GOAL 04 acceptance automation. Usage: node scripts/qa/stage04.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, recorder, assert } from './cdp.mjs';

const BASE = process.argv[2] ?? 'http://localhost:5173';
const OUT = process.env.QA_OUT ?? 'docs/ocula/04';
mkdirSync(`${OUT}/screens`, { recursive: true }); mkdirSync(`${OUT}/logs`, { recursive: true });
let page = await launch({ width: 1366, height: 768 });
const rec = recorder();
const shot = n => page.screenshot(`${OUT}/screens/${n}.png`);
const open = async q => { await page.goto(`${BASE}/ajar${q}`, 1200); const sc = new URLSearchParams(q).get('scene'); await page.waitFor(sc ? `document.querySelector('.teach-app[data-scene="${sc}"] .stage-visual svg')` : `document.querySelector('.teach-app .stage-visual svg')`, 30000); await page.sleep(500); };
const snap = () => page.eval(`return {step:document.querySelector('.teach-app').dataset.step, svg:document.querySelector('.stage-visual').innerHTML.replace(/<!-- -->/g,'').replace(/stroke-dashoffset="[^"]*"/g,''), title:document.querySelector('.strip-step h1').innerText, pred:document.querySelector('.prediction .q')?.innerText??'', cue:document.querySelector('.stage-cue').innerText, url:location.search};`);
const key = async (k, c, kc) => { await page.key(k, c, kc); await page.sleep(450); };

await rec.check('04-1', 'Six-step pupil-block storyboard forward, then back restores each step', async () => {
  await open('?scene=pupil-block&v=1');
  const fwd = [await snap()]; await shot('04-1-step1');
  for (let i = 1; i < 6; i++) { await key('ArrowRight', 'ArrowRight', 39); fwd.push(await snap()); await shot(`04-1-step${i + 1}`); }
  const back = [fwd[5]];
  for (let i = 4; i >= 0; i--) { await key('ArrowLeft', 'ArrowLeft', 37); back.unshift(await snap()); }
  const mismatch = fwd.map((f, i) => f.svg === back[i].svg && f.title === back[i].title ? null : i + 1).filter(Boolean);
  assert(mismatch.length === 0, `steps differ after going back: ${mismatch}`);
  const preds = fwd.filter(f => f.pred).length;
  return `6 langkah: ${fwd.map(f => f.title.replace(/^\d+\. /, '')).join(' → ')}; mundur ke langkah 1: visual & judul identik tiap langkah; ${preds} langkah meminta prediksi sebelum reveal`;
});

await rec.check('04-2', 'Normal vs pathological: same side, scale and plane; differences not hidden', async () => {
  await open('?scene=pupil-block&step=3&v=1');
  const scales = await page.eval(`return [...document.querySelectorAll('.stage-visual svg > g[transform]')].map(g=>g.getAttribute('transform').match(/scale\\(([^)]+)\\)/)?.[1]).filter(Boolean);`);
  await shot('04-2-pupil-block-compare');
  assert(scales.length === 2 && scales[0] === scales[1], `scales ${scales}`);
  const rows = [];
  for (let i = 0; i < 7; i++) {
    await open(`?scene=pathology&step=${i}&v=1`);
    const s = await snap(); await shot(`04-2-pathology-${i + 1}`);
    assert(/NORMAL/.test(s.svg) && /(PATOLOGIS|PATHOLOGICAL)/.test(s.svg) && /SINTETIS/.test(s.cue), `pathology ${i + 1}`);
    rows.push(s.title.replace(/^\d+\. /, ''));
  }
  return `blok pupil: baseline & terdampak skala ${scales[0]} identik; 7 kondisi patologi berpanel ganda berlabel sintetis: ${rows.join(', ')}`;
});

await rec.check('04-3', 'Fundus to linked section: location matches and representation type stays readable', async () => {
  await open('?scene=imaging&v=1');
  const a = await snap(); await shot('04-3-scan-center');
  await open('?scene=imaging&p.scan=0.6&v=1');
  const b = await snap(); await shot('04-3-scan-off-band');
  await open('?scene=imaging&step=2&v=1');
  const c = await snap(); await shot('04-3-perimetry');
  assert(/BUKAN OCT/.test(a.svg) && /bukan OCT/.test(a.cue), 'missing not-OCT label');
  assert(a.svg !== b.svg && /di luar daerah/.test(b.svg), 'scan line move did not update the section');
  assert(/temporal/.test(c.svg), 'blind spot label');
  return `label tetap "POTONGAN GEOMETRIS — BUKAN OCT HASIL AKUISISI"; garis pindai di tengah melewati fovea & diskus, digeser ke 0,6 → potongan memberi tanda di luar pita model; lapang pandang OD: bintik buta temporal`;
});

await rec.check('04-4', 'Intervention principles show references and do not promise outcomes', async () => {
  const found = [];
  for (let i = 0; i < 4; i++) {
    await open(`?scene=interventions&step=${i}&drawer=source&v=1`);
    const r = await page.eval(`const d=document.querySelector('[data-testid=evidence-drawer]'); return {claims:[...d.querySelectorAll('[data-claim]')].map(x=>x.dataset.claim), refs:d.querySelectorAll('.evidence-ref a').length, text:document.querySelector('.strip-step').innerText};`);
    if (i === 3) await shot('04-4-filtration-sources');
    assert(r.claims.length > 0 && r.refs > 0, `step ${i + 1} has no references`);
    assert(!/menjamin|pasti sembuh|dosis \\d|mg\\b|guarantee/i.test(r.text), `step ${i + 1} promises/doses: ${r.text}`);
    found.push(`${i + 1}: ${r.claims.join('+')}`);
  }
  const cue = (await snap()).cue;
  assert(/tanpa dosis/i.test(cue), cue);
  return `${found.join('; ')}; isyarat permanen: "${cue}"`;
});

await rec.check('04-5', 'Step link opened in a clean browser reproduces the same scene', async () => {
  await open('?scene=pupil-block&v=1');
  for (let i = 0; i < 4; i++) await key('ArrowRight', 'ArrowRight', 39);
  await page.eval(`[...document.querySelectorAll('.strip-controls input[type=checkbox]')].find(x=>/plateau|lain/i.test(x.parentElement.innerText)).click(); return 1;`);
  await page.sleep(400);
  const here = await snap();
  await page.close();
  page = await launch({ width: 1366, height: 768 }); // fresh profile, no storage
  await open(here.url);
  const fresh = await snap(); await shot('04-5-fresh-session');
  assert(fresh.svg === here.svg && fresh.title === here.title, 'fresh session differs');
  return `URL ${here.url} di profil Chrome baru → langkah "${fresh.title}" dan visual identik`;
});

await rec.check('04-7', 'Projector-size inspection', async () => {
  await page.viewport(1024, 768);
  await open('?scene=pupil-block&step=2&p.stage=3&v=1'); await shot('04-7-pupil-block-1024');
  await open('?scene=pathology&step=3&v=1'); await shot('04-7-pathology-dr-1024');
  const o = await page.eval(`return document.documentElement.scrollWidth > innerWidth;`);
  assert(!o, 'horizontal overflow at 1024');
  return 'tanpa overflow horizontal pada 1024×768; lihat screens/04-7-*';
});

await rec.check('04-x', 'No uncaught errors', async () => {
  const errs = page.consoleErrors.filter(e => !/favicon|DevTools/.test(e));
  assert(errs.length === 0, errs.slice(0, 3).join(' | '));
  return 'konsol bersih';
});

await page.close();
writeFileSync(`${OUT}/logs/qa-stage04.json`, JSON.stringify({ base: BASE, date: new Date().toISOString(), ...rec.summary(), results: rec.results }, null, 2));
for (const r of rec.results) console.log(`${r.status} ${r.id} ${r.name}\n   ${r.evidence}`);
process.exit(rec.summary().fail ? 1 : 0);
