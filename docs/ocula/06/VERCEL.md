# Serah terima Vercel (pemilik yang mempublikasikan)

Kandidat: branch `ocula/01-fondasi`, revisi dicatat di `HANDOFF.md`. **Belum ada deploy** oleh agen; tidak ada tautan produksi atau preview yang dibuat.

## Pengaturan build (sudah ada di `vercel.json`)
| Setelan | Nilai |
|---|---|
| Framework preset | Other |
| Install command | `npm ci` |
| Build command | `npm run build:static` |
| Output directory | `dist/static` |
| Node.js | 22.x atau lebih baru (`engines: >=22.13`) |
| `cleanUrls` / `trailingSlash` | `true` / `false` (di `vercel.json`) |
| Environment variables | **Tidak ada** yang diperlukan untuk atlas dan ruang ajar |

Rute `/lab`, `/faculty`, `/learner` adalah alat lama: halaman statisnya ikut terbangun, tetapi API-nya (`/api/*`) **tidak** berjalan di hosting statis. Alat itu tidak dipakai alur mengajar.

## Langkah deploy
1. Push branch ke GitHub (`git push -u origin ocula/01-fondasi`).
2. Di Vercel: *Add New → Project → import* `rafiarrantisi/ocula-eye`, pilih branch di atas untuk **Preview**.
3. Jalankan smoke test di URL preview (bawah). Bila lulus, *Promote to Production* atau merge ke branch produksi.

## Smoke test (±5 menit)
Lokal sebelum push: `npm run build:static`, lalu `npm run serve:static` (port 4173) dan `npm run qa:release`.
Manual di URL preview:
1. `/` → model mata muncul dan bisa diputar; **Info → Sumber** → 9 klaim kornea pada `/?s=cornea&v=1`.
2. Refresh `/?s=cornea&side=left&cam=front&v=1` → tetap Kornea, mata kiri, tampak anterior.
3. `/ajar?lecture=blok-pupil&pos=0` → → sampai langkah 6, lalu **R** → kembali awal.
4. `/ajar?scene=visual-pathway&step=2&labels=0&v=1` → jawaban tersembunyi sampai "Tampilkan jawaban".
5. `/halaman-tidak-ada` → halaman 404, bukan error server.
6. Buka di peramban tanpa akselerasi grafis → atlas menampilkan diagram berlabel.

## Rollback
- Vercel → *Deployments* → pilih deployment sebelumnya → **Promote to Production** (instan, tanpa build ulang).
- Atau `git revert` commit bermasalah lalu push; Vercel membangun ulang otomatis.
- Situs lama `https://ocula-eye.vercel.app/` tetap menjadi titik kembali sampai pemilik mem-promote kandidat ini.
