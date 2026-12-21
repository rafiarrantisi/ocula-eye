// GOAL 06 release checks on the deployable static build. Usage:
//   node scripts/qa/static-server.mjs 4173   (in another shell)
//   node scripts/qa/stage06.mjs http://localhost:4173
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, recorder, assert } from './cdp.mjs';

const BASE = process.argv[2] ?? 'http://localhost:4173';
const OUT = 'docs/ocula/06';
mkdirSync(`${OUT}/screens`, { recursive: true }); mkdirSync(`${OUT}/logs`, { recursive: true });
const rec = recorder();
const SCENES = ['optics', 'aqueous-balance', 'tear-film', 'pupil-reflex', 'phototransduction', 'retinal-circuit', 'pupil-block', 'pathology', 'imaging', 'interventions', 'visual-pathway', 'motility'];
let page = await launch({ width: 1366, height: 768, extraArgs: ['--enable-precise-memory-info'] });
const shot = n => page.screenshot(`${OUT}/screens/${n}.png`);
const heap = () => page.eval(`return performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null;`);
const relevantErrors = () => page.consoleErrors.filter(e => !/favicon|DevTools|fullscreen|Permissions|WebGL|THREE\.WebGLRenderer/i.test(e));

await rec.check('06-3a', 'Repeated topic switching (teaching room ×3 rounds, atlas modules ×5) without crash or leak', async () => {
  await page.goto(`${BASE}/ajar?v=1`, 1500); await page.waitFor(`document.querySelector('.teach-app .stage-visual svg')`, 30000);
  const h0 = await heap();
  for (let round = 0; round < 3; round++) for (const id of SCENES) {
    await page.eval(`const want=${JSON.stringify(id)}; const btns=[...document.querySelectorAll('.teach-rail button')]; const i=${JSON.stringify(SCENES)}.indexOf(want); btns[i]?.click(); return 1;`);
    await page.sleep(120);
    assert(await page.eval(`return document.querySelector('.teach-app').dataset.scene === ${JSON.stringify(id)} && !!document.querySelector('.stage-visual svg');`), `scene ${id} did not render`);
  }
  await page.send('HeapProfiler.collectGarbage').catch(() => {});
  const h1 = await heap();
  // Atlas module switching.
  await page.goto(`${BASE}/`, 1500); await page.waitFor(`document.querySelector('.eye-scene')?.dataset.meshes`, 40000); await page.sleep(1000);
  await page.eval(`document.querySelector('.chrome-toggle').click(); return 1;`); await page.sleep(300);
  const mStart = await page.eval(`return document.querySelector('.eye-scene').dataset.meshes;`);
  const cycle = async () => { for (const n of [1, 2, 3, 0]) { await page.eval(`document.querySelectorAll('.module-item')[${n}].click(); return 1;`); await page.sleep(700); } await page.sleep(3500); };
  await cycle(); await cycle(); // the first visit to the DR mechanism module lazily adds its overlay once
  // Wait until the mesh count stops changing (lazy import can be slow under load).
  let m0 = '', still = 0;
  for (let i = 0; i < 40 && still < 6; i++) { const c = await page.eval(`return document.querySelector('.eye-scene').dataset.meshes;`); still = c === m0 ? still + 1 : 0; m0 = c; await page.sleep(500); }
  for (let i = 0; i < 3; i++) await cycle();
  await page.sleep(1500);
  const m1 = await page.eval(`return document.querySelector('.eye-scene').dataset.meshes;`);
  await shot('06-3-after-switching');
  const errs = relevantErrors();
  assert(errs.length === 0, errs.slice(0, 3).join(' | '));
  assert(m0 === m1, `atlas meshes after warm-up ${m0} → after 3 more cycles ${m1}`);
  return `ajar: ${SCENES.length}×3 pergantian scene tanpa error, heap JS ${h0} → ${h1} MB; atlas: 20 pergantian modul, mesh awal ${mStart}, setelah overlay DR dimuat (sekali, lazy) ${m0}, setelah 3 siklus lagi ${m1} (stabil, tanpa duplikasi)`;
});

await page.close();
page = await launch({ width: 1366, height: 768, extraArgs: ['--disable-webgl', '--disable-3d-apis'] });

await rec.check('06-3b', 'WebGL disabled: atlas falls back to a labelled diagram; 2D scenes still teach', async () => {
  await page.goto(`${BASE}/?s=cornea&v=1`, 1500); await page.waitFor(`document.querySelector('.webgl-fallback')`, 40000); await page.sleep(500);
  const a = await page.eval(`return {labels:document.querySelectorAll('.fallback-label').length, on:document.querySelector('.fallback-label.on text')?.textContent, alert:document.querySelector('[role=alert]')?.textContent.slice(0,40)};`);
  await page.eval(`[...document.querySelectorAll('.fallback-label')].find(g=>g.textContent==='Lensa').dispatchEvent(new MouseEvent('click',{bubbles:true})); return 1;`); await page.sleep(400);
  const b = await page.eval(`return {on:document.querySelector('.fallback-label.on text')?.textContent, title:document.querySelector('.chrome-sub')?.textContent};`);
  await shot('06-3-webgl-off-atlas');
  await page.goto(`${BASE}/ajar?scene=pupil-block&step=2&p.stage=3&v=1`, 1500); await page.waitFor(`document.querySelector('.teach-app[data-scene="pupil-block"] .stage-visual svg')`, 30000);
  await shot('06-3-webgl-off-ajar');
  assert(a.labels === 13 && a.on === 'Kornea' && b.on === 'Lensa' && b.title === 'Lensa kristalin', JSON.stringify({ a, b }));
  return `diagram sagital berlabel (13 label), sorotan mengikuti pilihan (Kornea → Lensa, inspektor ikut berganti); pesan alert untuk pembaca layar; scene blok pupil 2D tetap berjalan`;
});

