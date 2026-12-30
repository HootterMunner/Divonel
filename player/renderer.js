/* ═══ player/renderer.js — KONTRAK RENDERER + tuan rumahnya ═══
   Renderer = plugin yang menggambar satu bagian. Didaftarkan dengan daftarRenderer(nama, r). Semua fungsinya MURNI:
     r.awal(keadaan, {keAkhir})          -> lokal            (keadaan tampilan milik renderer, mis. baris ke berapa; BUKAN state game)
     r.gambar(keadaan, lokal)            -> {html, permintaan:[...], tampil?:{nama,teks}}
     r.peristiwa(peristiwa, keadaan, lokal) -> {lokal, permintaan:[...]}
   MASUK: `keadaan` (salinan polos: bagian, elemen, pilihan, panggung, ...) dan `peristiwa` ({nama:'ketuk'|...}).
   KELUAR: tampilan (HTML) dan PERMINTAAN aksi. Renderer tidak pernah menulis state dan tidak membaca DOM.
   Klik: tombol memuat data-a="rd" data-id="<nomor di permintaan>". Tuan rumah (di bawah) yang menjalankan permintaan:
     {jenis:'pilih', id} | {jenis:'peristiwa', nama} | {jenis:'aksi', aksi:'bk'|'rs'|'sv'|'ld'|'ulang'} | {jenis:'layar', id}
     | {jenis:'simpanCepat'} | {jenis:'togel', nama:'otomatis'|'lewati'} | {jenis:'abaikanPutar'}
   Ikut ke HTML ekspor. Tidak boleh memakai editor/. */
const RENDERER={};
function daftarRenderer(nama,r){RENDERER[nama]=r}
const MODE_BAGIAN=['teks','vn','komik','rpg']; /* rpg belum punya renderer: jatuh ke teks */
const ORIENTASI_BAGIAN=['bebas','miring','tegak'];

/* Nilai bagian, kalau kosong diwarisi dari bab (lalu bab induknya). */
function warisanBab(s,p,kunci){
  if(!p)return undefined;if(p[kunci])return p[kunci];
  let c=p.chapter,g=0;while(c&&g++<30){const b=(s.chapters||[]).find(x=>x.id===c);if(!b)break;if(b[kunci])return b[kunci];c=b.parent}
  return undefined;
}
function modeBagian(s,p){let m=warisanBab(s,p,'mode');if(m==='novel')m='teks';return MODE_BAGIAN.includes(m)?m:'teks'}
function orientasiBagian(s,p){const o=warisanBab(s,p,'orientasi');return ORIENTASI_BAGIAN.includes(o)?o:'bebas'}
const rendererUntuk=m=>RENDERER[m]||RENDERER.teks;

/* ── Tuan rumah ── */
const KECEPATAN_TEKS={lambat:25,sedang:45,cepat:90,instan:0}; /* huruf per detik */
const JEDA_OTOMATIS={singkat:800,sedang:1600,lama:3000};
function aturBaca(nama,bawaan){try{const v=gudang.baca('divonel-atur-'+nama);return v||bawaan}catch(e){return (eng&&eng.atur&&eng.atur[nama])||bawaan}}
function aturTulis(nama,v){if(eng){eng.atur=eng.atur||{};eng.atur[nama]=String(v)}try{gudang.tulis('divonel-atur-'+nama,String(v))}catch(e){}}

