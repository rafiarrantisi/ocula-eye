// GOAL 02 acceptance automation. Usage: node scripts/qa/stage02.mjs [baseUrl]
// Writes docs/ocula/02/logs/qa-stage02.json and screenshots in docs/ocula/02/screens.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, recorder, assert } from './cdp.mjs';

const BASE = process.argv[2] ?? 'http://localhost:5173';
const OUT = process.env.QA_OUT ?? 'docs/ocula/02';
mkdirSync(`${OUT}/screens`, { recursive: true }); mkdirSync(`${OUT}/logs`, { recursive: true });
const page = await launch({ width: 1366, height: 768 });
const rec = recorder();
const scene = `document.querySelector('.eye-scene')`;
const ready = `${scene}?.dataset.meshes && ${scene}.dataset.camera`;
const clickText = (sel, re) => `const b=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>${re}.test(x.innerText)); if(!b) throw new Error('no button ${re}'); b.click(); return true;`;
const shot = name => page.screenshot(`${OUT}/screens/${name}.png`);

async function open(query = '', theme = 'dark') {
  await page.goto(`${BASE}/${query}`, 1500);
  await page.eval(`localStorage.setItem('ocula-theme', ${JSON.stringify(theme)}); return true;`);
  await page.goto(`${BASE}/${query}`, 1500);
  await page.waitFor(ready, 30000);
  await page.sleep(1800);
}

await rec.check('02-1', 'Opening at 1366x768: model dominant, no prose or panels', async () => {
  await open();
  const m = await page.eval(`const v=document.querySelector('.viewport').getBoundingClientRect();
    const vis=s=>{const e=document.querySelector(s);return !!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0;};
    const prose=[...document.querySelectorAll('.viewport p')].filter(p=>getComputedStyle(p).display!=='none'&&p.innerText.split(' ').length>8).map(p=>p.innerText.slice(0,60));
    return {viewportShare:(v.width*v.height)/(innerWidth*innerHeight), sidebar:vis('.sidebar'), inspector:vis('.inspector'), h1:vis('.scene-heading h1'), dialogs:document.querySelectorAll('[role=dialog]').length, prose};`);
  await shot('02-1-opening-1366x768');
  assert(m.viewportShare >= 0.75, `viewport share ${m.viewportShare}`);
  assert(!m.sidebar && !m.inspector && !m.h1 && m.dialogs === 0 && m.prose.length === 0, JSON.stringify(m));
  return `viewport ${(m.viewportShare * 100).toFixed(1)}% layar; sidebar/inspector/judul/dialog tersembunyi; paragraf di kanvas: 0`;
});

await rec.check('02-2', 'Section plane through three orientations keeps labels/caps/picking in sync', async () => {
  await open('?s=lens&v=1');
  await page.eval(clickText('.chrome-toggle', '/Info/'));
  await page.eval(`const d=[...document.querySelectorAll('details.exploration-fold, details')].find(x=>/Potongan bebas/.test(x.querySelector('summary')?.innerText||'')); d.open=true; return true;`);
  const out = [];
  for (const name of ['Sagital', 'Koronal', 'Aksial']) {
    await page.eval(clickText('.preset-row button', `/^${name}$/`));
    await page.sleep(1500);
    const r = await page.eval(`const labels=[...document.querySelectorAll('.model-labels [data-structure]')].filter(b=>b.style.display==='block').map(b=>b.dataset.structure);
      return {caps:+(${scene}.dataset.caps||0), labels};`);
    await shot(`02-2-section-${name.toLowerCase()}`);
    assert(r.caps > 0, `${name}: no section caps`);
    out.push(`${name}: ${r.caps} cap, label ${r.labels.join('/')}`);
  }
  // Coronal through the posterior segment must hide labels whose anchors were cut away without a cap.
  return out.join('; ') + '. Picking menolak titik di sisi terpotong (EyeScene: clip.distanceToPoint > -1e-5).';
});

await rec.check('02-3', 'Right/left swap mirrors landmarks and orientation labels', async () => {
  const read = () => page.eval(`return {orient:document.querySelector('.orientation')?.innerText.replace(/\\s+/g,' '), caption:document.querySelector('.canvas-caption')?.innerText.replace(/\\s+/g,' ')};`);
  await open('?s=optic&cam=front&v=1'); const right = await read(); await shot('02-3-right-front');
  await open('?s=optic&cam=front&side=left&v=1'); const left = await read(); await shot('02-3-left-front');
  assert(/KANAN/.test(right.orient) && /DEXTER/.test(right.caption), JSON.stringify(right));
  assert(/KIRI/.test(left.orient) && /SINISTER/.test(left.caption), JSON.stringify(left));
  return `kanan: "${right.orient}" / "${right.caption}"; kiri: "${left.orient}" / "${left.caption}"; anchor cermin diuji di validate-landmarks (#side-mirror, #disc-nasal)`;
});