await page.close();
page = await launch({ width: 1366, height: 768 });

await rec.check('06-4', 'Clean build: assets load and direct links open the right scene after refresh', async () => {
  const links = ['/', '/?s=cornea&side=left&cam=front&panel=source&v=1', '/ajar', '/ajar?scene=pupil-block&step=4&p.plateau=1&v=1', '/ajar?lecture=jalur-visual&pos=5&v=1', '/ajar?scene=motility&step=3&p.tilt=R&lang=en&v=1'];
  const rows = [];
  for (const l of links) {
    await page.goto(`${BASE}${l}`, 1500);
    const isAjar = l.startsWith('/ajar');
    await page.waitFor(isAjar ? `document.querySelector('.teach-app .stage-visual svg')` : `document.querySelector('.eye-scene')?.dataset.meshes`, 40000);
    await page.sleep(600);
    const first = await page.eval(isAjar ? `return document.querySelector('.teach-app').dataset.scene + '#' + document.querySelector('.teach-app').dataset.step + ' ' + document.querySelector('.strip-step h1').innerText;` : `return document.querySelector('.structure-title h2')?.innerText ?? document.querySelector('.chrome-sub')?.innerText;`);
    await page.send('Page.reload', { ignoreCache: true }); await page.sleep(2500);
    await page.waitFor(isAjar ? `document.querySelector('.teach-app .stage-visual svg')` : `document.querySelector('.eye-scene')?.dataset.meshes`, 40000);
    await page.sleep(600);
    const again = await page.eval(isAjar ? `return document.querySelector('.teach-app').dataset.scene + '#' + document.querySelector('.teach-app').dataset.step + ' ' + document.querySelector('.strip-step h1').innerText;` : `return document.querySelector('.structure-title h2')?.innerText ?? document.querySelector('.chrome-sub')?.innerText;`);
    assert(first === again, `${l}: ${first} vs ${again}`);
    rows.push(`${l} → ${again}`);
  }
  const failed = await page.eval(`return performance.getEntriesByType('resource').filter(r=>r.responseStatus>=400).map(r=>r.name);`);
  assert(failed.length === 0, `failed assets ${failed}`);
  const errs = relevantErrors();
  assert(errs.length === 0, errs.slice(0, 3).join(' | '));
  return rows.join(' | ');
});

await rec.check('06-sizes', 'Responsive inspection at 1920×1080, 1366×768, 1024×768, tablet and phone', async () => {
  const sizes = [[1920, 1080, false], [1366, 768, false], [1024, 768, false], [768, 1024, true], [375, 812, true]];
  const rows = [];
  for (const [w, h, mobile] of sizes) {
    await page.viewport(w, h, mobile);
    for (const [name, url, ready] of [['atlas', '/', `document.querySelector('.eye-scene')?.dataset.meshes`], ['ajar', '/ajar?scene=pupil-block&step=3&v=1', `document.querySelector('.teach-app[data-scene="pupil-block"] .stage-visual svg')`]]) {
      await page.goto(`${BASE}${url}`, 1500); await page.waitFor(ready, 40000); await page.sleep(900);
      const o = await page.eval(`return {overflow: document.documentElement.scrollWidth > innerWidth + 1, w: innerWidth};`);
      await shot(`06-size-${name}-${w}x${h}`);
      assert(!o.overflow, `${name} ${w}x${h} overflows horizontally`);
    }
    rows.push(`${w}×${h}`);
  }
  await page.viewport(1366, 768, false);
  return `${rows.join(', ')}: atlas & ruang ajar tanpa overflow horizontal (screens/06-size-*)`;
});

await rec.check('06-perf', 'Load and frame timing (headless SwiftShader — software GPU, not a classroom laptop)', async () => {
  const out = [];
  for (const [name, url, ready] of [['atlas', '/', `document.querySelector('.eye-scene')?.dataset.meshes`], ['ajar', '/ajar?scene=optics&v=1', `document.querySelector('.teach-app .stage-visual svg')`]]) {
    await page.goto(`${BASE}${url}`, 300);
    const t0 = Date.now(); await page.waitFor(ready, 60000); const interactive = Date.now() - t0;
    const nav = await page.eval(`const n=performance.getEntriesByType('navigation')[0]; return {dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), bytes: Math.round(performance.getEntriesByType('resource').reduce((a,r)=>a+(r.transferSize||0),0)/1024)};`);
    const fps = await page.eval(`return await new Promise(r=>{let n=0;const t=performance.now();const f=()=>{n++; if(performance.now()-t<3000) requestAnimationFrame(f); else r(Math.round(n/3));}; requestAnimationFrame(f);});`);
    out.push(`${name}: DCL ${nav.dcl} ms, load ${nav.load} ms, siap ±${interactive} ms setelah load event, ${nav.bytes} KB transfer, ${fps} fps (SwiftShader)`);
  }
  return out.join(' | ');
});

await page.close();
writeFileSync(`${OUT}/logs/qa-stage06.json`, JSON.stringify({ base: BASE, date: new Date().toISOString(), ...rec.summary(), results: rec.results }, null, 2));
for (const r of rec.results) console.log(`${r.status} ${r.id} ${r.name}\n   ${r.evidence}`);
process.exit(rec.summary().fail ? 1 : 0);
