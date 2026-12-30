/* ═══ editor/ide/ide-data.js — state IDE + logika data (tanpa DOM) ═══
   Tugas: state tampilan IDE (berkas aktif, sub-tab, panel, pohon), pembantu data: tag, warna, status sambungan (⚠),
          buat/hapus bagian & skrip, kode milik-bagian (Dual-Layer), sambung/lepas skrip.
   Larangan: tidak boleh menyentuh DOM; tidak mengubah skema inti (field baru semuanya opsional: p.tags, p.warna,
             f.tags, f.warna, f.fav, f.milik).
   Dipakai oleh: semua berkas editor/ide/*, peta/*, aksi/aksi-ide.js. Memakai: S, P, uid, nm, mode, terhubung (player.js). */

let ideAktif=null;            /* {t:'p'|'f'|'a'|'g'|'k', id}  p=bagian cerita, f=skrip, a=aset (id null = tambah aset), g=panduan, k=kumpulan (id = alamat, mis. 'daftar' atau 'daftar.a') */
let ideTab='teks';            /* 'teks' | 'kode' | 'prop' | 'aset' */
let idePanel=false;           /* panel kanan tampil? */
let idePanelTab='info';       /* 'info' | 'play' | 'sim' | 'periksa' */
let ideFokus=null;            /* id folder (bab / folder kode) yang terakhir diklik: tujuan "+ Baru" */
let ideBuka=new Set();        /* id folder yang terbuka di pohon */
let ideSid=null;              /* id cerita yang state IDE-nya sedang dipegang */
const IDE_ROOT_KODE='__kode', IDE_ROOT_ASET='__aset';
const IDE_WARNA=['#ef4444','#f97316','#eab308','#22c55e','#14b8a6','#3b82f6','#8b5cf6','#ec4899'];
const IDE_TAB_LABEL={teks:'📝 Teks/Cerita',kode:'</> Kode',prop:'⚙️ Properti',aset:'🖼 Aset',isi:'🗂 Isi'};

function ideTabsUntuk(t){return t==='p'?['teks','kode','prop']:t==='f'?['kode','prop']:t==='a'?['aset']:t==='k'?['isi']:[]}

/* ── Daftar tampil (skrip milik-bagian disembunyikan dari pohon/daftar; hanya hidup di tab Kode bagiannya) ── */
const ideSkripUmum=s=>(s.files||[]).filter(f=>!f.milik);
const ideAdaSkrip=(s,id)=>(s.files||[]).find(f=>f.id===id)||null;

/* ── Persistensi kecil (pohon terbuka) ── */
function ideBukaMuat(s){
  ideBuka=new Set();
  let ada=false;
  try{const r=localStorage.getItem('ide.buka.'+s.id);if(r){ada=true;JSON.parse(r).forEach(x=>ideBuka.add(x))}}catch(_){}
  if(!ada){s.chapters.forEach(c=>ideBuka.add(c.id));(s.folders||[]).forEach(f=>ideBuka.add(f.id));ideBuka.add(IDE_ROOT_KODE);ideBuka.add(IDE_ROOT_ASET)}
  if(!ideBuka.has('__km_v')){ideBuka.add(IDE_ROOT_KM);ideBuka.add('__km_v')} /* bagian Kumpulan terbuka bawaan (sekali saja) */
}
function ideBukaSimpan(){try{if(ideSid)localStorage.setItem('ide.buka.'+ideSid,JSON.stringify([...ideBuka]))}catch(_){}}

/* Dipanggil render(): bila cerita aktif berganti, state IDE dimuat ulang. */
function ideSinkron(s){
  if(ideSid===s.id)return;
  ideSid=s.id;
  ideAktif=null;ideFokus=null;
  ideBukaMuat(s);
  const u=(typeof bacaUI==='function'?bacaUI():{})||{};
  if(u.aktif&&u.aktif.id!==undefined&&u.aktif.t){ideAktif={t:u.aktif.t,id:u.aktif.id}}
  if(u.tab)ideTab=u.tab;
  if(typeof u.panel==='boolean')idePanel=u.panel;
  idePanelTab=(u.panelTab==='play'||u.panelTab==='sim'||u.panelTab==='periksa')?u.panelTab:'info';
}
function ideValidasi(s){
  const a=ideAktif;
  if(a){
    const ok=a.t==='p'?!!P(s,a.id):a.t==='f'?!!ideAdaSkrip(s,a.id):a.t==='a'?(a.id===null||!!entriCerita(s,a.id)):a.t==='k'?kmAda(kmRows(s),a.id):a.t==='g';
    if(!ok)ideAktif=null;
  }
  if(!ideAktif){ideTab='teks';return null}
  const ts=ideTabsUntuk(ideAktif.t);
  if(ts.length&&!ts.includes(ideTab))ideTab=ts[0];
  return ideAktif;
}

