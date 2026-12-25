# Ocula 08: satu mata yang hidup

Status: ditayangkan ke production atas permintaan pemilik. Belum ditelaah dokter spesialis mata.

## Yang baru

Tujuh topik dalam grup **Mata hidup**. Semuanya dihitung saat itu juga dari keadaan mata yang sama, bukan animasi yang direkam.

| Modul | Yang dihitung | Sifat |
|---|---|---|
| Glaukoma | Hilangnya serabut saraf menghasilkan penipisan rim, defek RNFL, dan lapang pandang | Kuantitatif |
| Lewat mata pasien | Pemandangan jalan yang disaring oleh glaukoma, makula, katarak, retina, jalur visual, palsi, dan refraksi | Ilustrasi persepsi yang digerakkan angka |
| Peredaran retina | Aliran dan zat warna di jaringan pembuluh; sumbatan di mana pun dihitung ulang | Kuantitatif |
| Pupil menurut waktu | Diameter kedua pupil terhadap cahaya, umur, dan lesi | Kuantitatif |
| Gerak mata | Sakade, pursuit, VOR, enam otot, palsi, dan nistagmus | Kuantitatif |
| Retina yang merespons | Arus kerucut, sel ON/OFF, medan reseptif, adaptasi gelap | Kuantitatif, sebagian besar data makaka |
| Buktikan di mata sendiri | Bintik buta, pengisian, crowding, Troxler, bayangan sisa | Demonstrasi pada mata penonton |

### Satu keadaan, banyak pemeriksaan

- Kerusakan saraf di **Glaukoma** terbawa ke **Lewat mata pasien** (yang hilang dari pandangan) dan ke **Pupil** (senter berayun menunjukkan RAPD).
- Pembuluh yang disumbat di **Peredaran retina** terbawa ke **Lewat mata pasien**, dan sebaliknya.
- Palsi di **Gerak mata** terbawa ke penglihatan ganda di **Lewat mata pasien**.
- Lesi **Jalur visual**, **Refraksi**, dan **Patologi retina** juga punya tautan ke pandangan pasien.

Tiga kuliah baru merangkai modul-modul ini: glaukoma, sumbatan pembuluh retina, serta pupil dan gerak mata.

## Validasi ilmiah

### Hitungan dibandingkan pengukuran terbitan

| Besaran | Ocula | Terbitan |
|---|---|---|
| Letak 52 titik lapang pandang di diskus | selisih rata-rata 4,6°, terbesar di bawah 18° | peta Turpin & McKendrick 2021 |
| Rasio cup–disc normal | 0,39 mendatar, 0,34 tegak | Jonas |
| Aliran darah retina (disesuaikan) | 35 µL/menit | 33 ± 10 sampai 41 |
| Diameter vena temporal | 141 µm | 138 ± 14 µm |
| Diameter arteri temporal | 109 dan 118 µm | 123 ± 13 µm |
| Kecepatan di vena 46 µm | 6,2 mm/detik | 6,1 ± 2,0 mm/detik |
| Waktu arteri ke vena | 1,9 detik | 1,45 ± 0,4 detik |
| Deviasi CN VI, kelemahan 80% | primer 7,2°, sekunder 13,0° | primer 5–40 Δ |
| Gain VOR sehat / kanal mati | 0,92 / 0,23 | normal mendekati 1 |
| Fase lambat nistagmus arah pandang, 25° | 12,5°/detik | 11°/detik |
| Sakade 10°–30° | dalam 5% | Guadron 2023 |
| Cahaya latar yang menyetengahkan arus kerucut | 47.463 R*/detik | 43.500 R*/detik |

Aliran total dan tekanan kapiler memang disetel agar cocok; baris lain adalah hasil hitungan.

### Cara memeriksa