function keadaanBagian(s,v){
  const p=P(s,v.scene)||{},baca=k=>{try{const x=eng.inti.status.baca(k);return typeof x==='string'?x:''}catch(e){return ''}};
  return{bagian:{id:v.scene,awal:!!p.start},nomor:eng.hist.length+1+(eng.base||0),bisaKembali:eng.hist.length>0,
    elemen:v.elemen.filter(e=>e.jenis!=='pilihan').map(e=>({jenis:e.jenis,isi:e.isi})),tambahan:(eng.extra||[]).slice(),
    pilihan:v.elemen.filter(e=>e.jenis==='pilihan').map(e=>({id:e.id,label:e.label,nonaktif:!!e.nonaktif,alasan:e.alasan||'',lapis:e.lapis||''})),
    mode:modeBagian(s,p),kelas:kelasLayar(),gim:diGim(),lebar:typeof innerWidth==='number'?innerWidth:0,latar:typeof p.gambar==='string'?p.gambar:'',
    panggung:{kiri:baca('panggung.kiri'),tengah:baca('panggung.tengah'),kanan:baca('panggung.kanan')},
    latarLama:eng.rdLatar||'',panggungLama:eng.rdPanggung||{},transisi:baca('panggung.transisi'),ui:{otomatis:!!(eng.ui&&eng.ui.otomatis),lewati:!!(eng.ui&&eng.ui.lewati)},
    gambarHTML:(id,kelas)=>gambarHTML(s,id,kelas)};
}
/* <img> untuk aset: di ekspor langsung data URI; di editor diisi aset-ui (pasangGambar). Placeholder hanya di editor/pratinjau. */
function gambarHTML(s,id,kelas){
  if(!id)return '';
  const gaya=/\bvn-latar\b/.test(kelas)?gayaLatar(s,id):'';
  const a=s.aset&&Object.prototype.hasOwnProperty.call(s.aset,id)?s.aset[id]:null;
  const editor=!!(typeof kaitScene!=='undefined'&&kaitScene);
  if(editor)return a?`<img class="${kelas}" alt="" data-gambar="${esc(id)}"${gaya}>`:`<span class="${kelas} rd-kosong">${esc(id)}</span>`;
  const d=a&&typeof a.data==='string'?a.data:'';
  return gambarSah(d)?`<img class="${kelas}" alt="" data-gambar="${esc(id)}"${gaya} src="${d}">`:(window.PRATINJAU?`<span class="${kelas} rd-kosong">${esc(id)}</span>`:'');
}

function rendererGambar(s,v){
  const k=keadaanBagian(s,v),r=rendererUntuk(k.mode),kunci=k.bagian.id+':'+k.nomor+':'+k.mode;
  if(eng.rdKunci!==kunci){eng.rdKunci=kunci;eng.rdLokal=r.awal(k,{keAkhir:!!eng.rdKeAkhir});eng.rdKeAkhir=false}
  const h=r.gambar(k,eng.rdLokal);
  eng.rdMeja=h.permintaan;eng.rdRen=r;eng.rdKeadaan=k;eng.rdLatar=k.latar;eng.rdPanggung=k.panggung;
  if(h.tampil&&h.tampil.teks){
    eng.rdRiwayat=eng.rdRiwayat||[];const tanda=kunci+':'+eng.rdLokal.baris,akhir=eng.rdRiwayat[eng.rdRiwayat.length-1];
    if(!akhir||akhir.tanda!==tanda){eng.rdRiwayat.push({tanda,nama:h.tampil.nama||'',teks:h.tampil.teks});if(eng.rdRiwayat.length>200)eng.rdRiwayat.shift()}
  }
  let putar='';const o=orientasiBagian(s,P(s,v.scene));
  if(o!=='bebas'&&!eng.putarAbaikan){
    const i=eng.rdMeja.push({jenis:'abaikanPutar'})-1;
    putar=`<div class="putar putar-${o}" role="dialog" aria-label="Putar perangkat"><p>🔄 Bagian ini lebih enak dibaca dengan HP ${o==='miring'?'dimiringkan':'ditegakkan'}.</p><button data-a="rd" data-id="${i}">Lanjut saja</button></div>`;
  }
  setTimeout(()=>rendererSesudah(s),0);
  return h.html+putar;
}

