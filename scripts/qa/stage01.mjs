// GOAL 01 regression (01-1, 01-2, 01-4) for the release candidate. Usage: node scripts/qa/stage01.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launch, recorder, assert } from './cdp.mjs';

const BASE = process.argv[2] ?? 'http://localhost:4173';
const OUT = 'docs/ocula/06';
mkdirSync(`${OUT}/logs`, { recursive: true });
const page = await launch({ width: 1366, height: 768 });
const rec = recorder();
const scene = `document.querySelector('.eye-scene')`;

await rec.check('01-1', 'Main route renders the interactive viewer without fatal errors', async () => {
  await page.goto(`${BASE}/`, 1500); await page.waitFor(`${scene}?.dataset.meshes`, 40000);
  const r = await page.eval(`return {canvas:!!document.querySelector('.eye-scene canvas'), meshes:${scene}.dataset.meshes};`);
  assert(r.canvas && Number(r.meshes) > 100, JSON.stringify(r));
  return `kanvas WebGL aktif, ${r.meshes} mesh`;
});

await rec.check('01-2', 'Cornea → Sumber → close returns to the same camera pose', async () => {
  await page.goto(`${BASE}/?s=cornea&cv=1.8%2C0.9%2C4.1%2C-0.217%2C0%2C0&v=1`, 1500);
  await page.waitFor(`${scene}?.dataset.camera === '1.8,0.9,4.1,-0.217,0,0'`, 40000);
  await page.eval(`[...document.querySelectorAll('.chrome-toggle')].find(b=>/Info/.test(b.textContent)).click(); return 1;`); await page.sleep(600);
  const before = await page.eval(`return ${scene}.dataset.camera;`);
  await page.eval(`document.querySelector('[data-evidence-toggle]').click(); return 1;`); await page.sleep(600);
  const drawer = await page.eval(`const d=document.querySelector('[data-testid=evidence-drawer]'); return {claims:d.querySelectorAll('[data-claim]').length, locator:d.querySelector('.evidence-locator')?.innerText};`);
  await page.key('Escape', 'Escape', 27); await page.sleep(600);
  const after = await page.eval(`return {cam:${scene}.dataset.camera, closed:!document.querySelector('[data-testid=evidence-drawer]'), focus:document.activeElement?.textContent};`);
  assert(drawer.claims >= 7 && /Lokasi/.test(drawer.locator ?? '') && after.closed && after.cam === before, JSON.stringify({ before, drawer, after }));
  return `${drawer.claims} klaim, "${drawer.locator}"; Escape menutup, fokus kembali ke "${after.focus}", kamera ${after.cam} identik (membuka Info/Sumber tidak menggeser kamera)`;
});

await rec.check('01-3', 'Validator rejects a broken claim fixture and accepts the real registry', async () => {
  let rejected = false;
  try { execFileSync(process.execPath, ['scripts/evidence/validate.mjs', '--fixture', 'tests/fixtures/evidence/broken.ts', '--export', 'brokenClaimLink'], { stdio: 'pipe' }); } catch { rejected = true; }
  const ok = execFileSync(process.execPath, ['scripts/evidence/validate.mjs'], { encoding: 'utf8' });
  assert(rejected && /passed/.test(ok), ok);
  return `fixture ditolak (exit 1); ${ok.trim()}`;
});

await rec.check('01-4', 'Reload restores state, reset returns to defaults', async () => {
  await page.goto(`${BASE}/?s=cornea&side=left&cam=front&lang=en&v=1`, 1500); await page.waitFor(`${scene}?.dataset.meshes`, 40000); await page.sleep(800);
  const restored = await page.eval(`return {sel:document.querySelector('.chrome-sub')?.textContent, side:document.querySelector('.orientation')?.innerText.replace(/\\s+/g,' '), url:location.search};`);
  await page.eval(`document.querySelector('[aria-label="Reset tampilan"]').click(); return 1;`); await page.sleep(1200);
  const reset = await page.eval(`return {sel:document.querySelector('.chrome-sub')?.textContent, side:document.querySelector('.orientation')?.innerText.replace(/\\s+/g,' '), preset:document.querySelector('.camera-preset .active')?.textContent, url:location.search};`);
  assert(restored.sel === 'Kornea' && /KIRI/.test(restored.side) && reset.sel === 'Lensa kristalin' && /KANAN/.test(reset.side) && reset.preset === 'Oblik' && reset.url === '?lang=en&v=1', JSON.stringify({ restored, reset }));
  return `pulih: ${restored.sel}, ${restored.side}; reset: ${reset.sel}, ${reset.side}, ${reset.preset}, URL ${reset.url} (bahasa dipertahankan)`;
});

await page.close();
writeFileSync(`${OUT}/logs/qa-stage01-regression.json`, JSON.stringify({ base: BASE, date: new Date().toISOString(), ...rec.summary(), results: rec.results }, null, 2));
for (const r of rec.results) console.log(`${r.status} ${r.id} ${r.name}\n   ${r.evidence}`);
process.exit(rec.summary().fail ? 1 : 0);
