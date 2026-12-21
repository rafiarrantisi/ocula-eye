// GOAL 05 acceptance automation. Usage: node scripts/qa/stage05.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, recorder, assert } from './cdp.mjs';

const BASE = process.argv[2] ?? 'http://localhost:5173';
const OUT = process.env.QA_OUT ?? 'docs/ocula/05';
mkdirSync(`${OUT}/screens`, { recursive: true }); mkdirSync(`${OUT}/logs`, { recursive: true });
const page = await launch({ width: 1366, height: 768 });
const rec = recorder();
const shot = n => page.screenshot(`${OUT}/screens/${n}.png`);
const open = async q => {
  await page.goto(`${BASE}/ajar${q}`, 1200);
  const scene = new URLSearchParams(q).get('scene');
  await page.waitFor(scene ? `document.querySelector('.teach-app[data-scene="${scene}"] .stage-visual svg')` : `document.querySelector('.teach-app .stage-visual svg')`, 30000);
  await page.sleep(400);
};
const svg = () => page.eval(`return document.querySelector('.stage-visual').innerHTML.replace(/<!-- -->/g,'').replace(/stroke-dashoffset="[^"]*"/g,'');`);
const key = async (k, c, kc, mods) => { if (mods) { await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: c, windowsVirtualKeyCode: kc, modifiers: mods }); await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: c, windowsVirtualKeyCode: kc, modifiers: mods }); } else await page.key(k, c, kc); await page.sleep(350); };

// Independent reference written from the clinical rules (not imported from the app).
const EXPECT = {
  'optic-nerve-R': ['OD:left:upper', 'OD:left:lower', 'OD:right:upper', 'OD:right:lower'],
  'optic-nerve-L': ['OS:left:upper', 'OS:left:lower', 'OS:right:upper', 'OS:right:lower'],
  chiasm: ['OD:right:upper', 'OD:right:lower', 'OS:left:upper', 'OS:left:lower'],
  'optic-tract-R': ['OS:left:upper', 'OS:left:lower', 'OD:left:upper', 'OD:left:lower'],
  'optic-tract-L': ['OS:right:upper', 'OS:right:lower', 'OD:right:upper', 'OD:right:lower'],
  'meyer-R': ['OS:left:upper', 'OD:left:upper'], 'meyer-L': ['OS:right:upper', 'OD:right:upper'],
  'parietal-R': ['OS:left:lower', 'OD:left:lower'], 'parietal-L': ['OS:right:lower', 'OD:right:lower'],
  'occipital-R': ['OS:left:upper', 'OS:left:lower', 'OD:left:upper', 'OD:left:lower'],
  'occipital-L': ['OS:right:upper', 'OS:right:lower', 'OD:right:upper', 'OD:right:lower'],
};

await rec.check('05-1', 'Lesion fixtures on both sides: every panel matches the independent reference', async () => {
  const rows = [];
  for (const [lesion, exp] of Object.entries(EXPECT)) {
    await open(`?scene=visual-pathway&p.lesion=${lesion}&v=1`);
    const lost = await page.eval(`return [...document.querySelectorAll('[data-quadrant][data-lost="1"]')].map(q=>q.dataset.quadrant).sort();`);
    assert(JSON.stringify(lost) === JSON.stringify([...exp].sort()), `${lesion}: ${lost}`);
    rows.push(lesion);
    if (['chiasm', 'optic-tract-L', 'meyer-R'].includes(lesion)) await shot(`05-1-${lesion}`);
  }
  return `${rows.length} lesi (kanan & kiri) cocok dengan tabel acuan independen untuk 8 kuadran OS/OD`;
});

await rec.check('05-2', 'Change gaze and reset: both eyes and diagram stay in sync', async () => {
  await open('?scene=motility&v=1'); const base = await svg();
  await open('?scene=motility&step=1&v=1');
  await page.eval(`const s=[...document.querySelectorAll('.tctl select')].find(x=>[...x.options].some(o=>o.value==='1,0')); s.value='1,0'; s.dispatchEvent(new Event('change',{bubbles:true})); return 1;`);
  await page.sleep(300);
  const hi = await page.eval(`const r=[...document.querySelectorAll('.stage-visual rect[stroke="#ffd166"]')]; return r.length;`);
  await shot('05-2-cn6-right-gaze');
  const url = await page.eval(`return location.search;`);
  await key('r', 'KeyR', 82);
  const after = await svg();
  assert(hi === 1 && /p\.gaze=1%2C0/.test(url), `highlight ${hi}, url ${url}`);
  assert(after === base, 'reset differs from baseline');
  return `CN VI kanan, sorot pandang kanan → 1 sel tersorot, URL ${url}; R → identik dengan baseline (kedua mata, komposit 9 arah)`;
});

await rec.check('05-3', 'Hidden labels quiz: captions do not leak the answer until reveal', async () => {
  await open('?scene=visual-pathway&step=2&labels=0&v=1');
  const before = await page.eval(`return document.querySelector('.stage-visual').textContent + ' ' + document.querySelector('.strip-step').textContent;`);
  await shot('05-3-quiz-hidden');
  await page.eval(`[...document.querySelectorAll('.prediction .reveal')][0].click(); return 1;`); await page.sleep(300);
  await key('l', 'KeyL', 76);
  const after = await page.eval(`return document.querySelector('.stage-visual').textContent + ' ' + document.querySelector('.reveal-text').textContent;`);
  await shot('05-3-quiz-revealed');
  const leaked = /bitemporal/i.test(before.replace(/Kiasma \(sentral\)/, ''));
  assert(!leaked, `leaked: ${before.slice(0, 200)}`);
  assert(/bitemporal/i.test(after), 'answer not shown after reveal');
  return 'sebelum reveal: tidak ada "bitemporal" di panggung/caption (judul netral "Lesi misteri 2"); setelah reveal + label: nama lesi & defek tampil';
});

