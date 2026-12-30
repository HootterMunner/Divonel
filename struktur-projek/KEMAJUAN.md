# KEMAJUAN menuju v1.0

**Sesi baru: baca berkas ini lebih dulu, lalu lanjutkan sub-langkah pertama yang belum selesai. Jangan mengulang yang sudah `[x]`.**

Sumber tugas: prompt induk pemilik "DIVONEL MENUJU v1.0" (2026-12-25); naskah aslinya di `PROMPT-INDUK-v1.0.md`, ringkasannya di bawah. Dokumen lain: `PETA.md`, `KEPUTUSAN-TAHAP-2-4.md`, `KONSEP-GAME-PEMILIK.md` (latar belakang saja, jangan dibangun).

## Aturan kerja (dari prompt induk)

- Tiap tahap: periksa dulu yang sudah ada → rencana singkat → kerjakan → tes → lapor singkat. Lanjut hanya bila semua tes lulus.
- Hal kecil yang bisa dibatalkan dan belum diatur: pilih bawaan paling sederhana, catat di "Keputusan kecil". Mengubah skema data, menghapus data, atau mengubah arah: **berhenti dan tanyakan**.
- Tes tetap gagal setelah 3 upaya: berhenti dan lapor. Jangan melemahkan atau menghapus tes.
- Skema v2 tidak diubah tanpa migrasi dan tes; data lama harus tetap terbuka. Renderer murni; layar tidak menjalankan kode; semua teks di-escape; ekspor mandiri dan offline; hindari pustaka baru.
- Uji tampilan di 844x390, 740x360, 390x780, 1280x720 dengan gambar berukuran nyata; ambil tangkapan layar dan periksa. Jujur soal yang tidak diuji.
- UI editor: hanya pilihan relevan, sisanya di "Lanjutan"; label tidak terpotong di lebar 360px.
- Di luar cakupan: RPG, 3D, pohon evolusi, seret-letak, skema v3, pemutar musik, suara per baris dialog. ("Simpan ke GitHub" dan aplikasi Windows diminta pemilik pada 2026-12-30.)

## Menjalankan tes

`node berkas/uji-semua.mjs` (semua, ±3 menit) · `node berkas/uji-semua.mjs mesin tata` (sebagian) · `--cepat` (tanpa browser, ±10 detik). Server dinyalakan sendiri.

## Tahap

### A. Audit — SELESAI
- [x] Jalankan semua tes: **895 lulus, 0 gagal**. Lama: mesin 4,5 dtk · gempur 2,8 · ekspor 6 · media 13 · adegan 6 · paket 16 · tata 45 · layar 76 · ide 171 (total berbarengan ±3 menit)
- [x] Jalankan tes per bagian (`berkas/uji-semua.mjs`)
- [x] KEMAJUAN.md dibuat; tabel roadmap PETA.md diperbarui

### B. Demo dan versi penuh — SELESAI
- [x] Periksa yang sudah ada: ekspor sebagian (bab, skrip global, Nilai awal, layar) dan anggaran 2 MB/40 MB sudah ada
- [x] Tingkat kesulitan = Kumpulan `tingkat` (kerangka siap pakai di "Kumpulan baru"; bantuan di tombol ?)
- [x] Ekspor sebagian: centang tingkat; tingkat tercabut dibuang dari Nilai awal beserta pilihan yang memilihnya
- [x] Pemeriksa memperingatkan rujukan ke tingkat/bab yang dibuang dan galat hasil ekspor
- [x] Peringatan ukuran tidak menghalangi ekspor (dites)
- [x] Tes: paket 42 (tingkat 11 pemeriksaan), mesin 369, ide 181 lulus; dialog dilihat di 360px

### C. Alur menulis — SELESAI (2026-12-26)
- [x] `[[Nama]]` / `[[teks->Nama]]` (juga `→`) membuat pilihan dan bagian tujuan; saat mengetik maupun menempel
- [x] Buat bagian tersambung dari Peta ("+ Tersambung" pada bagian terpilih)
- [x] Peta menandai tautan putus, jalan buntu, tak terjangkau; dialog Cari dengan saringan bab dan masalah ("⚠ Alur")
- [x] "Uji dari bagian ini" (kepala editor dan Peta)
- [x] Uji 80 bagian (analisis < 150 md, gambar Peta < 30 md per kali)
- [x] Tes: **965 lulus, 0 gagal** (`uji-alur.mjs` baru, 58 pemeriksaan); tombol Peta di HP yang dulu terpotong ("Cari", "Pilih") dan menu atas yang bertumpuk di HP mendatar ikut dibetulkan


