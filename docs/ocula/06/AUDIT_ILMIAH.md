# Audit ilmiah akhir (terpisah dari pemeriksaan teknis)

Tanggal: 2026-12-21. Registry: `ocula-evidence` v0.5.0. Ini **audit sumber oleh tim pengembang**, bukan validasi klinis atau review ahli.

## Ringkasan registry
| Ukuran | Nilai |
|---|---|
| Klaim | 60 (semua status `source-checked`, 0 `spm-approved`) |
| Sumber | 35 (33 teks penuh dibaca 2026-12-21; 1 hanya abstrak: Doughty & Zaman 2000; 1 dipakai ulang tanpa dibaca ulang: Goel 2010) |
| Ketidakpastian | rendah 52 · sedang 7 · tinggi 1 (C-CORNEA-003: proporsi refraksi kornea) |
| Representasi | terukur 8 · representatif 4 · skematik 22 · kualitatif 26 |
| Klaim satu sumber | 51 dari 60; masing-masing mencatat celah sumber pendukung (`corroborationGap`), diwajibkan validator |

## Metode
1. Tiap klaim: parafrase singkat (ID/EN), minimal satu sumber dengan lokasi (bagian/slide) dan kutipan jangkar ≤25 kata yang disalin dari teks sumber saat dibaca.
2. Validator (`npm run evidence:validate`) menolak: sumber tak dikenal, kutipan >25 kata, klaim tanpa peta kode/tes, anchor kode yang tidak ada, klaim satu sumber tanpa catatan celah, dan status `spm-approved` di repo.
3. Arah balik: setiap sumber harus mendukung minimal satu klaim; setiap langkah scene harus merujuk klaim yang ada (tes `tests/teach/scenes.test.ts`).
4. Angka yang tampil di teks jawaban dicek terhadap model (TIO 15,7 → 22,3 mmHg; lensa −2,75 D; akomodasi 2,75 D).
5. Model kuantitatif diuji terhadap perhitungan independen (optik: 13 contoh, metode Gauss terpisah) dan model kualitatif terhadap tabel kebenaran kiri/kanan yang ditulis terpisah (pupil, jalur visual, motilitas).

## Temuan selama audit
- **Konflik sumber**: StatPearls NBK482428 (*Anatomy, Head and Neck, Eye*, bagian *Muscles*) menukar persarafan rektus lateral (CN VI) dan oblik superior (CN IV). Diputus dengan NBK519565 dan NBK482177; bab itu tidak dipakai untuk persarafan.
- **Koreksi model**: ketebalan kornea sentral model lama 0,30 mm → 0,535 mm (C-CORNEA-007).
- **Koreksi orientasi**: fundus OD tampilan pemeriksa harus menempatkan diskus di kanan makula (diperbaiki sebelum dirilis; dites).
- **Perbedaan kecil yang dicatat**: sensitivitas aksial model ±2,7 D/mm vs aturan praktis ±3 D/mm (dalam 20%); insersi rektus model menyimpang ≤0,36 mm dari nilai klasik.

## Materi yang dikarantina / ditandai
- Teks inspektor atlas untuk 11 struktur tanpa klaim registry, tampilan mikro lama, dan modul atlas lama (aqueous, katarak, mekanisme DR) kini bertanda **"Teks lama — belum diaudit terhadap registry sumber"**. Versi teraudit ada di ruang ajar.
- Rute alat lama (`/lab`, `/faculty`, `/learner`) dikeluarkan dari navigasi utama.

## Perlu diputuskan dokter spesialis mata
Lihat `REVIEW_SpM.md` (82 baris). Prioritas: storyboard blok pupil, tabel lesi → defek lapang pandang, pola palsi CN IV dengan kemiringan kepala, konvensi orientasi, gambar patologi sintetis, ketebalan kornea 0,535 mm, dan klaim satu sumber yang konsekuensial (C-CORNEA-003, C-PACG-003, C-FILT-001).
