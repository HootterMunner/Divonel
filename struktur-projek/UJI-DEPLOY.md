# UJI-DEPLOY.md — Checklist deploy, tes ekspor, cara menjalankan

Dokumen mandiri. Konteks struktur kode ada di `PETA.md`.

---

## Checklist sebelum deploy

1. Semua tag `<link>` dan `<script>` di index.html tertutup `>` (khususnya baris `topbar.css` dan `topbar-mobile.css`). Cek di Console: tidak ada CSS yang gagal dimuat.
2. `editor/aset/logo-divonel.png` ada dan ikut ter-deploy.
3. Tes ekspor (bagian berikutnya) berhasil.
4. Tidak ada galat "Identifier has already been declared" di Console (tanda deklarasi ganda, lihat aturan 1 di `PETA.md` bagian 4).
5. Menu: klik File/Editor/Format/Setting membuka dialog berisi item (bukan teks "akan diisi"). Di mobile, Setting berisi login; di desktop, login hanya di ribbon.

---

## Cara tes ekspor

1. Buka situs → Pustaka → Contoh → Ekspor → Game (.html).
2. Buka berkas yang terunduh (klik dua kali). Harus bisa dimainkan tanpa editor.
3. Lewat `file://` (klik dua kali index.html): browser memblokir fetch, jadi klik Game (.html) memunculkan pesan dan tombol Pilih berkas aplikasi. Buka folder `player/` dan pilih **empat** berkas: `player.css`, `mesin.js`, `dsl.js`, `player.js` (jangan Ctrl+A, karena `player.html` ikut terpilih dan bukan bagian ekspor). Lalu klik Game (.html) lagi. Pilihan berlaku sampai halaman dimuat ulang. Cadangan (.json) tidak butuh ini.
4. Alternatif tanpa pemilih: jalankan server statis di folder ini (mis. `python3 -m http.server`) dan buka `http://localhost:8000`.

---

## Cara menjalankan (dari README)

1. Unduh atau clone repo ini.
2. Buka index.html di browser (klik dua kali, tanpa server atau instalasi).
3. Di tab Pustaka, buat cerita baru atau tekan Muat cerita contoh.

Lisensi: MIT — © 2026 Helmy Hidayat.
