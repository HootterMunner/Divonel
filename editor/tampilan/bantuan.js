/* ═══ editor/tampilan/bantuan.js — Bantuan (tombol ? di topbar): panduan bahasa sehari-hari ═══
   Tugas: bantuanDlg() membuka dialog berisi cara memakai Syarat dan Efek, nilai bawaan, Peta, dan (lipat) fitur lanjutan mesin.
   Larangan: tanpa istilah teknis di bagian atas; contoh HARUS sesuai dsl.js (ubah di sini bila sintaks berubah). Tidak mengubah data.
   Dipanggil oleh: aksi-ide.js (case 'bantuan'). Memakai: dlg() (player.js), esc(). Hanya editor. */

function bantuanDlg(){
  const k = t => `<code>${esc(t)}</code>`;
  const baris = (a, b) => `<tr><td>${k(a)}</td><td>${b}</td></tr>`;
  dlg(`<div class="bantuan">
  <h2>Bantuan</h2>
  <p class="sub">Penjelasan singkat dengan bahasa sehari-hari. Buka bagian yang kamu perlukan.</p>

  <details open><summary>Mulai cepat: membuat satu bagian cerita</summary>
    <ol>
      <li>Tekan <b>+ Baru</b> di sidebar kiri, pilih <b>Passage cerita</b>, lalu beri judul.</li>
      <li>Tulis ceritanya di kotak besar (tab <b>Teks/Cerita</b>). Tombol B, I, U di atasnya mengatur gaya tulisan.</li>
      <li>Di bawahnya tekan <b>+ Pilihan</b>. Tulis kalimat pilihan, lalu ketuk tombol tujuan untuk memilih bagian yang dituju. Tombol <b>+ Bagian</b> membuat tujuan baru sekaligus.</li>
      <li>Tekan <b>▶ Play</b> di atas untuk mencoba ceritamu langsung. Tanda ⚠️ di sidebar berarti ada bagian yang belum tersambung ke mana pun.</li>
    </ol>
  </details>

  <details><summary>Syarat dan Efek (di bawah tiap pilihan)</summary>
    <p><b>Efek</b> = apa yang berubah ketika pilihan dipilih. <b>Syarat</b> = pilihan baru muncul kalau syarat ini terpenuhi. Pisahkan beberapa efek dengan titik koma <code>;</code>.</p>
    <p><b>Contoh Efek</b></p>
    <table>
      ${baris('emas + 3', 'tambah 3 emas')}
      ${baris('emas - 2', 'kurangi 2 emas')}
      ${baris('emas = 10', 'atur emas menjadi 10')}
      ${baris('ambil kunci', 'masukkan kunci ke inventaris')}
      ${baris('buang kunci', 'keluarkan kunci dari inventaris')}
      ${baris('nama = "Pemain"', 'simpan teks (pakai tanda kutip)')}
      ${baris('emas + 3; ambil kunci', 'beberapa efek sekaligus')}
    </table>
    <p><b>Contoh Syarat</b></p>
    <table>
      ${baris('punya kunci', 'hanya muncul kalau pemain membawa kunci')}
      ${baris('emas >= 10', 'hanya muncul kalau emas minimal 10 (juga: &gt;, &lt;, &lt;=, =, !=)')}
      ${baris('punya kunci dan emas >= 10', 'dua syarat sekaligus (harus terpenuhi semua)')}
      ${baris('bukan punya kunci', 'kebalikannya: muncul kalau TIDAK punya kunci')}
    </table>
    <p class="sub">Kalau salah tulis, pesan merah di bawah kolom akan menjelaskan bagian yang keliru.</p>
  </details>

  <details><summary>Nilai bawaan: emas, nyawa, inventaris</summary>
    <ul>
      <li><b>inventaris</b>: daftar barang yang dibawa pemain. Perintah <code>ambil</code>, <code>buang</code>, dan syarat <code>punya</code> memakainya otomatis.</li>
      <li><b>emas</b>, <b>nyawa</b>, dan nilai lain buatanmu sendiri: tidak perlu didaftarkan di mana-mana, cukup dipakai. Untuk memberi nilai awal (mis. emas = 5, nyawa = 3), buka menu <b>Edit → Nilai awal cerita</b> dan tulis satu baris per nilai.</li>
      <li>Untuk menampilkan nilai di dalam cerita, tulis namanya dalam kurung kurawal, mis. <code>{emas}</code>.</li>
    </ul>
  </details>

  <details><summary>Peta: cara memakainya</summary>
    <ul>
      <li>Tekan <b>Peta</b> di topbar. Satu kotak = satu bagian (folder = satu bab). Garis menunjukkan pilihan yang menyambungkannya.</li>
      <li>Geser latar untuk menggeser peta; scroll atau cubit untuk memperbesar.</li>
      <li>Ketuk folder untuk masuk ke dalam bab. Ketuk dua kali sebuah kotak untuk membukanya di editor.</li>
      <li>Menyambung bagian: ketuk dua kali kotak asal, tahan, lalu geser ke kotak tujuan.</li>
      <li><b>+ Bagian</b> membuat bagian baru, <b>Cari</b> mencari berdasarkan judul, <b>Pilih</b> memilih beberapa kotak sekaligus.</li>
    </ul>
  </details>

  <details><summary>Lanjutan: hitungan, peluang, waktu, dan aturan (opsional)</summary>
    <p class="sub">Semua ini bekerja di kolom Syarat dan Efek yang sama. Kamu tidak harus memakainya.</p>
    <table>
      ${baris('emas = emas * 2 + nyawa', 'hitungan (+ − * / %, kurung, min(a, b), maks(a, b), bulat(x), abs(x), jepit(x, bawah, atas))')}
      ${baris('grup.a.nilai + 2', 'kelompok bersarang: nama bertitik mengelompokkan data (mis. data satu hal)')}
      ${baris('ambil peta di tas', 'memakai daftar lain selain inventaris; buat dulu di Nilai awal: <code>tas = daftar</code>')}
      ${baris('peluang 30%', 'syarat yang terpenuhi kira-kira 30% dari waktu')}
      ${baris('x = acak(1, 6)', 'angka acak 1 sampai 6')}
      ${baris('sikap = terbaik("marah": 3 + emas, "tenang": 5)', 'memilih yang skornya paling tinggi')}
      ${baris('sikap = acakSkor("a": 1, "b": 9)', 'memilih secara acak; skor tinggi lebih sering terpilih')}
      ${baris('tunggu 2', 'waktu berjalan 2 detak')}
      ${baris('pancar pesta', 'memicu peristiwa bernama "pesta"')}
      ${baris('hapus grup.a', 'menghapus nilai atau satu kelompok')}
      ${baris('slot = 5', 'taruh di Nilai awal: jumlah slot simpan manual (1 sampai 30, bawaan 3)')}
      ${baris('benih = 42', 'taruh di Nilai awal: acak jadi bisa diulang persis (untuk uji coba)')}
    </table>
    <p><b>Aturan peristiwa</b> ditulis di tab <b>Kode</b>, sebaiknya di passage kode bertipe <b>Otomatis</b> supaya berlaku di seluruh cerita:</p>
    <pre>saat tick {
  lapar + 1
}
saat tick jika lapar &gt;= 3 {
  nyawa - 1
  lapar = 0
}
saat pesta {
  emas + 5
}</pre>
    <p class="sub">Peristiwa bawaan: <code>mulai</code> (cerita dimulai), <code>masuk</code> (tiap bagian dibuka), <code>tick</code> (waktu berjalan; otomatis tiap pilihan bila ada aturan tick), dan <code>berubah emas</code> (saat nilai emas berubah).</p>
  </details>

  <details><summary>Kumpulan: satu aturan untuk banyak hal sejenis (opsional)</summary>
    <p><b>Kumpulan</b> = sekelompok hal sejenis di bawah satu nama, misalnya <code>daftar.a.nilai</code> dan <code>daftar.b.nilai</code>. Isinya bisa diedit sebagai tabel di pohon kiri, bagian <b>Kumpulan</b> (tombol + Baru lalu Kumpulan untuk membuat yang baru). Kolomnya tidak dibatasi. Nilai yang berubah saat bermain dibatasi 10.000 di seluruh cerita; katalog besar (mis. daftar role dan skill) nyalakan <b>🔒 Data tetap</b> di tabelnya: batasnya 200.000 nilai dan tidak ikut disimpan di tiap save. Satu kumpulan bisa sampai 5.000 anggota. Tanda <code>*</code> berarti "semua anggota", dan <code>@</code> berarti "anggota yang sedang diproses". Isinya bebas, apa saja yang kamu butuhkan.</p>
    <table>
      ${baris('total = jumlah(daftar.*.nilai)', 'menjumlahkan nilai semua anggota (juga: rata, terbesar, terkecil, banyak)')}
      ${baris('nilai = jumlah(daftar.* : @.nilai * @.jumlah)', 'menghitung sesuatu untuk tiap anggota, lalu menjumlahkannya')}
      ${baris('juara = pilihTerbaik(daftar.* : @.jumlah)', 'nama anggota dengan skor tertinggi (pilihAcak = acak berbobot, skor tinggi lebih sering)')}
      ${baris('kalimat = rakit("#sapa#, #inti#.", kamus)', 'rakit teks dari kamus: tiap #slot# diisi satu anggota kamus.slot.* (isinya di bidang teks, boleh memuat #slot# lagi, maksimal 4 tingkat); #slot|kapital# mengubah huruf; rakitTerbaik memilih skor tertinggi, rakit memilih acak berbobot; tambahkan " : skor" setelah nama kamus untuk memberi skor (@ = anggota)')}
      ${baris('tawarkan daftar.* jika @.buka == 1 utamakan @.dekat maks 4 "Ke {@.nama}" { tujuan = @nama }', 'pilihan dibuat dari data: tiap anggota yang lolos jika jadi satu tombol; yang skor utamakan-nya tertinggi tampil dulu, setelah maks sisanya masuk Lainnya; di dalam { } @nama = anggota yang diklik; tambahkan lalu ke Judul Bagian untuk berpindah bagian. Tulis di kode bagian, di luar if')}
      ${baris('tawarkan daftar.* buka @.min <= nilaiKu "{@.nama}" terkunci "Butuh {@.min}"', 'aksi yang gagal buka tetap tampil abu-abu dengan alasan dan tidak bisa diklik; yang gagal jika disembunyikan')}
      ${baris('saat sinkron { energi + _lalu / 60 }', 'waktu nyata dari perangkat: _jam (0-23.99), _hari (0 = Minggu), _epoch (detik), _lalu (detik sejak terakhir main); peristiwa sinkron terjadi tiap aksi dan saat memuat simpanan')}
      ${baris('gap = selisihTeratas(daftar.* : @.jumlah)', 'jarak skor juara satu dan dua; kecil berarti hasilnya "ragu-ragu"')}
      ${baris('salin cetakan.a ke daftar[nama]', 'menyalin satu kelompok ke alamat baru; [nama] diambil dari nilai bernama "nama"')}
      ${baris('daftar[nama].nilai = 5', 'mengubah nilai di alamat yang dirakit seperti itu')}
    </table>
    <pre>untuk setiap daftar.* jika @.jumlah &lt; 3 {
  @.nilai * 1.1
}</pre>
    <p class="sub">Ingin tahu seberapa sering tiap hasil muncul? Buka panel kanan, tab <b>🎲 Simulasi</b>: isi peristiwa (nama setelah <code>saat</code>), berapa kali, dan nilai yang diamati, lalu Jalankan.</p>
    <p class="sub">Blok <code>untuk setiap</code> menjalankan isinya untuk tiap anggota yang lolos syarat. Tiap keputusan pilihan dicatat sebagai <b>jejak alasan</b> (kandidat, skor, siapa terpilih); di JavaScript bisa dibaca dengan <code>g.jejak()</code>, dan <code>g.cocok("daftar.*")</code> memberi daftar anggotanya.</p>
  </details>

  <details id="bt-tingkat"><summary>Tingkat kesulitan dan versi demo (opsional)</summary>
    <ol>
      <li>Buat Kumpulan baru dengan kerangka <b>Tingkat kesulitan</b>. Isinya angka per tingkat, mis. <code>tingkat.sulit.pengali</code>. Nilai <code>kesulitan</code> menyimpan tingkat yang dipakai.</li>
      <li>Di bagian awal, buka tab <b>Kode</b> lalu tulis satu baris di bawah ini (ganti <code>Judul</code> dengan bagian tujuan). Tombolnya dibuat dari daftar tingkat, jadi tingkat yang tidak ikut diekspor otomatis tidak tampil.</li>
      <li>Pakai angkanya di Syarat, Efek, atau kode lewat <code>tingkat[kesulitan].pengali</code>. Untuk menampilkannya di teks, salin dulu ke satu nilai, mis. <code>pengaliKini = tingkat[kesulitan].pengali</code> lalu tulis <code>{pengaliKini}</code>.</li>
      <li>Saat <b>Ekspor</b>, buka <b>Ekspor sebagian</b> lalu cabut bab atau tingkat yang tidak ikut. Isi cerita yang berbeda per versi ditulis di bab terpisah.</li>
    </ol>
    <pre>tawarkan tingkat.* "{@.label}" lalu ke Judul { kesulitan = @nama }</pre>
  </details>

  <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="pr" data-a="dx">Tutup</button></div>
  </div>`, null);
}
