/* ═══ editor/desktop/github.js — "Simpan ke GitHub" / "Ambil dari GitHub" untuk folder proyek ═══
   Token tidak pernah ada di halaman ini: disimpan Rust di Windows Credential Manager, dan Rust yang memanggil api.github.com.
   Yang dikelola di repo hanya proyek.json dan aset/… ; berkas lain (README dsb.) dibiarkan.
   Aturan: bila komputer DAN GitHub sama-sama berubah sejak sinkron terakhir, tidak ada yang ditimpa sebelum pemilik memilih.
   Catatan sinkron: <folder>/.divonel-sinkron.json {repo,cabang,berkas:{path:sha}} (tidak diunggah). */
const SINKRON='.divonel-sinkron.json';
const REPO_SAH=/^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/,CABANG_SAH=/^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9_./-]{0,99}$/;
class GhBentrok extends Error{}

async function ghApi(repo,metode,jalur,badan){
  const r=await dkPanggil('gh_api',{repo,metode,jalur,badan:badan?JSON.stringify(badan):null});
  let data=null;try{data=r.badan?JSON.parse(r.badan):null}catch(e){}
  return{status:r.status,data};
}
function ghGalat(r){
  const m=r.data&&r.data.message?' ('+r.data.message+')':'';
  if(r.status===401)return new Error('Token ditolak atau sudah kedaluwarsa. Tekan Keluar, lalu masuk lagi dengan token baru.');
  if(r.status===403||r.status===429)return new Error('GitHub menolak: token butuh izin "Contents: Read and write", atau batas permintaan tercapai.'+m);
  if(r.status===404)return new Error('Repo tidak ditemukan, atau token tidak diberi akses ke repo itu.');
  return new Error('GitHub menjawab '+r.status+m);
}
async function ghWajib(repo,metode,jalur,badan){const r=await ghApi(repo,metode,jalur,badan);if(r.status>=300)throw ghGalat(r);return r.data}

async function blobSha(u){
  const k=dkUtf('blob '+u.length+'\0'),g=new Uint8Array(k.length+u.length);g.set(k);g.set(u,k.length);
  return hex(await crypto.subtle.digest('SHA-1',g));
}
async function petaSha(berkas){const m={};for(const[p,u]of berkas)m[p]=await blobSha(u);return m}
const samaPeta=(a,b)=>{const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(x=>a[x]===b[x])};

/* Keadaan cabang di GitHub: commit, tree, dan sha berkas yang kita kelola. */
async function ghKepala(repo,cabang){
  const r=await ghApi(repo,'GET','/git/ref/heads/'+cabang);
  if(r.status===409)return{kosong:true,berkas:{}};
  if(r.status===404){const info=await ghWajib(repo,'GET','');return{tanpaCabang:true,utama:info.default_branch,berkas:{}}}
  if(r.status>=300)throw ghGalat(r);
  const commit=r.data.object.sha,c=await ghWajib(repo,'GET','/git/commits/'+commit);
  const t=await ghWajib(repo,'GET','/git/trees/'+c.tree.sha+'?recursive=1');
  if(t.truncated)throw new Error('Repo terlalu besar untuk dibaca sekaligus. Pakai repo khusus proyek.');
  const berkas={};for(const x of t.tree)if(x.type==='blob'&&(x.path===PROYEK_JSON||PATH_ASET.test(x.path)))berkas[x.path]=x.sha;
  return{commit,tree:c.tree.sha,berkas};
}
async function ghIsi(repo,sha){const b=await ghWajib(repo,'GET','/git/blobs/'+sha);return dariB64(String(b.content).replace(/\s/g,''))}
async function ghCeritaDi(repo,kepala){return proyekCek(new TextDecoder().decode(await ghIsi(repo,kepala.berkas[PROYEK_JSON])))}

