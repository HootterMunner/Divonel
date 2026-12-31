# Divonel

Mesin untuk membuat cerita interaktif: novel, visual novel, dan komik panel, dengan aturan dan data game di belakangnya. Bisa dipakai di browser atau sebagai aplikasi Windows, dan hasilnya berupa game HTML yang jalan tanpa internet.

**Versi 1.0** · [Unduh untuk Windows](https://github.com/HootterMunner/Divonel/releases) · Lisensi [MIT](LICENSE)

## Yang bisa dilakukan

- **Menulis sambil memetakan.** Ketik `[[Nama]]` atau `[[teks->Nama]]`, lalu pilihan dan bagian tujuannya dibuat. Peta menandai tautan putus, jalan buntu, dan bagian yang tak terjangkau.
- **Tiga mode tampil.** Teks, visual novel (latar, figur, transisi), dan komik panel. Tata letaknya menyesuaikan desktop, HP tegak, dan HP miring.
- **Logika tanpa wajib mengetik kode.** Syarat dan efek bisa diisi lewat formulir. Untuk yang lebih rumit ada bahasa perintah sendiri dan Kumpulan data.
- **Layar buatan sendiri.** Menu, simpan, muat, status, dan pemberitahuan bisa dirombak lewat penyunting layar.
- **Ekspor.** Game HTML mandiri, paket `.zip`, atau sebagian saja (pilih bab dan tingkat kesulitan) untuk versi demo.

## Cara memakai

**Aplikasi Windows:** unduh `Divonel.exe` dari halaman [Releases](https://github.com/HootterMunner/Divonel/releases) lalu jalankan. Proyek disimpan sebagai folder biasa. Bila Windows memberi peringatan, pilih *More info* lalu *Run anyway*.

**Di browser:** unduh repo ini, lalu buka `index.html`. Tidak perlu instalasi.

Untuk mulai, tekan **Muat cerita contoh** atau **Cara membuat game** di halaman Pustaka.

## Simpan ke GitHub

Aplikasi Windows bisa menyimpan dan mengambil folder proyek dari GitHub. Pakai **repo privat terpisah** untuk cerita Anda, dan token *fine-grained* yang hanya berlaku untuk repo itu. Tekan **Keluar** setelah selesai di komputer bersama.

## Untuk pengembang

```
node berkas/uji-semua.mjs
```

Sebagian tes memakai Playwright. Peta kode ada di `struktur-projek/PETA.md`.

| Folder | Isi |
| --- | --- |
| `editor/` | Antarmuka penyunting |
| `player/` | Mesin yang memainkan cerita |
| `desktop/` | Aplikasi Windows (Tauri) |
| `berkas/` | Tes |
| `struktur-projek/` | Dokumentasi |

## Belum ada

Mode RPG dan 3D. Pengujian di iPhone juga belum dilakukan.

## Pembuat

[Helmy Hidayat](https://github.com/HootterMunner), dikerjakan dengan bantuan AI.