/* Setelah tampilan terpasang: efek ketik, otomatis, lewati. Semua pewaktu dibatalkan saat tampilan berikutnya. */
let rdWaktu={tok:0,ketik:null,lanjut:null};
function rdBersih(){rdWaktu.tok++;clearInterval(rdWaktu.ketik);clearTimeout(rdWaktu.lanjut);rdWaktu.ketik=rdWaktu.lanjut=null}
function rdJadwalLanjut(s){
  const k=eng&&eng.rdKeadaan,el=document.querySelector('#app .vn');if(!k||!el||el.dataset.akhir==='1')return;
  const lewati=!!(eng.ui&&eng.ui.lewati),oto=!!(eng.ui&&eng.ui.otomatis);if(!lewati&&!oto)return;
  const tok=rdWaktu.tok,jeda=lewati?60:(JEDA_OTOMATIS[aturBaca('jeda','sedang')]||1600);
  rdWaktu.lanjut=setTimeout(()=>{if(tok!==rdWaktu.tok||!document.querySelector('#app .vn'))return;
    if(document.querySelector('dialog[open]')||document.getElementById('ly-host')){rdJadwalLanjut(s);return} /* layar terbuka: tunggu */
    if(rendererJalankan(s,{jenis:'peristiwa',nama:'ketuk'}))render()},jeda);
}
function rdSelesaikanKetik(){
  const t=document.querySelector('#app .vn-teks[data-mengetik]');if(!t)return false;
  clearInterval(rdWaktu.ketik);rdWaktu.ketik=null;(t._simpul||[]).forEach(x=>x.n.nodeValue=x.asli);t.removeAttribute('data-mengetik');return true;
}
function rendererSesudah(s){
  rdBersih();
  halamanPasang(s);
  if(eng&&eng.ui&&eng.ui.lewati){const v=document.querySelector('#app .vn');if(v&&v.dataset.akhir==='1')eng.ui.lewati=false}
  const t=document.querySelector('#app .vn-teks');if(!t){return}
  const tanda=eng.rdKunci+':'+(eng.rdLokal&&eng.rdLokal.baris),sudah=eng.rdDiketik===tanda;eng.rdDiketik=tanda; /* baris yang sama digambar ulang (ganti ukuran, menu lipat): jangan diketik ulang */
  if(sudah){rdJadwalLanjut(s);return}
  const cps=eng&&eng.ui&&eng.ui.lewati?0:KECEPATAN_TEKS[aturBaca('kecepatan','sedang')];
  if(!cps){rdJadwalLanjut(s);return}
  const w=document.createTreeWalker(t,NodeFilter.SHOW_TEXT),simpul=[];let n;while((n=w.nextNode())){simpul.push({n,asli:n.nodeValue});n.nodeValue=''}
  t._simpul=simpul;t.setAttribute('data-mengetik','1');
  const mulai=Date.now(),total=simpul.reduce((a,x)=>a+x.asli.length,0);
  rdWaktu.ketik=setInterval(()=>{
    let sisa=Math.floor((Date.now()-mulai)/1000*cps);
    simpul.forEach(x=>{const ambil=Math.max(0,Math.min(x.asli.length,sisa));x.n.nodeValue=x.asli.slice(0,ambil);sisa-=x.asli.length});
    if((Date.now()-mulai)/1000*cps>=total){rdSelesaikanKetik();rdJadwalLanjut(s)}
  },30);
}

/* Menjalankan satu permintaan renderer. true = gambar ulang Play. */
function rendererJalankan(s,r,el){
  if(!eng||!r)return false;
  switch(r.jenis){
    case 'pilih':return aksiPlay('go',String(r.id),el);
    case 'aksi':if(r.aksi==='bk'){eng.rdKeAkhir=true}if(r.aksi==='rs'){eng.rdRiwayat=[];posisiLupa(s)}return aksiPlay(r.aksi,'',el);
    case 'layar':if(eng.inti){layarMulai(s,r.id)}return false;
    case 'simpanCepat':toast(saveGame(s,'cepat')?'Simpan cepat berhasil':'Gagal menyimpan. '+(eng.simpanGalat||''));return false;
    case 'togel':{eng.ui=eng.ui||{};const v=!eng.ui[r.nama];eng.ui.otomatis=false;eng.ui.lewati=false;eng.ui[r.nama]=v;return true}
    case 'abaikanPutar':eng.putarAbaikan=true;return true;
    case 'peristiwa':{
      if(r.nama==='ketuk'&&el&&rdSelesaikanKetik()){rdJadwalLanjut(s);return false} /* ketukan pertama: tampilkan utuh */
      if(el&&eng.ui){eng.ui.lewati=false} /* ketukan pemain menghentikan lewati */
      const h=eng.rdRen.peristiwa({nama:r.nama},eng.rdKeadaan,eng.rdLokal);eng.rdLokal=h.lokal;
      let ulang=true;(h.permintaan||[]).forEach(x=>{ulang=rendererJalankan(s,x,el)});
      return ulang;
    }
  }
  return false;
}
