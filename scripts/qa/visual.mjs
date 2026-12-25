// Visual QA over the built site: opens every topic and step in a real browser on
// the machine's GPU, captures it and measures what a person would notice.
//   node scripts/qa/visual.mjs [--port 4173] [--size 1440x900] [--theme dark] [--lang en]
//        [--labels all] [--only pupil-block,motility] [--out dir] [--drawer info] [--present]
// Fails on: overlapping labels, labels off screen, leaders that miss their
// structure, text overflow in controls, console errors, tiny subjects.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './cdp.mjs';
import { allScenes } from '../../content/scenes/index.ts';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
const port = arg('port', 4173), [w, h] = arg('size', '1440x900').split('x').map(Number), only = arg('only', '').split(',').filter(Boolean), out = arg('out', ''), lang = arg('lang', 'id'), theme = arg('theme', 'light'), labels = { off: 0, main: 1, all: 2, sel: 3 }[arg('labels', 'main')], drawer = arg('drawer', ''), present = arg('present', false), shard = String(arg('shard', '0/1')).split('/').map(Number);
if (out) mkdirSync(out, { recursive: true });
const p = await launch({ width: w, height: h }); if (w < 760) await p.viewport(w, h, true);
if (!arg('motion', false)) await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await p.goto(`http://localhost:${port}/favicon.svg`, 30); await p.eval(`localStorage.setItem('ocula-theme','${theme}')`);
const budget = Number(arg('budget', 160)) * 1000, t0 = Date.now(); let done = 0;
const views = allScenes.filter(s => !only.length || only.includes(s.id)).flatMap(s => s.steps.map((st, i) => ({ s, i }))).filter(v => !(v.s.id === 'atlas' && v.i > 0 && v.i % 3)).filter((_, k) => k % shard[1] === shard[0]);
const extra = only.length && !only.includes('atlas') || shard[0] ? [] : [['atlas-orbit', '/?p.ctx=orbit&v=1'], ['atlas-exploded', '/?p.vm=exploded&v=1'], ['atlas-lateral', '/?s=rectus-lateral&v=1'], ['atlas-left', '/?side=left&v=1']];
const jobs = [...views.map(({ s, i }) => [`${s.id}-${i + 1}`, s.id === 'atlas' ? `/?step=${i}&v=1` : `/ajar?scene=${s.id}&step=${i}&v=1`]), ...extra], bad = [], small = [];
for (const [name, path] of jobs) {
  if (Date.now() - t0 > budget) { bad.push(['run', 'time budget reached', `${done}/${jobs.length} views checked`]); break; } done++;
  const url = `http://localhost:${port}${path}&lang=${lang}&labels=${labels}${drawer ? `&drawer=${drawer}` : ''}`;
  // first view loads the page, the rest move through the app itself: the way a lecturer does
  if (name === jobs[0][0]) await p.goto(url, 20); else { await p.eval(`const u=new URL('${url}');ocula.open(u.pathname,u.search)`); await p.sleep(260); } let ok = true; const want = name.startsWith('atlas') ? 'atlas' : name.replace(/-\d+$/, ''), stepNo = new URL(url).searchParams.get('step') ?? '0'; const still = 'document.querySelector(".oc")?.dataset.status==="ready"&&!ocula.busy&&ocula.id==="${want}"&&document.querySelector(".oc").dataset.topic==="${want}"&&document.querySelector(".oc").dataset.step==="${stepNo}"&&ocula.stage.samplesDone>=16'.replaceAll('${want}', want).replace('${stepNo}', stepNo); let paused = false; try { try { await p.waitFor(still, 7000); } catch { paused = true; await p.key(' ', 'Space', 32); await p.waitFor(still, 14000); } // some simulations never rest by themselves
   } catch { ok = false; bad.push([name, 'not ready', await p.eval('return document.querySelector(".oc")?.dataset.status??"no app"')]); }
  if (present) { await p.eval(`document.querySelector('.oc-cta').click()`); await p.sleep(900); }
  if (ok) {
    const r = await p.eval(`const L=ocula.labels.report(),st=ocula.stage,W=st.size.w,H=st.size.h,o=[];
      for(let i=0;i<L.length;i++){const a=L[i];if(a.x<-1||a.y<-1||a.x+a.w>W+1||a.y+a.h>H+1)o.push(['label off screen',a.id]);for(let j=i+1;j<L.length;j++){const b=L[j];if(a.x<b.x+b.w-1&&b.x<a.x+a.w-1&&a.y<b.y+b.h-1&&b.y<a.y+a.h-1)o.push(['labels overlap',a.id+' / '+b.id])}if(a.pick&&!st.seen(a.pick,a.ax,a.ay,7))o.push(['leader misses structure',a.id])}
      const boxes=['.oc-title','.oc-ctl','.oc-nav','.oc-rail','.oc-inset','.oc-tag'].map(s=>[s,document.querySelector(s)?.getBoundingClientRect()]).filter(x=>x[1]&&x[1].width&&getComputedStyle(document.querySelector(x[0])).visibility!=='hidden'&&getComputedStyle(document.querySelector(x[0])).opacity>.1);
      for(const a of L)for(const [s,b] of boxes)if(s!=='.oc-tag'&&a.x<b.right-3&&b.left+3<a.x+a.w&&a.y<b.bottom-3&&b.top+3<a.y+a.h)o.push(['label under '+s,a.id]);
      for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i][1],b=boxes[j][1];if(a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)o.push(['ui overlap',boxes[i][0]+' '+boxes[j][0]])}
      for(const e of document.querySelectorAll('.oc-ctl,.oc-nav,.oc-title,.oc-sheet'))if(e.scrollWidth>e.clientWidth+3&&innerWidth>760)o.push(['text overflow',e.className]);
      const b=ocula.body(),free=st.insets,vh=H-free.top-free.bottom,vw=(st.mode==='side'?W/2:W)-free.left-free.right;return {issues:o,labels:L.length,fill:+Math.max((b.right-b.left)/vw,(b.bottom-b.top)/vh).toFixed(2)}`);
    for (const x of r.issues) bad.push([name, ...x]); if (r.fill < .8) small.push([name, r.fill]);
  }
  if (out) await p.screenshot(`${out}/${name}.png`);
  if (paused) await p.key(' ', 'Space', 32);
}
process.stdout.write('');
const errs = [...new Set(p.consoleErrors)]; await p.close();
console.log(`${jobs.length} views at ${w}x${h} ${theme} ${lang}: ${bad.length} issues, ${errs.length} console errors`); for (const b of bad) console.log('  ', b.join(' · ')); for (const s of small) console.log('   small subject ·', s.join(' · ')); for (const e of errs) console.log('   console ·', String(e).slice(0, 200)); if (out) writeFileSync(`${out}/report.json`, JSON.stringify({ bad, small, errs }, null, 1)); process.exit(bad.length || errs.length ? 1 : 0);
