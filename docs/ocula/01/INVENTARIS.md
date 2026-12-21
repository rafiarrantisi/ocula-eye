# Inventaris baseline — Tahap 01

Revisi dasar: `38a7f21` (branch `codex/ocula-atlas`, sinkron dengan `origin`). Kerja tahap ini di branch `ocula/01-fondasi`.
Berkas lokal pemilik yang tidak dilacak dan dibiarkan apa adanya: `Ocula_Coding_Agent_Package.zip`, `Ocula_Revised_Product_Strategy.pdf`.

## Identitas dan ketersediaan
- Upstream: `https://github.com/rafiarrantisi/ocula-eye` (remote `origin`, branch `codex/ocula-atlas` dan `part01-aqueous-runtime`).
- Situs historis `https://ocula-eye.vercel.app/` belum dibuka di tahap ini; preview lama di handoff Codex juga tidak diverifikasi.
- Riwayat: 19 commit. Commit `PART01`–`PART06` berasal dari paket instruksi lama yang **berbeda** dengan paket ZIP ini. Hasilnya dianggap pekerjaan yang dipertahankan, bukan tahap yang sudah lolos.

## Route
| Route | Isi | Status dalam alur mengajar |
|---|---|---|
| `/` | Atlas 3D (`components/atlas/Explorer.tsx`) | Inti; dipakai tahap 01 |
| `/lab`, `/lab/[caseId]` | Latihan citra fundus sintetis (12 kasus demo) | Alat lama, di luar alur mengajar |
| `/faculty`, `/faculty/cohorts/[id]` | Alur fakultas demo | Alat lama, di luar alur mengajar |
| `/learner`, `/learner/sign-in` | Identitas peserta demo | Alat lama, di luar alur mengajar |
| `/api/*` (16 route) | Attempt, bridge, faculty, packs, preview-session | Butuh Postgres atau `LAB_DEMO_STORE=1`; tidak dipakai atlas |

## Aset dan lisensi
- Model mata: prosedural (Three.js), tidak ada mesh/tekstur eksternal. Tidak ada salinan BodyParts3D atau plat buku.
- `public/lab-demo/*.png` (12): fundus sintetis hasil generator repo, diberi label sintetis.
- `public/*.svg`: ikon starter. `vendor/shadcn-tailwind-4.13.0.LICENSE.md`: lisensi komponen UI.
- Teks sumber baru (StatPearls) berlisensi CC BY-NC-ND 4.0: hanya diparafrasakan plus kutipan jangkar ≤25 kata.

## Dependensi (dibekukan)
Node ≥22.13 (diuji 24.13.0), `package-lock.json` v3 (953 paket). Inti: `next` 16.2.6 via `vinext` 1.0.0-beta.5 + Vite 8, React 19.2.6, `three` 0.186, Tailwind 4, Radix/shadcn, `zod`, `vitest` 3.2.4. Opsional/legacy: `drizzle-orm` + `postgres`, `openseadragon`, `wrangler`.

## Keputusan stack (dibekukan untuk tahap 02–06)
Tetap pada stack yang ada: Next/vinext + React 19 + Three.js prosedural, konten bertipe TypeScript di `content/`, logika murni di `lib/domain/`, uji vitest + skrip validator Node. Tidak ada layanan berbayar, tidak ada API runtime eksternal. Deploy statis Vercel tetap lewat `npm run build:static` → `dist/static`.

## Komponen yang dipertahankan
Atlas makro 32 struktur, potongan bebas + cap, diseksi, exploded, variasi biometri, enam tampilan mikro, modul aqueous (Goldmann), katarak, mekanisme DR, tema terang/gelap.

## Hasil baseline (sebelum perubahan)
- `tsc --noEmit`: lulus. `vitest`: 22 berkas, 243 lulus, 1 skip. `validate-eye`, `validate-exploration`, `content:validate`: lulus. `build`: lulus.
- `npm run lint`: **gagal sejak sebelum tahap ini** (44 masalah: 38 error, 6 warning; mis. `react-hooks/set-state-in-effect`, `no-html-link-for-pages`). Tidak diperbaiki di tahap 01; perubahan tahap ini tidak menambah temuan pada berkas yang disentuh (14 → 14).
- Screenshot: `screens/baseline-1366x768.jpg`.

## Risiko regresi dan temuan untuk tahap berikut
1. Kontrak layar paket belum terpenuhi: pada 1366×768 model hanya ±30% layar; ada dua sidebar permanen, judul besar, dan paragraf di kanvas (Tahap 02).
2. Ketebalan kornea sentral model lama 0,30 mm (di bawah rentang normal 0,473–0,597 mm). **Diperbaiki** di tahap ini (lihat C-CORNEA-007).
3. `content.ts` memuat 30+ sumber lama tanpa locator atau tanggal akses; belum dimigrasikan ke registry (tahap 02 per struktur).
4. Bahasa EN baru menjangkau drawer Sumber; label lain masih Indonesia (Tahap 05).
5. Lint baseline merah dapat menutupi regresi baru; bandingkan per berkas.
