# HANDOFF — GOAL 01 Fondasi

## Status dan tahap
**PASS** untuk Tahap 01 (6/6 uji penerimaan, dengan catatan pada 01-6: proyektor diuji lewat emulasi 1024×768). Mode rangkaian: lanjut ke Tahap 02 Atlas-3D.

## Revisi dasar, perubahan lokal dan lokasi implementasi
- Dasar: `38a7f21` (`codex/ocula-atlas`). Kerja: branch `ocula/01-fondasi`, commit implementasi `a1642c1` + commit handoff ini. Belum di-push.
- Tidak dilacak, sengaja tidak disentuh: `Ocula_Coding_Agent_Package.zip`, `Ocula_Revised_Product_Strategy.pdf`, `.claude/launch.json` (konfigurasi dev lokal).
- Implementasi:
  - Registry bukti: `content/evidence/registry.ts` (v0.1.0, 2 sumber, 7 klaim kornea).
  - Skema + validator + ekspor: `lib/domain/evidence/schema.ts`; CLI `scripts/evidence/validate.mjs` (`npm run evidence:validate`, `npm run evidence:export`).
  - Kontrak state/URL: `lib/domain/sceneUrl.ts`; dipakai di `components/atlas/Explorer.tsx` dan `components/atlas/EyeScene.tsx` (`cameraRequest`, `onCameraChange`, atribut `data-camera`).
  - Drawer Sumber: `components/atlas/EvidenceInspector.tsx` + gaya di `components/atlas/atlas.css`.
  - Geometri kornea berbasis bukti: `components/atlas/geometry.ts` (`CORNEA_CCT_MM`, `CORNEA_ANTERIOR_APEX`), `components/atlas/exploration.ts` (panjang aksial dari apeks anterior).
  - Uji: `tests/evidence/registry.test.ts`, `tests/domain/sceneUrl.test.ts`, fixture `tests/fixtures/evidence/broken.ts`, cek `#cornea-cct`/`#cornea-relations`/`#cornea-layer-order` di `scripts/validate-eye.mjs`.

## Perintah menjalankan, URL dan langkah demo
```
npm ci
npm run dev            # http://localhost:5173
npm run evidence:validate
npx vitest run
node scripts/validate-eye.mjs
```
Demo: buka `http://localhost:5173/?s=cornea&v=1` → Kornea terpilih → tombol **Sumber** di inspector → 7 klaim dengan locator, kutipan jangkar dan tautan → Escape. Putar model, salin URL (`cv=` tercatat), buka di tab baru → pose sama. Tombol Reset (ikon putar di kanan kanvas) → default.

## Artefak wajib beserta path
- Inventaris + keputusan stack: `docs/ocula/01/INVENTARIS.md`
- Uji penerimaan terisi: `docs/ocula/01/UJI_PENERIMAAN.csv`
- Registry terekspor: `docs/ocula/01/BUKTI.csv`, `docs/ocula/01/BIBLIOGRAFI.md`
- Log: `docs/ocula/01/logs/` (tsc, vitest, validator, build, fixture negatif, npm ci bersih)
- Screenshot: `docs/ocula/01/screens/` (baseline, URL, Sumber buka/tutup, reload, reset, 1024×768)

## Keputusan yang dipertahankan dan kontrak untuk tahap berikut
- **Stack dibekukan**: Next/vinext + React 19 + Three.js prosedural; konten di `content/`, logika murni di `lib/domain/`, render di `components/`.
- **Koordinat** (tidak berubah): +X anterior, +Y superior, +Z temporal (mata kanan), 12 mm per unit; mata kiri = cermin Z. Apeks endotel x = 1,000; apeks anterior kornea x = 1,0446.
- **Kontrak URL v1**: `s` (StructureId), `side` (right|left), `cam` (oblique|front|side), `cv` (6 angka: posisi kamera + target, |nilai| ≤ 25), `lang` (id|en), `panel` (none|source), `v=1`. Nilai salah jatuh ke default per-field; versi lain → seluruh URL diabaikan. Hanya nilai non-default ditulis. Preset/sisi/modul/reset menghapus `cv`. Reset tidak mengubah bahasa.
- **Registry**: ID klaim `C-<STRUKTUR>-NNN`; tiap klaim wajib sumber+locator+kutipan ≤25 kata, scope, ketidakpastian, representasi (measured/representative/schematic/qualitative), implikasi desain, peta kode dan tes. Klaim satu-sumber wajib `corroborationGap` atau ketidakpastian tinggi. Status `spm-approved` ditolak validator.
- Struktur tanpa klaim registry tidak menampilkan tombol Sumber (materi belum lengkap tidak dimunculkan).

