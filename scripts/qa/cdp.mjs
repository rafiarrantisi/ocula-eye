// Minimal Chrome DevTools Protocol harness for Ocula QA (no extra deps).
// Launches a headless Chrome/Edge with a throwaway profile; rAF and WebGL
// (SwiftShader) run even when no window is visible, unlike a hidden pane.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CANDIDATES = [
  process.env.OCULA_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launch({ width = 1366, height = 768, extraArgs = [] } = {}) {
  const exe = CANDIDATES.find(p => existsSync(p));
  if (!exe) throw new Error('No Chrome/Edge found; set OCULA_CHROME');
  const profile = mkdtempSync(join(tmpdir(), 'ocula-qa-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', ...(process.env.OCULA_SWIFTSHADER ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist']), `--window-size=${width},${height}`, ...extraArgs, 'about:blank'], { stdio: 'ignore' });
  // never leave a browser behind when a run is interrupted or exceeds its time budget
  const stop = () => { try { proc.kill(); } catch { /* gone */ } }; process.once('exit', stop); for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.once(sig, () => { stop(); process.exit(1); });
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(250);
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch { /* not up yet */ }
  }
  if (!target) { proc.kill(); throw new Error('Chrome did not expose a page target'); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id); if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result); }
    else if (msg.method) listeners.forEach(l => l(msg));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
  const consoleErrors = [];
  listeners.push(m => {
    if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
  });
  await send('Page.enable'); await send('Runtime.enable');
  const page = {
    send, consoleErrors, on: (method, fn) => listeners.push(m => { if (m.method === method) fn(m.params); }),
    async viewport(w, h, mobile = false) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile }); },
    async goto(url, settleMs = 2500) {
      const loaded = new Promise(r => { const l = m => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(l), 1); r(); } }; listeners.push(l); });
      await send('Page.navigate', { url }); await Promise.race([loaded, sleep(30000)]); await sleep(settleMs);
    },
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression: `(async()=>{${expression}})()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async waitFor(expression, timeoutMs = 20000) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeoutMs) { if (await page.eval(`return !!(${expression})`)) return true; await sleep(200); }
      throw new Error(`timeout waiting for ${expression}`);
    },
    async screenshot(path) { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(path, Buffer.from(r.data, 'base64')); },
    async drag(x0, y0, x1, y1, steps = 12) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y: y0 });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1 });
      for (let i = 1; i <= steps; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / steps, y: y0 + (y1 - y0) * i / steps, button: 'left', buttons: 1 }); await sleep(16); }
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1 });
    },
    async key(key, code = key, keyCode = 0) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode });
    },
    sleep,
    async close() { try { ws.close(); } catch { /* closed */ } proc.kill(); await sleep(400); try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked on Windows */ } },
  };
  await page.viewport(width, height);
  return page;
}

/** Collects named checks; every check records its own evidence string. */
/** `only` (ids such as T-21) limits a run to a few checks. */
export function recorder(only = []) {
  const results = [];
  return {
    results,
    async check(id, name, fn) {
      if (only.length && !only.includes(id)) return;
      try { const evidence = await fn(); results.push({ id, name, status: 'PASS', evidence }); }
      catch (e) { results.push({ id, name, status: 'FAIL', evidence: String(e.message ?? e) }); }
    },
    summary() { return { pass: results.filter(r => r.status === 'PASS').length, fail: results.filter(r => r.status === 'FAIL').length }; },
  };
}

export function assert(cond, msg) { if (!cond) throw new Error(msg); }
