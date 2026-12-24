'use client';
import DocHeader from '@/components/ocula/DocHeader';
import { useCallback, useEffect, useState } from 'react';

interface Overview {
  institutionId: string;
  cohorts: { id: string; name: string }[];
  assignments: { id: string; cohortId: string; releaseId: string; mode: string }[];
}

async function api(path: string, init?: RequestInit): Promise<{ status: number; body: unknown }> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-demo-subject': 'demo-faculty',
      ...((init?.headers as Record<string, string> | undefined) ?? {}),
    },
    credentials: 'same-origin',
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

export default function FacultyHome({ demoMode }: { demoMode: boolean }) {
  const [institutionId, setInstitutionId] = useState('demo-institution');
  const [name, setName] = useState('');
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!institutionId) return;
    const res = (await api(`/api/faculty/overview?institutionId=${encodeURIComponent(institutionId)}`)) as {
      status: number;
      body: Overview & { error?: string };
    };
    if (res.status === 200) {
      setData(res.body);
      setError('');
    } else {
      setError('Kohort tidak dapat dimuat. Coba muat ulang halaman.');
    }
  }, [institutionId]);

  useEffect(() => {
    // Initial data load on mount/navigation: legitimate effect use (async fetch, not render-derived state).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (demoMode) refresh();
  }, [demoMode, refresh]);

  async function createCohort(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const res = (await api('/api/faculty/cohorts', {
        method: 'POST',
        body: JSON.stringify({ institutionId, name: name.trim() }),
      })) as { status: number; body: { id?: string } };
      if (res.status === 201) {
        setName('');
        await refresh();
      } else {
        setError('Gagal membuat kohort.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="lab-page">
      <DocHeader current="faculty" />
      <h1>Kohort & penugasan</h1>
      {demoMode && (
        <p className="lab-note lab-demo" role="status">
          Mode contoh: kohort dan peserta di sini bukan data nyata.
        </p>
      )}
      {!demoMode && (
        <p className="lab-note lab-warn" role="status">
          Kohort dan penugasan membutuhkan akun institusi, yang belum tersedia di versi ini. Atlas, topik, dan kuliah dapat dipakai tanpa akun.
        </p>
      )}
      {error && (
        <p role="alert">{error}</p>
      )}
      {demoMode && <form onSubmit={createCohort} className="lab-form">
        <label>
          ID institusi
          <input value={institutionId} onChange={(e) => setInstitutionId(e.target.value)} />
        </label>
        <label>
          Nama kohort baru
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="cth. PPDS 2026-A" />
        </label>
        <button type="submit" className="lab-button" disabled={busy || !demoMode}>
          Buat kohort
        </button>
      </form>}
      {data && (
        <>
          <h2 className="lab-h2">Kohort ({data.cohorts.length})</h2>
          <ol className="lab-list">
            {data.cohorts.map((c) => (
              <li key={c.id}>
                <a href={`/faculty/cohorts/${c.id}`}>
                  <strong>{c.name}</strong>
                  <span>{c.id.slice(0, 8)}…</span>
                </a>
              </li>
            ))}
          </ol>
          <h2 className="lab-h2">Penugasan ({data.assignments.length})</h2>
          <ol className="lab-list">
            {data.assignments.map((a) => (
              <li key={a.id}>
                <span>
                  <strong>{a.releaseId}</strong>
                  <span> · {a.mode}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="lab-note"><a href="/lab">Latihan fundus</a></p>
    </main>
  );
}
