# HANDOFF — GOAL 03 Fisiologi-Optik

## Status dan tahap
**PASS** (6/6 uji). Lanjut ke Tahap 04.

## Revisi dasar, perubahan lokal dan lokasi implementasi
- Dasar: `c8839f4` (akhir Tahap 02), branch `ocula/01-fondasi`. Belum di-push.
- Mesin model (murni, tanpa renderer): `lib/domain/optics/eyeModel.ts` (vergensi, Gullstrand-LeGrand, refraksi, akomodasi, domain), `lib/domain/neuro/pupil.ts` (refleks pupil, RAPD), `lib/domain/simulation/aqueous.ts` (dipakai ulang, tidak diubah).
- Ruang ajar `/ajar`: `app/ajar/`, `components/teach/` (`TeachApp.tsx`, `types.ts`, `ui.ts`, `lectures.ts`, `AnnotationLayer.tsx`, `teach.css`), scene `components/teach/scenes/{optics,physiology}.tsx`.
- Kontrak URL ajar: `lib/domain/teach/sceneState.ts`.
- Registry v0.3.0: topik `optics`, `physiology`, `clinical` (awal).
- QA: `scripts/qa/stage03.mjs`; lembar hitung `scripts/qa/optics_handcalc.py` → `tests/fixtures/optics/handcalc.json`.

## Perintah menjalankan, URL dan langkah demo
```
npm run dev   # http://localhost:5173/ajar
node scripts/qa/stage03.mjs
```
Demo: `/ajar?scene=optics&step=1` → prediksi → reveal → `→` ke koreksi minus. `/ajar?scene=pupil-reflex&step=4` → Spasi (senter berayun). `/ajar?scene=aqueous-balance&step=1`.

## Artefak wajib beserta path
`HITUNG.md` (lembar hitung + batas interpretasi), `UJI_PENERIMAAN.csv`, `BUKTI.csv`, `BIBLIOGRAFI.md`, `logs/qa-stage03.json`, `screens/`.

## Keputusan yang dipertahankan dan kontrak yang dipakai tahap berikut
- **API parameter dibekukan** (`?scene=…&step=…&p.<param>=…&labels=0&lang=en&drawer=source|notes&v=1`). URL = preset langkah + override; nilai di luar rentang ditolak per parameter. Parameter scene:
  - `optics`: obj ∈ {inf, 6, 1, 0.5, 0.4, 0.33, 0.25}; al 21–28 (0,1); acc 0–10 (0,25); lens −10…10 (0,25); corr bool.
  - `aqueous-balance`: F 0,5–4; C 0,05–0,5; U 0–1,5.
  - `tear-film`: lipid ∈ {normal, deficient}. `pupil-reflex`: light ∈ {none,R,L}; lesion ∈ {none, optic-R, optic-L, cn3-R, cn3-L}; sev 0–1.
- Kalkulasi tunak (Goldmann, vergensi) terpisah dari ilustrasi dinamis (fase animasi 0–1 tanpa satuan waktu).
- Setiap langkah: judul, kalimat singkat, prediksi opsional sebelum reveal, daftar klaim untuk "Sumber". Catatan dosen per scene: tujuan, pertanyaan, jawaban, miskonsepsi.
- Penyakit dan tindakan ditunda ke Tahap 04 (kecuali prinsip arah obat pada scene aqueous).

## Hasil tiap ID uji dan bukti
Lihat `UJI_PENERIMAAN.csv`. Tes otomatis: 28 berkas, 325 lulus, 1 skip.

## Klaim, sumber, batas model dan bagian menunggu review SpM
- Optik C-OPT-001..007; fisiologi C-TEAR-001..002, C-PUPIL-001..003, C-PHOTO-001..003, C-RC-001..002, C-AQ-001..003; klinis C-GLC-001, C-DRUG-001.
- Batas: optika paraksial tanpa aberasi/astigmatisme; akomodasi sebagai daya tambahan; diameter pupil ilustratif; Goldmann tunak (sumber menyebut terlalu sederhana); animasi kualitatif.
- Menunggu SpM: semua scene `/ajar`, terutama urutan RAPD dan teks prediksi.

## Penghalang, reproduksi dan tindakan berikut yang belum dicoba
- Sumber kedua untuk banyak klaim fisiologi (TFOS DEWS II, Webvision) belum dibaca.
- Dev server menyimpan modul basi setelah berkas registry ditulis ulang → restart server sebelum QA.

## Titik mulai berikutnya
Tahap 04: pelajaran unggulan "Blok pupil" (6 langkah, banding terkunci, iridotomi), katalog patologi, pemetaan citra, prinsip intervensi.
