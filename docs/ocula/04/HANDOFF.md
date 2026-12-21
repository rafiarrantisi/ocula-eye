# HANDOFF — GOAL 04 Klinis

## Status dan tahap
**PASS** (7/7). Lanjut ke Tahap 05.

## Revisi dasar, perubahan lokal dan lokasi implementasi
- Dasar: `c2a89b1` (akhir Tahap 03), branch `ocula/01-fondasi`. Belum di-push.
- Model kausal: `lib/domain/clinical/pupilBlock.ts` (+ `tests/domain/pupilBlock.test.ts`).
- Scene: `components/teach/scenes/clinical.tsx` (`pupilBlockScene`, `pathologyScene`, `imagingScene`, `interventionsScene`), gambar potongan `components/teach/scenes/anteriorSection.tsx`.
- Kuliah `blok-pupil` di `components/teach/lectures.ts`.
- Registry v0.4.0 (53 klaim, 33 sumber).
- QA `scripts/qa/stage04.mjs`.

## Perintah menjalankan, URL dan langkah demo
`/ajar?scene=pupil-block` → →×5 → R. Kuliah: menu **Kuliah → Blok pupil** (6 langkah + LPI + temuan PACG). Fundus ↔ potongan: `/ajar?scene=imaging`.

## Artefak wajib beserta path
`STORYBOARD.md`, `KATALOG.md` (katalog kasus & pemetaan citra), `UJI_PENERIMAAN.csv`, `BUKTI.csv`, `BIBLIOGRAFI.md`, `logs/qa-stage04.json`, `screens/`.

## Keputusan yang dipertahankan dan kontrak yang dipakai tahap berikut
- URL scene klinis mengikuti kontrak Tahap 03. Parameter: `pupil-block` stage 0–3, pi, plateau, compare (bool); `imaging` scan −0,8…0,8.
- Representasi selalu diberi isyarat: sintetis, skematik, potongan geometris (bukan OCT), konseptual (tanpa dosis).
- Tidak ada angka TIO pada pelajaran blok pupil; perbedaan tekanan hanya arah.
- Daftar penyakit dibatasi pada daftar paket (tidak ditambah).

## Hasil tiap ID uji dan bukti
`UJI_PENERIMAAN.csv`: 04-1 s/d 04-7 PASS. Unit test: 30 berkas, 351 lulus, 1 skip.

## Klaim, sumber, batas model dan bagian menunggu review SpM
- Klaim baru: C-PACG-001..004, C-GLC-002, C-CAT-001..002, C-DR-001, C-AMD-001, C-RD-001, C-KC-001, C-FUCHS-001, C-IMG-001, C-VF-001, C-FILT-001.
- Batas: pendataran iris pasca-LPI diturunkan dari mekanisme; mekanisme non-blok pupil tidak disimulasikan; gambar patologi sintetis/skematik dan bukan tahapan penyakit; potongan citra geometris.
- Menunggu SpM: seluruh storyboard blok pupil, teks temuan klinis, gambar fundus sintetis, prinsip intervensi.

## Penghalang, reproduksi dan tindakan berikut yang belum dicoba
- AAO PPP (sudut tertutup, POAG) belum dibaca; sebagian besar klaim klinis satu sumber (dicatat per klaim).
- Run QA pertama setelah restart dev server bisa gagal karena Vite me-reload saat optimasi dependensi: muat sekali dulu atau ulangi.

## Titik mulai berikutnya
Tahap 05: jalur visual + lesi (fixture kanan/kiri independen), motilitas 9 arah + palsi CN III/IV/VI, integrasi presentasi dan tiga kuliah (refraksi, blok pupil, jalur visual).
