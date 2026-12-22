> **STATUS (diperbarui 2026-12-14)** — Dokumen ini adalah rujukan dari pemilik, tidak wajib diikuti 100%.
> - **Fase 1 (indeks hubungan): SELESAI**, tanpa perubahan tampilan dan tanpa mengubah mesin. Berkas: `editor/hubungan-jelajah.js` (penyusur murni) dan `editor/hubungan.js` (`hubungan(s)`, `hubunganDi(indeks, alamat)`). Belum dimuat di `index.html` (baru dimuat saat Fase 2). Tes: `berkas/uji-mesin.mjs` bagian 17. Rincian: `PETA.md` bagian 7.6.
> - **Enam hal "Belum diverifikasi" sudah diperiksa** (hasil di `PETA.md` 7.6): (1) pemeriksa statis TIDAK bisa dipakai ulang sebagai penyusur (hanya melapor galat), jadi dibuat penyusur terpisah yang mencerminkan bentuk yang sama; (2) teks `{alamat}` dibaca regex `\{([^{}\n]{1,64})\}` di `isiTemplat`, hanya alamat polos; (3) `f.x/f.y` opsional di berkas skrip, bidang opsional baru aman untuk format 1.2 karena impor menyalin seluruh objek cerita; (4) pola disimpan di `kumpul/pilih/untukSetiap` sebagai `pola` (teks atau daftar bagian dirakit); (5) hitung hubungan cerita 10.000 nilai ±30 md, satu pertanyaan ±0,5 md; (6) `ide-kode.js` belum disentuh (untuk Fase 4).
> - **Catatan kejanggalan yang ditemukan saat membaca** (belum diputuskan): (a) label "belum dipanggil" bisa SALAH bila ada JavaScript bebas atau alamat dirakit; tampilkan "mungkin dipanggil JavaScript" memakai `takTerlacak`, jangan menyimpulkan kosong; (b) menarik garis di Peta untuk menyisipkan kode (4.2) adalah bagian paling berisiko, mulai dari garis baca-saja; (c) penundaan "pustaka isi tetap" (bagian 8) bertentangan dengan target 100 role: lihat bagian "Skala besar" di dokumen serah terima; (d) lencana angka di baris anggota perlu diputuskan: menghitung pemakaian seluruh isian anggota atau hanya yang diketuk.
> - **2026-12-15: "pustaka isi tetap" (bagian 8) SUDAH dikerjakan lebih awal** atas keputusan desain pemilik (diserahkan ke Claude) karena target 100 role: lihat `PETA.md` bagian 7.7 (`tetapKelompok`, `buatStatus(awal, tetap)`, batas 200.000). Hubungan (Fase 1) dan Data tetap saling cocok: keduanya bekerja dari satu teks Nilai awal.
> - **2026-12-15: Fase 2 sampai 7 SEMUA SELESAI** atas permintaan pemilik (kerjakan semuanya dulu, baru dicek sekali). Rincian dan catatan: `PETA.md` bagian 7.8. Perubahan terhadap rencana: lencana per baris menghitung seluruh sumber yang menyentuh anggota itu; garis di Peta baca-saja (tidak ada penarikan garis yang menyisipkan kode, bagian paling berisiko); bagian 6 "Coba ubah" dikirim ke Play (bukan simulasi mini); tempel balik AI untuk bagian, skrip, Kumpulan.

# Desain: Kumpulan yang terasa menyatu

Dokumen ini ditulis untuk dieksekusi oleh sesi AI lain pada proyek Divonel (editor dan mesin cerita interaktif). Pemilik proyek adalah vibe coder: ia menjelaskan keinginan, AI menulis kode, ia memeriksa hasilnya tanpa membaca kode. Semua keputusan di sini hasil diskusi panjang; alasannya dicatat supaya tidak hilang saat chat terpotong.

## 1. Masalah yang harus diselesaikan

Pemilik proyek kehilangan arah saat memakai Kumpulan. Akar masalahnya satu: **tabel hanya menunjukkan isi, bukan hubungan.** Ia melihat `warga.rani.amarah = 6`, tetapi tidak melihat siapa yang mengubahnya, siapa yang membacanya, dan apa akibatnya di layar. Akibatnya:

- Ia tidak paham apa itu “nilai” dan bagaimana nilai memengaruhi gameplay.
- Kumpulan terasa anomali: bagian cerita hidup di dalam alur (Peta, panah, sambung-menyambung), sedangkan Kumpulan berdiri sendiri di pohon kiri tanpa jalur ke mana pun.
- Membuat dan menyambungkan Kumpulan lebih sulit daripada membuat bagian cerita.

**Tujuan utama:** hubungan sebab-akibat Kumpulan harus *terasa* dan *bisa ditelusuri dengan satu ketukan*, di layar HP, tanpa menambah istilah baru yang harus dihafal.

## 2. Konsep yang disepakati

1. **Kumpulan itu pasif.** Tugasnya menyimpan. Yang memanggil adalah kode: pilihan, aturan, atau teks cerita. Kumpulan yang tidak dipanggil tidak berbuat apa-apa (tampil redup, dengan label “belum dipanggil”).
2. **Templat hanya titik mulai**, bukan jenis yang terpisah. Setelah dibuat, semua Kumpulan diperlakukan sama.
3. **Hubungan dihitung otomatis, tidak pernah ditulis tangan.** Penulis tidak mengisi daftar “dipakai oleh”.
4. **Kumpulan ikut dalam satu peta yang sama dengan bagian cerita.**
5. **Layar bersih secara bawaan.** Satu-satunya penanda yang selalu tampil adalah lencana angka kecil. Sisanya muncul saat diminta.
6. **Pewarisan jenis, konteks bertingkat, dan sejenisnya TIDAK masuk** (lihat bagian 9). Pemilik takut engine ini menjadi serumit Unity.

## 2b. Janji kesederhanaan (berlaku untuk semua fitur baru)

Setiap fitur harus lulus tiga uji. Kalau gagal, tunda atau buang:

1. Bisakah game dibuat tanpa menyentuh fitur ini?
2. Bisakah dijelaskan dalam dua kalimat tanpa istilah teknis?
3. Adakah bentuk paling sederhana yang sudah berguna? Mulai dari situ.

Targetnya: pembuat game cukup memahami sekitar lima istilah (bagian, pilihan, nilai, kumpulan, aturan). Kerumitan boleh ada di mesin, tetapi tidak boleh bocor ke lapis yang dilihat pemilik.

## 3. Kondisi kode saat ini

### Terverifikasi dengan membaca kode

- **Peta sudah ada.** `editor/peta/` (`peta.js`, `peta-interaksi.js`, `peta-sambung.js`, `peta-alat.js`): peta SVG berisi simpul bagian, garis sambung, hierarki folder (bab dan sub-bab), mode pilih, zoom, dan pinch. Di HP ada lembar bawah “Sambungkan ke…” (`peta-sambung.js`).
- **Skrip (kode) sudah tampil di Peta sebagai simpul** (`kodeDiLevel`, `kodeNodesHTML`, `edgesKodeHTML`, `sambungKode`). Hubungannya disimpan di `p.refs` pada bagian, dan posisi simpul skrip di `f.x`/`f.y`. **Ini pola yang bisa ditiru untuk simpul Kumpulan.**
- **Kumpulan tidak ada di Peta.** Ia hanya ada di pohon kiri IDE: grup “Kumpulan” di `ide/ide-sidebar.js` (sekitar baris 95-99), dibuka sebagai tab Isi (`ideAktif={t:'k', id:alamat}`), dirender oleh `ide/ide-kumpulan.js`, dan datanya dibaca dari teks “Nilai awal” lewat `ide/ide-kumpulan-data.js` (`kmAnak`, dan sebagainya).
- **Sumber kebenaran Kumpulan adalah teks datar** di Nilai awal (`warga.rani.amarah = 6`). Kumpulan tidak dideklarasikan; ia hanya kebiasaan penamaan plus pola ber-`*`.
- **Mesin sudah punya pemeriksa statis** yang berjalan menyusuri ekspresi, syarat, dan efek: `periksaJalur`, `periksaEkspresi`, `periksaSyarat`, `periksaEfek` di `player/mesin.js` (baris sekitar 672-749). Pola dinamis seperti `frasa[jenis].*` didukung di aturan.
- **Waktu hanya bergerak lewat pilihan pemain.** `tick` maju saat pilihan ditekan atau lewat `tunggu n`. Tidak ada timer di mesin maupun pemain.
- **Ekspor/impor:** ekspor Cadangan `.json` (format beku `{version:'1.2', story}`), ekspor `.html`, impor dari berkas atau tempel teks (`editor/aksi/aksi-cerita.js`). Impor selalu membuat cerita baru dengan ID baru, dan meminta konfirmasi dua kali bila ada JavaScript.
- **Batas:** 10.000 nilai di seluruh cerita, satu kumpulan maksimal 5.000 anggota. Tabel Kumpulan memuat bertahap (sekitar 2.500 sel per halaman).

