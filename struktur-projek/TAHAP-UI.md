# TAHAP-UI.md — Rencana kerja: antarmuka dulu, fondasi belakangan

Dokumen mandiri. Ini **urutan kerja yang berlaku** untuk pengembangan berikutnya. Arah akhir platform ada di `TUJUAN.md`; kondisi kode sekarang di `PETA.md`; keputusan yang masih menunggu di `KEPUTUSAN.md`.

Alasan urutan ini: antarmuka yang belum nyaman berarti sistem belum bisa dipakai, sehebat apa pun mesinnya. UI yang nyaman mempercepat penulisan cerita, dan cerita yang sudah banyak memberi umpan balik untuk mendesain fondasi (state bersarang, NPC, ekonomi). Syaratnya: perbaikan UI tidak boleh menutup pintu untuk fondasi v3.

Status: rencana, belum dikerjakan. AI tidak boleh memulai tahap mana pun tanpa diminta pemilik proyek, dan hanya satu tahap per sesi.

---

## 1. Titik berangkat per area

| Area | Status | Catatan |
|---|---|---|
| Main | Selesai | Split view, live update, sidebar lipat, drawer mobile. Jangan disentuh kecuali ada bug |
| Peta | Sebagian | Ada: folder-bab, drag/zoom, pinch, seleksi kotak, breadcrumb, popstate. Belum: graf cabang, deteksi dead-end/unreachable, editor graf, toolbar terpusat |
| Kode | Belum | `vKode` hanya daftar datar; editor skrip berupa textarea biasa. Belum ada highlight, cari/ganti, minimap, autocomplete, validasi inline, pohon modul |
| Mesin | v2 | State primitif; belum bersarang, event bus, tick global, seed RNG |
| Renderer | Teks saja | `vPlay0` hard-coded |
| NPC, Ekonomi | Tidak ada | |
| Ekspor | HTML/JSON | Belum membawa audio/renderer; belum Git |
| Cloud | Supabase | Belum GitHub |

Yang perlu dibenahi sekarang: **Kode** dan **Peta**, karena keduanya ruang kerja utama penulis.

## 2. Prinsip perbaikan UI

1. **Ubah tampilan, bukan data.** Kerjakan di lapisan presentasi (`vKode`, `vMap`). Skema cerita (`passage.choices`, `files` datar) tidak diubah, supaya migrasi v3 tidak menulis ulang UI dua kali.
2. **Pisahkan editor dari penyimpanan lewat adapter.** Komponen baru menerima data dalam bentuk apa pun (datar atau hirarki) melalui adapter. Saat v3 tiba, cukup ganti adapter.
3. **Tidak ada dependensi besar tanpa alasan.** CodeMirror 6 boleh (modular, ringan); Monaco jangan (berat).
4. **Peta baru adalah graf, bukan hanya folder**, tetap di atas data v2 (`choices`); migrasi ke `keluar` v3 nanti cukup ganti adapter.
5. **Satu perubahan UI = satu berkas kecil + header 3 baris + entri PETA.** Jangan menyisipkan ratusan baris ke `tampilan.js` atau `peta.js`; buat berkas baru dan panggil dari dispatcher.

## 3. Tahap UI-1 — Editor Kode sungguhan (prioritas tertinggi, ~1–2 minggu)

Tujuan: `vKode` terasa seperti VS Code mini, bukan textarea.

Berkas baru di `editor/kode/`:

| Berkas | Tugas |
|---|---|
| `editor-kode.js` | CodeMirror 6: highlight DSL, cari/ganti, minimap, autocomplete, validasi inline, lipat blok |
| `bahasa-dsl.js` | Definisi token DSL: kata kunci (if/else/ulang/selama/teks/ambil/buang/pergi ke), angka, string, komentar, nama variabel |
| `pohon-modul.js` | Pohon folder-modul: drag-drop, rename inline, buat/hapus folder, status sambungan (on/oto/bs/wt) |
| `panel-validasi.js` | Panel bawah: daftar galat/peringatan dari `parseKode`/`parseEfek`/`parseSyarat`; klik → lompat ke baris |
| `adapter-files.js` | Adapter `files` datar → pohon (sementara; diganti adapter v3 nanti) |

