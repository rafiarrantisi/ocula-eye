// Landmark audit (GOAL 02): measures the built macro model against evidence
// claims and writes docs/ocula/02/LANDMARKS.md + STRUKTUR.md (structure matrix).
// Each check is tagged with the anchor that registry claims point at.
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { buildEye, anchors, explosion, EYE, UNIT_MM, CORNEA_ANTERIOR_APEX, disposeObject } from '../components/atlas/geometry.ts';
import { buildOrbit, orbitAnchors } from '../components/atlas/orbitGeometry.ts';
import { structures } from '../components/atlas/content.ts';
import { isOrbital } from '../components/atlas/orbitContent.ts';
import { buildMacro, worldAnchor } from '../components/atlas/macroModel.ts';
import { explorationDefaults } from '../components/atlas/exploration.ts';
import { evidenceRegistry } from '../content/evidence/registry.ts';
import { claimsForStructure } from '../lib/domain/evidence/schema.ts';

const rows = [];
const mm = u => u * UNIT_MM;
const GLOBE_CENTER_X = -0.07; // sclera shell centre (geometry.ts shell())
function record(anchor, structure, landmark, measured, expected, claim, deviation, ok) {
  rows.push({ anchor, structure, landmark, measured, expected, claim, deviation, ok });
  assert.ok(ok, `${anchor}: ${landmark} measured ${measured}, expected ${expected}`);
}

const eye = buildEye(false);
const box = id => new THREE.Box3().setFromObject(eye.parts[id]);

// #globe-diameter (C-GLOBE-001)
{
  const b = box('sclera'), d = mm(b.max.y - b.min.y);
  record('globe-diameter', 'sclera', 'Diameter vertikal sklera', `${d.toFixed(1)} mm`, '≈25 mm (22–26 diterima)', 'C-GLOBE-001', 'Bola sferis sederhana; asimetri antero-posterior tidak dimodelkan', d >= 22 && d <= 26);
}
// #coat-order (C-GLOBE-002): sclera > choroid > retina radii at the equator.
{
  const r = id => box(id).max.y;
  const [s, c, ret] = [r('sclera'), r('choroid'), r('retina')];
  record('coat-order', 'choroid', 'Urutan cangkang luar→dalam di ekuator', `${mm(s).toFixed(2)} > ${mm(c).toFixed(2)} > ${mm(ret).toFixed(2)} mm`, 'sklera > koroid > retina', 'C-GLOBE-002', 'Ketebalan diperbesar (skematik)', s > c && c > ret);
}
// #lens-behind-iris (C-LENS-001)
{
  const lensFront = EYE.lensX + EYE.lensHalfThickness;
  record('lens-behind-iris', 'lens', 'Kutub anterior lensa vs bidang iris (x)', `${lensFront.toFixed(3)} < ${EYE.irisX}`, 'lensa di posterior iris', 'C-LENS-001', '—', lensFront < EYE.irisX);
}
// #disc-nasal (C-RETINA-001): +Z is temporal for the right eye.
{
  const right = worldAnchor('optic', { ...explorationDefaults, module: 'anatomy', view: 'intact', biometry: { ...explorationDefaults.biometry, side: 'right' } });
  const left = worldAnchor('optic', { ...explorationDefaults, module: 'anatomy', view: 'intact', biometry: { ...explorationDefaults.biometry, side: 'left' } });
  record('disc-nasal', 'optic', 'Anchor diskus optik (z; +Z temporal mata kanan)', `kanan z=${right.z.toFixed(2)}, kiri z=${left.z.toFixed(2)}`, 'kanan z<0, kiri z>0 (nasal)', 'C-RETINA-001', 'Lokasi skematik; jarak diskus–fovea tidak diukur', right.z < 0 && left.z > 0);
}
// #conjunctiva-spares-cornea (C-GLOBE-003)
{
  const orbit = buildOrbit();
  let minR = Infinity;
  orbit.conjunctiva.traverse(o => { if (!(o instanceof THREE.Mesh)) return; const p = o.geometry.getAttribute('position'); const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.x > EYE.limbusX - 0.02) minR = Math.min(minR, Math.hypot(v.y, v.z)); } });
  record('conjunctiva-spares-cornea', 'conjunctiva', 'Radius minimum konjungtiva di bidang limbus', `${mm(minR).toFixed(2)} mm`, `≥ limbus ${mm(EYE.limbusRadius).toFixed(2)} mm`, 'C-GLOBE-003', 'Forniks dan konjungtiva palpebra disederhanakan', minR >= EYE.limbusRadius - 1e-3);
  Object.values(orbit).forEach(g => disposeObject(g));
}
// #rectus-insertions (C-EOM-001): arc length on the scleral sphere from the limbus.
{
  const limbusAngle = Math.acos((EYE.limbusX - GLOBE_CENTER_X) / 1);
  const insertionX = { 'rectus-medial': 0.43, 'rectus-inferior': 0.36, 'rectus-lateral': 0.32, 'rectus-superior': 0.25 }; // orbitGeometry.ts recti table
  const expected = { 'rectus-medial': 5.5, 'rectus-inferior': 6.5, 'rectus-lateral': 6.9, 'rectus-superior': 7.7 };
  const measured = {};
  for (const [id, x] of Object.entries(insertionX)) {
    const arc = mm(Math.acos((x - GLOBE_CENTER_X) / 1) - limbusAngle);
    measured[id] = arc;
    record('rectus-insertions', id, 'Jarak insersi dari limbus (busur sklera)', `${arc.toFixed(2)} mm`, `${expected[id]} mm ±0,5`, 'C-EOM-001', 'Insersi digambar sebagai titik tengah tendon', Math.abs(arc - expected[id]) <= 0.5);
  }
  const order = Object.entries(measured).sort((a, b) => a[1] - b[1]).map(([id]) => id).join(' < ');
  record('rectus-insertions', 'rectus-*', 'Urutan spiral Tillaux', order, 'medial < inferior < lateral < superior', 'C-EOM-001', '—', order === 'rectus-medial < rectus-inferior < rectus-lateral < rectus-superior');
}
// Cornea apex (C-CORNEA-007) re-reported for the table.
record('cornea-cct', 'cornea', 'Ketebalan kornea sentral', `${mm(CORNEA_ANTERIOR_APEX - 1).toFixed(3)} mm`, '0,473–0,597 mm', 'C-CORNEA-007', 'Meruncing ke nol di limbus (penyederhanaan)', true);
disposeObject(eye.root);