### Belum diverifikasi. Sesi eksekusi WAJIB memeriksanya dulu

1. Apakah `periksaEkspresi`, `periksaSyarat`, `periksaEfek` bisa dipakai ulang sebagai penyusur (visitor) yang mengumpulkan alamat yang dibaca dan ditulis, tanpa mengubah perilakunya. Bila tidak, tulis penyusur baru yang terpisah dan **jangan mengubah mesin**.
2. Bagaimana bagian cerita menyimpan teks dengan `{alamat}`, dan bagaimana mesin mengurai-nya.
3. Di mana persisnya posisi simpul skrip (`f.x`/`f.y`) disimpan, dan apakah menambah bidang posisi untuk Kumpulan aman terhadap format JSON 1.2 yang beku. Perubahan skema harus **hanya menambah bidang opsional** dan impor cerita lama tetap berjalan.
4. Cara `untukSetiap`, `kumpul`, dan `pilih` menyimpan polanya (untuk pencocokan pola dengan alamat).
5. Biaya menghitung hubungan pada cerita besar (10.000 nilai). Ukur sebelum menjadikannya otomatis tiap ketukan.
6. Kode berwarna dan dropdown skrip di `ide/ide-kode.js`, sebagai tempat tombol “Pakai kumpulan”.

Semua klaim di atas tentang “terverifikasi” berasal dari pembacaan kode, bukan dari pengujian di browser.

## 4. Desain

### 4.1 Lapis analisis hubungan (murni, tanpa DOM, tanpa mengubah mesin)

Satu modul baru, misalnya `editor/hubungan.js`, dengan fungsi murni:

`hubungan(cerita) → indeks`

Indeks memetakan setiap **alamat nilai** dan setiap **kelompok (Kumpulan)** ke:

- `ditulisOleh`: daftar sumber yang mengubahnya
- `dibacaOleh`: daftar sumber yang membacanya
- `kepastian`: `pasti` atau `perkiraan` untuk tiap entri

**Jenis sumber** yang dipindai:

| Sumber | Menulis | Membaca |
| --- | --- | --- |
| Efek pilihan | ya | tidak |
| Syarat pilihan | tidak | ya |
| Teks bagian dengan `{alamat}` | tidak | ya |
| Aturan (`saat ...`) di skrip | ya | ya |
| `untukSetiap`, `kumpul`, `pilih`, `salin` dengan pola | sesuai isi | ya, atas kelompok |
| Nilai awal itu sendiri | bukan pemanggil, abaikan |  |

**Aturan kepastian:**

- Alamat biasa (`warga.rani.amarah`): `pasti`.
- Pola `warga.*` atau `warga.*.amarah`: cocokkan terhadap daftar alamat nyata, tandai `pasti` untuk kelompok itu.
- Alamat dirakit `warga[subjek].amarah`: tandai `perkiraan` dan kaitkan ke tingkat kelompok `warga`. UI harus jujur menulis “kelompok ini dibaca oleh aturan sapa”, tidak pura-pura tahu persis.
- Kode JavaScript bebas: tandai **tak terlacak** dan tampilkan sebagai catatan. Jangan menebak.

**Syarat:** fungsi murni, bisa dites tanpa DOM, tidak memodifikasi cerita, dan punya tes sendiri (contoh dari Kamus sapa, toko, dan kuis). Hasilnya di-cache dan dihitung ulang saat cerita berubah (dengan penundaan singkat), bukan tiap ketukan.

### 4.2 Kumpulan di Peta

Tiru pola simpul skrip:

- Simpul Kumpulan dengan **bentuk berbeda** dari simpul bagian (misalnya sudut dipotong atau ikon tabel). Hanya satu perbedaan visual ini, tanpa kode warna jenis hubungan.
- **Garis putus-putus** dari bagian/skrip pemanggil ke simpul Kumpulan. Garis hanya digambar untuk tingkat peta yang sedang dibuka, dan tidak untuk semua pasangan sekaligus (hindari kekusutan di layar kecil).
- Kumpulan **tanpa pemanggil** tampil redup, berlabel “belum dipanggil”.
- Posisi disimpan sebagai bidang opsional di cerita (misalnya `kmPos: {nama: {x, y}}`); bila kosong, tata otomatis. Cerita lama harus tetap terbuka tanpa perubahan.
- Menarik garis dari bagian ke Kumpulan di Peta berarti menyisipkan panggilan (lihat 4.4), bukan menyimpan sambungan terpisah. Hubungan tetap diturunkan dari isi kode, bukan dari garis yang digambar manual, supaya tidak ada dua sumber kebenaran.
- Mode pilih, zoom, folder, dan lembar bawah yang sudah ada tidak boleh rusak.

### 4.3 Lencana dan lembar “Hubungan” (inti perbaikan)

**Lencana:** angka kecil di **kolom nama yang menempel** (bukan di sel isi), misalnya “3” untuk tiga tempat pemakaian. Alasannya, sel dipakai untuk mengetik, sehingga menambah fungsi ketuk di sel menyebabkan salah pencet.

**Ketuk lencana → lembar bawah** (menutup sebagian layar, tabel tetap terlihat di atasnya, tutup dengan geser ke bawah) berisi tiga bagian:

1. **Diubah oleh:** daftar sumber (pilihan, aturan) beserta bagian ceritanya.
2. **Dibaca oleh:** teks, syarat, aturan.
3. **Coba ubah:** isian nilai, dengan tombol yang menjalankan Play dari titik itu atau menampilkan hasil singkat. Bagian ini boleh ditunda ke fase berikutnya (lihat bagian 6).

Setiap baris di lembar adalah **tautan** ke sumbernya (membuka bagian, pilihan, atau aturan yang bersangkutan), dengan **tombol kembali** (tumpukan riwayat) agar tidak tersesat. Rujukan berstatus `perkiraan` diberi teks jelas, tidak disamakan dengan `pasti`.

**Dari sisi cerita (arah sebaliknya):** di editor teks, `{warga.rani.amarah}` tampil sebagai chip kecil yang bisa diketuk dan membuka lembar yang sama. Di editor pilihan dan aturan, nilai yang disentuh juga bisa diketuk. Hubungan harus bisa dilihat dari dua arah.

**Larangan tampilan (dari diskusi):**

- Jangan tambahkan panel hubungan permanen di samping tabel.
- Jangan gambar panah di dalam tabel.
- Jangan beri warna atau ikon berbeda untuk tiap jenis hubungan (menambah istilah).
- Jangan menutupi nilai atau menambah lebar tabel di HP.

### 4.4 Membuat dan memanggil Kumpulan dari tempat yang sama

- Tombol **+ Kumpulan** di samping **+ Bagian**, satu dialog: nama lalu pilih templat atau kosong. Templat hanya mengisi kolom awal; sesudahnya tidak ada perlakuan khusus.
- Di editor pilihan, teks, dan aturan: tombol **Pakai kumpulan** yang membuka pemilih (yang sudah ada atau buat baru), lalu menyisipkan alamat/pola yang benar. Tidak ada lagi pindah tab dan mengetik alamat dari ingatan.
- Kumpulan baru langsung muncul di Peta (redup, “belum dipanggil”) sampai ada yang memanggil.

### 4.5 Pemeriksa dan pemberitahuan cerdas (tanpa AI)

Bangun di atas indeks hubungan dan pemeriksa statis yang ada. Setiap pesan berbahasa biasa dan **bisa disalin dengan satu ketukan** (supaya mudah ditempel ke AI). Daftar awal:

- Nilai ditulis tetapi tidak pernah dibaca.
- Nilai dibaca tetapi tidak pernah ada.
- Salah ketik: kemiripan nama (jarak edit kecil), pesan contoh: “‘Apii’ tidak ada. Maksud Anda ‘Api’?”
- Anggota Kumpulan yang kolomnya kurang dibanding yang lain.
- Kumpulan tidak dipanggil.
- Aturan yang tidak pernah terpicu di Simulasi (fase belakangan).

Pesan tidak boleh memakai jargon. Tingkat keparahan cukup dua: peringatan dan galat.

### 4.6 Play: sebab-akibat yang terlihat (fase belakangan)

