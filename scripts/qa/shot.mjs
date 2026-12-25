// Captures frames of a running simulation, still or in motion, for looking at.
//   node scripts/qa/shot.mjs --out dir [--port 5173] [--size 1440x900] [--theme dark] [--lang en] [--labels all] "name|/ajar?scene=x&v=1|js to run|ms,ms,ms"
// The js runs in the page once the topic is ready (ocula = the scene host); one frame is saved after each ms.
import { mkdirSync } from 'node:fs';
import { launch } from './cdp.mjs';
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, port = arg('port', 5173), [w, h] = arg('size', '1440x900').split('x').map(Number), out = arg('out', '.'), jobs = process.argv.slice(2).filter(a => a.includes('|'));
mkdirSync(out, { recursive: true }); const p = await launch({ width: w, height: h }); if (w < 760) await p.viewport(w, h, true);
// Hot reload would swap the page in the middle of a capture while someone is editing.
await p.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.WebSocket=class extends EventTarget{constructor(){super();this.readyState=0}send(){}close(){}};' });
await p.goto(`http://localhost:${port}/favicon.svg`, 30); await p.eval(`localStorage.setItem('ocula-theme','${arg('theme', 'light')}')`);
let first = true;
for (const j of jobs) {
  const [name, path, js = '', times = '900'] = j.split('|'), url = `http://localhost:${port}${path}&lang=${arg('lang', 'id')}&labels=${{ off: 0, main: 1, all: 2, sel: 3 }[arg('labels', 'main')]}`;
  if (first) await p.goto(url, 200); else await p.eval(`const u=new URL(${JSON.stringify(url)});ocula.open(u.pathname,u.search)`); first = false; const id = new URL(url).searchParams.get('scene') ?? 'atlas', step = new URL(url).searchParams.get('step') ?? '0';
  try { await p.waitFor(`document.querySelector(".oc")?.dataset.status==="ready"&&ocula.id==="${id}"&&!ocula.busy&&document.querySelector(".oc").dataset.step==="${step}"`, 45000); } catch { console.log(`${name}: not ready`); await p.screenshot(`${out}/${name}-notready.png`); continue; }
  await p.sleep(700); if (js) { const r = await p.eval(js); if (r !== undefined) console.log(`${name}:`, typeof r === 'string' ? r : JSON.stringify(r)); }
  const ts = times.split(',').map(Number); let t0 = Date.now(), k = 0; for (const t of ts) { await p.sleep(Math.max(0, t - (Date.now() - t0))); await p.screenshot(`${out}/${name}${ts.length > 1 ? `-${++k}` : ''}.png`); }
  console.log(`${name}: ${await p.eval('return ocula.stage.stats().fps')} fps, ${await p.eval('return ocula.stage.stats().triangles')} triangles`);
}
for (const e of new Set(p.consoleErrors)) console.log('console ·', String(e).slice(0, 400)); await p.close(); process.exit(0);
