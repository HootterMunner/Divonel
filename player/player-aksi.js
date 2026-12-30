/* ═══ player/player-aksi.js — logika aksi pemain ═══
   Menerjemahkan klik pemain menjadi perubahan state: jalankanJs, aksiPlay, serta kait "Coba ubah" dari editor.
   Bagian dari pecahan player.js (Tahap 2). Urutan muat: player-data, player-ui, player-tampilan, player-aksi. Ikut ke HTML ekspor. */
function jalankanJs(s){
  if(!eng||!eng.inti||eng.err.length)return;
  const st=eng.inti.status,N=k=>pre(String(k));
  for(let n=0;n<20;n++){
    const sc=eng.inti.tampilan().scene;
    if(eng.lastScene===sc)return;
    eng.lastScene=sc;eng.extra=[];eng.tema=null;eng.fx=null;
const p=P(s,sc);if(!p)return;const kp=komposisi(s,p);if(!kp.js.trim())return;const jsKode=pustaka(s).js+'\n'+kp.js;
    let ke=null;
    const g={baca:k=>st.baca(N(k)),tulis:(k,v)=>st.tulis(N(k),v),tambah:(k,a)=>st.tulis(N(k),(Number(st.baca(N(k)))||0)+Number(a)),punya:i=>st.punya(i),ambil:i=>st.tambahItem(i),buang:i=>st.hapusItem(i),acak:(a,b)=>a+Math.floor(eng.inti.acak()*(b-a+1)),acakBerbobot:d=>Mesin.hitung({acakBerbobot:d},st,eng.inti.acak),ada:k=>st.ada(N(k)),hapus:k=>st.hapus(N(k)),anak:k=>st.anak(k===undefined?'':N(k)),cocok:pola=>st.cocok(N(pola)).map(m=>({kunci:m.kunci,nama:m.nama,nilai:m.nilai})),jejak:()=>eng.inti.jejak.daftar(),pancar:n=>eng.inti.pancar(String(n)),tunggu:(n=1)=>eng.inti.tick(Math.floor(+n||0)),teks:t=>eng.extra.push(String(t)),pergi:t=>{ke=t},tema:o=>{eng.tema=o?Object.assign({},eng.tema,o):null},fade:(a,b)=>{eng.fx={masuk:Math.max(0,Math.min(3000,+a||0)),keluar:Math.max(0,Math.min(3000,+b||0))}}};
    try{new Function('g',jsKode)(g)}catch(e){eng.err=[e instanceof EvalError?`Bagian "${p.title}": blok JavaScript tidak dijalankan di aplikasi desktop (demi keamanan komputer). Di game hasil ekspor tetap jalan.`:`Bagian "${p.title}" (JavaScript): ${e.message}`];return}
    if(ke===null)return;
    const id=titleIds(s).get(String(ke).trim().toLowerCase());
    if(!id){eng.err=[`g.pergi: bagian "${ke}" tidak ditemukan`];return}
    try{eng.inti.pindahKe(id)}catch(e){eng.err=[e.message];return}
  }
}
/* ── Aksi klik pemain (dipakai editor di tab Main dan oleh ekspor).
   Hasil: undefined = bukan aksi pemain; true = gambar ulang; false = sudah ditangani. ── */
