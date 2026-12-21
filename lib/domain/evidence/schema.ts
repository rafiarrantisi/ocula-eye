// Evidence registry contract (Ocula GOAL 01). Pure and dependency-free so the
// app, node scripts and vitest share one validator. Columns mirror the
// package template BUKTI.csv so the bibliography and review sheet are exports
// of this data, never hand-maintained copies.

export const REGISTRY_SCHEMA_VERSION = 1;

export type Lang = 'id' | 'en';
export type LocalizedText = Record<Lang, string>;

export type SourceKind = 'review' | 'meta-analysis' | 'textbook' | 'guideline' | 'primary';
export type ReviewStatus = 'draft' | 'source-checked' | 'spm-approved';
export type Uncertainty = 'low' | 'moderate' | 'high';
/** What the rendered implementation is, so a schematic is never sold as measured. */
export type Representation = 'measured' | 'representative' | 'schematic' | 'qualitative';

export interface EvidenceSource {
  id: string;
  kind: SourceKind;
  title: string;
  authors: string;
  container: string;
  year: number;
  /** Working canonical URL; DOI when one exists. */
  url: string;
  doi?: string;
  pmid?: string;
  license?: string;
  /** ISO date the full text (or abstract, see `accessScope`) was actually read. */
  accessed: string;
  accessScope: 'full-text' | 'abstract';
}

export interface SourceRef {
  sourceId: string;
  /** Section heading, table, figure or page that carries the statement. */
  locator: string;
  /** Short verbatim anchor (<= 25 words) to re-find the passage. */
  quote: string;
}

export interface EvidenceClaim {
  id: string;
  scene: string;
  structure: string;
  text: LocalizedText;
  refs: SourceRef[];
  scope: string;
  uncertainty: Uncertainty;
  representation: Representation;
  designImplication: string;
  /** Repo paths (optionally `path#symbol`) that implement the claim. */
  code: string[];
  /** Repo paths of the checks that guard the implementation. */
  test: string[];
  review: ReviewStatus;
  /** Present when only one source supports a consequential claim. */
  corroborationGap?: string;
}

export interface StructureEvidence {
  structure: string;
  claims: string[];
}

export interface EvidenceRegistry {
  schemaVersion: number;
  id: string;
  version: string;
  sources: EvidenceSource[];
  claims: EvidenceClaim[];
  structures: StructureEvidence[];
}

/** One topic file: its own sources, claims and structure/scene links. */
export interface EvidenceTopic {
  id: string;
  sources: EvidenceSource[];
  claims: EvidenceClaim[];
  structures: StructureEvidence[];
}

/** Merge topic files; a source shared by topics must be declared identically. */
export function composeRegistry(id: string, version: string, topics: EvidenceTopic[]): EvidenceRegistry {
  const sources = new Map<string, EvidenceSource>();
  for (const t of topics) for (const s of t.sources) {
    const prev = sources.get(s.id);
    if (prev && JSON.stringify(prev) !== JSON.stringify(s)) throw new Error(`source ${s.id} declared differently in topic ${t.id}`);
    sources.set(s.id, s);
  }
  const links = new Map<string, string[]>();
  for (const t of topics) for (const l of t.structures) links.set(l.structure, [...(links.get(l.structure) ?? []), ...l.claims]);
  return {
    schemaVersion: REGISTRY_SCHEMA_VERSION, id, version,
    sources: [...sources.values()],
    claims: topics.flatMap(t => t.claims),
    structures: [...links].map(([structure, claims]) => ({ structure, claims })),
  };
}

export interface RegistryIssue { code: string; at: string; detail: string }

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CLAIM_ID = /^C-[A-Z]+-\d{3}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const SEMVER = /^\d+\.\d+\.\d+$/;
const MAX_QUOTE_WORDS = 25;

function duplicates(ids: string[]) {
  const seen = new Set<string>();
  return ids.filter(id => (seen.has(id) ? true : (seen.add(id), false)));
}

