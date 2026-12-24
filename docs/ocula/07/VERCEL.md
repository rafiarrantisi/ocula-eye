# Menayangkan Ocula di Vercel

Belum ada push atau deploy dari pekerjaan ini. Situs lama `https://ocula-eye.vercel.app/` tidak berubah.

## Pengaturan

Semua sudah ada di `vercel.json`. Pilih framework preset **Other**, Node 22 atau lebih baru. Tidak ada environment variable yang diperlukan.

| Setelan | Nilai |
|---|---|
| Build command | `npm run build:static` |
| Output directory | `dist/static` |
| Cache berkas ber-hash (`/_next/static`) | satu tahun, immutable |
| Cache `/fundus`, `/models`, `/posters` | tujuh hari, lalu diperbarui di latar belakang |

Seluruhnya berkas statis dari CDN. Tidak ada serverless function, database, atau API yang dipanggil saat mengajar.

## Beban ada di mana

- **Vercel**: hanya mengirim berkas. Biayanya bandwidth, bukan komputasi.
- **Internet pengguna**: sekali unduh saat kunjungan pertama, lalu dari cache peramban.
- **Laptop pengguna**: semua simulasi dan gambar 3D dihitung di GPU laptop. Gambar hanya digambar ulang saat ada yang berubah.

## Langkah

1. Push branch `ocula/07-visual-reconstruction` ke GitHub.
2. Vercel membuat **Preview** untuk branch itu. Buka dan coba di laptop dan proyektor yang akan dipakai.
3. Bila cocok, merge ke branch produksi atau pilih *Promote to Production*.

## Uji cepat di URL preview

1. `/` menampilkan bola mata; seret untuk memutar, klik Lensa untuk memilihnya.
2. `/ajar?lecture=blok-pupil&pos=0`, tekan panah kanan sampai kuliah selesai.
3. `/ajar?scene=pathology&step=3` lalu pilih **Geser**, tarik garis pembanding.
4. Tekan **P** untuk presentasi, **D** untuk menggambar, **H** untuk menyembunyikan semua, **Escape** untuk kembali.
5. Buka topik lain lalu tekan Back: halaman tidak dimuat ulang.
6. `/halaman-tidak-ada` menampilkan halaman 404.

## Kembali ke versi lama

Di Vercel buka *Deployments*, pilih deployment sebelumnya, lalu **Promote to Production**. Tidak perlu build ulang.