/* Bab induk dari berkas aktif (untuk membuka cabang pohon & tujuan "+ Baru"). */
function ideInduk(s,t,id){
  if(t==='p'){const p=P(s,id);return p?(p.chapter||null):null}
  if(t==='f'){const f=ideAdaSkrip(s,id);return f?(f.folder||null):null}
  return null;
}
function ideBukaLeluhur(s,t,id){
  let c=ideInduk(s,t,id),g=0;
  if(t==='p')while(c&&g++<30){ideBuka.add(c);const x=s.chapters.find(k=>k.id===c);c=x?(x.parent||null):null}
  else if(t==='f'){ideBuka.add(IDE_ROOT_KODE);while(c&&g++<30){ideBuka.add(c);const x=(s.folders||[]).find(k=>k.id===c);c=x?(x.parent||null):null}}
  else if(t==='a')ideBuka.add(IDE_ROOT_ASET);
  ideBukaSimpan();
}

/* Buka berkas di Main Editor. */
function ideBukaBerkas(t,id,tab){
  const s=S();if(!s)return;
  diPustaka=false;docView='main';laci=false;
  ideAktif={t,id:id===undefined?null:id};
  const ts=ideTabsUntuk(t);
  ideTab=(tab&&ts.includes(tab))?tab:ts[0]||'teks';
  if(t==='p'){recentPush('i',s.id,id);sel=id;const p=P(s,id);ideFokus=p&&p.chapter||null}
  else if(t==='f'){sel=id;const f=ideAdaSkrip(s,id);ideFokus=f&&f.folder||null}
  ideBukaLeluhur(s,t,id);
  if(typeof simpanUI==='function')simpanUI();
}