await rec.check('05-4', 'Three lectures keyboard-only; annotation and fullscreen exit are recoverable', async () => {
  const out = [];
  for (const lec of ['refraksi', 'blok-pupil', 'jalur-visual']) {
    await open(`?lecture=${lec}&pos=0&v=1`);
    let guard = 0, last = '';
    while (guard++ < 40) { const c = await page.eval(`return document.querySelector('.step-count').innerText;`); if (c === last) break; last = c; await key('ArrowRight', 'ArrowRight', 39); }
    const [pos, total] = last.split('/').map(Number);
    assert(pos === total, `${lec} stopped at ${last}`);
    out.push(`${lec} ${total} langkah`);
  }
  await key('p', 'KeyP', 80);
  const proj = await page.eval(`return document.querySelector('.teach-app').classList.contains('is-projector');`);
  await shot('05-4-projector');
  await key('Escape', 'Escape', 27);
  const back = await page.eval(`return !document.querySelector('.teach-app').classList.contains('is-projector') && !!document.querySelector('.teach-strip').offsetParent;`);
  await key('a', 'KeyA', 65);
  await page.drag(500, 200, 700, 300); await page.drag(500, 300, 700, 200);
  const two = await page.eval(`return document.querySelectorAll('.annotation-layer polyline').length;`);
  await shot('05-4-annotation');
  await key('z', 'KeyZ', 90, 2); const one = await page.eval(`return document.querySelectorAll('.annotation-layer polyline').length;`);
  await key('Escape', 'Escape', 27); await key('c', 'KeyC', 67);
  const zero = await page.eval(`return document.querySelectorAll('.annotation-layer polyline').length;`);
  assert(proj && back && two === 2 && one === 1 && zero === 0, JSON.stringify({ proj, back, two, one, zero }));
  return `${out.join(', ')} ditelusuri hanya dengan →; P masuk proyektor, Esc pulih; anotasi 2 coretan → Ctrl+Z 1 → C 0`;
});

await rec.check('05-5', 'Language switch keeps camera/step; text not clipped', async () => {
  await open('?scene=optics&step=3&v=1');
  const a = await page.eval(`return {step:document.querySelector('.teach-app').dataset.step, url:location.search};`);
  await page.eval(`document.querySelector('.tbtn.lang').click(); return 1;`); await page.sleep(400);
  const b = await page.eval(`const clipped=[...document.querySelectorAll('.teach-strip *, .teach-top *')].filter(e=>e.children.length===0&&e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible').map(e=>e.textContent.slice(0,30)); return {step:document.querySelector('.teach-app').dataset.step, url:location.search, lang:document.querySelector('.teach-app').dataset.lang, title:document.querySelector('.strip-step h1').innerText, clipped};`);
  await shot('05-5-ajar-en');
  // Atlas: a custom (rotated) camera pose restored from the URL; switch language; pose must not move.
  await page.goto(`${BASE}/?s=cornea&cv=-0.9%2C0.4%2C4.6%2C-0.217%2C0%2C0&panel=source&v=1`, 1500); await page.waitFor(`document.querySelector('.eye-scene')?.dataset.camera === '-0.9,0.4,4.6,-0.217,0,0'`, 30000); await page.sleep(1200);
  const cam0 = await page.eval(`return document.querySelector('.eye-scene').dataset.camera;`);
  await page.eval(`document.querySelector('button.language').click(); return 1;`); await page.sleep(1500);
  const atlas = await page.eval(`return {cam:document.querySelector('.eye-scene').dataset.camera, drawer:document.querySelector('#evidence-title')?.innerText};`);
  await shot('05-5-atlas-en');
  assert(b.step === a.step && b.lang === 'en' && /lang=en/.test(b.url) && b.clipped.length === 0, JSON.stringify(b));
  assert(atlas.cam === cam0 && /Sources/.test(atlas.drawer ?? ''), JSON.stringify({ cam0, ...atlas }));
  return `ajar: langkah ${Number(b.step) + 1} tetap, judul "${b.title}", 0 elemen terpotong; atlas: kamera ${cam0} tetap, drawer "${atlas.drawer}"`;
});

await rec.check('05-7', 'Visual inspection frames at 1366 and 1024', async () => {
  await page.viewport(1024, 768);
  await open('?scene=motility&step=3&p.tilt=R&v=1'); await shot('05-7-motility-cn4-1024');
  await open('?scene=visual-pathway&step=0&p.lesion=optic-tract-L&v=1'); await shot('05-7-pathway-1024');
  const o = await page.eval(`return document.documentElement.scrollWidth > innerWidth;`);
  assert(!o, 'overflow');
  return '1024×768 tanpa overflow horizontal';
});

await rec.check('05-x', 'No uncaught errors', async () => {
  const errs = page.consoleErrors.filter(e => !/favicon|DevTools|fullscreen|Permissions/i.test(e));
  assert(errs.length === 0, errs.slice(0, 3).join(' | '));
  return 'konsol bersih (permintaan fullscreen di headless boleh ditolak)';
});

await page.close();
writeFileSync(`${OUT}/logs/qa-stage05.json`, JSON.stringify({ base: BASE, date: new Date().toISOString(), ...rec.summary(), results: rec.results }, null, 2));
for (const r of rec.results) console.log(`${r.status} ${r.id} ${r.name}\n   ${r.evidence}`);
process.exit(rec.summary().fail ? 1 : 0);