async function ghDorong(repo,cabang,kepala,berkas,lokal,judul){
  const pesan='Divonel: simpan "'+judul.slice(0,60)+'"';
  if(kepala.kosong){ // repo tanpa commit: Git Data API belum bisa dipakai
    await ghWajib(repo,'PUT','/contents/'+PROYEK_JSON,{message:pesan,content:keB64(berkas.get(PROYEK_JSON))});
    const utama=(await ghWajib(repo,'GET','')).default_branch;
    if(utama!==cabang){const h=await ghWajib(repo,'GET','/git/ref/heads/'+utama);await ghWajib(repo,'POST','/git/refs',{ref:'refs/heads/'+cabang,sha:h.object.sha})}
    kepala=await ghKepala(repo,cabang);
  }else if(kepala.tanpaCabang){
    const h=await ghWajib(repo,'GET','/git/ref/heads/'+kepala.utama);
    await ghWajib(repo,'POST','/git/refs',{ref:'refs/heads/'+cabang,sha:h.object.sha});
    kepala=await ghKepala(repo,cabang);
    if(Object.keys(kepala.berkas).length)throw new Error('Cabang utama repo sudah berisi proyek; pakai cabang itu.');
  }
  const pohon=[];
  for(const[path,u]of berkas)if(kepala.berkas[path]!==lokal[path]){
    const b=await ghWajib(repo,'POST','/git/blobs',{content:keB64(u),encoding:'base64'});
    pohon.push({path,mode:'100644',type:'blob',sha:b.sha});
  }
  for(const path of Object.keys(kepala.berkas))if(!berkas.has(path))pohon.push({path,mode:'100644',type:'blob',sha:null});
  if(!pohon.length)return kepala.commit;
  const t=await ghWajib(repo,'POST','/git/trees',{base_tree:kepala.tree,tree:pohon});
  const c=await ghWajib(repo,'POST','/git/commits',{message:pesan,tree:t.sha,parents:[kepala.commit]});
  const r=await ghApi(repo,'PATCH','/git/refs/heads/'+cabang,{sha:c.sha,force:false}); // tanpa paksa: gagal bila GitHub sudah bergerak
  if(r.status===422||r.status===409)throw new Error('GitHub berubah saat menyimpan. Coba lagi.');
  if(r.status>=300)throw ghGalat(r);
  return c.sha;
}

async function ghSetelan(folder){
  const u=await dkBaca(folder,SINKRON);if(!u)return null;
  try{const x=JSON.parse(new TextDecoder().decode(u));return x&&REPO_SAH.test(x.repo)&&CABANG_SAH.test(x.cabang)?{repo:x.repo,cabang:x.cabang,berkas:x.berkas&&typeof x.berkas==='object'?x.berkas:null}:null}catch(e){return null}
}
const ghCatat=(folder,set)=>dkTulis(folder,SINKRON,dkUtf(JSON.stringify(set,null,1)));

