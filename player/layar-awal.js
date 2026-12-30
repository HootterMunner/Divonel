/* ═══ player/layar-awal.js — templat layar awal (data murni) ═══
   Satu templat yang bisa dirombak total: cerita menimpa per id lewat cerita.layar, atau menambah layar baru. Tidak ada tampilan terkunci.
   Layar yang dipakai pemain: "utama" (penuh), "menu", "simpan", "muat", "pengaturan". Nilai bawaan antarmuka yang bisa diikat: {cerita.judul}, {simpanan.auto}, {simpanan.cepat}. Properti `tata`: dialog | penuh | terbagi | berlapis. "slot" adalah layar berparameter yang dipakai ulang oleh simpan dan muat. */
const LAYAR_AWAL={
  /* Menu utama: tata penuh. Bawaan aktif di game hasil ekspor; dimatikan dengan `menuUtama:false` (lihat vPlay). "Mulai" = menutup layar. */
  utama:{tata:'penuh',akar:{tipe:'jendela',isi:[{tipe:'kolom',isi:[
    {tipe:'teks',gaya:'judul',teks:'{cerita.judul}'},
    {tipe:'tombol',label:'Mulai',aksi:{aksi:'tutupLayar'}},
    {tipe:'tombol',label:'Lanjutkan',aktif:'{simpanan.auto}',aksi:{aksi:'muat',slot:'auto'}},
    {tipe:'tombol',label:'Muat',aksi:{aksi:'bukaLayar',id:'muat'}},
    {tipe:'tombol',label:'Pengaturan',aksi:{aksi:'bukaLayar',id:'pengaturan'}}]}]}},
  menu:{akar:{tipe:'jendela',judul:'Menu',isi:[{tipe:'kolom',isi:[
    {tipe:'tombol',label:'Simpan',aksi:{aksi:'bukaLayar',id:'simpan'}},
    {tipe:'tombol',label:'Muat',aksi:{aksi:'bukaLayar',id:'muat'}},
    {tipe:'tombol',label:'Simpan cepat',aksi:{aksi:'simpanCepat'}},
    {tipe:'tombol',label:'Pengaturan',aksi:{aksi:'bukaLayar',id:'pengaturan'}},
    {tipe:'tombol',label:'Kembali satu langkah',aksi:{aksi:'mundur'}},
    {tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}]}},
  /* Pemberitahuan (efek `kabari`): kotak kecil di atas layar, tidak menghalangi permainan. {param.judul} dan {param.teks} diisi saat muncul. */
  kabar:{tata:'berlapis',param:{judul:'Pemberitahuan',teks:'Isi pesan untuk pemain'},akar:{tipe:'kartu',isi:[
    {tipe:'teks',gaya:'mt',teks:'{param.judul}'},
    {tipe:'teks',teks:'{param.teks}'}]}},
  slot:{param:{judul:'Slot',aksi:'simpan',auto:false,petunjuk:''},akar:{tipe:'jendela',judul:'{param.judul}',isi:[
    {tipe:'teks',gaya:'sub',teks:'{param.petunjuk}'},
    {tipe:'daftar',dari:'slot',perHalaman:6,isi:[
      {tipe:'kartu',tanda:'{@.nomor}',aktif:'{@.bisa}',aksi:{aksi:'{param.aksi}',slot:'{@.nomor}'},isi:[
        {tipe:'baris',isi:[{tipe:'teks',teks:'{@.nama}'},{tipe:'teks',gaya:'mt',teks:'{@.status}'}]},
        {tipe:'teks',teks:'{@.keterangan}'}]}]},
    {tipe:'baris',isi:[
      {tipe:'tombol',label:'‹',aksi:{aksi:'halamanSlot',arah:-1}},
      {tipe:'teks',gaya:'sub',teks:'Halaman {halaman} dari {jumlahHalaman}'},
      {tipe:'tombol',label:'›',aksi:{aksi:'halamanSlot',arah:1}}]},
    {tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}},
  simpan:{pakai:'slot',param:{judul:'Simpan permainan',aksi:'simpan',petunjuk:'Pilih slot. Slot yang sudah terisi akan menanyakan konfirmasi sebelum ditimpa.'}},
  muat:{pakai:'slot',param:{judul:'Muat permainan',aksi:'muat',auto:true,petunjuk:'Pilih simpanan yang ingin dimuat. Riwayat tombol Kembali dikosongkan.'}},
  riwayat:{akar:{tipe:'jendela',judul:'Riwayat (terbaru di atas)',isi:[
    {tipe:'daftar',dari:'riwayat',perHalaman:8,kosong:'Belum ada riwayat.',isi:[{tipe:'teks',teks:'{@.nama}'},{tipe:'teks',gaya:'sub',teks:'{@.teks}'}]},
    {tipe:'baris',isi:[{tipe:'tombol',label:'‹ Lebih baru',aksi:{aksi:'halamanSlot',arah:-1}},{tipe:'teks',gaya:'sub',teks:'{halaman}/{jumlahHalaman}'},{tipe:'tombol',label:'Lebih lama ›',aksi:{aksi:'halamanSlot',arah:1}}]},
    {tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}},
  pengaturan:{akar:{tipe:'jendela',judul:'Pengaturan',isi:[
    {tipe:'teks',gaya:'sub',teks:'Ukuran huruf'},
    {tipe:'baris',isi:['16','18','20','22'].map(v=>({tipe:'tombol',label:v,aksi:{aksi:'atur',kunci:'huruf',nilai:v}}))},
    {tipe:'teks',gaya:'sub',teks:'Cara baca saat HP miring'},
    {tipe:'baris',isi:['halaman','gulir'].map(v=>({tipe:'tombol',label:v,aksi:{aksi:'atur',kunci:'baca',nilai:v}}))},
    {tipe:'teks',gaya:'sub',teks:'Kecepatan teks'},
    {tipe:'baris',isi:['lambat','sedang','cepat','instan'].map(v=>({tipe:'tombol',label:v,aksi:{aksi:'atur',kunci:'kecepatan',nilai:v}}))},
    {tipe:'teks',gaya:'sub',teks:'Jeda lanjut otomatis'},
    {tipe:'baris',isi:['singkat','sedang','lama'].map(v=>({tipe:'tombol',label:v,aksi:{aksi:'atur',kunci:'jeda',nilai:v}}))},
    ...[['Volume musik','volume'],['Volume efek','volume-efek'],['Volume suara','volume-suara']].flatMap(([judul,kunci])=>[
      {tipe:'teks',gaya:'sub',teks:judul},
      {tipe:'baris',isi:['0','20','40','60','80','100'].map(v=>({tipe:'tombol',label:v,aksi:{aksi:'atur',kunci,nilai:v}}))}]),
    {tipe:'tombol',label:'Semua suara nyala/mati',aksi:{aksi:'bisu'}},
    {tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}}
};
/** Layar yang berlaku untuk cerita: templat awal, ditimpa per id oleh cerita.layar. */
const layarSemua=s=>({...LAYAR_AWAL,...((s&&s.layar&&typeof s.layar==='object'&&!Array.isArray(s.layar))?s.layar:{})});