### D. Formulir, bukan sintaks — SELESAI (2026-12-27)
- [x] Formulir "🧩" untuk Syarat, Efek, dan "Saat bagian ini dibuka"; baris yang tidak dipahami tidak disentuh
- [x] Contoh sekali ketuk di formulir dan "Sisip contoh" di tab Kode
- [x] Pesan galat awam (di mana, apa, cara memperbaiki, "Lompat ke sana"): kotak pilihan, tab Kode, Nilai awal, Periksa, panel Play (termasuk galat saat dimainkan), Simulasi, ekspor sebagian, editor layar, login cloud
- [x] Label tab panel kanan tidak lagi meluber di HP
- [x] Tes: `uji-formulir.mjs` (53 pemeriksaan) + semua tes lama; layar 844x390, 740x360, 390x780, 1280x720 difoto (belum diuji di HP asli/iPhone)

### E. Penyunting layar visual — SELESAI (2026-12-28)
- [x] Pohon komponen + isian yang relevan + pratinjau tiga ukuran; tambah, gandakan, naik/turun, hapus, urungkan; editor JSON tetap ada
- [x] Satu tema per cerita (`cerita.tema`), bisa ditimpa per komponen (`komponen.tema`); keduanya isian baru yang opsional, data lama tidak berubah
- [x] Templat bawaan (`LAYAR_AWAL`) bisa dirombak total; "Kembalikan ke templat bawaan"
- [x] Ikut dibetulkan: editor JSON dulu menolak salinan menu bawaan (diperiksa tanpa templat); kartu tanpa aksi tampil redup dan tombol di dalamnya mati
- [x] Tes: `uji-visual.mjs` (96 pemeriksaan); seluruhnya **1114 lulus, 0 gagal**; 844x390, 740x360, 390x780, 360x740, 1280x720 difoto (belum diuji di HP asli/iPhone)

### F. Tampilan sistem — SELESAI (2026-12-29)
- [x] Pemberitahuan: efek `kabari "pesan"` / `kabari "judul", "pesan"` (juga di formulir: "Beri tahu pemain"); tampilannya layar `kabar` yang bisa dirombak di penyunting layar
- [x] Layar status: "+ Layar › Buat layar status" menyusun bar, daftar dari Kumpulan, dan rincian anggota yang diketuk; hasilnya layar biasa yang bisa disunting
- [x] Ikut dibetulkan: pratinjau editor untuk daftar tanpa `*`; pesan berhasil tampil seperti galat; nama layar terpotong di 360px
- [x] Tes: `uji-layarsistem.mjs` (54 pemeriksaan); seluruhnya **1168 lulus, 0 gagal**; 844x390, 740x360, 390x780, 360x740, 1280x720 difoto (belum diuji di HP asli/iPhone)

### G. Uji tulis — SELESAI (2026-12-30)
- [x] Cerita "Akademi Angin" ditulis lewat UI editor di 390x780: adegan VN + 2 pilihan, teks panjang, komik 3 panel, layar status + notifikasi
- [x] Simpan, muat, mundur, muat ulang halaman, ekspor HTML, dimainkan di 390x780, 844x390, 740x360, 1280x720
- [x] Jadi contoh di Pustaka: "Muat contoh Akademi Angin" (`editor/demo-tulis.js`)
- [x] Tes: `uji-tulis.mjs` (36 pemeriksaan); seluruhnya **1204 lulus, 0 gagal** (belum diuji di HP asli/iPhone)

Hambatan yang ditemukan dan **sudah dibetulkan**:
- Judul bagian terpotong di HP karena lencana "Tersambung" satu baris dengannya
- Aset hanya bisa diunggah satu per satu (sekarang bisa sekaligus)
- Komik tidak ada petunjuk cara menambah panel (tombol "+ Panel komik")
- Gambar figur dan panel tertulis "Belum dipakai ⚠"
- Pemeriksa bilang nilai "tidak pernah dibaca" padahal tampil di layar status, juga soal `panggung.*`
- Impor cerita memutus tautan skrip milik bagian (bug lama di impor)
- Kotak centang di dialog ekspor melebar dan labelnya berantakan
- Game hasil ekspor memuat font dari Google (tidak mandiri); sekarang memakai font perangkat bila Inter tidak ada
- Formulir menawarkan nama internal `panggung.*`; pembuat layar status tidak menjelaskan kenapa daftar kumpulan kosong

