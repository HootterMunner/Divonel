# SARAN.md — Saran perbaikan kode sekarang (belum dikerjakan)

Dokumen mandiri. Ini daftar perbaikan kecil/bug pada kode yang ada, BUKAN arah pengembangan platform (itu di `TUJUAN.md`). Struktur kode ada di `PETA.md`. Centang atau hapus butir yang sudah selesai.

---

1. **Bug: listener `input` ganda di `tampilan.js`.** Ada dua blok `document.addEventListener('input', …)` di `render()` (blok pertama terpotong, blok kedua mengulang). Cara verifikasi: cari `addEventListener('input'` di tampilan.js; hasilnya harus satu untuk live update. Uji: ketik di Editor saat split view, lalu cek bahwa `LOAD_STORY` terkirim sekali per jeda 500 ms (pasang `console.log` di pengirim). Hapus salah satu blok, dan pindahkan pendaftaran listener keluar dari `render()` bila memang terdaftar ulang tiap render.
2. `.split-container{height:calc(100vh - var(--nav-h) - 40px)}` — 40px hard-coded; seharusnya memakai `var(--rb-h)` (100 px di desktop) agar tinggi split view akurat.
3. ~~Duplikasi style di editor.css~~ — SUDAH dirapikan (lihat `RIWAYAT.md`). Sisa yang masih ragu dan sengaja dibiarkan: (a) `.nav-mobile-only`, `.nav-row2 .nav-seg`, `.nav-desktop`, `.nav-mobile` di `editor-nav.css` — tidak dipakai di `topbar.css`/`topbar-mobile.css` (topbar baru memakai `.rb-d`/`.rb-m`), tapi JS belum diperiksa; hapus bila `grep -rnE "nav-mobile|nav-desktop|nav-row2|nav-seg" editor player index.html` hanya menemukan `editor-nav.css`; (b) `.split-container` dengan `- 40px` (lihat butir 2; catatan: `--rb-h` hanya didefinisikan di `topbar.css` untuk ≥768px, jadi pemakaian di mobile butuh nilai cadangan).
4. Pastikan tidak ada sisa kode yang membaca variabel `tab` lama; yang dipakai sekarang `diPustaka` + `docView`.
5. `@media(pointer:coarse)` global di editor-sidebar.css — pertimbangkan membatasi ke `.ed-*`/`.peta-*` agar tidak memengaruhi tombol lain.
6. `:has()` di editor-sidebar.css — tambahkan fallback untuk browser lama bila perlu.
7. `edgesHTML` tidak murni: pertimbangkan menerima `sel` sebagai parameter agar bisa diuji/di-cache.
8. `drawMap` memutasi state (x/y): pertimbangkan memisahkan auto-layout ke fungsi `pastikanPosisi(s)` yang dipanggil sekali, bukan setiap `drawMap`.
9. Fallback di `aksi.js` (`if(a!=='tab')save(); render();`): tambahkan `console.warn` untuk aksi tak dikenal saat pengembangan, supaya aksi baru yang lupa ditangani modul ketahuan.
10. Jadikan pola `cloudListDlg` (tombol Hapus dipisah dari kartu ber-`data-a`) contoh untuk tombol lain yang berada di dalam kartu ber-`data-a`.
11. Pertahankan konfirmasi JS (`window.jsOk`) + remap ID di `imp` (aksi-cerita.js), dan dokumentasikan di panduan pengguna.
12. Bersihkan penanda tahap dari komentar CSS/JS (lihat `PETA.md` bagian 10, butir "Penanda tahap").
13. **Sisa mode edit in-place (kandidat hapus, periksa dulu).** CSS-nya sudah dihapus karena tidak ada elemen ber-`data-edit` di isi Editor (`vEd`, `edRoot`, `edInside`, `pCard`, `folderCard` tidak menghasilkannya). Yang mungkin masih tersisa dan perlu dicek: aturan `#app.edit-mode [data-edit]` di `editor-akhir.css`; state `editMode` di `tampilan.js`; case `edtoggle` di `aksi-nav.js`; `_editTimer`/`_simpanKeDB`/`_rebuildScene` dan listener `input`/`blur` untuk `[data-edit]` di `aksi-tambahan.js`; tombol pemicunya di `topbar.js`/`menu.js`. Cari dengan `grep -rnE "editMode|edit-mode|data-edit|edtoggle|_editTimer" editor index.html`. Hati-hati: listener `input` global untuk live update Play (`tampilan.js`) BUKAN bagian dari ini — jangan dihapus.
