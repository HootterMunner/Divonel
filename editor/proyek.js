/* ═══ editor/proyek.js — "proyek": satu cerita sebagai sekumpulan berkas (web dan desktop) ═══
   Susunan yang sama dipakai folder proyek desktop, ekspor/impor "Proyek lengkap (.zip)", dan GitHub:
     proyek.json        {format:'divonel-proyek', versi:1, cerita:{…}}
     aset/<nama>        berkas gambar/suara/video sesuai cerita.aset[id].path
   Id cerita, bagian, dan skrip DIPERTAHANKAN (beda dengan impor .json biasa) supaya folder, zip, dan GitHub bisa dibandingkan.
   Memakai: aset.js (ID_ASET, PATH_ASET, asetGet, asetPut, hashAset), ekspor-paket.js (buatZip), migrasi, db. */
const PROYEK_FORMAT='divonel-proyek',PROYEK_JSON='proyek.json';
const ID_AMAN=/^[A-Za-z0-9_-]{1,64}$/,BATAS_ZIP=200*1024*1024;

const proyekTeks=s=>JSON.stringify({format:PROYEK_FORMAT,versi:1,cerita:s},null,1)+'\n';

/* Berkas dari luar tidak tepercaya: id dipakai di atribut HTML dan path dipakai untuk menulis berkas. */
function proyekCek(teks){
  let j;try{j=JSON.parse(teks)}catch(e){throw new Error('proyek.json rusak (bukan JSON)')}
  if(!j||j.format!==PROYEK_FORMAT)throw new Error('Ini bukan proyek Divonel');
  if(j.versi!==1)throw new Error('Proyek dibuat versi Divonel yang lebih baru');
  const s=j.cerita;
  if(!s||typeof s!=='object'||typeof s.title!=='string'||!Array.isArray(s.passages))throw new Error('Isi proyek tidak lengkap');
  const cekId=v=>{if(v!==undefined&&v!==null&&v!==''&&!ID_AMAN.test(String(v)))throw new Error('Proyek berisi id yang tidak sah: '+String(v).slice(0,30))};
  if(!s.id)throw new Error('Proyek tanpa id cerita');
  cekId(s.id);
  for(const d of[s.chapters,s.passages,s.files,s.folders])for(const x of d||[]){
    if(!x||typeof x!=='object')throw new Error('Isi proyek rusak');
    [x.id,x.chapter,x.parent,x.folder,x.milik].forEach(cekId);(x.refs||[]).forEach(cekId);(x.choices||[]).forEach(c=>{cekId(c&&c.id);cekId(c&&c.to)});
  }
  for(const[id,e]of Object.entries(s.aset||{}))if(!ID_ASET.test(id)||!e||typeof e!=='object'||(e.path!==undefined&&!PATH_ASET.test(e.path)))throw new Error('Daftar aset tidak sah: '+id.slice(0,30));
  migrasi(s);
  return s;
}
const proyekBerisiJS=s=>s.passages.some(p=>String(p.js||'').trim())||(s.files||[]).some(f=>/^[ \t]*js[ \t]*$/m.test(f.code||''));

/* Semua berkas proyek dari cerita di aplikasi. hilang = aset terdaftar yang isinya tidak ada di perangkat ini. */
async function proyekBerkas(s){
  const berkas=new Map([[PROYEK_JSON,new TextEncoder().encode(proyekTeks(s))]]),hilang=[];
  for(const id of Object.keys(daftarAset(s))){
    const path=pathCerita(s,id);if(!path)continue;
    let blob=null;
    if(idb){const r=await asetGet(s.id,id).catch(()=>null);if(r&&r.blob)blob=r.blob}
    if(!blob){try{const r=await fetch(path);if(r.ok&&!/^text\/html/i.test(r.headers.get('content-type')||''))blob=await r.blob()}catch(e){}}
    if(blob)berkas.set(path,new Uint8Array(await blob.arrayBuffer()));else hilang.push(id);
  }
  return{berkas,hilang};
}
/* Isi aset ke penyimpanan aplikasi tanpa mengubah cerita. ambil(path) → Uint8Array | null. */
async function proyekPasangAset(s,ambil){
  const hilang=[];
  for(const id of Object.keys(daftarAset(s))){
    const path=pathCerita(s,id),e=entriCerita(s,id);if(!path)continue;
    const u=await ambil(path);
    if(!u){hilang.push(id);continue}
    const tipe=EKS_ASET[e.tipe]?e.tipe:'application/octet-stream',blob=new Blob([u],{type:tipe});
    if(idb)await asetPut(s.id,id,{blob,tipe,ukuran:blob.size,hash:await hashAset(blob)});
  }
  return hilang;
}