/* Masuk: simpan token lalu pastikan boleh menulis. Token tidak disimpan bila ditolak. */
async function ghMasuk(folder,repo,cabang,token){
  repo=repo.trim().replace(/^https?:\/\/github\.com\//i,'').replace(/\.git$/,'').replace(/\/$/,'');cabang=cabang.trim()||'main';
  if(!REPO_SAH.test(repo))throw new Error('Tulis repo sebagai pemilik/nama, contoh: budi/cerita-saya');
  if(!CABANG_SAH.test(cabang))throw new Error('Nama cabang tidak sah');
  if(!token.trim())throw new Error('Token belum diisi');
  await dkPanggil('gh_token_simpan',{repo,token:token.trim()});
  try{
    const info=await ghWajib(repo,'GET','');
    if(info.permissions&&info.permissions.push===false)throw new Error('Token ini hanya bisa membaca. Beri izin "Contents: Read and write".');
  }catch(e){await dkPanggil('gh_keluar',{repo});throw e}
  const lama=await ghSetelan(folder);
  if(folder)await ghCatat(folder,{repo,cabang,berkas:lama&&lama.repo===repo&&lama.cabang===cabang?lama.berkas:null});
  return{repo,cabang};
}

/* Samakan folder dulu; kalau folder sendiri sedang bentrok, GitHub tidak disentuh. */
async function ghSiap(id){
  const L=dkTautan(id);if(!L)throw new Error('Pilih folder proyek dulu.');
  dkSegera();
  const h=await dkSimpan(id);
  if(h==='bentrok'||h==='tahan')throw new Error('Folder dan aplikasi berbeda. Selesaikan itu dulu.');
  if(h==='galat')throw new Error('Folder tidak bisa ditulis: '+(dkTautan(id).galat||''));
  const set=await ghSetelan(L.folder);if(!set)throw new Error('Belum masuk ke GitHub.');
  const s=cariCerita(id),{berkas,hilang}=await proyekBerkas(s),lokal=await petaSha(berkas),kepala=await ghKepala(set.repo,set.cabang);
  let jauh=null;
  if(kepala.berkas[PROYEK_JSON]&&kepala.berkas[PROYEK_JSON]!==lokal[PROYEK_JSON]){
    jauh=await ghCeritaDi(set.repo,kepala);
    if(jauh.id!==s.id)throw new Error(`Repo ini berisi proyek lain ("${jauh.title}"). Pakai repo lain untuk cerita ini.`);
  }
  const ubahJauh=set.berkas?!samaPeta(kepala.berkas,set.berkas):Object.keys(kepala.berkas).length>0;
  const ubahSini=set.berkas?!samaPeta(lokal,set.berkas):true;
  return{L,set,s,berkas,hilang,lokal,kepala,ubahJauh,ubahSini};
}

async function ghSimpan(id,pakaiSini=false){
  const k=await ghSiap(id);
  if(k.hilang.length)throw new Error('Belum disimpan: isi aset ini tidak ada di komputer: '+k.hilang.join(', '));
  const catat=()=>ghCatat(k.L.folder,{repo:k.set.repo,cabang:k.set.cabang,berkas:k.lokal});
  if(samaPeta(k.lokal,k.kepala.berkas)){await catat();return'GitHub sudah sama dengan komputer.'}
  if(k.ubahJauh&&!pakaiSini){
    if(k.ubahSini)throw new GhBentrok();
    throw new Error('GitHub punya perubahan yang lebih baru. Tekan "Ambil dari GitHub" dulu.');
  }
  await ghDorong(k.set.repo,k.set.cabang,k.kepala,k.berkas,k.lokal,k.s.title);
  await catat();
  return'Tersimpan ke GitHub.';
}

async function ghUnduh(repo,kepala,sudahAda={}){ // unduh semua dulu; folder baru disentuh bila lengkap
  const berkas=new Map();
  for(const[path,sha]of Object.entries(kepala.berkas))if(sudahAda[path]!==sha)berkas.set(path,await ghIsi(repo,sha));
  return berkas;
}
async function ghTulisFolder(folder,berkas){
  for(const[path,u]of berkas)if(path!==PROYEK_JSON){
    const ada=await dkBaca(folder,path);
    if(ada&&await dkSha(ada)!==await dkSha(u))await dkTulis(folder,`.cadangan/aset/${dkStempel()}-${dkNamaAset(path)}`,ada);
    await dkTulis(folder,path,u);dkHashTulis.delete(folder+'|'+path);
  }
  if(berkas.has(PROYEK_JSON))await dkTulis(folder,PROYEK_JSON,berkas.get(PROYEK_JSON));
}

async function ghAmbil(id,pakaiGitHub=false){
  const k=await ghSiap(id),f=k.L.folder;
  if(!k.kepala.berkas[PROYEK_JSON])throw new Error('Belum ada proyek di GitHub. Tekan "Simpan ke GitHub" dulu.');
  const catat=()=>ghCatat(f,{repo:k.set.repo,cabang:k.set.cabang,berkas:k.kepala.berkas});
  if(samaPeta(k.lokal,k.kepala.berkas)){await catat();return'Komputer sudah sama dengan GitHub.'}
  if(!pakaiGitHub){
    if(!k.ubahJauh)return'Tidak ada yang baru di GitHub. Perubahan di komputer belum disimpan ke GitHub.';
    if(k.ubahSini)throw new GhBentrok();
  }
  const unduhan=await ghUnduh(k.set.repo,k.kepala,k.lokal);
  await dkCadang(f,dkUtf(proyekTeks(k.s)),'sebelum-ambil');
  const lama=dkAsetDari(await dkBaca(f,PROYEK_JSON));
  await ghTulisFolder(f,unduhan);
  for(const path of lama)if(!k.kepala.berkas[path]&&await dkBaca(f,path)!==null)await dkPanggil('pindah',{folder:f,dari:path,ke:`.cadangan/aset/${dkStempel()}-${dkNamaAset(path)}`});
  await dkMuatFolder(f);
  await catat();
  return'Versi GitHub sudah diambil. Versi sebelumnya ada di folder .cadangan.';
}

/* Komputer baru: ambil proyek dari GitHub ke folder yang belum berisi proyek. */
async function ghAmbilBaru(repo,cabang,token){
  const folder=await dkPanggil('pilih_folder');if(!folder)return null;
  if(await dkBaca(folder,PROYEK_JSON))throw new Error('Folder itu sudah berisi proyek. Pilih folder kosong.');
  const m=await ghMasuk(null,repo,cabang,token),kepala=await ghKepala(m.repo,m.cabang);
  if(!kepala.berkas[PROYEK_JSON])throw new Error('Repo atau cabang itu belum berisi proyek Divonel.');
  const s=await ghCeritaDi(m.repo,kepala);
  if(cariCerita(s.id))throw new Error(`Cerita "${s.title}" sudah ada di aplikasi. Buka ceritanya, lalu pakai "Ambil dari GitHub" di sana.`);
  await ghTulisFolder(folder,await ghUnduh(m.repo,kepala));
  await ghCatat(folder,{repo:m.repo,cabang:m.cabang,berkas:kepala.berkas});
  return await dkMuatFolder(folder);
}
async function ghKeluar(folder){
  const set=await ghSetelan(folder);if(set)await dkPanggil('gh_keluar',{repo:set.repo});
}