/* ── Tag & warna (opsional di bagian maupun skrip) ── */
const ideTagDari=o=>Array.isArray(o&&o.tags)?o.tags:[];
function ideTagNorm(t){return String(t||'').replace(/^#+/,'').trim().replace(/\s+/g,'-').slice(0,32)}
function ideSemuaTag(s){
  const m=new Map();
  [...s.passages,...ideSkripUmum(s)].forEach(o=>ideTagDari(o).forEach(t=>{const k=t.toLowerCase();if(!m.has(k))m.set(k,t)}));
  return [...m.values()].sort((a,b)=>a.localeCompare(b));
}
function ideTagTambah(o,t){
  t=ideTagNorm(t);if(!t)return false;
  const a=ideTagDari(o);
  if(a.some(x=>x.toLowerCase()===t.toLowerCase()))return false;
  o.tags=[...a,t];return true;
}
function ideTagHapus(o,t){o.tags=ideTagDari(o).filter(x=>x!==t);if(!o.tags.length)delete o.tags}
const ideWarnaOk=c=>typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c);
const ideWarna=o=>ideWarnaOk(o&&o.warna)?o.warna:null;

/* ── Status sambungan (dasar ikon ⚠) ── */
const ideBagianMasuk=(s,id)=>s.passages.filter(p=>p.id!==id&&(p.choices||[]).some(c=>c.to===id));
const ideTersambungP=(s,p)=>!!p.start||s.passages.length<2||ideBagianMasuk(s,p.id).length>0;
function ideTersambungF(s,f){const m=mode(f);if(m!=='biasa')return true;return s.passages.some(p=>terhubung(f,p))}
/* Bagian yang memakai aset: dari rujukanAset (latar, suara, panel komik, figur di skrip bagian) ditambah efek bagian/pilihan. */
const ideAsetDipakai=(s,id)=>{
  const r=rujukanAset(s).filter(x=>x.id===id&&x.tujuan).map(x=>x.tujuan),sebut=t=>String(t||'').includes('"'+id+'"');
  return s.passages.filter(p=>r.some(t=>t.jenis==='p'?t.id===p.id:(s.files||[]).some(f=>f.id===t.id&&terhubung(f,p)))||[p.masuk,...(p.choices||[]).map(c=>c.efek)].some(sebut));
};
/* Juga terhitung dipakai bila dirujuk di Nilai awal, skrip, atau layar (tidak menunjuk satu bagian). */
const ideTersambungA=(s,id)=>ideAsetDipakai(s,id).length>0||rujukanAset(s).some(x=>x.id===id);
function ideTersambung(s,t,id){
  if(t==='p'){const p=P(s,id);return !p||ideTersambungP(s,p)}
  if(t==='f'){const f=ideAdaSkrip(s,id);return !f||ideTersambungF(s,f)}
  if(t==='a')return ideTersambungA(s,id);
  return true;
}
/* Skrip yang berlaku di bagian p: [{f, cara:'manual'|'nama'|'tiap'}] (tanpa skrip milik-bagian). */
function ideSkripDipanggil(s,p){
  const r=[];
  ideSkripUmum(s).forEach(f=>{
    const m=mode(f);
    if(m==='tiap')r.push({f,cara:'tiap'});
    else if(m==='biasa'&&terhubung(f,p))r.push({f,cara:(p.refs||[]).includes(f.id)?'manual':'nama'});
  });
  return r;
}

/* ── Kode milik-bagian (Dual-Layer): skrip biasa bertanda f.milik=id bagian, tersambung lewat p.refs ── */
function ideKodeMilik(s,p,buat){
  let f=(s.files||[]).find(x=>x.milik===p.id)||null;
  if(!f&&buat){
    f={id:uid(),name:'⟨'+p.title+'⟩',folder:null,code:'',mode:'biasa',lib:false,milik:p.id};
    (s.files=s.files||[]).push(f);
    p.refs=[...(p.refs||[]),f.id];
  }
  return f;
}
function ideSinkronMilik(s,p){const f=(s.files||[]).find(x=>x.milik===p.id);if(f)f.name='⟨'+p.title+'⟩'}

/* ── Buat / hapus ── */
function ideBagianBaru(s,judul,chapter,pos,o){
  const p={id:uid(),title:judul,content:'',chapter:chapter||null,start:!s.passages.length,choices:[],refs:[],...(pos||{})};
  s.passages.push(p);
  if(p.chapter&&!(o&&o.tanpaSambung)&&typeof joinChain==='function')joinChain(s,p); /* tanpaSambung: sambungan sudah ditentukan penulis ([[…]], Peta, "+ Bagian" di pilihan) */
  return p;
}
function ideSkripBaru(s,nama,folder){
  const f={id:uid(),name:nama,folder:folder||null,code:'',mode:'biasa',lib:false};
  (s.files=s.files||[]).push(f);return f;
}
function ideHapusBagian(s,id){
  const own=(s.files||[]).filter(f=>f.milik===id).map(f=>f.id);
  s.files=(s.files||[]).filter(f=>f.milik!==id);
  s.passages=s.passages.filter(p=>p.id!==id);
  s.passages.forEach(p=>{p.choices.forEach(c=>{if(c.to===id)c.to=null});if(own.length&&p.refs)p.refs=p.refs.filter(r=>!own.includes(r))});
  if(s.passages.length&&!s.passages.some(p=>p.start))s.passages[0].start=true;
  if(sel===id)sel=null;
  if(ideAktif&&ideAktif.t==='p'&&ideAktif.id===id)ideAktif=null;
}
function ideHapusSkrip(s,id){
  s.files=(s.files||[]).filter(x=>x.id!==id);
  s.passages.forEach(p=>{if(p.refs)p.refs=p.refs.filter(r=>r!==id);if(p.noAuto){p.noAuto=p.noAuto.filter(r=>r!==id);if(!p.noAuto.length)delete p.noAuto}});
  if(sel===id)sel=null;
  if(ideAktif&&ideAktif.t==='f'&&ideAktif.id===id)ideAktif=null;
}

/* ── Sambung / lepas skrip ke bagian ── */
function ideSambungSkrip(s,fid,pid){
  const p=P(s,pid),f=ideAdaSkrip(s,fid);if(!p||!f)return false;
  if(terhubung(f,p))return false;
  if(p.noAuto){p.noAuto=p.noAuto.filter(x=>x!==fid);if(!p.noAuto.length)delete p.noAuto}
  if(!terhubung(f,p))p.refs=[...(p.refs||[]),fid];
  return true;
}
function ideLepasSkrip(s,fid,pid){
  const p=P(s,pid),f=ideAdaSkrip(s,fid);if(!p||!f)return false;
  p.refs=(p.refs||[]).filter(x=>x!==fid);
  if(nm(f.name)===nm(p.title)&&!(p.noAuto||[]).includes(fid))p.noAuto=[...(p.noAuto||[]),fid];
  return true;
}

/* Cari semua anak folder kode / bab (untuk pohon). */
const ideBabAnak=(s,pid)=>s.chapters.filter(c=>(c.parent||null)===(pid||null));
const ideFolderAnak=(s,pid)=>(s.folders||[]).filter(f=>(f.parent||null)===(pid||null));

/* Posisi aman untuk tooltip/label panjang. */
const ideSingkat=(t,n)=>{t=String(t||'');return t.length>n?t.slice(0,n-1)+'…':t};