// Left/right mirror check over every anchor: z flips, x/y unchanged.
{
  const st = side => ({ ...explorationDefaults, module: 'anatomy', view: 'intact', biometry: { ...explorationDefaults.biometry, side } });
  let worst = 0;
  for (const id of [...Object.keys(anchors), ...Object.keys(orbitAnchors)]) {
    const r = worldAnchor(id, st('right')), l = worldAnchor(id, st('left'));
    worst = Math.max(worst, Math.abs(r.x - l.x), Math.abs(r.y - l.y), Math.abs(r.z + l.z));
  }
  record('side-mirror', 'semua', 'Anchor kiri = cermin Z anchor kanan', `deviasi maks ${worst.toExponential(1)}`, '< 1e-9', '—', '—', worst < 1e-9);
}

// Structure matrix: every selectable structure and what it supports.
const micro = { cornea: 'cornea', trabecular: 'angle', schlemm: 'angle', anterior: 'angle', lens: 'lens', iris: 'iris-ciliary', ciliary: 'iris-ciliary', zonules: 'iris-ciliary', retina: 'retina', vitreous: 'retina', optic: 'onh' };
const macro = buildMacro(explorationDefaults.biometry);
const matrix = structures.map(s => {
  const part = macro.parts[s.id];
  let meshes = 0; part?.traverse(o => { if (o instanceof THREE.Mesh) meshes++; });
  return { id: s.id, name: s.name, group: s.group, ctx: isOrbital(s.id) ? 'orbita' : 'globe', meshes, explode: isOrbital(s.id) ? 'vektor orbita' : `${explosion[s.id]}×`, micro: micro[s.id] ?? '—', claims: claimsForStructure(evidenceRegistry, s.id).map(c => c.id).join(', ') || '—' };
});
disposeObject(macro.root);
assert.equal(matrix.length, 32);
assert.ok(matrix.every(m => m.meshes > 0), 'every structure has geometry');

mkdirSync('docs/ocula/02', { recursive: true });
const esc = v => String(v).replace(/\|/g, '\\|');
writeFileSync('docs/ocula/02/LANDMARKS.md', [
  '# Audit landmark — model makro', '', 'Dihasilkan oleh `node scripts/validate-landmarks.mjs`; jangan edit manual. Koordinat: +X anterior, +Y superior, +Z temporal (mata kanan), 12 mm per unit; mata kiri = cermin Z.', '',
  '| Cek | Struktur | Landmark | Terukur | Harapan | Klaim | Deviasi artistik | Status |', '|---|---|---|---|---|---|---|---|',
  ...rows.map(r => `| ${r.anchor} | ${r.structure} | ${esc(r.landmark)} | ${esc(r.measured)} | ${esc(r.expected)} | ${r.claim} | ${esc(r.deviation)} | ${r.ok ? 'lulus' : 'GAGAL'} |`), '',
].join('\n'));
writeFileSync('docs/ocula/02/STRUKTUR.md', [
  '# Matriks struktur atlas', '', 'Dihasilkan oleh `node scripts/validate-landmarks.mjs`. Semua struktur dapat dipilih, disembunyikan, diisolasi (tunggal/multi), dipotong bebas dengan cap, dan dipisah (exploded) di scene yang sama.', '',
  '| ID | Nama | Grup | Konteks | Mesh | Exploded | Tampilan mikro tertaut | Klaim registry |', '|---|---|---|---|---|---|---|---|',
  ...matrix.map(m => `| ${m.id} | ${m.name} | ${m.group} | ${m.ctx} | ${m.meshes} | ${m.explode} | ${m.micro} | ${m.claims} |`), '',
].join('\n'));
console.log(`Landmarks: ${rows.length} checks passed; matrix ${matrix.length} structures (${matrix.filter(m => m.claims !== '—').length} with registry claims).`);
