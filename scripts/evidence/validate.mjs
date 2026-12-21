// evidence:validate — validates the evidence registry (or a fixture module
// passed with --fixture <path> --export <name>) and checks that every mapped
// code/test path exists. With --write, exports BUKTI.csv and BIBLIOGRAFI.md.
// Exit code 1 on any issue.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateRegistry, registryRows, toCsv, bibliographyMarkdown, BUKTI_COLUMNS } from '../../lib/domain/evidence/schema.ts';

const args = process.argv.slice(2);
const flag = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

async function loadRegistry() {
  const fixture = flag('--fixture');
  if (!fixture) return (await import('../../content/evidence/registry.ts')).evidenceRegistry;
  const mod = await import(pathToFileURL(resolve(fixture)).href);
  const make = mod[flag('--export') ?? 'default'];
  if (typeof make !== 'function') throw new Error(`fixture export ${flag('--export')} is not a function`);
  return make();
}

const reg = await loadRegistry();
const issues = validateRegistry(reg);
for (const c of reg.claims) for (const p of [...c.code, ...c.test]) {
  const [file, anchor] = p.split('#');
  if (!existsSync(file)) { issues.push({ code: 'mapping-path', at: `claim:${c.id}`, detail: `missing file ${p}` }); continue; }
  if (anchor && !readFileSync(file, 'utf8').includes(anchor)) issues.push({ code: 'mapping-anchor', at: `claim:${c.id}`, detail: `anchor "${anchor}" not found in ${file}` });
}
if (issues.length) {
  for (const i of issues) console.error(`${i.code} ${i.at}: ${i.detail}`);
  console.error(`evidence:validate FAILED (${issues.length} issue${issues.length > 1 ? 's' : ''}).`);
  process.exit(1);
}
console.log(`evidence:validate passed (${reg.id} v${reg.version}: ${reg.sources.length} sources, ${reg.claims.length} claims, ${reg.structures.length} structure links).`);

const out = flag('--write');
if (out) {
  mkdirSync(out, { recursive: true });
  writeFileSync(resolve(out, 'BUKTI.csv'), toCsv([[...BUKTI_COLUMNS], ...registryRows(reg)]));
  writeFileSync(resolve(out, 'BIBLIOGRAFI.md'), bibliographyMarkdown(reg));
  console.log(`exported ${out}/BUKTI.csv and ${out}/BIBLIOGRAFI.md`);
}
