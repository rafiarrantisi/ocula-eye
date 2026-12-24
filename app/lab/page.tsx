import DocHeader from '@/components/ocula/DocHeader';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import './lab.css';

interface DemoCase {
  caseId: string;
  title: string;
  modality: string;
  tasks: { taskId: string; kind: string }[];
}

async function loadManifest(): Promise<{ releaseId: string; version: string; cases: DemoCase[] } | null> {
  try {
    const raw = await readFile(path.join(process.cwd(), 'public', 'lab-demo', 'public-manifest.json'), 'utf8');
    return JSON.parse(raw) as { releaseId: string; version: string; cases: DemoCase[] };
  } catch {
    return null;
  }
}

function CaseRow({ href, children }: { href?: string; children: React.ReactNode }) {
  return href ? <a href={href}>{children}</a> : <div className="lab-row">{children}</div>;
}

const TASK: Record<string, string> = { localization: 'Tandai lokasi', grade: 'Tentukan derajat', feature: 'Kenali temuan' };

export default async function LabHome() {
  const manifest = await loadManifest();
  const demo = process.env.LAB_DEMO_STORE === '1';
  return (
    <main className="lab-page">
      <DocHeader current="lab" />
      <h1>Latihan interpretasi fundus</h1>
      <p className="lab-note">
        Tandai temuan pada gambar fundus, kirim jawaban, lalu baca umpan baliknya. Semua gambar di sini
        <strong> ilustrasi sintetis</strong>, bukan foto pasien, dan belum ditelaah dokter spesialis mata.
      </p>
      {!demo && (
        <p className="lab-note lab-warn" role="status">
          Latihan belum dapat dibuka di versi ini, karena jawaban peserta perlu disimpan di server.
        </p>
      )}
      {!manifest ? (
        <p className="lab-note" role="status">
          Kasus latihan belum tersedia.
        </p>
      ) : (
        <>
          <ol className="lab-list">
            {manifest.cases.map((c, i) => (
              <li key={c.caseId}>
                <CaseRow href={demo ? `/lab/${c.caseId}` : undefined}>
                  <strong>{i + 1}. {c.title}</strong>
                  <span>{c.tasks.map((t) => TASK[t.kind] ?? t.kind).join(', ')}</span>
                </CaseRow>
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="lab-note"><a href="/">Kembali ke atlas</a></p>
    </main>
  );
}
