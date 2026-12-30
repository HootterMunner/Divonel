/* Uji desktop: proyek lengkap (.zip) di web, lalu logika folder proyek dan GitHub aplikasi Windows.
   Di sini perintah Rust diganti tiruan di dalam halaman (disk di memori, GitHub tiruan) supaya semua cabang
   bisa dipaksa. Perintah Rust aslinya diuji oleh `cargo test` di desktop/src-tauri. Butuh server 8765. */
import { createRequire } from 'module';
import fs from 'fs';import os from 'os';import path from 'path';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const tmp=process.env.UJI_GAMBAR||path.join(os.tmpdir(),'uji-desktop');fs.mkdirSync(tmp,{recursive:true});

async function halaman(opsi={},init){
  const c=await br.newContext({viewport:{width:1280,height:720},acceptDownloads:true,...opsi}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
  if(init)await p.addInitScript(init);
  await p.goto(BASE+'index.html');await p.waitForTimeout(700);
  return p;
}
const muatContoh=async p=>{await p.click('[data-a="demo"][data-id="tulis"]');
  await p.waitForFunction(async()=>{const s=S();if(!s)return false;const v=Object.values((await buatManifest(s.id)).aset);return v.length===5&&v.every(a=>a.ukuran>0)},null,{timeout:8000})};

/* ══ 1. web: Proyek lengkap (.zip) pulang-pergi ══ */
{
  const p=await halaman();await muatContoh(p);
  ok('Web: tidak ada tombol aplikasi Windows',await p.locator('[data-a^="dk-"]').count()===0&&await p.evaluate(()=>desktop===false));
  const asal=await p.evaluate(async()=>({teks:proyekTeks(S()),id:S().id,aset:await Promise.all(Object.keys(daftarAset(S())).map(async i=>i+':'+(await asetGet(S().id,i)).hash))}));
  await p.evaluate(()=>{diPustaka=true;render()});
  await p.click(`[data-a="exp"][data-id="${asal.id}"]`);
  const[u]=await Promise.all([p.waitForEvent('download'),p.click('[data-a="dlz"]')]);
  const zip=path.join(tmp,'proyek.zip');await u.saveAs(zip);
  ok('Zip: terunduh dan berisi sesuatu',fs.statSync(zip).size>1000);
  const q=await halaman();
  await q.click('[data-a="imp"]');await q.setInputFiles('#ff',zip);
  await q.waitForFunction(()=>db.stories.length===1,null,{timeout:8000});await q.waitForTimeout(600);
  const hasil=await q.evaluate(async()=>({teks:proyekTeks(db.stories[0]),id:db.stories[0].id,aset:await Promise.all(Object.keys(daftarAset(db.stories[0])).map(async i=>i+':'+(await asetGet(db.stories[0].id,i)).hash))}));
  ok('Zip: impor mengembalikan cerita yang sama persis (logika, layar, id)',hasil.teks===asal.teks&&hasil.id===asal.id);
  ok('Zip: semua aset ikut dengan isi yang sama',hasil.aset.length===5&&JSON.stringify(hasil.aset)===JSON.stringify(asal.aset),JSON.stringify(hasil.aset));
  await q.evaluate(()=>{diPustaka=true;render()});await q.click('[data-a="imp"]');await q.setInputFiles('#ff',zip);
  await q.waitForFunction(()=>db.stories.length===2,null,{timeout:8000}).catch(()=>{});await q.waitForTimeout(600);
  const dua=await q.evaluate(async()=>({n:db.stories.length,judul:db.stories.map(s=>s.title),beda:db.stories[0].id!==db.stories[1]?.id,aset:db.stories[1]?(await Promise.all(Object.keys(daftarAset(db.stories[1])).map(i=>asetGet(db.stories[1].id,i)))).filter(Boolean).length:0}));
  ok('Zip: mengimpor lagi membuat salinan, yang lama tidak ditimpa',dua.n===2&&dua.beda&&dua.judul[1].includes('salinan impor')&&dua.aset===5,JSON.stringify(dua));
  const rusak=await q.evaluate(async()=>{const c=async t=>{try{proyekCek(t);return'diterima'}catch(e){return'ditolak'}};
    const s=JSON.parse(proyekTeks(db.stories[0]));const a=JSON.parse(JSON.stringify(s));a.cerita.id='../x';const b=JSON.parse(JSON.stringify(s));Object.values(b.cerita.aset)[0].path='../../x';
    return[await c('bukan json'),await c('{"format":"lain"}'),await c(JSON.stringify(a)),await c(JSON.stringify(b))]});
  ok('Proyek: berkas rusak atau jalur keluar folder ditolak',rusak.every(x=>x==='ditolak'),JSON.stringify(rusak));
  await p.context().close();await q.context().close();
}

/* ══ tiruan bagian Rust: disk, dialog folder, kredensial, dan GitHub ══ */
function tiruan(){
  const disk=new Map(),token=new Map(),log=[];
  const enc=t=>new TextEncoder().encode(t);
  const b64=u=>{let t='';for(const x of u)t+=String.fromCharCode(x);return btoa(t)};
  const dari=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
  const sha=async(jenis,u)=>{const k=enc(jenis+' '+u.length+'\0'),g=new Uint8Array(k.length+u.length);g.set(k);g.set(u,k.length);return[...new Uint8Array(await crypto.subtle.digest('SHA-1',g))].map(x=>x.toString(16).padStart(2,'0')).join('')};
  const repo={blob:new Map(),tree:new Map(),commit:new Map(),ref:new Map(),bisaTulis:true,tokenSah:'github_pat_tiruan_000000000000',galat:null,sebelumPatch:null};
  const simpanTree=async obj=>{const id=await sha('tree',enc(JSON.stringify(Object.entries(obj).sort())));repo.tree.set(id,obj);return id};
  const simpanCommit=async(tree,parents,pesan)=>{const id=await sha('commit',enc(tree+parents+pesan+repo.commit.size));repo.commit.set(id,{tree,parents,pesan});return id};
  const simpanBlob=async u=>{const id=await sha('blob',u);repo.blob.set(id,u);return id};
  repo.tulisLangsung=async(berkas,cabang='main')=>{ // "komputer lain" menyimpan ke repo
    const kep=repo.ref.get(cabang),obj={...(kep?repo.tree.get(repo.commit.get(kep).tree):{})};
    for(const[p,t]of Object.entries(berkas))if(t===null)delete obj[p];else obj[p]=await simpanBlob(enc(t));
    repo.ref.set(cabang,await simpanCommit(await simpanTree(obj),kep?[kep]:[],'komputer lain'));
  };
  repo.isi=(cabang='main')=>{const kep=repo.ref.get(cabang);if(!kep)return null;return Object.fromEntries(Object.entries(repo.tree.get(repo.commit.get(kep).tree)).map(([p,id])=>[p,new TextDecoder().decode(repo.blob.get(id))]))};
  async function api(metode,jalur,badan){
    const jwb=(status,data)=>({status,badan:JSON.stringify(data)});
    if(repo.galat)return jwb(repo.galat,{message:'galat tiruan'});
    if(jalur==='')return jwb(200,{default_branch:'main',permissions:{push:repo.bisaTulis}});
    let m;
    if(metode==='PUT'&&(m=jalur.match(/^\/contents\/(.+)$/))){const t=await simpanTree({[m[1]]:await simpanBlob(dari(badan.content))});repo.ref.set('main',await simpanCommit(t,[],badan.message));return jwb(201,{})}
    if(!repo.commit.size)return jwb(409,{message:'Git Repository is empty.'});
    if(metode==='GET'&&(m=jalur.match(/^\/git\/ref\/heads\/(.+)$/)))return repo.ref.has(m[1])?jwb(200,{object:{sha:repo.ref.get(m[1])}}):jwb(404,{message:'Not Found'});
    if(metode==='GET'&&(m=jalur.match(/^\/git\/commits\/(\w+)$/)))return jwb(200,{tree:{sha:repo.commit.get(m[1]).tree}});
    if(metode==='GET'&&(m=jalur.match(/^\/git\/trees\/(\w+)\?recursive=1$/)))return jwb(200,{truncated:false,tree:Object.entries(repo.tree.get(m[1])).map(([path,sha])=>({path,sha,type:'blob'}))});
    if(metode==='GET'&&(m=jalur.match(/^\/git\/blobs\/(\w+)$/)))return jwb(200,{content:b64(repo.blob.get(m[1])).replace(/(.{60})/g,'$1\n')});
    if(metode==='POST'&&jalur==='/git/blobs')return jwb(201,{sha:await simpanBlob(dari(badan.content))});
    if(metode==='POST'&&jalur==='/git/trees'){const obj={...repo.tree.get(badan.base_tree)};for(const x of badan.tree)if(x.sha===null){if(!obj[x.path])return jwb(422,{message:'hapus yang tidak ada'});delete obj[x.path]}else obj[x.path]=x.sha;return jwb(201,{sha:await simpanTree(obj)})}
    if(metode==='POST'&&jalur==='/git/commits')return jwb(201,{sha:await simpanCommit(badan.tree,badan.parents,badan.message)});
    if(metode==='POST'&&jalur==='/git/refs'){repo.ref.set(badan.ref.replace('refs/heads/',''),badan.sha);return jwb(201,{})}
    if(metode==='PATCH'&&(m=jalur.match(/^\/git\/refs\/heads\/(.+)$/))){
      if(repo.sebelumPatch){const f=repo.sebelumPatch;repo.sebelumPatch=null;await f()}
      if(!badan.force&&repo.commit.get(badan.sha).parents[0]!==repo.ref.get(m[1]))return jwb(422,{message:'Update is not a fast forward'});
      repo.ref.set(m[1],badan.sha);return jwb(200,{});
    }
    return jwb(404,{message:'tak dikenal '+metode+' '+jalur});
  }
  const T=window.__tiruan={disk,token,log,repo,pilih:'C:/proyek/satu',simpan:[],
    baca:(f,n)=>disk.has(f+'|'+n)?new TextDecoder().decode(disk.get(f+'|'+n)):null,
    ubah:(f,n,t)=>disk.set(f+'|'+n,enc(t)),
    daftar:f=>[...disk.keys()].filter(k=>k.startsWith(f+'|')).map(k=>k.slice(f.length+1)).sort()};
  const perintah={
    lokasi_data:()=>({folder:'D:/Divonel/DivonelData',portabel:true}),
    pilih_folder:()=>T.pilih,
    baca:({folder,nama})=>disk.has(folder+'|'+nama)?b64(disk.get(folder+'|'+nama)):null,
    tulis:({folder,nama,isi})=>{disk.set(folder+'|'+nama,dari(isi))},
    daftar:({folder,sub})=>T.daftar(folder).filter(n=>n.startsWith(sub+'/')&&!n.slice(sub.length+1).includes('/')).map(n=>n.slice(sub.length+1)),
    pindah:({folder,dari:a,ke})=>{if(!ke.startsWith('.cadangan/'))throw'tujuan salah';disk.set(folder+'|'+ke,disk.get(folder+'|'+a));disk.delete(folder+'|'+a)},
    hapus_cadangan:({folder,nama})=>{if(!nama.startsWith('.cadangan/'))throw'bukan cadangan';disk.delete(folder+'|'+nama)},
    simpan_berkas:({nama,isi})=>{T.simpan.push({nama,panjang:dari(isi).length});return true},
    gh_token_simpan:({repo:r,token:t})=>{token.set(r,t)},
    gh_token_ada:({repo:r})=>token.has(r),
    gh_keluar:({repo:r})=>{token.delete(r)},
    gh_api:({repo:r,metode,jalur,badan})=>{if(!token.has(r))throw'Belum masuk';if(token.get(r)!==repo.tokenSah)return{status:401,badan:'{"message":"Bad credentials"}'};log.push(metode+' '+jalur);return api(metode,jalur,badan&&JSON.parse(badan))},
  };
  window.__TAURI__={core:{invoke:async(c,a)=>perintah[c](a||{})}};
}

/* ══ 2. folder proyek ══ */
const p=await halaman({},tiruan);
const e=(f,a)=>p.evaluate(f,a);
const tunggu=(ms=1100)=>p.waitForTimeout(ms);
const F='C:/proyek/satu';
const judulDisk=(f=F)=>e(f=>JSON.parse(__tiruan.baca(f,'proyek.json')).cerita.title,f);
ok('Desktop: dikenali, tanpa tombol Cloud/Login',await e(()=>desktop&&!document.querySelector('[data-a=cloud],[data-a=login]')));
ok('Desktop: Pustaka menawarkan buka folder dan ambil dari GitHub',await p.locator('[data-a=dk-buka]').count()===1&&await p.locator('[data-a=dk-baru-gh]').count()===1);
await muatContoh(p);
await e(()=>{diPustaka=true;render()});
ok('Kartu cerita: diperingatkan belum disimpan ke folder',(await p.locator('.card').first().textContent()).includes('Belum disimpan ke folder'));
await p.click('[data-a=dk-proyek]');await tunggu(400);
await p.click('dialog [data-a=dk-folder]');await tunggu();
ok('Dialog: menunjukkan tempat data aplikasi (bukan C:)',await e(()=>D.textContent.includes('Data aplikasi: D:/Divonel/DivonelData')&&!D.textContent.includes('drive C:')));
let r=await e(f=>({d:__tiruan.daftar(f),p:!!__tiruan.baca(f,'proyek.json')}),F);
ok('Folder: berisi proyek.json dan lima aset',r.p&&r.d.filter(n=>n.startsWith('aset/')).length===5,JSON.stringify(r.d));
await p.click('dialog [data-a=dx]');
await e(()=>{S().title='Judul Satu';save();render()});await tunggu();
r=await e(f=>({j:JSON.parse(__tiruan.baca(f,'proyek.json')).cerita.title,c:__tiruan.daftar(f).filter(n=>n.startsWith('.cadangan/proyek-'))}),F);
ok('Simpan otomatis: perubahan sampai ke folder dengan cadangan',r.j==='Judul Satu'&&r.c.length===1,JSON.stringify(r));
await e(()=>{S().title='Judul Dua';save()});await tunggu();
ok('Cadangan: tidak dibuat di setiap ketikan',await e(f=>__tiruan.daftar(f).filter(n=>n.startsWith('.cadangan/proyek-')).length,F)===1&&await judulDisk()==='Judul Dua');

const luar=t=>e(([f,t])=>{const d=JSON.parse(__tiruan.baca(f,'proyek.json'));d.cerita.title=t;__tiruan.ubah(f,'proyek.json',JSON.stringify(d))},[F,t]);
await luar('Dari Luar');await e(()=>dkPeriksa(db.active));await tunggu(500);
ok('Folder saja yang berubah: dimuat tanpa bertanya',await e(()=>S().title)==='Dari Luar'&&await e(()=>dkTahan.size)===0);
await luar('Luar Lagi');await e(()=>{S().title='Aplikasi Lagi';save()});await tunggu();
ok('Dua sisi berubah: folder TIDAK ditimpa',await judulDisk()==='Luar Lagi');
ok('Dua sisi berubah: aplikasi bertanya',await e(()=>D.open&&!!D.querySelector('[data-a=dk-pakai-folder]')&&!!D.querySelector('[data-a=dk-pakai-app]')));
await p.screenshot({path:path.join(tmp,'bentrok-folder-1280.png')});
await p.click('dialog [data-a=dx]');await e(()=>{S().title='Aplikasi Tiga';save()});await tunggu();
ok('Dua sisi berubah: simpan otomatis tetap berhenti sampai dipilih',await judulDisk()==='Luar Lagi');
await e(()=>dkDialog(db.active));await p.click('dialog [data-a=dk-pakai-app]');await tunggu();
r=await e(f=>({j:JSON.parse(__tiruan.baca(f,'proyek.json')).cerita.title,c:__tiruan.daftar(f).filter(n=>n.startsWith('.cadangan/proyek-')).map(n=>JSON.parse(__tiruan.baca(f,n)).cerita.title)}),F);
ok('Pakai versi aplikasi: ditulis, versi folder masuk cadangan',r.j==='Aplikasi Tiga'&&r.c.includes('Luar Lagi'),JSON.stringify(r));
await luar('Luar Empat');await e(()=>{S().title='Aplikasi Empat';save()});await tunggu();
await p.click('dialog [data-a=dk-pakai-folder]');await tunggu();
r=await e(f=>({a:S().title,c:__tiruan.daftar(f).filter(n=>n.startsWith('.cadangan/aplikasi-')).map(n=>JSON.parse(__tiruan.baca(f,n)).cerita.title)}),F);
ok('Pakai versi folder: dimuat, versi aplikasi masuk cadangan',r.a==='Luar Empat'&&r.c.includes('Aplikasi Empat'),JSON.stringify(r));
await e(()=>D.open&&D.close());

r=await e(async f=>{const s=S(),k=Object.keys(s.aset).find(x=>x.startsWith('komik3'))||Object.keys(s.aset).at(-1),pa=pathCerita(s,k);window.__buang={k,pa,e:s.aset[k],r:await asetGet(s.id,k)};delete s.aset[k];save();await new Promise(r=>setTimeout(r,1100));
  return{ada:__tiruan.baca(f,pa)!==null,cad:__tiruan.daftar(f).filter(n=>n.startsWith('.cadangan/aset/'))}},F);
ok('Aset dibuang: dipindah ke .cadangan, tidak dihapus',!r.ada&&r.cad.length===1,JSON.stringify(r));
r=await e(async f=>{const s=S(),k=Object.keys(s.aset)[0],pa=pathCerita(s,k),lama=__tiruan.baca(f,pa);await asetPut(s.id,k,{blob:new Blob(['isi baru'],{type:'image/png'}),tipe:'image/png',ukuran:8,hash:await hashAset(new Blob(['isi baru']))});dkSesudahSimpan([s.id]);await new Promise(r=>setTimeout(r,1100));
  return{baru:__tiruan.baca(f,pa),cad:__tiruan.daftar(f).filter(n=>n.startsWith('.cadangan/aset/')).some(n=>__tiruan.baca(f,n)===lama)}},F);
ok('Aset diganti: isi baru ditulis, isi lama dicadangkan',r.baru==='isi baru'&&r.cad,JSON.stringify(r).slice(0,100));

await e(()=>{diPustaka=true;render();__tiruan.pilih='C:/proyek/satu'});
await e(()=>{db.stories.push({id:'lain1',title:'Cerita Lain',description:'',author:'',chapters:[],passages:[{id:'p1',title:'A',body:'x',choices:[]}]});db.active='lain1';save();render()});
r=await e(async()=>{const h=await dkPilihUntuk('lain1');return{h,t:(D.open?D.textContent:'')+(document.getElementById('toast')?.textContent||''),j:JSON.parse(__tiruan.baca(__tiruan.pilih,'proyek.json')).cerita.title}});
ok('Folder milik proyek lain: ditolak, isinya utuh',r.h===false&&r.t.includes('sudah berisi proyek lain')&&r.j==='Luar Empat',JSON.stringify(r));
await e(()=>D.close());

/* komputer "baru": aplikasi kosong, folder berisi proyek */
r=await e(async()=>{const id=db.stories.find(s=>s.id!=='lain1').id,teks=proyekTeks(cariCerita(id));db.stories=db.stories.filter(s=>s.id!==id);db.active='lain1';dkSetTautan(id,null);save();
  await dkBuka();await new Promise(r=>setTimeout(r,700));const s=cariCerita(id);return{ada:!!s,sama:s&&proyekTeks(s)===teks,aset:s?(await Promise.all(Object.keys(daftarAset(s)).map(i=>asetGet(id,i)))).filter(Boolean).length:0,taut:dkTautan(id)?.folder}});
ok('Buka folder proyek: cerita dan aset kembali',r.ada&&r.sama&&r.aset===4&&r.taut===F,JSON.stringify(r));
await e(()=>D.open&&D.close());

await e(()=>{diPustaka=true;render()});
const idU=await e(()=>db.active);
await p.click(`[data-a="exp"][data-id="${idU}"]`);await p.click('[data-a="dlz"]');await tunggu(800);
ok('Unduhan di aplikasi Windows lewat dialog "Simpan sebagai"',await e(()=>__tiruan.simpan.length===1&&__tiruan.simpan[0].nama.endsWith('.zip')&&__tiruan.simpan[0].panjang>500),await e(()=>JSON.stringify(__tiruan.simpan)));

/* ══ 3. GitHub ══ */
const R='pemilik/cerita-uji',TOK='github_pat_tiruan_000000000000';
const gh=fn=>e(async fn=>{try{return{h:await eval(fn)}}catch(x){return x instanceof GhBentrok?{bentrok:true}:{g:x.message}}},fn);
const isiRepo=()=>e(()=>__tiruan.repo.isi());
await e(()=>dkDialog(db.active));await tunggu(400);
await p.fill('#dk-repo','https://github.com/'+R+'.git');await p.fill('#dk-token','github_pat_salah_0000000000000');
await p.click('dialog [data-a=dk-gh-masuk]');await tunggu(600);
ok('Token salah: ditolak dan tidak disimpan',await e(()=>__tiruan.token.size===0&&D.textContent.includes('Token ditolak')),await e(()=>D.textContent.slice(-200)));
await e(()=>{__tiruan.repo.bisaTulis=false});await p.fill('#dk-repo',R);await p.fill('#dk-token',TOK);await p.click('dialog [data-a=dk-gh-masuk]');await tunggu(600);
ok('Token hanya-baca: ditolak dan tidak disimpan',await e(()=>__tiruan.token.size===0&&D.textContent.includes('hanya bisa membaca')));
await e(()=>{__tiruan.repo.bisaTulis=true});await p.fill('#dk-repo','https://github.com/'+R+'.git');await p.fill('#dk-token',TOK);await p.click('dialog [data-a=dk-gh-masuk]');await tunggu(600);
ok('Masuk: tombol Simpan, Ambil, Keluar muncul',await p.locator('dialog [data-a=dk-gh-simpan]').count()===1&&await p.locator('dialog [data-a=dk-gh-ambil]').count()===1&&await p.locator('dialog [data-a=dk-gh-keluar]').count()===1);
r=await e(([f,t])=>({disk:__tiruan.daftar(f).some(n=>__tiruan.baca(f,n).includes(t)),ls:JSON.stringify(localStorage).includes(t),set:__tiruan.baca(f,'.divonel-sinkron.json')}),[F,TOK]);
ok('Token tidak ada di folder proyek maupun penyimpanan halaman',!r.disk&&!r.ls&&r.set.includes(R),JSON.stringify(r));
await p.screenshot({path:path.join(tmp,'github-1280.png')});
for(const[w,h]of[[844,390],[740,360],[390,780]]){
  await p.setViewportSize({width:w,height:h});await tunggu(200);
  r=await e(()=>({dok:document.documentElement.scrollWidth<=innerWidth,d:D.scrollWidth<=D.clientWidth+1,t:[...D.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)}));
  ok(`Dialog Proyek & GitHub rapi di ${w}x${h}`,r.dok&&r.d&&r.t,JSON.stringify(r));
  await p.screenshot({path:path.join(tmp,`github-${w}x${h}.png`)});
}
await p.setViewportSize({width:1280,height:720});

await p.click('dialog [data-a=dk-gh-simpan]');await tunggu(1500);
let isi=await isiRepo();
ok('Simpan ke GitHub (repo kosong): proyek.json dan empat aset',isi&&Object.keys(isi).length===5&&!!isi['proyek.json']&&Object.keys(isi).every(k=>k==='proyek.json'||k.startsWith('aset/')),JSON.stringify(isi&&Object.keys(isi)));
ok('Token tidak pernah masuk repo',isi&&!Object.values(isi).some(v=>v.includes(TOK))&&!isi['.divonel-sinkron.json']);
await e(()=>D.close());
r=await gh('ghSimpan(db.active)');ok('Simpan tanpa perubahan: tidak membuat commit',r.h==='GitHub sudah sama dengan komputer.',JSON.stringify(r));
r=await gh('ghAmbil(db.active)');ok('Ambil tanpa perubahan: tidak mengubah apa pun',r.h==='Komputer sudah sama dengan GitHub.',JSON.stringify(r));
await e(()=>__tiruan.repo.tulisLangsung({'README.md':'punya pemilik'}));
await e(()=>{S().title='Versi Komputer 1';save()});
r=await gh('ghSimpan(db.active)');isi=await isiRepo();
ok('Simpan perubahan: masuk GitHub, README pemilik dibiarkan',r.h==='Tersimpan ke GitHub.'&&JSON.parse(isi['proyek.json']).cerita.title==='Versi Komputer 1'&&isi['README.md']==='punya pemilik',JSON.stringify(r));

const jauh=t=>e(async t=>{const d=JSON.parse(__tiruan.repo.isi()['proyek.json']);d.cerita.title=t;await __tiruan.repo.tulisLangsung({'proyek.json':JSON.stringify(d,null,1)})},t);
const judulRepo=async()=>JSON.parse((await isiRepo())['proyek.json']).cerita.title;
await jauh('Versi GitHub 1');
r=await gh('ghSimpan(db.active)');ok('Hanya GitHub yang berubah: simpan ditolak, disuruh ambil dulu',/Ambil dari GitHub/.test(r.g||'')&&await judulRepo()==='Versi GitHub 1',JSON.stringify(r));
r=await gh('ghAmbil(db.active)');await tunggu();
ok('Ambil: versi GitHub dimuat ke aplikasi dan folder',await e(()=>S().title)==='Versi GitHub 1'&&await judulDisk()==='Versi GitHub 1',JSON.stringify(r));
ok('Ambil: versi sebelumnya ada di .cadangan',await e(f=>__tiruan.daftar(f).some(n=>n.startsWith('.cadangan/sebelum-ambil-')&&__tiruan.baca(f,n).includes('Versi Komputer 1')),F));
await e(()=>{S().title='Versi Komputer 2';save()});await tunggu();
r=await gh('ghAmbil(db.active)');ok('Hanya komputer yang berubah: ambil tidak menimpanya',/Tidak ada yang baru/.test(r.h||'')&&await e(()=>S().title)==='Versi Komputer 2',JSON.stringify(r));

await jauh('Versi GitHub 2');
const kepala=await e(()=>__tiruan.repo.ref.get('main'));
await e(()=>dkDialog(db.active));await tunggu(400);await p.click('dialog [data-a=dk-gh-simpan]');await tunggu();
ok('Dua sisi berubah (Simpan): berhenti dan tanya',await e(()=>!!D.querySelector('[data-a=dk-gh-pakai-sini]')&&!!D.querySelector('[data-a=dk-gh-pakai-gh]')));
ok('Dua sisi berubah: belum ada yang ditimpa',await e(()=>__tiruan.repo.ref.get('main'))===kepala&&await e(()=>S().title)==='Versi Komputer 2'&&await judulDisk()==='Versi Komputer 2');
await p.screenshot({path:path.join(tmp,'bentrok-github-1280.png')});
await p.click('dialog [data-a=dx]');await e(()=>dkDialog(db.active));await tunggu(400);
await p.click('dialog [data-a=dk-gh-ambil]');await tunggu();
ok('Dua sisi berubah (Ambil): juga berhenti dan tanya',await e(()=>!!D.querySelector('[data-a=dk-gh-pakai-gh]'))&&await e(()=>S().title)==='Versi Komputer 2');
await p.click('dialog [data-a=dk-gh-pakai-sini]');await tunggu(1500);
r=await e(()=>{const R=__tiruan.repo,k=R.ref.get('main');return{induk:R.commit.get(k).parents[0]}});
ok('Pakai versi komputer: commit baru di atasnya, riwayat GitHub utuh',await judulRepo()==='Versi Komputer 2'&&r.induk===kepala,JSON.stringify(r));
await jauh('Versi GitHub 3');await e(()=>{S().title='Versi Komputer 3';save()});await tunggu();
await e(()=>dkDialog(db.active));await tunggu(400);await p.click('dialog [data-a=dk-gh-ambil]');await tunggu();
await p.click('dialog [data-a=dk-gh-pakai-gh]');await tunggu(1500);
ok('Pakai versi GitHub: dimuat, versi komputer dicadangkan',await e(()=>S().title)==='Versi GitHub 3'&&await e(f=>__tiruan.daftar(f).some(n=>n.startsWith('.cadangan/sebelum-ambil-')&&__tiruan.baca(f,n).includes('Versi Komputer 3')),F));
await e(()=>D.open&&D.close());

await e(()=>{S().title='Balapan';save();__tiruan.repo.sebelumPatch=()=>__tiruan.repo.tulisLangsung({'CATATAN.md':'masuk di tengah jalan'})});await tunggu();
r=await gh('ghSimpan(db.active)');isi=await isiRepo();
ok('GitHub bergerak saat menyimpan: gagal dengan aman',/Coba lagi/.test(r.g||'')&&!!isi['CATATAN.md']&&!isi['proyek.json'].includes('Balapan'),JSON.stringify(r));
r=await gh('ghSimpan(db.active)');ok('Coba lagi berhasil',r.h==='Tersimpan ke GitHub.'&&await judulRepo()==='Balapan',JSON.stringify(r));

r=await e(async()=>{const s=S(),k=Object.keys(s.aset)[0];window.__a=await asetGet(s.id,k);await asetDelete(s.id,k);s.title='Aset Hilang';save();let g='';try{await ghSimpan(s.id)}catch(x){g=x.message}await asetPut(s.id,k,window.__a);return g});
ok('Aset hilang di komputer: tidak disimpan ke GitHub',/tidak ada di komputer/.test(r)&&await judulRepo()==='Balapan',r);
r=await e(async()=>{const d=JSON.parse(__tiruan.repo.isi()['proyek.json']);d.cerita.id='asing1';d.cerita.title='Milik Orang';await __tiruan.repo.tulisLangsung({'proyek.json':JSON.stringify(d)});try{await ghSimpan(db.active,true);return'lolos'}catch(x){return x.message}});
ok('Repo berisi proyek lain: ditolak walau dipaksa',/proyek lain/.test(r)&&await judulRepo()==='Milik Orang',r);
await e(async()=>{const d=JSON.parse(__tiruan.repo.isi()['proyek.json']);d.cerita.id=db.active;d.cerita.title='Balapan';await __tiruan.repo.tulisLangsung({'proyek.json':JSON.stringify(d,null,1)})});
r=await e(async()=>{__tiruan.repo.galat=403;try{await ghSimpan(db.active);return'lolos'}catch(x){return x.message}finally{__tiruan.repo.galat=null}});
ok('GitHub menolak: pesan yang bisa dimengerti',/Contents: Read and write/.test(r),r);

/* komputer lain: ambil dari nol */
r=await e(async([R,TOK])=>{const id=db.active;db.stories=db.stories.filter(s=>s.id!==id);db.active='lain1';dkSetTautan(id,null);__tiruan.token.clear();save();
  __tiruan.pilih='C:/proyek/dua';const s=await ghAmbilBaru(R,'main',TOK);return{sama:!!s&&s.id===id,judul:s&&s.title,aset:s?(await Promise.all(Object.keys(daftarAset(s)).map(i=>asetGet(id,i)))).filter(Boolean).length:0,f:__tiruan.daftar('C:/proyek/dua')}},[R,TOK]);
ok('Ambil ke komputer baru: cerita, aset, dan folder terisi',r.sama&&r.judul==='Balapan'&&r.aset===4&&r.f.includes('proyek.json')&&r.f.includes('.divonel-sinkron.json'),JSON.stringify(r));
r=await e(async([R,TOK])=>{try{await ghAmbilBaru(R,'main',TOK);return'lolos'}catch(x){return x.message}},[R,TOK]);
ok('Ambil ke folder yang sudah berisi proyek: ditolak',/sudah berisi proyek/.test(r),r);
await e(()=>dkDialog(db.active));await tunggu(400);await p.click('dialog [data-a=dk-gh-keluar]');await tunggu(600);
ok('Keluar: token dihapus, isian masuk tampil lagi',await e(()=>__tiruan.token.size===0&&!!D.querySelector('#dk-token')&&!D.querySelector('[data-a=dk-gh-simpan]')));
r=await gh('ghSimpan(db.active)');ok('Sesudah Keluar: tidak bisa menyimpan ke GitHub',!!r.g,JSON.stringify(r));

ok('Tidak ada galat halaman',gE.length===0,gE.join(' | '));
await br.close();process.exit(gagal?1:0);