/* ZIP: baca daftar pusat; entri disimpan apa adanya (buatZip) atau dipadatkan deflate (zip buatan alat lain). */
async function bacaZip(u){
  const v=new DataView(u.buffer,u.byteOffset,u.byteLength);
  let akhir=-1;for(let i=u.length-22;i>=0&&i>u.length-70000;i--)if(v.getUint32(i,true)===0x06054b50){akhir=i;break}
  if(akhir<0)throw new Error('Bukan berkas zip');
  const n=v.getUint16(akhir+10,true),teks=new TextDecoder(),hasil=new Map();let p=v.getUint32(akhir+16,true),total=0;
  if(n>2000)throw new Error('Zip berisi terlalu banyak berkas');
  for(let i=0;i<n;i++){
    if(p+46>u.length||v.getUint32(p,true)!==0x02014b50)throw new Error('Zip rusak');
    const cara=v.getUint16(p+10,true),padat=v.getUint32(p+20,true),asli=v.getUint32(p+24,true),pn=v.getUint16(p+28,true),lokal=v.getUint32(p+42,true);
    const nama=teks.decode(u.subarray(p+46,p+46+pn));p+=46+pn+v.getUint16(p+30,true)+v.getUint16(p+32,true);
    if(nama.endsWith('/'))continue;
    total+=asli;if(total>BATAS_ZIP)throw new Error('Isi zip terlalu besar');
    const mulai=lokal+30+v.getUint16(lokal+26,true)+v.getUint16(lokal+28,true),isi=u.subarray(mulai,mulai+padat);
    if(cara===0)hasil.set(nama,isi.slice());
    else if(cara===8){
      const r=new Uint8Array(await new Response(new Blob([isi]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      if(r.length!==asli)throw new Error('Zip rusak');hasil.set(nama,r);
    }else throw new Error('Cara pemadatan zip tidak didukung');
  }
  return hasil;
}
/* Zip yang foldernya dibungkus sekali lagi (mis. dikompres dari Explorer) tetap diterima. */
function zipAkar(isi){
  if(isi.has(PROYEK_JSON))return isi;
  const k=[...isi.keys()].find(n=>n.split('/').length===2&&n.endsWith('/'+PROYEK_JSON));
  if(!k)return isi;
  const awal=k.slice(0,-PROYEK_JSON.length);
  return new Map([...isi].filter(([n])=>n.startsWith(awal)).map(([n,d])=>[n.slice(awal.length),d]));
}

async function unduhProyek(id){
  try{
    const s=cariCerita(id);if(!s)return;
    const{berkas,hilang}=await proyekBerkas(s);
    const nama=(s.title.replace(/[^\p{L}\p{N} _.-]+/gu,'').trim().slice(0,60)||'cerita')+'-proyek.zip';
    const u=URL.createObjectURL(buatZip([...berkas])),a=document.createElement('a');a.href=u;a.download=nama;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),10000);
    catat('Unduhan dimulai: '+nama+(hilang.length?'. TIDAK ikut (isinya tidak ada di perangkat ini): '+hilang.join(', '):''));
  }catch(e){warn('Proyek tidak bisa dibuat: '+((e&&e.message)||e))}
}
/* Impor zip proyek. Kalau id cerita sudah ada, masuk sebagai salinan baru (cerita lama tidak ditimpa). */
async function proyekImporZip(file){
  try{
    if(file.size>BATAS_ZIP)throw new Error('Berkas terlalu besar');
    const isi=zipAkar(await bacaZip(new Uint8Array(await file.arrayBuffer())));
    if(!isi.has(PROYEK_JSON))throw new Error('Zip ini tidak berisi proyek.json. Pakai "Proyek lengkap (.zip)" dari menu Ekspor.');
    const s=proyekCek(new TextDecoder().decode(isi.get(PROYEK_JSON)));
    const pasang=async()=>{
      const salinan=db.stories.some(x=>x.id===s.id);
      if(salinan){s.id=uid();s.title+=' (salinan impor)'}
      db.stories.push(s);db.active=s.id;
      const hilang=await proyekPasangAset(s,async p=>isi.get(p)||null);
      save();render();
      toast('Proyek "'+s.title+'" diimpor.'+(hilang.length?' Aset tidak ada di zip: '+hilang.join(', '):''));
    };
    D.close();
    if(proyekBerisiJS(s))ask('Proyek ini berisi JavaScript. Impor hanya jika kamu percaya sumbernya. Impor?',()=>{pasang()});else await pasang();
  }catch(e){warn('Tidak bisa mengimpor: '+((e&&e.message)||e))}
}