Di HP, tabel dan Play tidak muat berdampingan, jadi jangan dipaksakan. Dua opsi ringan:

- Satu baris **riwayat perubahan terakhir** di bawah Play, misalnya “Amarah Rani 6 → 5 (aturan waktu)”, bisa dibuka menjadi daftar. Sumber data: perbandingan potret status sebelum dan sesudah, ditambah jejak alasan yang sudah ada.
- Saat kembali ke tabel, isian yang baru berubah **berkedip sebentar** lalu normal. Tidak ada penanda permanen.

### 4.7 Kerja bersama AI: impor dan ekspor (fase terpisah)

Pemilik bekerja dengan menyalin-tempel ke AI. Kekurangan yang ditemukan: impor selalu membuat cerita baru, satu JSON utuh besar dan mudah terpotong, dan galat impor kurang jelas. Perbaikan yang diusulkan:

1. Impor dengan pilihan **Timpa cerita ini** (dengan cadangan otomatis dan konfirmasi).
2. **Salin sebagian:** satu bagian, satu skrip, atau satu Kumpulan, beserta ringkasan singkat struktur cerita untuk AI.
3. Validasi sebelum menyimpan, dengan laporan bahasa biasa tentang bagian yang salah.

## 5. Aturan teknis untuk sesi eksekusi

- Proyek adalah situs statis tanpa bundler. Jangan menambahkan alat bangun.
- Pisahkan sesuai pola berkas yang ada (`editor/peta/`, `editor/ide/`, mesin di `player/`). Perhatikan batas ukuran berkas yang dijaga di `PETA.md`.
- **Jangan mengubah perilaku mesin** pada Fase 1 sampai 3. Hanya membaca.
- Perubahan skema hanya **bidang opsional baru**. Ekspor/impor `.json` 1.2 dan cerita lama harus tetap berjalan, dan tes harus membuktikannya.
- Tes: jalankan tes mesin dan tes layar yang ada sebelum dan sesudah tiap fase, lalu tambah tes baru untuk modul hubungan. Tes sebelumnya yang dilaporkan: mesin 140 lulus dan layar 63 lulus. Periksa angka terkini sebelum memulai.
- Uji tampilan di lebar HP (sekitar 380 px). Lencana, lembar, dan simpul Peta tidak boleh menutupi nilai atau tombol lain.
- Perbarui `struktur-projek/PETA.md` setiap selesai satu fase, termasuk keputusan beserta alasannya. Ini pengaman agar chat terpotong tidak menghilangkan konteks.
- Pesan galat dan teks UI berbahasa Indonesia sehari-hari.
- Game hasil ekspor harus tetap berjalan tanpa AI. AI hanya membantu membangun.

## 6. Fase dan kriteria selesai

**Fase 1: Indeks hubungan (tanpa perubahan tampilan).** Modul `hubungan` murni plus tes. Selesai bila: untuk cerita contoh Kamus, indeks menunjukkan dengan benar bahwa `warga.*.amarah` ditulis oleh pilihan “Bikin semua orang kesal” dan aturan waktu, serta dibaca oleh aturan sapa dan teks Balai Desa; entri berpola dinamis ditandai `perkiraan`; JavaScript bebas ditandai tak terlacak. Ukur waktu hitung pada cerita 10.000 nilai.

**Fase 2: Lencana dan lembar Hubungan di tab Kumpulan.** Selesai bila: lencana tampil di kolom nama, lembar bawah membuka tiga bagian (kecuali “Coba ubah” yang boleh menyusul), baris bisa diketuk untuk melompat dan kembali, dan tampilan HP diuji tanpa menutupi sel.

**Fase 3: Kumpulan di Peta.** Selesai bila: simpul dan garis putus-putus muncul di tingkat peta yang benar, “belum dipanggil” tampil redup, cerita lama terbuka tanpa perubahan, dan mode pilih/zoom/folder tetap normal.

**Fase 4: + Kumpulan dan Pakai kumpulan.** Selesai bila: membuat dan memanggil Kumpulan dari editor pilihan/teks/aturan tidak membutuhkan perpindahan tab atau pengetikan alamat manual.

**Fase 5: Pemeriksa cerdas.** Selesai bila: semua pesan di bagian 4.5 muncul dengan bahasa biasa dan tombol salin, serta tidak ada peringatan palsu pada cerita contoh.

**Fase 6: Play (riwayat perubahan, kedip) dan bagian “Coba ubah”.**

