import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource-variable/source-serif-4/wght.css';
import './doc.css';
import { Mark } from './Mark';

/** The Ocula header for document-style pages (practice cases, faculty, learner). */
export default function DocHeader({ current }: { current?: 'lab' | 'faculty' | 'learner' }) {
  return <header className="doc-top"><a className="doc-brand" href="/"><Mark /><span>Ocula</span></a><nav aria-label="Navigasi"><a href="/">Atlas</a><a href="/ajar">Topik</a><a href="/lab" aria-current={current === 'lab' ? 'page' : undefined}>Latihan fundus</a><a href="/faculty" aria-current={current === 'faculty' ? 'page' : undefined}>Fakultas</a></nav></header>;
}
