# HANDOFF — GOAL 02 Atlas-3D

## Status dan tahap
**PASS** (7/7 uji otomatis di Chrome headless + validator). Lanjut ke Tahap 03.

## Revisi dasar, perubahan lokal dan lokasi implementasi
- Dasar: `8245a95` (akhir Tahap 01) di branch `ocula/01-fondasi`; commit Tahap 02 menyusul di branch yang sama. Belum di-push.
- Kontrak layar: `components/atlas/Explorer.tsx` (state `libraryOpen`, `infoOpen`, `projection`; tombol Topik/Tur/Info/Proyeksi), `components/atlas/atlas.css` (blok "GOAL 02 screen contract").
- Kamera: `components/atlas/EyeScene.tsx` (`apiRef.getPose`, `stopInertia`, framing `fill=.74`, probe QA `data-camera`/`data-meshes`/`data-view`/`data-caps`). Detail mikro menyimpan pose dan memulihkannya saat keluar.
- Registry dipecah per topik: `content/evidence/sources.ts`, `content/evidence/topics/{cornea,anatomy}.ts`, `content/evidence/registry.ts` (v0.2.0, `composeRegistry`).
- Audit landmark: `scripts/validate-landmarks.mjs` → `docs/ocula/02/LANDMARKS.md`, `docs/ocula/02/STRUKTUR.md`.
- Harness QA tanpa dependensi: `scripts/qa/cdp.mjs`, skenario `scripts/qa/stage02.mjs`.

## Perintah menjalankan, URL dan langkah demo
```
npm run dev
node scripts/validate-landmarks.mjs
node scripts/qa/stage02.mjs http://localhost:5173
```
Demo: buka `/` → model mengisi layar. `Info` membuka inspector, `Topik` daftar struktur, ikon ⤢ = mode proyeksi (Esc kembali). Pilih Retina → "Lihat detail 10 lapis retina" → kembali: kamera pulih.

## Artefak wajib beserta path
`LANDMARKS.md`, `STRUKTUR.md` (matriks 32 struktur), `UJI_PENERIMAAN.csv`, `BUKTI.csv`, `BIBLIOGRAFI.md`, `logs/qa-stage02.json`, `screens/` (pembuka, 3 potongan, kiri/kanan, mikro, diseksi, 3 sudut × 2 latar).

## Keputusan yang dipertahankan dan kontrak yang dipakai tahap berikut
- **ID struktur dikunci**: 32 `StructureId` di `components/atlas/types.ts` (14 globe + 18 orbita). Penambahan hanya boleh menambah, bukan mengganti.
- **Sistem koordinat dikunci**: +X anterior, +Y superior, +Z temporal mata kanan; 12 mm/unit; pusat sklera x = −0,07; apeks endotel x = 1,000; apeks anterior kornea x = 1,0446; mata kiri = cermin Z (terverifikasi).
- Layar: model memiliki panggung; penjelasan, daftar, dan kontrol detail hanya on-demand; proyeksi menyembunyikan semua chrome dan label tetapi mempertahankan orientasi dan isyarat skematik.
- Mesin fisiologi ditunda ke Tahap 03 (sesuai batas).

## Hasil tiap ID uji dan bukti
Lihat `UJI_PENERIMAAN.csv`: 02-1 s/d 02-7 PASS.

## Klaim, sumber, batas model dan bagian menunggu review SpM
- Klaim baru: C-GLOBE-001..003, C-LENS-001, C-RETINA-001, C-EOM-001..003, C-ORBIT-001. Sumber: StatPearls NBK482428, NBK519565, NBK537126, NBK565850, NBK482177, NBK542189.
- **Konflik sumber**: NBK482428 bagian *Muscles* menyebut rektus lateral dipersarafi troklearis dan oblik superior oleh abdusens (tertukar). Diputus dengan NBK519565 dan NBK482177; teks atlas sudah benar.
- Batas: geometri tetap prosedural/skematik; ketebalan lapis diperbesar; insersi rektus menyimpang ≤0,36 mm dari nilai klasik; diameter globe 23,5–24 mm (sumber ±25 mm).
- Menunggu SpM: tabel landmark, konvensi orientasi, teks persarafan.

## Penghalang, reproduksi dan tindakan berikut yang belum dicoba
- Browser pane app berhenti merender saat jendela tidak tampil (rAF = 0); QA dipindah ke Chrome headless (SwiftShader). Performa frame tidak diukur pada GPU nyata.
- Sumber morfometri primer (insersi otot, biometri Asia) belum dibaca.

## Titik mulai berikutnya
Tahap 03: mesin optik murni (`lib/domain/optics/eyeModel.ts`, sudah diuji terhadap lembar hitung independen), meja optik dan urutan fisiologi di ruang ajar `/ajar`.
