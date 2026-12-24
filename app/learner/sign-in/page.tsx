import DocHeader from '@/components/ocula/DocHeader';
import '../../lab/lab.css';

export default function LearnerSignInPage() {
  const demo = process.env.LAB_DEMO_STORE === '1';
  return (
    <main className="lab-page">
      <DocHeader current="learner" />
      <h1>Masuk</h1>
      {demo ? (
        <p className="lab-note">
          Mode contoh: halaman penugasan dapat dibuka langsung, tanpa kata sandi dan tanpa data pribadi.
        </p>
      ) : (
        <p className="lab-note lab-warn" role="status">
          Masuk membutuhkan akun institusi, yang belum tersedia di versi ini.
        </p>
      )}
      <p className="lab-note">
        <a href="/learner">Lanjut ke penugasanku</a> · <a href="/lab">Latihan bebas</a>
      </p>
    </main>
  );
}