Tidak diubah: `sDlg`, `pDlg`, `aksi-skrip.js`; pustaka/komposisi/terhubung. Textarea skrip diganti komponen CodeMirror.

Kriteria selesai: menulis kode modul dengan highlight, cari/ganti, autocomplete, validasi inline, dan lompat ke galat, tanpa kehilangan fitur lama (simpan, jenis, folder, sambungan).

## 4. Tahap UI-2 — Peta sebagai graf cabang (~1–2 minggu)

Tujuan: Peta terasa seperti graf cerita.

| Berkas baru (`editor/peta/`) | Tugas |
|---|---|
| `peta-graf.js` | Gambar keluar per-passage sebagai garis antar-node dengan panah, label singkat, warna beda untuk syarat / efek / biasa |
| `peta-analisis.js` | Deteksi dead-end, unreachable, orphan, loop tanpa akhir, galat syarat/efek (dari `parseSyarat`/`parseEfek`) |
| `peta-toolbar.js` | Toolbar Peta terpusat di dalam `vMap` (fit/reset/cari/mnp/ncs/selmode/mconn/mlay dll.); topbar tetap punya tombol "Peta" untuk pindah view |
| `peta-editor-graf.js` | Klik node → panel samping (bukan dialog penuh): edit keluar, tambah edge dengan drag dari handle, hapus edge, ubah label/syarat/efek inline |
| `peta-adapter.js` | Adapter `choices` (v2) → graf (v3) |

Tidak diubah: `containersAt`, `masukFolder`, popstate, pinch, zoom, drag. Hanya `drawMap` dipecah menjadi `drawMap` (folder) + `drawGraf` (edge antar-passage) + `drawAnalisis` (highlight dead-end/unreachable).

Kriteria selesai: melihat graf cabang, mendeteksi dead-end/unreachable, mengedit edge secara visual, toolbar Peta terpusat.

## 5. Tahap UI-3 — Renderer dan tampilan Play yang bisa diganti (~1–2 minggu)

Tujuan: Play tidak lagi hard-coded; renderer (teks/VN/RPG) dipilih per cerita atau per passage.

| Berkas baru | Tugas |
|---|---|
| `player/renderer/kontrak.js` | Kontrak (JSDoc): `{ nama, renderLayar, tanganiEvent, perbarui?, muat?, simpan?, pulihkan? }` |
| `player/renderer/teks.js` | Refactor `vPlay0` menjadi renderer teks (default) |
| `player/renderer/vn.js` | Visual novel: portrait + kotak dialog + pilihan + typewriter + audio |
| `player/runtime/player.js` | Orkestrasi: pilih renderer, jalankan mesin, teruskan event |
| `player/runtime/audio.js`, `typewriter.js` | Audio dan efek ketikan |
| `editor/passage/editor-renderer.js` | Dropdown renderer per cerita dan per passage di `pDlg` |

Tidak diubah: `mesin.js` (tetap v2; renderer hanya membaca state), `dsl.js`. `ekspor.js` baru ditambah saat ekspor renderer (UI-4).

Kriteria selesai: mengganti `renderer: "vn"` di JSON mengubah layar ke VN tanpa mengubah mesin; audio dan typewriter berfungsi.

Konsekuensi aturan `PETA.md`: setiap berkas baru di `player/` wajib didaftarkan di 3 tempat (berkas, `<script>` di index.html, `BERKAS_PLAYER` di `editor/ekspor.js`), dan `player/` tetap tidak boleh memakai apa pun dari `editor/`.

## 6. Tahap UI-4 — Aset dan impor yang lebih nyaman (~1 minggu)

- Perluas `editor/aset-ui.js`: preview audio (putar/loop/volume), preview video (scrub), drag-drop multi-file, grid thumbnail.
- `editor/aset/editor-sprite.js`: impor sprite/portrait dengan metadata (ukuran, frame, anchor).
- Perluas `editor/ekspor.js`: ekspor HTML membawa audio (base64) dan renderer terpilih.

Kriteria selesai: mengimpor audio, memutarnya di preview, dan mengekspornya ke HTML.

---

## 7. Setelah UI selesai: fondasi v3 (jangan dikerjakan sekarang)

