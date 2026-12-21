# HANDOFF — GOAL 06 Rilis (akhir rangkaian)

## Status dan tahap
**PASS** (06-1 s/d 06-7). Rangkaian 01–06 selesai. **Tidak ada deploy produksi**; pemilik yang mempublikasikan.

## Revisi dasar, perubahan lokal dan lokasi implementasi
- Dasar: `889f87a` (akhir Tahap 05), branch `ocula/01-fondasi`; commit Tahap 06 di atasnya. Belum di-push.
- Baru: `components/atlas/WebGLFallback.tsx`, `scripts/qa/{stage01,stage06,static-server,review-sheet}`, pixel ratio adaptif dan karantina teks lama di atlas, perbaikan tautan kuliah, tata letak ponsel, polesan SVG.
- Berkas lokal pemilik tidak disentuh: `Ocula_Coding_Agent_Package.zip`, `Ocula_Revised_Product_Strategy.pdf`, `.claude/`.

## Cara membuka pelajaran pertama
```
npm ci
npm run dev          # http://localhost:5173/ajar?lecture=blok-pupil&pos=0
```
Atau build produksi: `npm run build:static && npm run serve:static` → `http://localhost:4173`. Panduan dosen: `PANDUAN.md`.

## Artefak wajib beserta path
| Artefak | Path |
|---|---|
| Laporan QA | `docs/ocula/06/LAPORAN_QA.md`, `regression/`, `UJI_PENERIMAAN.csv` |
| Daftar kekurangan | `docs/ocula/06/KEKURANGAN.md` |
| Lembar SpM | `docs/ocula/06/REVIEW_SpM.md` + `.csv` (persetujuan kosong) |
| Audit ilmiah | `docs/ocula/06/AUDIT_ILMIAH.md`, `BUKTI.csv`, `BIBLIOGRAFI.md` |
| Matriks cakupan | `docs/ocula/06/COVERAGE.md` (+ `docs/ocula/05/MATRIKS_MODUL.md`) |
| Instruksi Vercel, smoke test, rollback | `docs/ocula/06/VERCEL.md` |
| Lisensi | `docs/ocula/06/LISENSI.md` |
| Panduan satu halaman | `docs/ocula/06/PANDUAN.md` |

## Keputusan yang dipertahankan
Stack (Next/vinext + React 19 + Three.js prosedural), koordinat dan ID struktur, kontrak URL atlas v1 dan ruang ajar v1, registry bukti per topik, representasi selalu diberi isyarat, tanpa angka TIO pasien/dosis/langkah operasi.

## Hasil tiap ID uji dan bukti
06-1..06-7 PASS (lihat CSV). Regresi 01–05 pada kandidat yang sama: 31/31 PASS.

## Klaim, sumber, batas model dan bagian menunggu review SpM
60 klaim `source-checked`, 0 disetujui SpM. Batas dan celah: `AUDIT_ILMIAH.md`, `KEKURANGAN.md`. Semua scene menunggu review.

## Penghalang, reproduksi dan tindakan berikut yang belum dicoba
- GPU nyata, Firefox/Safari, proyektor dan layar sentuh fisik belum diuji.
- Tidak ada preview Vercel yang diotorisasi; tidak ada URL deploy yang dibuat.

## Titik mulai berikutnya
Push branch → preview Vercel → smoke test di `VERCEL.md` → isi `REVIEW_SpM.csv` bersama dokter → migrasi teks atlas lama ke registry.
