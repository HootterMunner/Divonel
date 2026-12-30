PROMPT INDUK: DIVONEL MENUJU v1.0

TUJUAN
Selesaikan Divonel sampai cukup untuk membuat demo game 30-45 menit (novel, VN, komik panel, tampilan "sistem" bergaya anime) yang dimainkan di browser (itch.io), di desktop dan HP, utamanya HP miring. Setelah itu engine dibekukan sebagai v1.0. Pemilik bekerja sendiri, bukan programmer mahir, sering memakai HP, dan ingin UI game dirakit sendiri, bukan tampilan bawaan yang terkunci.

BACAAN WAJIB
struktur-projek/PETA.md, KEPUTUSAN-TAHAP-2-4.md, dan KONSEP-GAME-PEMILIK.md (latar belakang saja, JANGAN dibangun semuanya).

CARA KERJA
- Buat struktur-projek/KEMAJUAN.md: daftar tahap dan sub-langkah dengan status. Perbarui setelah tiap sub-langkah. Sesi baru (misalnya setelah limit) wajib membaca berkas itu lalu melanjutkan, bukan mengulang.
- Tiap tahap: (1) periksa dulu apa yang SUDAH ADA, jangan bangun ulang; (2) rencana singkat; (3) kerjakan; (4) tes; (5) lapor singkat. Lanjut ke tahap berikutnya hanya bila semua tes lulus.
- Tiap tahap harus berakhir dalam keadaan bisa dipakai.
- Hal kecil yang bisa dibatalkan dan belum diatur: pilih bawaan paling sederhana, catat. Hal yang mengubah skema data, menghapus data, atau mengubah arah: berhenti dan tanyakan.
- Berhenti dan lapor bila sebuah tes tetap gagal setelah 3 upaya. Jangan melemahkan atau menghapus tes agar lulus.

ATURAN TEKNIS
- Skema v2 tidak diubah tanpa migrasi dan tes. Data lama harus tetap terbuka.
- Semua berkas/uji-*.mjs harus lulus (yang browser butuh server lokal port 8765).
- Renderer tetap murni. Layar tidak boleh menjalankan kode; semua teks di-escape.
- Hasil ekspor tetap mandiri dan jalan offline. Hindari pustaka baru.
- Uji tampilan di 844x390, 740x360, 390x780, 1280x720 dengan gambar berukuran nyata. Ambil tangkapan layar dan periksa. Nyatakan dengan jujur apa yang tidak diuji (misalnya HP asli, iPhone).
- UI editor: tampilkan hanya pilihan yang relevan, sisanya di "Lanjutan". Label tidak boleh terpotong di lebar 360px.
- DI LUAR CAKUPAN: RPG, 3D, pohon evolusi, seret-letak, skema v3, pemutar musik, simpan ke GitHub, suara per baris dialog.

TAHAP A - AUDIT
Jalankan semua tes, catat hasil dan durasinya. Buat KEMAJUAN.md. Perbarui tabel roadmap di PETA.md yang sudah usang. Bila tes terlalu lama, sediakan cara menjalankannya per bagian.

TAHAP B - DEMO DAN VERSI PENUH (cek mana yang sudah ada)
- Tingkat kesulitan: Kumpulan "tingkat" (mudah/sedang/sulit) berisi parameter angka. Perbedaan isi cerita ditulis di bab terpisah.
- Ekspor sebagian: pilih bab dan tingkat; Nilai awal dan layar bisa dipilih ikut atau tidak (bawaan ikut). Konten yang tidak dipilih tidak boleh ada di hasil ekspor. Pemeriksa memperingatkan rujukan ke hal yang dibuang.
- Peringatan ukuran: 2 MB per bagian dan total 40 MB (bisa diubah), tanpa menghalangi ekspor.

TAHAP C - ALUR MENULIS
- "Ketik lalu panah muncul": mengetik [[Nama]] atau [[teks->Nama]] di isi bagian membuat pilihan dan bagian tujuan (disimpan sebagai choices biasa). Membuat bagian tersambung juga bisa dari Peta.
- Peta menandai tautan putus, jalan buntu, dan bagian tak terjangkau; ada pencarian dan saringan bab.
- "Uji dari bagian ini".
- Uji dengan cerita buatan 80 bagian: tetap bisa dicari dan dikelola.

TAHAP D - FORMULIR, BUKAN SINTAKS
- Pilihan, syarat, dan efek yang umum bisa dibuat lewat formulir. DSL tetap ada sebagai jalur lanjutan; formulir tidak boleh merusak baris yang tidak dipahaminya.
- Contoh sisip satu klik dan bantuan di tempat.
- Semua pesan galat dalam bahasa sehari-hari: di mana, apa masalahnya, cara memperbaiki, dan tombol "lompat ke sana".

TAHAP E - PENYUNTING LAYAR VISUAL
- Pohon komponen + panel properti (sedikit dan relevan) + pratinjau langsung di tiga ukuran. Tambah, gandakan, naik/turun, hapus, urungkan. Editor JSON tetap tersedia.
- Satu tema per cerita (warna, font, sudut, bayangan) untuk semua layar, bisa ditimpa per komponen.
- Satu templat awal yang bisa dirombak total.

TAHAP F - TAMPILAN SISTEM
- Aksi/komponen notifikasi ("Skill baru diperoleh").
- Templat layar status: bar, daftar skill dari Kumpulan, rincian skill. Semua bisa diubah lewat penyunting layar.

TAHAP G - UJI TULIS
Buat cerita contoh lewat UI editor saja: satu adegan VN dengan pilihan, satu teks panjang, satu strip komik, satu layar status dan notifikasi, lalu simpan, muat, mundur, ekspor, dan mainkan. Catat SEMUA hambatan. Perbaiki yang menghalangi; sisanya masuk daftar tunggu. Jadikan cerita itu contoh yang bisa dimuat.

TAHAP H - PENUTUPAN v1.0
- Uji pulang-pergi cadangan proyek lengkap (cerita, aset, layar, tema): ekspor, hapus, impor, hasilnya sama.
- Periksa simpan/muat setelah muat ulang halaman, audio setelah ketukan pertama, layar penuh, dan menu di semua mode.
- Perbarui "Cara membuat game", PETA.md, dan dokumen serah terima.
- Tulis aturan beku di PETA.md: Bug = perbaiki + tes (1.0.x). Mentok = permintaan 3 baris (ingin apa, gagal apa, solusi minimum) lalu 1.1. Keinginan = daftar tunggu.
- Tandai v1.0, buat zip.

LAPORAN AKHIR
Yang selesai, yang tidak, hasil tes, pertanyaan terbuka, dan daftar cek singkat untuk pemilik di HP asli. Bahasa sederhana.