### I. Aplikasi Windows dan folder proyek — SELESAI (2026-12-31; lulus uji di Windows, .exe 3,3 MB)
- [x] Tauri, `.exe` portable, kode web yang sama; proyek = folder (JSON + aset) dengan simpan otomatis dan cadangan
- [x] Impor proyek dari versi web: "Ekspor › Proyek lengkap (.zip)" lalu Impor
- [x] Data aplikasi di sebelah `.exe` (permintaan pemilik: drive D:)
- [x] Build dan uji di `.github/workflows/windows.yml`

### J. GitHub dari aplikasi — SELESAI (diuji dengan GitHub tiruan; belum dengan token asli)
- [x] Masuk / Simpan ke GitHub / Ambil dari GitHub / Keluar; token di Windows Credential Manager
- [x] Perubahan di dua sisi: berhenti dan tanya; tidak ada push paksa

### H. Penutupan v1.0 — SELESAI kecuali tag (2026-12-31)
- [x] Cadangan lengkap pulang-pergi (cerita, aset, layar, tema) — `uji-tutup.mjs`
- [x] Simpan/muat setelah muat ulang, audio setelah ketukan pertama, layar penuh, menu di semua mode
- [x] Perbarui "Cara membuat game", PETA.md, serah terima
- [x] Aturan beku di PETA.md
- [x] Zip, laporan akhir + daftar cek HP asli dan Windows
- [ ] Tag `v1.0.0`: dibuat pemilik lewat GitHub › Releases › Draft a new release, target cabang `v1.0` (kirim tag dari sesi Claude ditolak, HTTP 403). Tag itu memicu build, uji, dan penerbitan .exe.

## Keputusan kecil (bawaan yang dipilih)

- Nama Kumpulan tingkat tetap `tingkat`; anggotanya bebas (bawaan mudah/sedang/sulit). Nilai pilihan bawaan `kesulitan`.
- Saat ekspor, pilihan yang memilih tingkat tercabut dibuang otomatis hanya bila pasti (menyebut `tingkat.<nama>`, atau mengisi nilai yang dipakai `tingkat[...]`). Selain itu hanya diperingatkan.
- Menu pilih tingkat disarankan dibuat dari data (`tawarkan tingkat.*`), sehingga otomatis mengikuti tingkat yang diekspor.
- `[[…]]` diubah begitu `]` kedua diketik. Kalau tautan sendirian di barisnya, barisnya dibuang (jadi tombol pilihan); kalau di tengah kalimat, diganti teksnya. Bagian tujuan dicari tanpa beda huruf besar; kalau belum ada, dibuat di bab yang sama.
- Sambungan otomatis "Lanjut ke/Kembali ke" tidak dipakai untuk `[[…]]`, "+ Tersambung", dan "+ Bagian" di kartu pilihan (penulis sudah menentukan sambungannya). "+ Passage cerita di sini" di menu bab tetap seperti dulu.
- Jalan buntu = tidak ada jalan keluar. Akhir cerita yang disengaja diberi tag `#akhir` (tombol "✓ Memang akhir"). Tujuan aturan `saat`, tombol layar, dan `g.pergi` dianggap jalan masuk.
- "Uji dari sini" hanya mengirim salinan ke pratinjau (`mulaiUji`): cerita asli tidak diubah, simpanannya memakai id `<id>~uji`, nilai mulai dari Nilai awal.
- Formulir hanya menulis ulang baris yang diubah; baris tak dikenal (`tunggu`, `hapus`, `salin`, `pergi ke`, "punya … di …", blok `{ }`) tampil apa adanya dan hanya bisa diubah di kotak teks. Baris baru disambung dengan " dan " (syarat) atau "; " (efek).
- "+ Buat di Nilai awal" menambah `nama = 0` di akhir Nilai awal.
- Penyunting layar menyimpan setiap perubahan langsung (tanpa tombol Simpan); "↶" mengurungkan selama penyunting terbuka.
- Layar bawaan disalin ke cerita saat pertama kali diubah; templatnya sendiri tidak pernah disentuh.
- Komponen dipindah antar wadah tidak disediakan (hanya naik/turun dalam wadahnya); pindah = hapus lalu tambah, atau lewat JSON.
- Tema hanya untuk layar, tidak untuk adegan cerita (adegan punya `g.tema`/properti adegan).
- Warna tema yang tidak diisi diturunkan otomatis supaya teks tetap terbaca, termasuk di HP bermode gelap.
- Saat ekspor sebagian, tema ikut pilihan "Layar dan tema buatan sendiri".
- Panel Play: kalau cerita tidak bisa jalan sama sekali, pratinjau disembunyikan agar pesannya tidak dobel; galat JavaScript tidak menyembunyikan.
- Galat saat dimainkan hanya dilaporkan di pratinjau editor, tidak di game hasil ekspor.
- Pemberitahuan dibuat sebagai efek cerita (bukan aksi tombol layar). Tidak ikut disimpan; dibatalkan bila aksinya gagal, mundur, atau muat.
- Paling banyak 3 pemberitahuan tampil, sisanya antre; hilang sendiri (3,5–9 detik) atau diketuk. Ditunda selama dialog atau layar penuh terbuka.
- Tombol di dalam layar `kabar` hanya pajangan; mengetuk di mana pun menutupnya.
- Layar status tidak dikunci ke nama tertentu: kumpulan dan angka dipilih pembuat. Nilai penuh bar memakai `x_maks`/`maks_x`/`mx` bila ada, kalau tidak 100.
- Daftar kumpulan menampilkan semua anggota; anggota baru yang dibuat saat bermain ikut muncul.
- Tambahan skema yang aman untuk data lama: efek `kabar`, layar `kabar`, `{param.x}` pada `dari`, dan isi `param` pada `bukaLayar`.

