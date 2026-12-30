/* ═══ editor/desktop/folder.js — folder proyek di aplikasi Windows (Tauri) ═══
   Di web berkas ini tidak berbuat apa-apa (desktop=false).
   Satu cerita ↔ satu folder pilihan pengguna: proyek.json + aset/ + .cadangan/. Salinan kerja tetap di IndexedDB;
   setiap kali tersimpan di sana, folder ikut ditulis. Tidak pernah menimpa perubahan yang tidak dikenal: berhenti dan tanya.
   Perintah Rust (desktop/src-tauri) hanya bisa menyentuh folder yang dipilih lewat dialog Windows.
   Memakai: proyek.js, aset.js, db/save/render (penyimpanan.js), toast/warn/ask (player-ui.js). */
const desktop=!!(window.__TAURI__&&window.__TAURI__.core);
/* perintah Rust menolak dengan teks biasa; dijadikan Error supaya .message selalu ada */
const dkPanggil=(perintah,isi)=>window.__TAURI__.core.invoke(perintah,isi).catch(e=>{throw typeof e==='string'?new Error(e):e});

const keB64=u=>{let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(t)};
const dariB64=t=>{const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const dkSha=async u=>hex(await crypto.subtle.digest('SHA-256',u));
const dkUtf=t=>new TextEncoder().encode(t);
const dkBaca=async(folder,nama)=>{const r=await dkPanggil('baca',{folder,nama});return r==null?null:dariB64(r)};
const dkTulis=(folder,nama,u)=>dkPanggil('tulis',{folder,nama,isi:keB64(u)});
const dkStempel=()=>new Date().toISOString().replace(/[-:]/g,'').replace('T','-').replace('.','').slice(0,18);
const dkNamaAset=path=>path.slice(path.lastIndexOf('/')+1);

/* Tautan cerita → folder. Disimpan di perangkat, bukan di dalam cerita. */
const KF='divonel-folder';
const dkTautanSemua=()=>bacaLS(KF)||{};
const dkTautan=id=>{const t=dkTautanSemua();return Object.hasOwn(t,id)?t[id]:null};
function dkSetTautan(id,v){const t=dkTautanSemua();if(v)t[id]=v;else delete t[id];localStorage.setItem(KF,JSON.stringify(t))}

const dkTahan=new Set();        // cerita yang folder dan aplikasinya berbeda: simpan otomatis dihentikan
const dkAntrean=new Map();      // penulisan per cerita berurutan
const dkCadanganWaktu=new Map();
const dkHashTulis=new Map();    // "folder|path" → hash aset yang sudah ada di folder
const JEDA_CADANGAN=5*60*1000,MAKS_CADANGAN=30;

async function dkCadang(folder,u,awalan='proyek'){
  await dkTulis(folder,`.cadangan/${awalan}-${dkStempel()}.json`,u);
  const lama=(await dkPanggil('daftar',{folder,sub:'.cadangan'})).filter(n=>n.startsWith(awalan+'-')&&n.endsWith('.json')).sort();
  for(const n of lama.slice(0,-MAKS_CADANGAN))await dkPanggil('hapus_cadangan',{folder,nama:'.cadangan/'+n});
}
function dkAsetDari(u){ // path aset yang disebut proyek.json di folder
  try{return new Set(Object.values(JSON.parse(new TextDecoder().decode(u)).cerita.aset||{}).map(e=>e&&e.path).filter(p=>typeof p==='string'&&PATH_ASET.test(p)))}catch(e){return new Set()}
}

async function dkTulisProyek(id,paksa){
  const L=dkTautan(id),s=cariCerita(id);if(!L||!s)return'tanpa';
  if(dkTahan.has(id)&&!paksa)return'tahan';
  const f=L.folder,disk=await dkBaca(f,PROYEK_JSON),teks=dkUtf(proyekTeks(s));
  const hDisk=disk?await dkSha(disk):null,hBaru=await dkSha(teks);
  if(disk&&!paksa&&hDisk!==L.hash&&hDisk!==hBaru){dkTahan.add(id);dkBentrok(id);return'bentrok'}
  if(disk&&hDisk!==hBaru&&(paksa||Date.now()-(dkCadanganWaktu.get(id)||0)>JEDA_CADANGAN)){await dkCadang(f,disk);dkCadanganWaktu.set(id,Date.now())}
  /* aset lebih dulu, proyek.json terakhir: proyek.json tidak pernah menunjuk berkas yang belum ada */
  const baru=new Set();
  for(const idA of Object.keys(daftarAset(s))){
    const path=pathCerita(s,idA);if(!path)continue;baru.add(path);
    const r=idb?await asetGet(id,idA).catch(()=>null):null;if(!r||!r.blob)continue;
    const kunci=f+'|'+path;if(!paksa&&dkHashTulis.get(kunci)===r.hash)continue;
    const ada=await dkBaca(f,path),hAda=ada?await dkSha(ada):null;
    if(hAda!==r.hash){
      if(ada)await dkTulis(f,`.cadangan/aset/${dkStempel()}-${dkNamaAset(path)}`,ada);
      await dkTulis(f,path,new Uint8Array(await r.blob.arrayBuffer()));
    }
    dkHashTulis.set(kunci,r.hash);
  }
  if(hDisk!==hBaru)await dkTulis(f,PROYEK_JSON,teks);
  if(disk)for(const path of dkAsetDari(disk))if(!baru.has(path)&&await dkBaca(f,path)!==null){ // aset yang dibuang: dipindah, tidak dihapus
    await dkPanggil('pindah',{folder:f,dari:path,ke:`.cadangan/aset/${dkStempel()}-${dkNamaAset(path)}`});dkHashTulis.delete(f+'|'+path);
  }
  dkSetTautan(id,{...dkTautan(id),hash:hBaru,galat:''});
  return'tersimpan';
}
function dkSimpan(id,paksa=false){
  const jalan=(dkAntrean.get(id)||Promise.resolve()).then(()=>dkTulisProyek(id,paksa)).catch(e=>{
    const L=dkTautan(id),pesan=String((e&&e.message)||e);
    if(L){if(L.galat!==pesan)toast('Gagal menyimpan ke folder: '+pesan);dkSetTautan(id,{...L,galat:pesan})}
    return'galat';
  });
  dkAntrean.set(id,jalan);return jalan;
}
const dkJadwal=new Map();
function dkSesudahSimpan(ids){
  if(!desktop)return;
  for(const id of ids){if(!dkTautan(id))continue;clearTimeout(dkJadwal.get(id));dkJadwal.set(id,setTimeout(()=>{dkJadwal.delete(id);dkSimpan(id)},600))}
}
function dkSegera(){for(const[id,t]of dkJadwal){clearTimeout(t);dkJadwal.delete(id);dkSimpan(id)}}

/* Muat isi folder ke aplikasi (menggantikan cerita ber-id sama). */
async function dkMuatFolder(folder){
  const u=await dkBaca(folder,PROYEK_JSON);if(!u)return null;
  const s=proyekCek(new TextDecoder().decode(u));
  const i=db.stories.findIndex(x=>x.id===s.id);if(i<0)db.stories.push(s);else db.stories[i]=s;
  db.active=s.id;
  const hilang=await proyekPasangAset(s,p=>dkBaca(folder,p));
  dkTahan.delete(s.id);
  dkSetTautan(s.id,{folder,hash:await dkSha(u),galat:''});
  cache.set(s.id,'');save();render();
  if(hilang.length)toast('Aset tidak ada di folder: '+hilang.join(', '));
  return s;
}
/* Salinan versi aplikasi ke .cadangan/ sebelum diganti versi folder atau GitHub. */
async function dkCadangAplikasi(id,folder){
  const s=cariCerita(id);if(!s)return;
  await dkCadang(folder,dkUtf(proyekTeks(s)),'aplikasi');
  for(const idA of Object.keys(daftarAset(s))){
    const path=pathCerita(s,idA),r=path&&idb?await asetGet(id,idA).catch(()=>null):null;if(!r||!r.blob)continue;
    const ada=await dkBaca(folder,path);
    if(!ada||await dkSha(ada)!==r.hash)await dkTulis(folder,`.cadangan/aset/${dkStempel()}-${dkNamaAset(path)}`,new Uint8Array(await r.blob.arrayBuffer()));
  }
}

async function dkPilihUntuk(id){
  const s=cariCerita(id);if(!s)return false;
  const folder=await dkPanggil('pilih_folder');if(!folder)return false;
  const disk=await dkBaca(folder,PROYEK_JSON);
  if(disk){
    let lain;try{lain=proyekCek(new TextDecoder().decode(disk))}catch(e){warn('Folder ini berisi proyek.json yang tidak bisa dibaca ('+e.message+'). Pilih folder lain.');return false}
    if(lain.id!==id){warn(`Folder ini sudah berisi proyek lain ("${lain.title}"). Pilih folder lain, atau buka lewat "Buka folder proyek".`);return false}
  }
  const dipakai=Object.entries(dkTautanSemua()).find(([k,v])=>k!==id&&v.folder===folder&&cariCerita(k));
  if(dipakai){warn(`Folder ini sudah dipakai cerita "${cariCerita(dipakai[0]).title}". Pilih folder lain.`);return false}
  dkTahan.delete(id);dkSetTautan(id,{folder,hash:'',galat:''});
  for(const k of dkHashTulis.keys())if(k.startsWith(folder+'|'))dkHashTulis.delete(k);
  const hasil=await dkSimpan(id);
  if(hasil==='tersimpan'){toast('Disimpan di folder. Setiap perubahan ikut tersimpan otomatis.');render()}
  return hasil==='tersimpan';
}
async function dkBuka(){
  const folder=await dkPanggil('pilih_folder');if(!folder)return;
  const u=await dkBaca(folder,PROYEK_JSON);
  if(!u){warn('Folder ini tidak berisi proyek Divonel (tidak ada proyek.json).');return}
  let s;try{s=proyekCek(new TextDecoder().decode(u))}catch(e){warn('Tidak bisa membuka: '+e.message);return}
  const ada=cariCerita(s.id);
  const lanjut=async()=>{
    if(ada&&proyekTeks(ada)!==new TextDecoder().decode(u))await dkCadangAplikasi(s.id,folder);
    await dkMuatFolder(folder);diPustaka=false;docView='main';render();toast('Proyek dibuka.');
  };
  const jalan=()=>lanjut().catch(e=>warn('Tidak bisa membuka: '+e.message));
  if(ada&&proyekTeks(ada)!==new TextDecoder().decode(u))ask('Di aplikasi sudah ada cerita ini dengan isi yang berbeda. Pakai versi folder? Versi aplikasi disalin ke .cadangan lebih dulu.',jalan);
  else if(proyekBerisiJS(s)&&!ada)ask('Proyek ini berisi JavaScript. Di aplikasi Windows JavaScript cerita tidak dijalankan. Buka?',jalan);
  else await jalan();
}

/* Samakan folder dan aplikasi saat dibuka atau kembali ke jendela. */
async function dkPeriksa(id){
  const L=dkTautan(id),s=cariCerita(id);if(!L||!s||dkJadwal.has(id))return;
  await dkAntrean.get(id);
  let disk;try{disk=await dkBaca(L.folder,PROYEK_JSON)}catch(e){dkSetTautan(id,{...L,galat:String((e&&e.message)||e)});return}
  if(!disk){await dkSimpan(id);return}
  const hDisk=await dkSha(disk),hApp=await dkSha(dkUtf(proyekTeks(s)));
  if(hDisk===hApp){dkTahan.delete(id);if(L.hash!==hDisk)dkSetTautan(id,{...L,hash:hDisk});return}
  if(hDisk===L.hash){await dkSimpan(id);return}                       // hanya aplikasi yang berubah
  if(hApp===L.hash){                                                  // hanya folder yang berubah
    const aktif=db.active;
    try{await dkMuatFolder(L.folder);toast('Folder berubah di luar aplikasi: versi folder dimuat.')}catch(e){dkTahan.add(id);toast('Folder berubah tetapi tidak bisa dibaca: '+e.message)}
    db.active=aktif;render();return;
  }
  dkTahan.add(id);if(db.active===id)dkBentrok(id);
}
async function dkMulai(){
  if(!desktop)return;
  const t=dkTautanSemua();for(const id of Object.keys(t))if(!cariCerita(id))dkSetTautan(id,null);
  for(const id of Object.keys(dkTautanSemua()))await dkPeriksa(id).catch(e=>console.warn('[folder]',e));
  render();
}

if(desktop){
  addEventListener('blur',dkSegera);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)dkSegera()});
  addEventListener('focus',()=>{if(db.active&&!diPustaka)dkPeriksa(db.active).catch(()=>{})});
  /* WebView tidak punya unduhan yang jelas: tautan unduh dialihkan ke dialog "Simpan sebagai" Windows. */
  document.addEventListener('click',e=>{
    const a=e.target.closest&&e.target.closest('a[download]');if(!a||!/^(blob|data):/.test(a.getAttribute('href')||''))return;
    e.preventDefault();
    const nama=a.download,href=a.href;
    fetch(href).then(r=>r.arrayBuffer()).then(b=>dkPanggil('simpan_berkas',{nama,isi:keB64(new Uint8Array(b))})).then(ok=>{if(ok)toast('Tersimpan: '+nama)}).catch(x=>warn('Tidak bisa menyimpan berkas: '+((x&&x.message)||x)));
  },true);
}
