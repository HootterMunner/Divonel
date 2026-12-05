# RIWAYAT.md — Riwayat perubahan struktur

Dokumen mandiri, hanya catatan. Tidak perlu dibaca AI untuk tugas biasa; berguna untuk memahami kenapa berkas terpecah seperti sekarang. Kondisi terkini ada di `PETA.md`.

---

- **`tampilan-editor.js` dipecah** menjadi enam berkas mandiri di `editor/tampilan/` (isi kode tidak diubah, hanya dipindah; banner tahap lama dihapus): `kartu.js`, `editor-crumb.js`, `editor-sidebar.js`, `editor-isi.js`, `editor-utama.js`, `pustaka.js`. Berkas lama `tampilan-editor.js` dihapus — jangan dimuat lagi.
- **index.html:** satu `<script>` lama diganti enam; ditambah `<script src="editor/tampilan/menu.js">` sebelum `topbar.js` (sebelumnya terlewat padahal wajib, lihat bagian 2); dua `<script>` yang menempel sebaris dipisah.

- **`editor.css` dipecah** (berkas `editor.css` tetap ada, kini hanya berisi gaya DASAR) menjadi lima berkas baru di `editor/css/`: `editor-nav.css`, `editor-peta-node.css`, `editor-kode.css`, `editor-split.css`, `editor-sidebar-lipat.css`. Semua `<link>` ditaruh berurutan di posisi `editor.css` lama.
- **Mode edit in-place dibuang dari CSS:** `editor-edit-mode.css` dihapus (selector `.ed-main [data-edit=…]` tidak punya elemen sasaran di Editor). Sisa JS/CSS lain: lihat `SARAN.md` butir 13. Di `editor-nav.css`, properti `<nav>` yang pasti tertimpa `topbar.css` (position, z-index, background, align-items, padding, dua media query padding) dibuang.
- **Duplikasi dibuang dengan menggabung ke nilai akhir** (nilai yang menang di cascade lama): `.sec`, `.sec b`, `input/textarea/select`, `textarea` (min-height 100px), `label`, `.mapw` (66vh, radius 10px), `.fr`. Hasil akhir cascade diverifikasi sama dengan berkas lama untuk semua selector. Yang ragu-ragu tidak dihapus (lihat `SARAN.md` butir 3). Banner tahap `[T3-FINAL]`, `[T3.5]`, `[FIX TOTAL]` dan komentar yatim dibersihkan.

Peta ketergantungan antar-pecahan (semua dipanggil saat runtime):
`vEd` → `sidebarHTML`, `edBreadcrumb` (→ `chapterPath`), `edRoot`/`edInside` (→ `pCard`, `folderCard`). `vLib` berdiri sendiri.

- **Tata letak berkas akar dirapikan (2026-11-27).** `README.md`, `LICENSE`, dan `uji-gambar-latar.mjs` dipindah ke folder `berkas/`; dokumen peta/perencanaan (`PETA.md`, `TAHAP-UI.md`, `TUJUAN.md`, `KEPUTUSAN.md`, `SARAN.md`, `UJI-DEPLOY.md`, `RIWAYAT.md`) dipindah ke `struktur-projek/`. Di akar hanya tersisa `index.html`, `demo-ekspor.html`, `editor/`, `lab/`, `player/`. Isi aplikasi tidak berubah.

- **Sistem filter terpadu (2026-12-05).** `editor/dialog/filter-menu.js` ditulis ulang (mesin `cocokFilter` + tampilan tombol/chip/popover dua tingkat + ingatan per cerita dan tempat); `editor/css/filter.css` baru (dimuat setelah `editor-akhir.css`). Dipasang di `dialog-bagian.js` (daftar skrip), `pemilih-bagian.js`, dan Editor (`editor-utama.js` memegang bar cari + Filter yang menyaring `editor-isi.js` dan `editor-sidebar.js`; ★ favorit di `kartu.js` lewat case `fav` di `aksi-bagian.js`). Opsi "Ingat filter" di `prefDlg` (`dialog-luar.js`). `tampilan.js`: satu baris `edBarPasang()` setelah render Main + pengecualian `data-tanpa-live` pada listener live-update. Format ekspor dan kolom data tidak berubah (hanya `p.fav`/`f.fav` yang sudah ada). Uji: `berkas/uji-filter.mjs`.