## Hasil tiap ID uji dan bukti
| ID | Status | Bukti utama |
|---|---|---|
| 01-1 | PASS | `logs/npm-ci-clean.log` (npm ci + build bersih lulus), `logs/build.log`, `screens/01-1-url-cornea-1366.jpg` |
| 01-2 | PASS | pose kamera identik sebelum/sesudah drawer; `screens/01-2-*.jpg` |
| 01-3 | PASS | `logs/01-3-negative-fixture.log` (fixture exit 1, asli exit 0) |
| 01-4 | PASS | `screens/01-4-*.jpg`, `tests/domain/sceneUrl.test.ts` |
| 01-5 | PASS | `BUKTI.csv`, `BIBLIOGRAFI.md`, `logs/evidence-validate.log` |
| 01-6 | PASS (emulasi) | `screens/01-6-projector-1024x768.jpg`; proyektor fisik belum diuji |

Regresi: `tsc` lulus; vitest 24 berkas, 259 lulus, 1 skip (baseline 243); validator mata, eksplorasi, konten lulus; build produksi lulus. Lint baseline sudah merah (44 masalah) dan tidak bertambah pada berkas yang disentuh.

## Klaim, sumber, batas model dan bagian menunggu review SpM
- C-CORNEA-001…006: Ludwig, Lopez, Sevensma. *Anatomy, Head and Neck, Eye Cornea*. StatPearls, update 2023-08-07 (NBK470340), teks penuh dibaca 2026-12-21.
- C-CORNEA-007: Doughty & Zaman 2000, Surv Ophthalmol 44(5):367-408, doi:10.1016/s0039-6257(00)00110-7; **hanya abstrak** yang dibaca. Nilai untuk dewasa kulit putih; data populasi Indonesia/Asia Tenggara belum dicari.
- Semua klaim tunggal-sumber (celah dicatat per klaim). C-CORNEA-003 (65–75% refraksi) ditandai ketidakpastian tinggi dan tidak boleh dipakai kuantitatif sebelum model optik Tahap 03.
- Batas model: ketebalan kornea meruncing ke nol di limbus (penyederhanaan, bukan klaim ketebalan perifer); radius kurvatura anterior baru (≈7,76 mm) adalah turunan geometris, bukan klaim bersumber.
- Menunggu review SpM: seluruh 7 klaim, dan perubahan ketebalan kornea pada model makro.

## Penghalang, reproduksi dan tindakan berikut yang belum dicoba
- NCBI/PubMed menolak fetch otomatis (reCAPTCHA/cookie); berhasil dibaca lewat browser bawaan. Teks penuh Doughty & Zaman berbayar, belum diakses.
- Sumber kedua untuk klaim kornea (BCSC Section 8, FIPAT/TA2, AAO "Five layers of the cornea") belum dibaca.
- Proyektor fisik tidak tersedia; hanya emulasi resolusi.
- Situs historis `ocula-eye.vercel.app` belum dibuka.
- Checkout bersih (`npm ci` di worktree): install dan build lulus, tetapi 3 tes `tests/pilot/validate.test.ts` (alat lama) gagal karena membutuhkan `lab-demo/private/` yang di-gitignore. Bukan regresi tahap 01; perlu fixture/generator otomatis sebelum QA Tahap 06.

## Titik mulai berikutnya
Tahap 02 Atlas-3D: mulai dari audit landmark per struktur (tabel struktur/parent/sisi/landmark/satuan/sumber/deviasi), migrasikan sumber lama di `components/atlas/content.ts` ke registry per struktur, lalu benahi kontrak layar (model ≥ ¾ layar 1366×768, sidebar dan paragraf ke drawer on-demand).
