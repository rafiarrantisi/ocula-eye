# Ocula — panduan satu halaman untuk dosen

**Dua ruang.** `/` = **Atlas 3D** (anatomi interaktif). `/ajar` = **Ruang ajar** (pelajaran langkah demi langkah: optik, fisiologi, klinis, neuro). Keduanya bisa dibuka offline setelah dimuat; tidak butuh akun atau API eksternal.

## Membuka kuliah siap pakai
| Kuliah | Tautan |
|---|---|
| Refraksi & akomodasi | `/ajar?lecture=refraksi&pos=0` |
| Blok pupil (unggulan) | `/ajar?lecture=blok-pupil&pos=0` |
| Jalur visual & pupil | `/ajar?lecture=jalur-visual&pos=0` |

Atau tombol **Kuliah** di kanan atas ruang ajar.

## Mengajar hanya dengan keyboard (ruang ajar)
| Tombol | Fungsi |
|---|---|
| → / ← (atau PageDown/PageUp, cocok untuk clicker) | Langkah berikutnya / sebelumnya |
| Spasi | Putar / jeda animasi (waktu animasi selalu ilustratif) |
| R | Kembali ke awal dalam satu aksi |
| L | Sembunyikan label + caption untuk kuis (jawaban tidak bocor sampai "Tampilkan jawaban") |
| S / N | Sumber (rujukan + lokasi + kutipan) / Catatan dosen (tujuan, pertanyaan, jawaban, miskonsepsi) |
| A, Ctrl+Z, C | Anotasi sementara: gambar dengan mouse/pena, urungkan, hapus semua |
| P | Mode proyektor (layar penuh, semua panel tersembunyi). **Esc** untuk kembali |
| B | Simpan tampilan sebagai bookmark (menu **Bookmark**) |

Ikon bagikan menyalin tautan scene: dibuka di peramban lain, langkah dan parameter yang sama muncul kembali.

## Atlas 3D
- Seret untuk memutar, gulir untuk zoom, klik struktur. **Info** membuka penjelasan, **Topik** daftar struktur, **Tur** eksplorasi terpandu, ikon ⤢ mode proyeksi (Esc kembali).
- **Sumber** di inspektor menampilkan klaim, lokasi di sumber, dan kutipan; menutupnya tidak menggeser kamera.
- Tautan di bilah alamat menyimpan struktur, sisi mata, sudut/posisi kamera, bahasa, dan panel.
- Tanpa WebGL, atlas menampilkan diagram berlabel dan tautan ke scene 2D.

## Yang perlu disampaikan ke mahasiswa
- Semua model adalah **model edukasi**: geometri skematik/representatif, gambar sintetis, potongan geometris **bukan OCT**, tanpa angka TIO pasien, tanpa dosis atau langkah operasi.
- Isyarat jenis representasi selalu tampil di sudut kiri bawah panggung.
- Materi belum direview SpM; lihat `docs/ocula/06/REVIEW_SpM.md`.
