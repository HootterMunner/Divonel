# Keputusan Arsitektur Divonel: Tahap 2 dan 4

Untuk diberikan ke AI coder. Hasil riset Ren'Py dan dua referensi UI, plus keputusan pemilik proyek (2026-12-21). Riset masih berjalan; dokumen ini rancangan sementara yang sudah dipakai sebagai arah kerja.

## 1. Tujuan dan lingkup
Target pertama adalah demo 30–45 menit yang bisa dimainkan di browser (itch.io) di desktop dan HP. Perkiraan kasar isinya: 6.000–9.000 kata, 8–12 latar, 3–4 tokoh dengan 3–4 ekspresi, 3–5 splash, dan 2–4 lagu. Kontrak lama di PETA.md (3 babak, ±200 bagian) ditunda. Selama Tahap 2 dan 4, jangan menambah fitur baru di lapisan data atau editor.

## 2. Prinsip
- Engine memberi dasar. Tampilan (UI) sepenuhnya milik pembuat dan dirakit dari data.
- Ada satu templat awal yang bisa dirombak total. Tidak ada tampilan bawaan yang terkunci.
- Data → logika → tampilan dipisah (prinsip P1 di PETA.md). Renderer hanya menerima state dan peristiwa.
- Kosong tidak sama dengan hilang: bagian tanpa gambar tampil polos, bukan error.

## 3. Mode dan renderer
- Tiap bagian punya atribut mode: novel, vn, komik, atau rpg. Mode tidak berganti di tengah satu bagian, tapi bagian berikutnya boleh memakai mode lain.
- Renderer adalah plugin dengan kontrak yang sama (P2). Urutan pembuatan: teks (dari vPlay0), vn, lalu komik. rpg ditunda sampai demo selesai.
- Kontrak renderer: menerima state dan peristiwa, mengembalikan tampilan dan permintaan aksi. Renderer tidak menulis ke state secara langsung.

## 4. Orientasi dan ukuran
- Dasar: landscape 16:9 dengan skala otomatis. Pemain HP diminta memiringkan perangkat.
- Tiap bagian boleh menyatakan orientasi pilihan: miring, tegak, atau bebas. Jika orientasi tidak cocok, tampilkan ajakan memutar HP, bukan memaksa.
- Mode komik dan teks panjang punya dua tata letak: di landscape, per halaman horizontal (satu panel atau satu blok per layar); di portrait, scroll vertikal. Satu data, dua varian tampil.
- Layar didefinisikan dengan jangkar dan ukuran relatif, dengan varian ukuran (lebar dan sempit) dari satu rancangan.
- Penguncian orientasi lewat browser bergantung pada dukungan perangkat dan mode layar penuh. Verifikasi dulu sebelum diandalkan, terutama di iPhone.

## 5. Lapisan layar
Urutan dari bawah: latar → karakter → efek → antarmuka (UI) → overlay (selalu di atas, seperti menu cepat). Setiap lapisan dikelola renderer dan bisa disembunyikan atau diganti per bagian.

## 6. Layar sebagai pohon komponen (data)
- Menu utama, dialog, simpan, muat, pengaturan, riwayat, dan elemen "dunia" seperti ponsel palsu atau desktop palsu adalah layar yang dirakit dari data.
- Tata letak awal: terbagi (panel + adegan) dan berlapis (jendela di atas adegan). Jendela yang bisa digeser dan bertumpuk menyusul belakangan.
- Komponen dasar: jendela berjudul, tombol (teks atau ikon), teks, gambar, daftar atau grid, bar progres, kartu. Kotak dialog hanyalah satu jendela.
- Isi komponen boleh terikat ke state (skor, persentase, daftar tugas).
- Satu layar bisa dipakai ulang dengan parameter. Contoh: layar simpan dan layar muat memakai satu layar slot dengan judul berbeda.

## 7. Aksi (perilaku tanpa tampilan)
Daftar aksi minimal, semua bisa dipasang ke komponen apa pun: mundur (rollback), riwayat, lewati, otomatis, simpan(slot), muat(slot), halaman slot sebelumnya dan berikutnya, simpan cepat, pengaturan, buka layar, tutup layar, pindah ke bagian, ubah nilai.
Catatan dari amatan Ren'Py: nomor halaman slot harus dibuat dari data halaman aktif, bukan angka tetap, supaya tidak tertinggal saat halaman berganti.

## 8. Fitur VN minimal untuk demo
- Latar dan karakter dengan posisi kiri, tengah, kanan, dan pergantian ekspresi.
- Transisi dasar: fade dan dissolve.
- Teks dengan efek ketik, kecepatan teks, dan auto-forward.
- Mundur, riwayat, lewati, otomatis.
- Simpan, muat, dan simpan cepat (slot sudah ada di versi terbaru).
- Volume musik, efek, dan suara terpisah, serta bisukan semua.

## 9. Aset
- Skema aset: id, jenis (latar, karakter, splash, ikon, musik, efek), tag, nama gaya, prompt asal, lisensi, ukuran berkas.
- Placeholder (kotak bertuliskan nama aset) hanya di editor dan pratinjau. Hasil ekspor tidak memuat placeholder.
- Muat aset per bagian (lazy load) dan tetapkan anggaran ukuran per adegan agar demo tetap ringan di itch.io dan Vercel.
- Ekspor sebagian: pilih bab dan tingkat kesulitan yang ikut, dan hasilnya tidak boleh memuat konten yang tidak dipilih. Ini untuk demo gratis dan versi penuh berbayar.

## 10. Urutan pengerjaan
1. Tahap 2: pecah player.js menjadi data, logika, dan tampilan. Pertahankan semua tes agar tetap lulus.
2. Skema layar dan aksi (bagian 6 dan 7) sebagai data, dengan satu templat awal.
3. Tahap 4: kontrak renderer, lalu teks, lalu vn.
4. Renderer komik dengan dua varian orientasi.
5. Ekspor sebagian dan anggaran ukuran aset.
6. Baru kemudian: RPG, efek lanjutan, dan templat tambahan.

## 11. Ditunda dan belum diputuskan
- RPG, 3D, dan animasi karakter.
- Jendela yang bisa digeser bebas.
- Mekanisme persis rollback pada state yang besar (butuh uji kinerja).
- Cara membedakan bagian demo dan versi penuh pada satu halaman itch.io.

## 12. Aturan untuk AI coder
- Jangan mengubah skema v2 tanpa migrasi dan tes.
- Semua tes yang ada harus tetap lulus di setiap langkah.
- Perbarui bagian 1–9 PETA.md hanya jika struktur kode berubah. Masukkan dokumen ini ke bagian keputusan, bukan ke riwayat panjang.
- Jika ada kebutuhan yang tidak tercakup di sini, tulis sebagai pertanyaan terbuka, jangan diputuskan sendiri.