function checkSource(s: EvidenceSource, issues: RegistryIssue[]) {
  const at = `source:${s.id}`;
  if (!ID.test(s.id)) issues.push({ code: 'source-id', at, detail: 'id must be kebab-case' });
  if (!/^https:\/\//.test(s.url)) issues.push({ code: 'source-url', at, detail: 'url must be https' });
  if (!ISO_DATE.test(s.accessed)) issues.push({ code: 'source-accessed', at, detail: 'accessed must be YYYY-MM-DD' });
  if (!s.title.trim() || !s.authors.trim() || !s.container.trim()) issues.push({ code: 'source-meta', at, detail: 'title, authors and container are required' });
  if (!Number.isInteger(s.year) || s.year < 1800) issues.push({ code: 'source-year', at, detail: 'year must be a real publication year' });
}

function checkClaim(c: EvidenceClaim, sourceIds: Set<string>, issues: RegistryIssue[]) {
  const at = `claim:${c.id}`;
  if (!CLAIM_ID.test(c.id)) issues.push({ code: 'claim-id', at, detail: 'id must look like C-CORNEA-001' });
  if (!c.text.id?.trim() || !c.text.en?.trim()) issues.push({ code: 'claim-text', at, detail: 'Indonesian and English text are required' });
  if (c.refs.length === 0) issues.push({ code: 'claim-unsourced', at, detail: 'a claim needs at least one source reference' });
  for (const r of c.refs) {
    if (!sourceIds.has(r.sourceId)) issues.push({ code: 'claim-source-missing', at, detail: `unknown source ${r.sourceId}` });
    if (!r.locator.trim()) issues.push({ code: 'claim-locator', at, detail: `empty locator for ${r.sourceId}` });
    const words = r.quote.trim().split(/\s+/).filter(Boolean).length;
    if (words === 0 || words > MAX_QUOTE_WORDS) issues.push({ code: 'claim-quote', at, detail: `quote must be 1-${MAX_QUOTE_WORDS} words` });
  }
  if (!c.designImplication.trim() || !c.scope.trim()) issues.push({ code: 'claim-design', at, detail: 'scope and design implication are required' });
  if (c.code.length === 0 || c.test.length === 0) issues.push({ code: 'claim-mapping', at, detail: 'code and test mapping are required' });
  if (c.review === 'spm-approved') issues.push({ code: 'claim-review', at, detail: 'expert approval cannot be asserted from the repository' });
  const distinctSources = new Set(c.refs.map(r => r.sourceId)).size;
  if (c.uncertainty !== 'high' && distinctSources < 2 && !c.corroborationGap?.trim()) {
    issues.push({ code: 'claim-corroboration', at, detail: 'single-source claim must record corroborationGap or be marked high uncertainty' });
  }
}

/** Returns every problem found; an empty array means the registry is valid. */
export function validateRegistry(reg: EvidenceRegistry): RegistryIssue[] {
  const issues: RegistryIssue[] = [];
  if (reg.schemaVersion !== REGISTRY_SCHEMA_VERSION) issues.push({ code: 'schema-version', at: reg.id, detail: `expected ${REGISTRY_SCHEMA_VERSION}` });
  if (!SEMVER.test(reg.version)) issues.push({ code: 'registry-version', at: reg.id, detail: 'version must be semver' });
  for (const d of duplicates(reg.sources.map(s => s.id))) issues.push({ code: 'source-duplicate', at: `source:${d}`, detail: 'duplicate id' });
  for (const d of duplicates(reg.claims.map(c => c.id))) issues.push({ code: 'claim-duplicate', at: `claim:${d}`, detail: 'duplicate id' });
  const sourceIds = new Set(reg.sources.map(s => s.id));
  reg.sources.forEach(s => checkSource(s, issues));
  reg.claims.forEach(c => checkClaim(c, sourceIds, issues));
  const claimIds = new Set(reg.claims.map(c => c.id));
  const linked = new Set<string>();
  for (const link of reg.structures) {
    for (const id of link.claims) {
      linked.add(id);
      if (!claimIds.has(id)) issues.push({ code: 'link-claim-missing', at: `structure:${link.structure}`, detail: `unknown claim ${id}` });
    }
  }
  for (const c of reg.claims) if (!linked.has(c.id)) issues.push({ code: 'claim-orphan', at: `claim:${c.id}`, detail: 'claim is not linked to any structure' });
  const cited = new Set(reg.claims.flatMap(c => c.refs.map(r => r.sourceId)));
  for (const s of reg.sources) if (!cited.has(s.id)) issues.push({ code: 'source-uncited', at: `source:${s.id}`, detail: 'source supports no claim' });
  return issues;
}

export function claimsForStructure(reg: EvidenceRegistry, structure: string): EvidenceClaim[] {
  const ids = reg.structures.find(s => s.structure === structure)?.claims ?? [];
  return ids.map(id => reg.claims.find(c => c.id === id)).filter((c): c is EvidenceClaim => Boolean(c));
}

export function sourceById(reg: EvidenceRegistry, id: string) {
  return reg.sources.find(s => s.id === id);
}

/** Rows in the package BUKTI.csv column order, one per (claim, source ref). */
export const BUKTI_COLUMNS = ['claim_id', 'scene', 'claim', 'source_id', 'title', 'author', 'year', 'url', 'locator', 'accessed', 'scope', 'uncertainty', 'design_implication', 'code', 'test', 'review_status'] as const;

export function registryRows(reg: EvidenceRegistry): string[][] {
  return reg.claims.flatMap(c => c.refs.map(r => {
    const s = sourceById(reg, r.sourceId);
    return [c.id, c.scene, c.text.id, r.sourceId, s?.title ?? '', s?.authors ?? '', String(s?.year ?? ''), s?.url ?? '', r.locator, s?.accessed ?? '', c.scope, c.uncertainty, c.designImplication, c.code.join(' '), c.test.join(' '), c.review];
  }));
}

export function toCsv(rows: string[][]): string {
  const cell = (v: string) => {
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; // spreadsheet formula guard
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return rows.map(r => r.map(cell).join(',')).join('\n') + '\n';
}

export function bibliographyMarkdown(reg: EvidenceRegistry): string {
  const lines = [`# Bibliografi — ${reg.id} v${reg.version}`, '', 'Diekspor otomatis dari registry. Jangan diedit manual.', ''];
  const sorted = [...reg.sources].sort((a, b) => a.authors.localeCompare(b.authors));
  for (const s of sorted) {
    const ids = [s.doi ? `doi:${s.doi}` : '', s.pmid ? `PMID ${s.pmid}` : ''].filter(Boolean).join(' · ');
    const usedBy = reg.claims.filter(c => c.refs.some(r => r.sourceId === s.id)).map(c => c.id).join(', ');
    lines.push(`- **[${s.id}]** ${s.authors}. *${s.title}*. ${s.container}; ${s.year}. ${s.url}${ids ? ` (${ids})` : ''}. Dibaca ${s.accessed} (${s.accessScope}). Klaim: ${usedBy}.`);
  }
  return lines.join('\n') + '\n';
}