function aksiPlay(a,id,el){
  const s=S();
  if(a==='go'&&eng&&eng.fx&&eng.fx.keluar&&window.__fo!==2){if(window.__fo!==1){window.__fo=1;const sg=$('app').querySelector('.stage');if(sg)sg.style.cssText+=`;transition:opacity ${eng.fx.keluar}ms;opacity:0`;setTimeout(()=>{window.__fo=2;el.click()},eng.fx.keluar)}return false}
  if(window.__fo===2)window.__fo=0;
  switch(a){
    case 'go':if(eng&&eng.inti){let lb='Pilihan';try{const el=eng.inti.tampilan().elemen.find(x=>x.jenis==='pilihan'&&x.id===(/^\d+$/.test(id)?+id:id));if(el)lb='Setelah “'+el.label+'”'}catch(e){}riwayatMulai(lb);sinkronNyata();try{eng.inti.mulaiCatat();let oke=false;try{oke=eng.inti.kirim({aksi:'pilih',id:/^\d+$/.test(id)?+id:id})}finally{var u=eng.inti.selesaiCatat()}if(oke){if(u){eng.hist.push(u);if(eng.hist.length>BATAS_RIWAYAT){eng.hist.shift();eng.base=(eng.base||0)+1}}else{eng.base=(eng.base||0)+eng.hist.length;eng.hist=[]}eng.dirty=true}}catch(e){eng.galatAksi={pesan:e.message,sebelum:lb};warn('Tidak bisa dilanjutkan: '+e.message)}riwayatSelesai()}return true;
    case 'bk':if(eng&&eng.hist.length){kabarBersih();eng.inti.urungkan(eng.hist.pop());eng.extra=[];eng.lastScene=eng.inti.tampilan().scene;eng.dirty=true}return true;
    case 'bisu':suaraAtur(!suaraBisu());return true;
    case 'bilah':bilahTogel();return false;
    case 'layar-penuh':layarPenuhTogel();return false;
    case 'rs':kabarBersih();if(s){hapusAuto(s.id);posisiLupa(s)}eng=null;return true;
    case 'jejak':if(eng)eng.jejakBuka=!eng.jejakBuka;return true;
    case 'riwayat':if(eng)eng.riwayatBuka=!eng.riwayatBuka;return true;
    case 'jejak-hapus':if(eng&&eng.inti&&eng.inti.jejak)eng.inti.jejak.bersihkan();return true;
    case 'sv':case 'ld':if(s&&eng&&eng.inti&&!eng.err.length){layarMulai(s,a==='sv'?'simpan':'muat')}return false;
    case 'ly-buka':if(s&&eng&&eng.inti&&!eng.err.length)layarMulai(s,id);return false;
    case 'ly-tutup':if(eng&&eng.layar)layarTutup(eng.layar);layarTampil(s);return false;
    case 'rd':{const r=eng&&eng.rdMeja&&eng.rdMeja[+id];return r?rendererJalankan(s,r,el):false}
    case 'ly':{const r=(eng&&eng.layarMeja||[])[+id];return r?layarJalankan(s,r):false}
    case 'sv-go':{const n=+id;if(!(n>=1&&n<=jumlahSlot(s)))return false;const tulis=()=>{toast(saveGame(s,n)?`Tersimpan di slot ${n}`:'Gagal menyimpan. '+(eng.simpanGalat||''));render()};if(bacaRec(s.id,n))ask(`Timpa simpanan slot ${n}?`,tulis);else{D.close();tulis()}return false}
    case 'ld-go':{kabarBersih();try{loadGame(s,id==='auto'||id==='cepat'?id:+id)}catch(e){warn('Tidak bisa memuat: '+e.message);return false}D.close();toast('Permainan dimuat');render();return false}
    case 'lanjut':if(eng){try{loadGame(s,'auto')}catch(e){hapusAuto(s.id);eng.banner=null;toast('Simpanan otomatis tidak cocok lagi dengan cerita ini. Dimulai dari awal.')}}return true;
    case 'baru':if(eng){hapusAuto(s.id);eng.banner=null}return true;
    case 'askyes':{D.close();const f=askFn;askFn=null;if(f)f();save();return true}
    case 'dx':D.close();return false;
  }
}

// Jembatan untuk Editor
// Jembatan untuk Editor (VERSI FINAL)
window.putarCeritaDariEditor = function(dataCerita) {
  console.log("Menerima perintah putar:", dataCerita.title);
  
  // 1. Masukkan ke DB
  db.stories = db.stories.filter(s => s.id !== dataCerita.id);
  db.stories.push(dataCerita);
  db.active = dataCerita.id;

  // 2. Panggil mulaiMain DENGAN PARAMETER dataCerita!
  if (typeof mulaiMain === 'function') {
    mulaiMain(dataCerita); 
  }

  // 3. Gambar layarnya! (Ini fungsi asli dari player.js Anda)
  if (typeof vPlay === 'function') {
    const app = document.getElementById('app');
    if (app) app.innerHTML = vPlay(dataCerita);
  }
};
/* "Coba ubah": editor meminta satu nilai di game yang sedang jalan diubah (tanpa mengubah cerita). */
window.cobaUbahDariEditor=function(k,raw){
  const balas=(ok,pesan)=>{try{window.parent.postMessage({tipe:'divonel-coba',ok,pesan},'*')}catch(e){}};
  if(!eng||!eng.inti)return balas(false,'Play belum berjalan. Perbaiki dulu masalah di cerita.');
  let v;try{const o=parseAwal(k+' = '+raw);v=o[k];if(v===undefined)throw new Error('Nilai tidak dimengerti')}catch(e){return balas(false,'Nilai tidak sah: '+e.message)}
  try{
    riwayatMulai('Kamu mengubah '+k);
    eng.inti.status.tulis(k,v);
    riwayatSelesai();eng.dirty=true;
    const s=S();if(s&&typeof vPlay==='function')document.getElementById('app').innerHTML=vPlay(s);
    balas(true,'Nilai diubah di Play');
  }catch(e){eng.sedang=null;balas(false,e.message)}
};