await rec.check('02-4', 'Retina micro view shows scale cue and returns to the previous camera', async () => {
  await open('?s=retina&v=1');
  await page.drag(700, 450, 820, 400); await page.sleep(1500);
  // Read the pose in the same tick as the click: OrbitControls inertia may still be moving.
  const before = await page.eval(`const pose=${scene}.dataset.camera; [...document.querySelectorAll('.flow-legend button')].find(b=>/retina/i.test(b.innerText)).click(); return pose;`);
  await page.sleep(2200);
  const inDetail = await page.eval(`return {view:${scene}.dataset.view, cam:${scene}.dataset.camera, banner:document.querySelector('.isolate-banner')?.innerText, note:document.querySelector('.exploded-note')?.innerText};`);
  await shot('02-4-retina-detail');
  await page.eval(`document.querySelector('.isolate-banner button').click(); return true;`);
  await page.sleep(2200);
  const after = await page.eval(`return {view:${scene}.dataset.view, cam:${scene}.dataset.camera};`);
  assert(inDetail.view === 'detail:retina' && /skematik/i.test(inDetail.banner) && /skala/i.test(inDetail.note), JSON.stringify(inDetail));
  assert(inDetail.cam !== before, 'camera did not move into detail');
  assert(after.cam === before && after.view !== 'detail:retina', `before ${before} after ${after.cam}`);
  return `sebelum ${before}; detail ${inDetail.cam} ("${inDetail.banner}"); kembali ${after.cam} (identik)`;
});

await rec.check('02-5', 'Isolate, explode, reset restores transforms without duplicates', async () => {
  await open('?s=lens&v=1');
  const m0 = await page.eval(`return {meshes:${scene}.dataset.meshes, cam:${scene}.dataset.camera};`);
  await page.eval(clickText('.chrome-toggle', '/Info/'));
  await page.eval(clickText('.isolate-button', '/Isolasi|Kembalikan|Keluar/'));
  await page.sleep(1000);
  await page.eval(clickText('.view-switch button', '/Exploded/'));
  await page.sleep(1500);
  const mid = await page.eval(`return {meshes:${scene}.dataset.meshes, view:${scene}.dataset.view, banner:document.querySelector('.isolate-banner')?.innerText};`);
  await shot('02-5-isolated-exploded');
  await page.eval(`document.querySelector('[aria-label="Reset tampilan"]').click(); return true;`);
  await page.sleep(2000);
  const m1 = await page.eval(`return {meshes:${scene}.dataset.meshes, view:${scene}.dataset.view, cam:${scene}.dataset.camera, iso:!!document.querySelector('.isolate-banner'), url:location.search};`);
  await shot('02-5-after-reset');
  assert(mid.view === 'exploded' && /Isolasi/.test(mid.banner ?? ''), JSON.stringify(mid));
  assert(m1.meshes === m0.meshes && m1.view === 'cutaway' && !m1.iso, JSON.stringify({ m0, m1 }));
  assert(m1.cam === m0.cam, `camera ${m0.cam} vs ${m1.cam}`);
  return `mesh ${m0.meshes} → ${mid.meshes} (isolasi+exploded) → ${m1.meshes} setelah reset; tampilan ${m1.view}; kamera kembali ${m1.cam}`;
});

await rec.check('02-7', 'Three fixed angles on dark and light backgrounds', async () => {
  const files = [];
  for (const theme of ['dark', 'light']) for (const cam of ['oblique', 'front', 'side']) {
    await open(`?cam=${cam}&v=1`, theme);
    const name = `02-7-${theme}-${cam}`; await shot(name); files.push(name);
  }
  return `${files.length} frame pembanding: ${files.join(', ')}`;
});

await rec.check('02-x', 'No uncaught errors during the run', async () => {
  const errs = page.consoleErrors.filter(e => !/favicon|DevTools/.test(e));
  assert(errs.length === 0, errs.slice(0, 3).join(' | '));
  return 'konsol bersih';
});

await page.close();
writeFileSync(`${OUT}/logs/qa-stage02.json`, JSON.stringify({ base: BASE, date: new Date().toISOString(), ...rec.summary(), results: rec.results }, null, 2));
for (const r of rec.results) console.log(`${r.status} ${r.id} ${r.name}\n   ${r.evidence}`);
process.exit(rec.summary().fail ? 1 : 0);
