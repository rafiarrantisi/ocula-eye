# Storyboard — Blok pupil (pelajaran unggulan)

Scene `pupil-block` di `/ajar`. Kontrol: ←/→ langkah, Spasi jeda/putar animasi aliran, R kembali ke awal, L sembunyikan label (kuis), S Sumber, N catatan dosen.

| # | Struktur sasaran | Kamera / tampilan | Sebelum → sesudah | Pertanyaan | Reveal | Sumber |
|---|---|---|---|---|---|---|
| 1 | Segmen anterior | Mata utuh mini + kotak potongan; tombol buka atlas 3D (`/?s=anterior&cam=side`) di tab baru | Mata utuh → potongan meridional | — | — | C-AQ-002, C-LENS-001 |
| 2 | Badan siliaris → bilik posterior → pupil → bilik anterior → TM/Schlemm | Potongan tunggal, penanda 1–5 | Label nama tersembunyi (kuis) | Struktur nomor 3? | Pupil + nama 1–5 | C-AQ-001, C-AQ-002 |
| 3 | Iris, lensa, sudut | Potongan tunggal; tombol langkah kausal 1→3 | Aposisi → P posterior > anterior (arah saja) → bombé + sudut tertutup | Iris perifer akan…? | Terdorong ke depan, menyentuh TM | C-PACG-001, C-PACG-004 |
| 4 | Sudut | Dua panel, skala dan bidang terkunci | Baseline vs tahap 3 | — | Model hanya menetapkan arah tekanan | C-PACG-001 |
| 5 | Iris perifer | Dua panel; iridotomi + "mekanisme lain" | Iridotomi → iris datar, sudut terbuka; dengan mekanisme lain → tetap sempit + caveat | Apakah iridotomi selalu membuka sudut? | Tidak selalu | C-PACG-002, C-PACG-003 |
| 6 | — | Baseline | Satu aksi (R) kembali ke awal; tautan bagikan | — | — | C-PACG-001 |

Model: `lib/domain/clinical/pupilBlock.ts` (non-numerik, tanpa angka TIO). Batas: proporsi skematik, panah = arah bukan kecepatan, mekanisme non-blok pupil tidak disimulasikan, pendataran iris setelah iridotomi diturunkan dari mekanisme.
