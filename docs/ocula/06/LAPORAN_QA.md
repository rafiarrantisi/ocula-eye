# Laporan QA — kandidat rilis

**Kandidat:** branch `ocula/01-fondasi`, commit Tahap 06 (lihat `HANDOFF.md`). Build: `npm run build:static` → `dist/static` (sama dengan yang dipakai Vercel). Server uji: `scripts/qa/static-server.mjs` (meniru `cleanUrls`).

## Hasil
| Lapisan | Hasil |
|---|---|
| TypeScript | lulus |
| Unit/integrasi (vitest) | 32 berkas, 381 lulus, 1 skip (sejak baseline) |
| Validator | mata, eksplorasi, landmark (12 cek), bukti (60 klaim), paket konten lama: lulus |
| Uji penerimaan browser 01–06 | **36/36 PASS** pada build final (`regression/`) |
| Lint berkas baru | bersih; lint repo tetap merah dari baseline (lihat KEKURANGAN #12) |

## Lingkungan uji (jujur)
- Chrome headless (DevTools Protocol) dengan **SwiftShader** (GPU software). Angka fps atlas (±1 fps) **bukan** gambaran laptop kelas; ruang ajar ±58 fps.
- Ukuran: 1920×1080, 1366×768, 1024×768, 768×1024 (emulasi tablet), 375×812 (emulasi ponsel, mode mobile).
- Tidak diuji: Firefox, Safari, proyektor fisik, layar sentuh nyata, fullscreen nyata (API ditolak di headless).

## Bug ditemukan dan diperbaiki di Tahap 06 (sebelum → sesudah)
| Temuan | Sebelum | Sesudah | Bukti |
|---|---|---|---|
| Tautan kuliah polos | `/ajar?lecture=jalur-visual&pos=5` membuka Meja optik | membuka "Lesi misteri 5" | 06-4 |
| `next/link` (perbaikan lint) | error "RSC prefetch setup error" di ekspor statis | kembali `<a>` + pengecualian lint tertulis | 03-x/04-x/05-x |
| Fallback WebGL | hanya kotak pesan | diagram berlabel + tautan scene 2D + kontrol 3D disembunyikan | 06-3b |
| Ponsel | header dan tombol viewer terpotong; mata terlalu besar di potret | ikon, nav bisa digulir, framing potret | 06-sizes |
| Panel potongan | lensa melewati tepi gambar; label tertimpa garis | panel terbingkai; halo label | screens |
| Materi belum diaudit | teks lama tampil tanpa tanda | label karantina | 06-2 |

## Performa (SwiftShader, indikatif)
Atlas: DCL ±0,7 s, load ±1,2 s, model siap ±8 s pada GPU software, transfer ±1,6 MB. Ruang ajar: load ±2,5 s, ±0,8 MB, ±58 fps. Pixel ratio atlas kini adaptif (2 → 1,5 → 1 bila frame >28 ms).
