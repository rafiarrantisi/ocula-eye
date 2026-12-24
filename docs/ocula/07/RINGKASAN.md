# Ocula 07: rekonstruksi

Status: selesai secara teknis, belum ditelaah dokter spesialis mata, belum ditayangkan.

## Yang berubah

- **Satu aplikasi.** Atlas dan ruang ajar lama diganti satu kerangka: satu header, satu galeri topik, satu cara memberi label, menggambar, dan presentasi. Pindah topik dan tombol Back tidak memuat ulang halaman.
- **Semua ilustrasi dibuat ulang.** 20 topik, 91 tampilan. Bola mata dalam milimeter, orbita, kelopak, dan otak terpahat, fundus dan lesi sintetis, enam mikroanatomi.
- **Tampilan.** Kanvas terang sebagai bawaan, pilihan gelap, huruf Plus Jakarta Sans, tanpa kotak peringatan.
- **Mengajar.** Presentasi, sembunyikan semua, pena dengan undo, laser, sorot, banding berdampingan atau geser, tanya kelas, tiga kuliah, tampilan tersimpan, tautan ke tampilan persis.
- **Struktur halaman lama** `/lab`, `/faculty`, `/learner` memakai gaya yang sama, tetapi butuh server dan ditandai belum tersedia.

## Koreksi ilmiah

| Sebelumnya | Sekarang | Sumber |
|---|---|---|
| Kornea meruncing sampai nol di limbus | Tebal 0,535 mm di pusat dan menebal ke tepi; diameter 11,7 mm; jari-jari 7,8 dan 6,5 mm | [Ozkan 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12528774/) |
| Sklera setebal 0,35 mm di semua tempat | 0,50 mm di limbus, 0,42 di ekuator, 0,94 di kutub posterior | [Vurgese 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3253100/) |
| Makula 2,3 mm dari diskus dan ikut di sisi nasal | Fovea temporal terhadap sumbu, 4,5 mm (rata-rata populasi 4,76; rentang 3,76–6,53) | [Jonas 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4577126/) |
| Akomodasi memakai faktor ilustratif | Lensa menebal sekitar 0,06 mm dan bilik mendangkal sekitar 0,04 mm per dioptri | [Atchison 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11629846/) |
| Jalur visual berupa skema tanpa ukuran | Ujung loop Meyer sekitar 34–35 mm di belakang kutub temporal, variasi 24–47 mm | [Yogarajah 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC2685925/) |
| "Fovea hanya berisi kerucut" | Hanya pusatnya: zona tanpa batang 0,35–0,72 mm | [Hussey 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9049932/) |
| Satu gambar retinopati diabetik mencampur eksudat dan pembuluh baru | Empat derajat terpisah; derajat berat mengikuti aturan 4-2-1 | klaim C-DR-003 |

Mode malam aqueous dari versi lama tidak dibawa: faktor pengalinya tidak punya sumber.

## Performa

Diukur di laptop ini (Ryzen dengan Vega 8), 1366×768, saat program lain ikut memakai komputer. Versi lama dan baru dijalankan bergantian, tiga putaran, FPS rata-rata saat model diputar.

| | Sebelum | Sesudah |
|---|---|---|
| Bola mata | 29–52 FPS | 42–51 FPS |
| Orbita | 58–60 FPS | 42–49 FPS |
| Mikro-retina | belum ada versi sebanding | 34–47 FPS |
| Blok pupil, dua panel | gambar datar | 31–58 FPS |
| Unduhan pertama atlas (terkompresi) | 402 KB | 566 KB |
| Unduhan pertama blok pupil | 204 KB | 567 KB |
| JavaScript atlas (terkompresi) | 361 KB | 298 KB |
| CSS (terkompresi) | 31 KB | 6 KB |
| Memori JavaScript | 29–81 MB | 23–79 MB |

- Unduhan total **naik**, karena tekstur retina dan model organ sekarang nyata. Topik lain hanya diunduh saat dibuka.
- Model siap 2–8 detik pada pembukaan pertama dengan cache kosong; lama ini terutama kompilasi shader di GPU. Pindah topik sesudahnya jauh lebih cepat.
- Memori tidak bertambah setelah 18 pergantian topik (33 geometri, 14 tekstur, 9 program, 23 → 24 MB). Pemakaian VRAM tidak bisa dibaca dari peramban.

## Pemeriksaan

- `npm run test:domain`, `npx tsc --noEmit`, `npm run evidence:validate`, `npm run content:validate`.
- `npm run qa:visual`: 91 tampilan di 1440×900 tanpa temuan, ditambah sampel di 1920×1080, 1366×768, 1280×720, 1024×768, tablet, dan ponsel; terang dan gelap, ID dan EN.
- `npm run qa:teaching`: 17 alur mengajar.

## Batas yang tersisa

- **Belum ada telaah dokter spesialis mata.** Lembarnya: [REVIEW_SpM.md](REVIEW_SpM.md) dan `REVIEW_SpM.csv`. Dahulukan blok pupil, tabel lesi jalur visual, derajat retinopati diabetik, dan arah otot mata.
- Sebagian besar klaim bertumpu pada satu sumber.
- Baru diuji di Chrome. Firefox, Safari, layar sentuh, dan proyektor sungguhan belum.
- Coretan pena menempel pada layar, bukan pada model, jadi bergeser bila model diputar atau tata letak berubah.
- Di ponsel, garis label kanal Schlemm pada blok pupil dan aqueous dapat meleset beberapa piksel.
- Lint masih menandai 18 hal di kode lama (versi sebelumnya 38), terutama tautan `<a>` yang disengaja karena `next/link` gagal pada ekspor statis.

Cara menayangkan: [VERCEL.md](VERCEL.md).