/* ── Layar sebagai data: membuka, menggambar, dan menjalankan permintaan aksi dari layar ── */
function asetSrc(s,id){const a=s&&s.aset&&Object.prototype.hasOwnProperty.call(s.aset,id)?s.aset[id]:null,d=a&&typeof a.data==='string'?a.data:'';return gambarSah(d)?d:''}
function layarKonteks(s){return{
  baca:p=>{if(p==='cerita.judul')return s.title;if(p==='simpanan.auto')return !!bacaRec(s.id,'auto');if(p==='simpanan.cepat')return !!bacaRec(s.id,'cepat');try{return eng.inti.status.baca(p)}catch(e){return undefined}},
  anggota:pola=>{try{const st=eng.inti.status;return st.cocok(pola).map(m=>{const v=st.baca(m.kunci),o=v&&typeof v==='object'&&!Array.isArray(v)?v:{nilai:v};return{...o,nama:o.nama!==undefined?o.nama:m.nama,id:m.nama,kunci:m.kunci}})}catch(e){return[]}},
  slot:param=>layarSlot(s,param),
  riwayat:()=>(eng.rdRiwayat||[]).slice().reverse().map((x,i)=>({nomor:i+1,nama:x.nama,teks:x.teks.replace(/<[^>]*>/g,'')})),
  aset:id=>asetSrc(s,id),tema:s.tema}}