## Keputusan kecil (aplikasi Windows)

- JavaScript cerita tidak dijalankan di aplikasi Windows (ada akses berkas dan token); di game ekspor tetap jalan.
- Cloud Sync/Login dan Google Fonts tidak ikut ke aplikasi Windows.
- Cadangan `proyek.json` paling sering tiap 5 menit, disimpan 30 terakhir; aset yang dibuang dipindah ke `.cadangan/aset`.
- Menghapus cerita di Pustaka tidak menghapus foldernya.
- Token satu per repo; "Keluar" menghapus token repo itu.

## Daftar tunggu (ditemukan, tidak menghalangi)

- `.exe` belum ditandatangani (Windows menampilkan peringatan).
- `LICENSE` terhapus dari repo pada commit "missing pustaka.js" (2026-11-27) padahal footer menautnya: tanyakan pemilik.

- Daftar yang hanya satu halaman masih menampilkan baris "‹ Halaman 1 dari 1 ›" (skema belum punya "tampil bila").

- Penyunting layar: pindahkan komponen ke wadah lain (masuk/keluar wadah).
- Penyunting layar: ketuk dua kali pada simpul terpilih membuka tab Atur; cek saat uji tulis apakah terasa mengagetkan.

- Setelah "Muat" dari slot, tombol "Kembali" tidak ada: riwayat mundur tidak ikut disimpan (mengubahnya = mengubah isi simpanan).
- Setelah "Buat" cerita baru, masih di Pustaka (harus ketuk kartunya); teks "Pilih berkas di sidebar" kurang pas di HP (sidebar = ☰).
- Gambar yang diunggah selalu berjenis "latar"; daftar gambar figur menampilkan semua gambar.
- "+ Bagian" memberi nama bagian baru dari teks pilihan (bisa diganti).
- Formulir: dua kotak bersebelahan sempit untuk pesan panjang; "+ Buat di Nilai awal" selalu `= 0`, kurang pas untuk teks atau anggota kumpulan.
- Game di HP tegak: kepala "Main" + lima tombol memakan tempat; ☰ menimpa sedikit isi.
- Adegan VN di HP tegak: kotak teks dan pilihan menutupi sebagian besar figur.
- Rincian menampilkan isian kosong sebagai "Ket: ".

## Pertanyaan terbuka

- Kembalikan berkas `LICENSE` (MIT)? Footer menautnya tetapi berkasnya tidak ada di repo.
- Gabungkan cabang `v1.0` ke `main`? (`main` masih versi 2026-12-05.)

## Belum diuji

- HP asli dan iPhone.
- Di komputer Windows pemilik: dialog pilih folder dan "Simpan sebagai" (di uji otomatis diganti), peringatan SmartScreen.
- GitHub sungguhan dengan token asli (diuji dengan GitHub tiruan; di Windows hanya sampai jawaban 401).