| Tahap | Isi |
|---|---|
| F-1 Skema v3 | `editor/data/skema.js` + `migrasi.js`: state bersarang, `keluar` (bukan `choices`), grup, modul berhirarki, NPC, ekonomi |
| F-2 Mesin v3 | `mesin/inti.js`, `ekspresi.js`, `modul.js`: state bersarang, event bus, tick global, seed RNG, modul dengan import/ekspor |
| F-3 NPC & ekonomi | `editor/npc/*`, `editor/ekonomi/*`: generator terbatas, template, hubungan |
| F-4 Git | `editor/ekspor/ekspor-git.js`, `editor/cloud/github.js`: branch + PR |

Rincian F-1 sampai F-4 (struktur target, model data, prinsip) ada di `TUJUAN.md`.

## 8. Yang tidak boleh dilakukan

1. Jangan menyisipkan kode besar ke `tampilan.js`/`peta.js`; buat berkas baru, panggil dari dispatcher.
2. Jangan mengubah skema cerita saat memperbaiki UI; pakai adapter.
3. Jangan menambah dependensi besar tanpa alasan (CodeMirror 6 boleh, Monaco jangan).
4. Jangan memoles Main; sentuh hanya bila ada bug.
5. Jangan lupa header 3 baris di setiap berkas baru (tanggung jawab, larangan, pemanggil/dipanggil).
6. Jangan lupa entri PETA untuk setiap berkas baru (tabel "mau ubah apa" + ketergantungan).

---

## 9. Catatan verifikasi (harus dicek sebelum tahap terkait dimulai)

Rancangan UI di atas ditulis tanpa membaca kode langsung. Beberapa klaimnya belum cocok atau belum terbukti terhadap `PETA.md`. Cek ini dulu agar tidak membangun di atas asumsi salah:

1. **Memuat CodeMirror 6 tanpa bundler (UI-1).** Situs ini statis murni, satu lingkup global, tanpa modul/build (`PETA.md` bagian 4, aturan 1). CodeMirror 6 didistribusikan sebagai modul ES. Perlu diputuskan cara memuatnya (impor ESM dari CDN, atau satu berkas hasil bundel yang dikomit) dan memastikan itu tidak melanggar aturan lingkup global. Ini juga memengaruhi "deploy = unggah folder apa adanya". Kandidat keputusan baru di `KEPUTUSAN.md`.
2. **Ukuran dan fitur CodeMirror.** Angka "~100 KB" dan ketersediaan minimap/autocomplete/lipat sebagai ekstensi belum diverifikasi; cek saat memilih paket.
3. **Nama yang disebut di UI-1 belum ada di PETA.** `#f4` (textarea), `collectKnown`, `perintahUntuk`, status sambungan `on/oto/bs/wt` tidak tercantum di `PETA.md`. Cari di `editor/dialog.js` dan `player/dsl.js` sebelum merancang autocomplete dan pohon modul.
4. **"Main selesai: edit in-place".** `SARAN.md` butir 13 mencatat sisa mode edit in-place sebagai kandidat hapus (CSS sudah dibuang, tidak ada elemen `data-edit` di isi Editor). Pastikan mana yang benar sebelum menyebut Main "selesai" termasuk fitur itu.
5. **Toolbar Peta (UI-2).** Sekarang toolbar Peta sengaja berada di `ribbonHTML()` (`topbar.js`) dan `drawMap()` mengosongkan `#mtb` (`PETA.md` bagian 10). Memindahkannya ke `peta-toolbar.js` membalik desain itu. Aman bila disengaja, tapi `PETA.md`, `topbar.js`, dan `drawMap` harus diubah bersamaan.
6. **Edge per-passage dari `choices`.** Pastikan struktur `choices` di data v2 menyimpan tujuan, syarat, dan efek dengan cara yang bisa dibaca `peta-adapter.js`; sekarang `edgesHTML` bergantung pada `sel` dan tidak murni (`SARAN.md` butir 7, 8).
7. **Perubahan renderer menyentuh ekspor.** Berkas `player/` baru wajib masuk `BERKAS_PLAYER`; `enxuti()` mengasumsikan tidak ada template literal multibaris yang peka spasi, jadi kode renderer baru harus mengikuti itu atau `enxuti` perlu diubah.

Setiap tahap selesai → perbarui `PETA.md` (struktur baru), tandai tahap di tabel `TUJUAN.md` bagian 7, catat di `RIWAYAT.md`.
