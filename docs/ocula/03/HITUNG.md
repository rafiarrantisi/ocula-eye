# Lembar hitung independen — optik

Dibuat oleh `python scripts/qa/optics_handcalc.py tests/fixtures/optics/handcalc.json` **sebelum** tes ditulis. Metode berbeda dari aplikasi: persamaan pencitraan Gauss n′/z′ − n/z = F dengan jarak bayangan (bukan vergensi step-along), dan lensa kacamata diselesaikan sebagai langkah pencitraan terpisah. Konstanta Gullstrand-LeGrand (C-OPT-002): F = 59,94 D, n′ = 1,336, P = 1,595 mm, P′ = 1,908 mm dari verteks kornea.

Toleransi ditetapkan sebelum tes: **0,01 D** dan **0,01 mm**.

## Refraksi

| AL (mm) | Refraksi okular K (D) | Kacamata 12 mm (D) |
|---|---|---|
| 24.197 | -0.0001 | -0.0001 |
| 25.197 | -2.5739 | -2.6672 |
| 23.197 | 2.8154 | 2.7116 |
| 26.5 | -5.6134 | -6.0772 |
| 22 | 6.5541 | 6.0179 |

## Posisi bayangan (dari verteks kornea)

| AL | Objek | Akomodasi (D) | Bayangan (mm) |
|---|---|---|---|
| 24.197 | ∞ m | 0 | 24.197 |
| 24.197 | 0.4 m | 0 | 25.163 |
| 24.197 | 0.4 m | 2.49 | 24.197 |
| 25.197 | ∞ m | 0 | 24.197 |
| 23.197 | 1 m | 1 | 24.1964 |

## Dengan lensa kacamata

| AL | Objek | Lensa (D) | Verteks (mm) | Bayangan (mm) |
|---|---|---|---|---|
| 25.197 | ∞ m | -2.667 | 12 | 25.1969 |
| 23.197 | ∞ m | 2.712 | 12 | 23.1969 |
| 25.197 | 0.5 m | -2.667 | 12 | 25.9766 |

## Batas interpretasi

- Paraksial, permukaan sferis, satu panjang gelombang; tanpa aberasi, astigmatisme, atau difraksi.
- Akomodasi = daya tambahan pada bidang prinsipal tetap (lensa nyata berubah bentuk dan menggeser bidang prinsipal).
- Sensitivitas model ±2,7 D/mm vs aturan praktis StatPearls ±3 D/mm (C-OPT-004): selisih ≤20% karena model dan bidang ukur berbeda.
- Domain: AL 20–30 mm, akomodasi 0–12 D, objek 0,1–20 m atau ∞, lensa ±20 D, verteks 0–20 mm. Di luar domain fungsi mengembalikan galat, bukan angka.
