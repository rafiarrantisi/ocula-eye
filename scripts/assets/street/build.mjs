// Builds the scene files for render.mjs. Heavy distance-field parts are cached in the work folder.
//   node scripts/assets/street/build.mjs <work folder> [day] [night] [walk]   (walk = the 12 frames of the pedestrian)
import { existsSync, mkdirSync, openSync, readFileSync, writeFileSync, writeSync, closeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { car, scooter } from './vehicles.js';
import { person, pose } from './people.js';
import { buildScene } from './scene.js';
export const FRAMES = 12;
const here = dirname(fileURLToPath(import.meta.url)), far = { h: .0155 }, JOBS = {
  car: () => car(.022), carFar: () => car(.04), scooter: () => scooter(), parked: () => scooter(1.7, true), woman: () => person(pose(null, { hands: { L: [.215, .93, .06], R: [-.12, 1.10, .20] } }), { dress: 1, hijab: 1, bag: 'tote', h: .012 }), woman2: () => person(pose(null, { hands: { R: [-.16, 1.13, .22] }, twist: .1 }), { dress: 1, hijab: 1, ...far }), man: () => person(pose(null, { feet: { L: .05, R: -.05 }, hands: { R: [-.10, 1.16, .24] }, twist: -.08 }), { h: .012 }), man2: () => person(pose(null, { feet: { L: -.04, R: .06 } }), { long: true, ...far }), stroll: () => person(pose(.08), { bag: 'pack', ...far }), stroll2: () => person(pose(.55), { dress: 1, hijab: 1, bag: 'tote', ...far }), phone: () => person(pose(null, { feet: { L: .06, R: -.03 }, hands: { L: [.055, 1.20, .27], R: [-.02, 1.16, .26] }, twist: .1 }), { long: true, bag: 'pack', h: .012 }),
  ...Object.fromEntries(Array.from({ length: FRAMES }, (_, i) => [`walk${i}`, () => person(pose(i / FRAMES), { bag: 'pack', h: .0095 })])),
};
/** Binary cache of a list of { mat, geo: { p, n, i } }. */
const pack = r => { const head = Buffer.from(JSON.stringify(r.map(q => [q.mat, q.geo.p.length, q.geo.n.length, q.geo.i.length]))), pad = Buffer.alloc((4 - head.length % 4) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(head.length + pad.length); return Buffer.concat([len, head, pad, ...r.flatMap(q => [Float32Array.from(q.geo.p), Float32Array.from(q.geo.n), Uint32Array.from(q.geo.i)].map(a => Buffer.from(a.buffer)))]); };
const unpack = b => { const n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n).toString()), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); let o = 4 + n; const take = (T, k) => { const a = new T(ab, o, k); o += k * 4; return a; }; return head.map(([mat, p, q, i]) => ({ mat, geo: { p: take(Float32Array, p), n: take(Float32Array, q), i: take(Uint32Array, i) } })); };
if (!isMainThread) { writeFileSync(workerData.file, pack(JOBS[workerData.name]())); parentPort.postMessage(1); }
else {
  const work = process.argv[2], want = process.argv.slice(3), h = f => readFileSync(join(here, f)), sdPart = h('lib.js'), key = createHash('md5').update(sdPart.subarray(sdPart.indexOf('/* ── signed'))).update(h('people.js')).digest('hex').slice(0, 8), key2 = createHash('md5').update(key).update(h('vehicles.js')).digest('hex').slice(0, 8), file = n => join(work, `part-${n}-${/^(car|scooter|parked)/.test(n) ? key2 : key}.bin`); mkdirSync(work, { recursive: true });
  const base = ['car', 'carFar', 'scooter', 'parked', 'woman', 'woman2', 'man', 'man2', 'stroll', 'stroll2', 'phone'], need = [...base, ...(want.includes('walk') ? Array.from({ length: FRAMES }, (_, i) => `walk${i}`) : [])], q = need.filter(n => !existsSync(file(n)));
  const one = n => new Promise((ok, no) => { const t = Date.now(), w = new Worker(fileURLToPath(import.meta.url), { workerData: { name: n, file: file(n) }, resourceLimits: { maxOldGenerationSizeMb: 500 } }); w.on('error', no); w.on('message', () => { console.log(n, Date.now() - t, 'ms'); ok(); }); });
  await Promise.all(Array.from({ length: 2 }, async () => { while (q.length) await one(q.shift()); }));
  const part = n => unpack(readFileSync(file(n))), P = { car: part('car'), carFar: part('carFar'), scooter: part('scooter'), parked: part('parked'), people: Object.fromEntries(['woman', 'woman2', 'man', 'man2', 'stroll', 'stroll2', 'phone'].map(n => [n, part(n)])) };
  const save = (name, s) => { const { mesh } = s; writeFileSync(join(work, `${name}.json`), JSON.stringify({ tris: mesh.tris, mats: s.mats, lights: s.lights, mask: s.mask, info: s.info })); const f = openSync(join(work, `${name}.bin`), 'w'); for (const a of [mesh.p.out, mesh.q.out, mesh.u.out]) writeSync(f, Buffer.from(a.buffer, a.byteOffset, a.byteLength)); closeSync(f); console.log(name, mesh.tris, 'triangles', s.lights.length, 'lights'); };
  for (const t of ['day', 'night']) if (want.includes(t)) { save(t, buildScene(P, { night: t === 'night' })); if (want.includes("walk")) save(`${t}-lite`, buildScene(P, { night: t === "night", lite: true })); if (want.includes("walk")) for (let i = 0; i < FRAMES; i++) save(`${t}-walk${i}`, buildScene(P, { night: t === "night", lite: true, walker: part(`walk${i}`) })); }
}
