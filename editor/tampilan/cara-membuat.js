/* ═══ editor/tampilan/cara-membuat.js — "Cara membuat game": panduan langkah demi langkah + cerita kecil untuk dicoba ═══
   Tugas: mulaiDlg (dialog panduan dalam bahasa sehari-hari), mulaiBuatCerita (membuat cerita kecil yang langsung bisa dimainkan).
   Larangan: tidak mengubah cerita yang sudah ada; cerita kecil selalu dibuat sebagai cerita BARU. Isi panduan netral (bukan jenis game tertentu).
   Dipanggil oleh: aksi-ide.js (ide-mulai, ide-mulai-buat), pustaka.js, menu.js, ide-editor.js (layar kosong). Memakai: dlg, db, uid, migrasi, ideBukaBerkas. */

function mulaiDlg(){
  const l=(t)=>`<details${t.buka?' open':''}><summary>${t.j}</summary>${t.h}</details>`;
  const langkah=[
    {buka:1,j:'1. Buat bagian',h:'<p>Satu <b>bagian</b> adalah satu layar game: ada judul, teks, dan pilihan untuk pemain. Buat lewat <b>File › Passage cerita</b> (atau tombol <b>+ Bagian</b> di Peta). Di tab <b>Properti</b>, centang <b>★ Bagian awal cerita</b> pada bagian yang pertama kali dilihat pemain.</p>'},
    {j:'2. Tambah pilihan',h:'<p>Di bawah teks bagian, tekan <b>+ Pilihan</b>. Tulis tulisan tombolnya, lalu pilih <b>bagian tujuan</b>. Pilihan tanpa tujuan tidak pindah layar: berguna untuk "ambil sesuatu" atau "istirahat".</p>'},
    {j:'3. Beri game ingatan (nilai)',h:'<p><b>Nilai</b> adalah angka atau tulisan yang diingat game, misalnya jumlah koin, nyawa, atau nama pemain. Buat lewat <b>Edit › Nilai awal cerita</b>, satu baris satu nilai: <code>koin = 0</code>. Tampilkan di teks dengan kurung kurawal: <code>Koinmu: {koin}</code>.</p>'},
    {j:'4. Pilihan mengubah nilai',h:'<p>Buka <b>Syarat dan efek</b> pada sebuah pilihan. <b>Efek</b> adalah yang terjadi saat dipilih, mis. <code>koin + 1</code>. <b>Syarat</b> membuat pilihan hanya muncul bila benar, mis. <code>koin &gt;= 3</code>. Dengan langkah 1 sampai 4 saja, kamu sudah punya game.</p>'},
    {j:'5. Banyak hal sejenis? Pakai Kumpulan',h:'<p>Kalau punya banyak hal yang bentuknya sama (barang, musuh, soal, kota), jangan buat satu per satu: pakai <b>Kumpulan</b>. Di pohon kiri pilih <b>Kumpulan</b>, lalu <b>+ Baru</b>. Hasilnya tabel: satu baris satu anggota, satu kolom satu isian. Satu aturan bisa berlaku untuk semuanya, mis. <code>untuk setiap daftar.* { @.nilai + 1 }</code>. Angka kecil di samping nama menunjukkan siapa saja yang memakai nilai itu; ketuk untuk melihat. Untuk katalog besar yang tidak berubah saat bermain, nyalakan <b>🔒 Data tetap</b>.</p>'},
    {j:'6. Hal yang terjadi sendiri (aturan)',h:'<p>Di tab <b>Kode</b>, <code>saat tick { ... }</code> berjalan tiap waktu bergerak (otomatis setelah tiap pilihan). <code>saat nama { ... }</code> berjalan ketika ada yang memicunya dengan <code>pancar nama</code>. Tombol <b>🗂 Pakai kumpulan</b> membantu menyisipkan alamat yang benar.</p>'},
    {j:'7. Coba dan periksa',h:'<p><b>▶ Play</b> (panel kanan) memainkan ceritamu langsung; buka <b>Perubahan terakhir</b> untuk melihat apa yang berubah setelah tiap pilihan. <b>🎲 Simulasi</b> menjalankan satu kejadian ratusan kali supaya kamu tahu peluang tiap hasil. <b>🔎 Periksa</b> mencari salah ketik, nilai yang tak terpakai, dan aturan yang tak pernah jalan.</p>'},
    {j:'8. Bagikan dan jaga pekerjaanmu',h:'<p><b>File › Ekspor</b> menjadikan ceritamu satu berkas yang bisa dimainkan siapa saja di browser, tanpa editor ini.</p>'+(desktop
      ?'<p>Buka <b>File › Proyek &amp; GitHub</b> lalu <b>Pilih folder</b>. Setelah itu setiap perubahan tersimpan otomatis ke folder itu, dengan cadangan di <code>.cadangan</code>. <b>Simpan ke GitHub</b> membuat salinan di internet (perlu akun GitHub dan token).</p>'
      :'<p>Di browser, cerita tersimpan di perangkat ini saja dan bisa hilang bila data browser dibersihkan. Sesekali pilih <b>Ekspor › Proyek lengkap (.zip)</b>: isinya cerita beserta gambar dan suaranya, bisa diimpor lagi di browser lain atau di aplikasi Windows.</p>')},
  ];
  dlg(`<h2>Cara membuat game</h2><div class="bantuan"><p>Game di sini adalah cerita bercabang: pemain membaca, memilih, dan pilihannya mengubah apa yang terjadi. Kamu tidak perlu menguasai semuanya; mulai dari langkah 1 sampai 4.</p>${langkah.map(l).join('')}<p class="sub" style="margin-top:10px">Ingin lihat bentuk jadinya? <b>Buat cerita kecil</b> di bawah langsung bisa dimainkan dan memakai langkah 1 sampai 4.</p></div><div class="row" style="justify-content:flex-end;margin-top:12px;flex-wrap:wrap"><button data-a="dx">Tutup</button><button class="pr" data-a="ide-mulai-buat">Buat cerita kecil untuk dicoba</button></div>`,null);
}

/* Cerita kecil: satu nilai (koin), satu efek, satu syarat, tampilan nilai di teks, dan cara mengulang. Netral, bukan contoh jenis game tertentu. */
function mulaiBuatCerita(){
  const aw=uid(),dl=uid(),n={id:uid(),title:'Game pertamaku',description:'Cerita kecil untuk belajar membuat game.',author:'',chapters:[],folders:[],files:[],awal:'koin = 0',passages:[
    {id:aw,title:'Awal',chapter:null,x:60,y:60,start:true,content:'Kamu berdiri di depan sebuah pintu tua. Koin di kantongmu: {koin}.\n\nTulisan di pintu: "Butuh 3 koin untuk masuk."',choices:[
      {id:uid(),text:'Cari koin di tanah',to:null,syarat:'',efek:'koin + 1'},
      {id:uid(),text:'Buka pintu',to:dl,syarat:'koin >= 3',efek:''}]},
    {id:dl,title:'Di dalam',chapter:null,x:340,y:60,start:false,content:'Pintu terbuka dan kamu masuk dengan {koin} koin. Tamat.',choices:[
      {id:uid(),text:'Main lagi',to:aw,syarat:'',efek:'koin = 0'}]}]};
  migrasi(n);db.stories.push(n);db.active=n.id;
  diPustaka=false;docView='main';ideAktif=null;
  ideBukaBerkas('p',aw,'teks');idePanel=true;idePanelTab='play';
  setTimeout(()=>toast('Cerita kecil dibuat. Coba tekan "Cari koin di tanah" di Play, lalu ubah teks atau pilihannya.'),80);
  render();
}