function layarMulai(s,id,param){if(!eng)return;if(!eng.layar)eng.layar=layarBaru();layarBuka(eng.layar,id,param);layarTampil(s)}
/* Menampilkan pemberitahuan yang menunggu, memakai layar "kabar". Ditunda selama ada dialog atau layar penuh (mis. menu utama). */
function kabarTampil(s){
  if(!eng||!eng.inti||D.open||!document.querySelector('#app .stage'))return;
  const atas=eng.layar&&layarAtas(eng.layar);let semua=layarSemua(s);
  if(atas){const u=layarUraikan(semua,atas.id,atas.param);if(u&&u.tata==='penuh')return}
  const baru=eng.inti.ambilKabar();if(!baru.length)return;
  if(layarPeriksa(semua).length)semua=LAYAR_AWAL; /* layar buatan sendiri rusak: pesan tetap sampai lewat templat */
  const kon={...layarKonteks(s),diam:true};
  for(const x of baru){const r=layarHTML(semua,{id:'kabar',param:{judul:x.judul,teks:x.teks},halaman:1},kon,[]);kabarTaruh(r.html,r.gaya,r.kelas)}
}
/* Menggambar tumpukan layar. Lapisan non-dialog teratas masuk ke #ly-host; bila lapisan paling atas berupa dialog, ia dibuka di #dlg di atasnya. */
function layarTampil(s){
  if(!eng||!eng.layar)return;
  const tum=eng.layar.tumpukan,semua=layarSemua(s),g=layarPeriksa(semua);
  if(g.length)toast('Layar bermasalah: '+g[0]);
  const tataDari=e=>{const u=layarUraikan(semua,e.id,e.param);return u?u.tata:'dialog'};
  let hi=-1;for(let i=tum.length-1;i>=0;i--){if(tataDari(tum[i])!=='dialog'){hi=i;break}}
  const meja=[],kon=layarKonteks(s);eng.layarHal=null;
  if(hi>=0){const r=layarHTML(semua,tum[hi],kon,meja);layarPasang(r.tata,r.html,r.gaya,r.kelas);if(hi===tum.length-1)eng.layarHal=r.halaman}else layarLepas();
  const atas=tum.length?tum[tum.length-1]:null;
  if(atas&&tum.length-1>hi){const r=layarHTML(semua,atas,kon,meja);eng.layarHal=r.halaman;eng.layarDialog=true;dlg(r.html,null);D.className=r.kelas;D.style.cssText=r.gaya}
  else{eng.layarDialog=false;if(D.open)D.close()}
  eng.layarMeja=meja;
  setTimeout(()=>kabarTampil(s),0);
}
const layarBersih=()=>{if(eng&&eng.layar)eng.layar.tumpukan.length=0;eng&&(eng.layarDialog=false);layarLepas()};
/* Satu langkah yang dicatat di riwayat (bisa dimundurkan), seperti pilihan pemain. */
function layarLangkah(label,fn){
  if(!eng||!eng.inti)return;
  riwayatMulai(label);sinkronNyata();
  try{eng.inti.mulaiCatat();let oke=false;try{fn();oke=true}finally{var u=eng.inti.selesaiCatat()}
    if(oke){if(u){eng.hist.push(u);if(eng.hist.length>BATAS_RIWAYAT){eng.hist.shift();eng.base=(eng.base||0)+1}}else{eng.base=(eng.base||0)+eng.hist.length;eng.hist=[]}eng.dirty=true}
  }catch(e){warn('Tidak bisa dijalankan: '+e.message)}
  riwayatSelesai();
}
const layarUbahNilai=v=>typeof v!=='string'?v:/^-?\d+(\.\d+)?$/.test(v)?+v:v==='true'?true:v==='false'?false:v;
/* Menjalankan SATU permintaan aksi dari layar. Mengembalikan seperti aksiPlay: true = gambar ulang Play, false = sudah ditangani. */
function layarJalankan(s,r){
  const st=eng.layar||(eng.layar=layarBaru());
  switch(r.jenis){
    case 'bukaLayar':layarBuka(st,r.id,r.param&&typeof r.param==='object'?r.param:{});layarTampil(s);return false;
    case 'tutupLayar':layarTutup(st);layarTampil(s);return false;
    case 'pengaturan':layarBuka(st,'pengaturan',{});layarTampil(s);return false;
    case 'halamanSlot':layarGeser(st,r.arah,(eng.layarHal&&eng.layarHal.jumlah)||1);layarTampil(s);return false;
    case 'simpan':return aksiPlay('sv-go',String(r.slot),null);
    case 'muat':{const h=aksiPlay('ld-go',String(r.slot),null);if(!D.open)layarBersih(); /* berhasil dimuat: semua lapisan (termasuk menu utama) ditutup */return h}
    case 'simpanCepat':if(D.open)D.close();toast(saveGame(s,'cepat')?'Simpan cepat berhasil':'Gagal menyimpan. '+(eng.simpanGalat||''));return true;
    case 'mundur':if(D.open)D.close();return aksiPlay('bk','',null);
    case 'riwayat':layarBuka(st,'riwayat',{});layarTampil(s);return false;
    case 'atur':aturTulis(r.kunci,r.nilai);if(String(r.kunci).startsWith('volume'))suaraVolume();toast('Pengaturan disimpan');return r.kunci==='huruf'||r.kunci==='baca';
    case 'bisu':aksiPlay('bisu','',null);return true;
    case 'lewati':case 'otomatis':{if(D.open)D.close();return rendererJalankan(s,{jenis:'togel',nama:r.jenis})}
    case 'pindahKe':if(D.open)D.close();layarLangkah('Pindah ke '+r.id,()=>eng.inti.pindahKe(String(r.id)));return true;
    case 'ubahNilai':if(D.open)D.close();layarLangkah('Mengubah '+r.kunci,()=>eng.inti.status.tulis(String(r.kunci),layarUbahNilai(r.nilai)));return true;
  }
  return false;
}
/* Dialog ditutup oleh hal lain (Esc, aksi yang menutupnya): buang lapisan dialog dari tumpukan. Lapisan non-dialog (menu utama) tetap. */
try{D.addEventListener('close',()=>{if(!eng||!eng.layar||!eng.layarDialog)return;eng.layarDialog=false;const tum=eng.layar.tumpukan,semua=layarSemua(S());
  while(tum.length){const u=layarUraikan(semua,tum[tum.length-1].id,{});if(u&&u.tata!=='dialog')break;tum.pop()}})}catch(e){}
/* Esc menutup lapisan non-dialog teratas yang bukan menu utama penuh. */
try{document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!eng||!eng.layar||!eng.layar.tumpukan.length||eng.layarDialog)return;
  const tum=eng.layar.tumpukan,u=layarUraikan(layarSemua(S()),tum[tum.length-1].id,{});if(u&&u.tata!=='penuh'){e.preventDefault(); /* tanpa ini Esc yang sama langsung menutup dialog yang dibuka kembali */layarTutup(eng.layar);layarTampil(S())}})}catch(e){}