- Setiap klaim yang tampil punya sumber dan kutipan. Semua 81 kutipan di empat modul aliran, pupil, gerak mata, dan retina dicocokkan dengan teks asli.
- Ralat publikasi diperiksa. Dua ditemukan: Guidoboni 2014 (nilai hambatan vena tercetak 100 kali terlalu besar; Ocula memakai nilai ralat) dan Bjärnhall 2002 (isi ralat tidak dapat dibuka, sehingga angkanya hanya dipakai sebagai pembanding).
- Peninjau kedua menguji silang isi empat modul itu. Setiap temuan dihitung atau dibuka lagi sumbernya sebelum diterapkan.

### Dikoreksi setelah uji silang

| Sebelumnya | Sekarang |
|---|---|
| Sumbatan vena sentral 100% menghentikan aliran, padahal teksnya berkata "lambat" | Dibatasi 85%; tipe iskemik disebut belum dimodelkan |
| Deviasi sekunder pada palsi total ditulis "56°" | "Mata ini tidak mencapai sasaran" |
| Sumbatan cabang arteri "tetap gelap" | Gelap lalu terisi terlambat lewat kapiler tetangga |
| Nistagmus infantil dijelaskan sebagai satu sebab | Disebut satu model; penyebabnya belum pasti |
| Pupil Adie: serabut dekat "masih bekerja" | Serabut akomodasi tumbuh kembali ke sfingter |
| CN III selalu tampak dengan pupil lebar | Ditambah: pada palsi mikrovaskular pupil sering tidak terkena, dan pupil normal tidak menyingkirkan penekanan saraf |

## Batas yang perlu diketahui

- **Belum ada telaah dokter spesialis mata.** Lembarnya [REVIEW_SpM.md](REVIEW_SpM.md) dan `REVIEW_SpM.csv`. Dahulukan Glaukoma, Lewat mata pasien, dan Peredaran retina.
- Pandangan pasien adalah ilustrasi. Tidak ada cara mengukur persis apa yang dilihat seseorang.
- Zat warna di model sedikit lebih lambat daripada pada mata sehat. Autoregulasi, denyut, dan kolateral baru tidak dimodelkan.
- Deviasi pada palsi CN III dan CN IV lebih kecil daripada pada pasien.
- Pada Horner, puncak beda ukuran pupil datang lebih cepat di model (2 detik) daripada pada pasien (5,7 detik).
- Hubungan kerusakan saraf dengan RAPD berasal dari monyet; fisiologi sel retina sebagian besar dari makaka.
- Bentuk perdarahan, pelebaran vena, dan terangnya angiogram adalah ilustrasi.

Daftar lengkap: [BIBLIOGRAFI.md](BIBLIOGRAFI.md) dan `BUKTI.csv`.

## Pemeriksaan otomatis

- `npm run test:domain`, `npx tsc --noEmit`, `npm run lint`, `npm run evidence:validate`, `npm run content:validate`.
- `npm run qa:visual`: setiap langkah dibuka dan diperiksa apakah ada teks terpotong atau bertumpuk.
- `npm run qa:teaching`: alur mengajar. Sepuluh alur baru menguji modul ini, misalnya mengetuk arteri untuk menyumbatnya, RAPD yang muncul dari kerusakan saraf, dan deviasi sekunder yang lebih besar daripada primer.

## Performa

Diukur di laptop Vega 8, 1366×768, saat satu inti CPU dipakai program lain: 60 FPS untuk glaukoma, pandangan pasien, aliran darah, zat warna, senter berayun, nistagmus, dan demonstrasi mata sendiri; 45 FPS untuk sel retina (95% bingkai di bawah 50 ms). Resolusi diturunkan otomatis selama gerakan bila perlu.

## Biaya dan privasi

Semua tetap berkas statis: tidak ada server, basis data, atau API. Simulasi dihitung di laptop pengguna, dan tiap topik baru diunduh saat dibuka. Gambar jalan dibuat dengan path tracer buatan sendiri (`scripts/assets/street/`), tanpa foto, model, atau data pasien.
