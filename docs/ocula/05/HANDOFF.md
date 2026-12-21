# HANDOFF — GOAL 05 Neuro-Kelas

## Status dan tahap
**PASS** (7/7). **Fitur dibekukan**; kandidat diserahkan ke QA Tahap 06.

## Revisi dasar, perubahan lokal dan lokasi implementasi
- Dasar: `786d42b` (akhir Tahap 04), branch `ocula/01-fondasi`. Belum di-push.
- Model murni: `lib/domain/neuro/visualPathway.ts` (rute serabut → defek), `lib/domain/neuro/motility.ts` (9 arah pandang, palsi CN III/IV/VI).
- Scene: `components/teach/scenes/neuro.tsx`. Kuliah `jalur-visual` di `components/teach/lectures.ts`.
- Atlas: tautan "Ruang ajar" di header; alat lama (Lab, Fakultas) dipindah ke footer; **perbaikan**: resize kanvas tidak lagi me-reset kamera (`EyeScene.tsx`, `framedOnce`).
- Registry v0.5.0 (60 klaim, 35 sumber). QA `scripts/qa/stage05.mjs`.

## Perintah menjalankan, URL dan langkah demo
Tiga kuliah: `/ajar?lecture=refraksi&pos=0`, `/ajar?lecture=blok-pupil&pos=0`, `/ajar?lecture=jalur-visual&pos=0`. Navigasi → saja; N catatan; S sumber; P proyektor.

## Artefak wajib beserta path
`MATRIKS_MODUL.md` (matriks modul + tiga kuliah), `UJI_PENERIMAAN.csv`, `BUKTI.csv`, `BIBLIOGRAFI.md`, `logs/qa-stage05.json`, `screens/`.

## Keputusan yang dipertahankan dan kontrak yang dipakai tahap berikut
- Konvensi sisi: lapang pandang digambar seperti dilihat pasien (OS kiri, OD kanan); diagram jalur dilihat dari atas, anterior di atas; motilitas & refleks pupil menghadap pasien (mata kanan pasien di kiri gambar); fundus OD tampilan pemeriksa (diskus di kanan). Semua ditulis permanen di isyarat scene.
- Parameter baru: `visual-pathway` lesion ∈ {none, optic-nerve-R/L, chiasm, optic-tract-R/L, meyer-R/L, parietal-R/L, occipital-R/L}; `motility` palsy ∈ {none, cn3, cn4, cn6}, side R/L, tilt none/R/L, pupil bool, gaze "x,y".
- Kuis: langkah kuis memakai judul netral; caption jawaban hanya muncul setelah reveal.

## Hasil tiap ID uji dan bukti
`UJI_PENERIMAAN.csv`: 05-1 s/d 05-7 PASS. Unit test: 34 berkas, 381+ lulus.

## Klaim, sumber, batas model dan bagian menunggu review SpM
- Klaim baru: C-VP-001..003, C-MOT-001..004.
- Batas: makula sparing dan organisasi serabut makula tidak dimodelkan; lesi kiasma hanya tipe sentral; besar deviasi motilitas ilustratif; palsi parsial/divisional tidak dimodelkan.
- Menunggu SpM: tabel lesi → defek, pola motilitas (khususnya CN IV & kemiringan kepala), konvensi orientasi.

## Penghalang, reproduksi dan tindakan berikut yang belum dicoba
- Fullscreen API ditolak di Chrome headless; mode proyektor diuji lewat kelas CSS, keluar layar penuh nyata perlu dicek manual di laptop kelas.
- Inersia OrbitControls meluruh lambat di headless (FPS rendah); uji kamera memakai pose dari URL.

## Titik mulai berikutnya
Tahap 06: regresi penuh 01–05 pada kandidat yang sama, uji build statis + fallback WebGL + layar kecil + performa, lembar review SpM, panduan Vercel.