**Fase 7: Impor/ekspor untuk kerja bersama AI (4.7).**

Urutan boleh diubah, tetapi Fase 1 wajib lebih dulu karena semua fase lain bergantung padanya. Setelah tiap fase, berhenti dan minta pemilik mencoba di HP-nya sebelum melanjut.

## 7. Perbaikan cerita contoh Kamus (terpisah dari fitur)

Rasa “aneh” saat menekan tombol sebagian besar karena rancangan contoh, bukan fitur. Dari bacaan teks contoh (belum dijalankan di browser):

1. Variabel `ucapan` dipakai bersama ketiga karakter dan layar hanya menulis “Ucapan terakhir: {ucapan}” **tanpa nama pembicara**. Tampilkan pembicara.
2. Ketiganya memakai kamus kalimat yang sama (dua jenis reaksi, kalimat dipakai bersama). Perbedaan sifat hanya berupa peluang, sehingga hampir tidak terasa dalam beberapa klik. Beri tiap karakter kalimat dengan gaya sendiri.
3. Tiap klik adalah satu tick, dan tick menurunkan amarah **semua** warga, sehingga amarah Rani turun saat pemain menyapa Budi tanpa penjelasan. Tampilkan sebabnya atau batasi.
4. Penjelasan “kenapa reaksi ini” hanya ada di panel jejak. Tampilkan alasan singkat di layar contoh.

Ubah contoh hanya bila disetujui pemilik. Ini tidak termasuk Fase 1 sampai 7.

## 8. Hal yang sengaja ditunda atau tidak dibangun

Ini ide dari diskusi yang **tidak** boleh dikerjakan sekarang. Catat alasannya agar tidak dibuka ulang tanpa sebab:

- **Pewarisan jenis bertingkat dan tag kemampuan** (Hewan → Burung → Camar, `bisa-terbang`): kuat, tetapi menambah konsep. Hanya boleh masuk bila bisa tampil sebagai satu tombol/pilihan.
- **Konteks bertingkat dan pencarian dari spesifik ke umum** untuk reaksi karakter: menjawab masalah emosi salah konteks, tetapi bergantung pada keputusan apakah konteks berupa daftar deklarasi atau tag bebas. Belum diputuskan.
- **Pustaka isi tetap yang dipisah dari keadaan, dengan jenis dideklarasikan dan tautan antar entri**: arah jangka panjang untuk skala 100 role dan ribuan skill. Hubungan dan Peta di dokumen ini adalah fondasinya, bukan penggantinya.
- **Pemuatan malas** (hanya Kumpulan yang dipanggil yang dimuat): pekerjaan mesin tersendiri dan belum mendesak. Kesan “tidak dipanggil = tidak aktif” dicapai dulu lewat tampilan.
- **Waktu sebagai data dan ingatan dalam game**: dua calon fondasi yang masih longgar. Dibedah di sesi terpisah.
- **Jam nyata:** hanya sebagai cadangan, sebagai sumber tick di luar mesin yang bisa dijeda, dan bukan pondasi. Pemilik kurang setuju menjadikannya inti.
- **Fitur pemberitahuan berbasis AI:** tidak dibangun. Semua pemeriksa memakai kode biasa.

## 9. Pertanyaan terbuka untuk pemilik (jangan diputuskan sendiri)

1. Konteks untuk reaksi karakter: daftar tetap yang dideklarasikan atau tag bebas?
2. Seberapa penting tombol “Coba ubah” dibanding lembar Hubungan saja?
3. Apakah tampilan Peta sekarang cukup nyaman di HP pemilik sebelum ditambah simpul Kumpulan? Uji dulu.

## 10. Prompt pembuka untuk sesi baru

Tempel ini beserta zip proyek dan dokumen ini:

> Baca `struktur-projek/PETA.md`, lalu dokumen desain ini. Jangan mengubah apa pun dulu. Verifikasi dulu enam hal di bagian “Belum diverifikasi” dan laporkan hasilnya dalam bahasa sederhana. Setelah saya setuju, kerjakan Fase 1 saja, jalankan tes mesin dan tes layar sebelum dan sesudah, lalu berhenti dan laporkan. Saya vibe coder: jelaskan dengan bahasa biasa, jangan menambah istilah baru, dan jangan melebarkan cakupan di luar fase yang disetujui.
