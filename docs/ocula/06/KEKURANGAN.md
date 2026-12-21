# Daftar kekurangan dan batas yang diketahui

| # | Area | Kekurangan | Dampak | Langkah berikut |
|---|---|---|---|---|
| 1 | Review ahli | Belum ada review SpM; semua klaim `source-checked` saja | Tidak boleh diklaim tervalidasi klinis | Isi `REVIEW_SpM.csv` |
| 2 | Sumber | 51/60 klaim satu sumber, mayoritas StatPearls; AAO PPP, BCSC, FIPAT, TFOS DEWS II, Webvision belum dibaca | Kedalaman bukti terbatas | Tambah sumber kedua untuk klaim konsekuensial |
| 3 | Sumber | Doughty & Zaman 2000 hanya abstrak; Goel 2010 tidak dibaca ulang | Klaim CCT dan Goldmann bergantung pada itu | Akses teks penuh |
| 4 | Atlas | 11 struktur, 6 tampilan mikro, dan modul aqueous/katarak/DR versi atlas memakai teks lama (ditandai belum diaudit) | Mahasiswa bisa membaca teks yang belum diaudit | Migrasi ke registry per struktur |
| 5 | Geometri | Model prosedural skematik; kornea meruncing ke nol di limbus; tanpa asimetri globe | Bukan rujukan morfometri | Mesh tervalidasi bila tersedia |
| 6 | Optik | Paraksial, tanpa aberasi/astigmatisme; akomodasi = daya tambahan di bidang prinsipal | Bukan simulator refraksi | — (batas dinyatakan di HITUNG.md) |
| 7 | Neuro | Makula sparing, lesi kiasma non-sentral, palsi parsial tidak dimodelkan | Pola klinis atipikal tidak tampil | Tambah bila diminta SpM |
| 8 | Perangkat | Performa diukur di Chrome headless + SwiftShader (GPU software: atlas ±1 fps, ruang ajar ±53 fps); GPU nyata belum diukur | Kelancaran di laptop kelas belum terbukti | Uji di laptop kelas; pixel ratio adaptif sudah ada |
| 9 | Perangkat | Fullscreen API ditolak headless; proyektor fisik dan sentuh nyata belum diuji | — | Uji manual di ruang kelas |
| 10 | Ponsel | Perbandingan dua panel di layar 375 px kecil (terbaca, tetapi padat) | Target utama laptop/proyektor | Tata letak bertumpuk untuk ponsel |
| 11 | Peramban | Hanya Chrome/Chromium yang diuji otomatis; Firefox dan Safari belum | Risiko perbedaan render SVG/WebGL | Uji manual |
| 12 | Lint | `npm run lint` repo tetap merah dari baseline (38 error lama); berkas baru bersih | Bisa menutupi regresi baru | Bersihkan bertahap |
| 13 | Alat lama | `/lab`, `/faculty`, `/learner` butuh API yang tidak berjalan di hosting statis | Halaman tersebut tidak berfungsi penuh di Vercel statis | Tetap di luar alur mengajar |
| 15 | Navigasi | `next/link` memicu error prefetch RSC vinext pada ekspor statis; tautan atlas ↔ ruang ajar sengaja `<a>` biasa (pengecualian lint tertulis di kode) | Pindah halaman = muat penuh (disengaja) | Tinjau ulang saat vinext stabil |
| 14 | Bahasa | Atlas: hanya drawer Sumber dan label bahasa yang dwibahasa; ruang ajar penuh ID/EN | Teks atlas tetap Indonesia saat EN | Lokalisasi atlas |
