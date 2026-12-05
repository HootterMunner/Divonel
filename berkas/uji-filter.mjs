/* Uji otomatis sistem filter (Playwright/Chromium). Jalankan: dari folder proyek, `python3 -m http.server 8765`, lalu
   `node berkas/uji-filter.mjs`. Bagian A: halaman stub (berkas/uji-filter.html). Bagian B: aplikasi asli (index.html)
   dengan emulasi HP 360×740 dan cerita demo. */
import { createRequire } from 'module';
const require=createRequire('/opt/npm-tools/node_modules/');
const { chromium }=require('playwright');
import fs from 'fs';
import path from 'path';
const BASE='http://localhost:8765/';
let gagal=0;const ok=(n,c,x='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(!c&&x?'  → '+x:''))};
const br=await chromium.launch();
const galat=[];

/* ═════════ A. halaman stub ═════════ */
{
const ctx=await br.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
const page=await ctx.newPage();
page.on('pageerror',e=>galat.push('A:'+e.message));
await page.goto(BASE+'berkas/uji-filter.html');
const buat=(host,opt)=>page.evaluate(([host,opt])=>{
  const folders=[{id:'a',nama:'Bab 1',parent:null},{id:'b',nama:'Sub 1a',parent:'a'},{id:'c',nama:'Sub 1a-i',parent:'b'},{id:'d',nama:'Bab 2',parent:null}];
  for(let i=0;i<8;i++)folders.push({id:'z'+i,nama:'Lain '+i,parent:null});
  window.DIM=[
    {id:'status',judul:'Status',jenis:'satu',ingat:true,pilihan:[{v:'',t:'Semua'},{v:'fav',t:'★ Favorit'}]},
    {id:'folder',judul:'Folder',jenis:'pohon',ingat:true,pohon:{folders,tanpa:true,hitung:id=>id==='a'?3:null}},
    {id:'warna',judul:'Warna',jenis:'banyak',ingat:true,pilihan:[{v:'m',t:'Merah'},{v:'h',t:'Hijau'},{v:'b',t:'Biru'}]},
    {id:'sem',judul:'Sementara',jenis:'satu',ingat:false,pilihan:[{v:'',t:'Semua'},{v:'x',t:'X'}]}];
  window.UBAH=[];
  window.FM=filterMenu(document.getElementById(host),Object.assign({dimensi:DIM,onUbah:s=>UBAH.push(JSON.stringify(s))},opt||{}));
  return true},[host,opt]);

/* 1. mesin */
const m=await page.evaluate(()=>{
  const dim=[
    {id:'status',jenis:'satu',pilihan:[{v:'fav',t:''}]},
    {id:'folder',jenis:'pohon',pohon:{folders:[{id:'a',nama:'A',parent:null},{id:'b',nama:'B',parent:'a'},{id:'c',nama:'C',parent:'b'},{id:'d',nama:'D',parent:null}],tanpa:true}},
    {id:'warna',jenis:'banyak',pilihan:[{v:'m'},{v:'h'}]}];
  const c=(st,it)=>cocokFilter(st,dim,it),k=filterKosong(dim);
  return {
    kosong:c(k,{}),
    satu:[c({...k,status:'fav'},{status:'fav'}),c({...k,status:'fav'},{status:''}),c({...k,status:'fav'},{status:new Set(['fav','rec'])})],
    pohon3:[c({...k,folder:'a'},{folder:'c'}),c({...k,folder:'b'},{folder:'c'}),c({...k,folder:'c'},{folder:'b'}),c({...k,folder:'a'},{folder:'d'})],
    root:[c({...k,folder:'__root'},{folder:null}),c({...k,folder:'__root'},{folder:'ghaib'}),c({...k,folder:'__root'},{folder:'a'})],
    banyak:[c({...k,warna:['m','h']},{warna:'h'}),c({...k,warna:['m']},{warna:'h'}),c({...k,warna:['m']},{warna:['m','h']})],
    dan:[c({status:'fav',folder:'a',warna:[]},{status:'fav',folder:'b'}),c({status:'fav',folder:'a',warna:[]},{status:'',folder:'b'}),c({status:'fav',folder:'a',warna:['m']},{status:'fav',folder:'b',warna:'h'})]
  }});
ok('mesin: tanpa filter → semua cocok',m.kosong===true);
ok('mesin: dimensi satu (string & Set)',JSON.stringify(m.satu)==='[true,false,true]',JSON.stringify(m.satu));
ok('mesin: pohon 3 tingkat (induk termasuk keturunan)',JSON.stringify(m.pohon3)==='[true,true,false,false]',JSON.stringify(m.pohon3));
ok('mesin: "(tanpa folder)" = tanpa folder / folder tidak ada',JSON.stringify(m.root)==='[true,true,false]',JSON.stringify(m.root));
ok('mesin: banyak = ATAU',JSON.stringify(m.banyak)==='[true,false,true]',JSON.stringify(m.banyak));
ok('mesin: antar-dimensi = DAN',JSON.stringify(m.dan)==='[true,false,false]',JSON.stringify(m.dan));

/* 2. popover */
await buat('h1');
const btn='#h1 .fm-b',pop='#h1 .fm-p';
ok('popover tertutup di awal',await page.locator(pop).isHidden());
await page.click(btn);
ok('klik Filter membuka popover tingkat 1 (4 dimensi)',await page.locator(pop).isVisible()&&(await page.locator(pop+' [data-fm^="d:"]').count())===4);
ok('aria-expanded=true saat terbuka',(await page.getAttribute(btn,'aria-expanded'))==='true');
ok('fokus berpindah ke dalam popover',await page.evaluate(()=>document.querySelector('#h1 .fm-p').contains(document.activeElement)));
await page.click(pop+' [data-fm="d:status"]');
ok('tingkat 2 satu: header ‹ Kembali + radio',await page.locator(pop+' .fm-back').count()===1&&(await page.locator(pop+' [role=menuitemradio]').count())===2);
await page.click(pop+' .fm-back');
ok('‹ Kembali ke tingkat 1',(await page.locator(pop+' [data-fm^="d:"]').count())===4);
await page.click(pop+' [data-fm="d:status"]');
await page.click(pop+' [data-fm="s:fav"]');
ok('memilih nilai (satu) menutup popover + memanggil onUbah',await page.locator(pop).isHidden()&&(await page.evaluate(()=>UBAH.length))===1);
ok('fokus kembali ke tombol setelah menutup',await page.evaluate(()=>document.activeElement===document.querySelector('#h1 .fm-b')));
await page.click(btn);await page.mouse.click(5,300);
ok('ketuk di luar menutup popover',await page.locator(pop).isHidden());
await page.click(btn);await page.keyboard.press('Escape');
ok('Esc menutup popover',await page.locator(pop).isHidden());

/* banyak: tetap terbuka */
await page.click(btn);await page.click(pop+' [data-fm="d:warna"]');
await page.click(pop+' [data-fm="k:m"]');await page.click(pop+' [data-fm="k:b"]');
ok('banyak: kotak centang, popover tetap terbuka',await page.locator(pop).isVisible()&&(await page.locator(pop+' [role=menuitemcheckbox][aria-checked=true]').count())===2);
ok('banyak: state array',await page.evaluate(()=>JSON.stringify(FM.get().warna))==='["m","b"]');
await page.keyboard.press('Escape');

/* pohon */
await page.click(btn);await page.click(pop+' [data-fm="d:folder"]');
ok('pohon: kolom cari muncul bila folder > 8',await page.locator(pop+' .fm-q').count()===1);
ok('pohon: baris "Semua folder" & "(tanpa folder)"',await page.locator(pop+' [data-fm="fa:"]').count()===1&&await page.locator(pop+' [data-fm="fr:"]').count()===1);
ok('pohon: jumlah isi di kanan',(await page.locator(pop+' [data-fm="f:a"] .fm-c').innerText())==='3');
ok('pohon: subfolder tersembunyi sebelum dibuka',await page.locator(pop+' [data-fm="f:b"]').count()===0);
await page.click(pop+' [data-fm="t:a"]');
ok('pohon: ▸ membuka subfolder di tempat (tetap tingkat 2, popover tidak menutup)',await page.locator(pop+' [data-fm="f:b"]').count()===1&&await page.locator(pop).isVisible());
await page.click(pop+' [data-fm="t:b"]');
ok('pohon: 3 tingkat dengan indentasi',await page.evaluate(()=>{const r=n=>document.querySelector('#h1 .fm-p [data-fm="f:'+n+'"]').getBoundingClientRect().left;return r('a')<r('b')&&r('b')<r('c')}));
await page.click(pop+' [data-fm="t:b"]');
ok('pohon: ▾ menutup lagi',await page.locator(pop+' [data-fm="f:c"]').count()===0);
await page.fill(pop+' .fm-q','1a-i');
ok('pohon: hasil cari datar dengan jalur lengkap',(await page.locator(pop+' .fm-l').allInnerTexts()).join('|')==='Bab 1 / Sub 1a / Sub 1a-i');
await page.fill(pop+' .fm-q','');
await page.click(pop+' [data-fm="f:b"]');
ok('pohon: pilih folder menutup popover; state = id folder',await page.locator(pop).isHidden()&&await page.evaluate(()=>FM.get().folder)==='b');

/* 3. chip */
const chip=await page.locator('#h1 .fm-chip').allInnerTexts();
ok('chip: tampil per dimensi aktif (Status/Folder/Warna) dengan jalur folder',chip.length===3&&chip.some(t=>t.startsWith('Status: Favorit'))&&chip.some(t=>t.includes('Folder: Bab 1/Sub 1a'))&&chip.some(t=>t.includes('Warna: Merah, Biru')),JSON.stringify(chip));
ok('chip: Reset tampil bila ≥ 2 chip',await page.locator('#h1 .fm-reset').isVisible());
await page.click('#h1 [data-fm="x:warna"]');
ok('chip: × mencabut satu dimensi saja',await page.evaluate(()=>JSON.stringify(FM.get()))==='{"status":"fav","folder":"b","warna":[],"sem":""}'&&await page.locator('#h1 .fm-chip').count()===2);
await page.click('#h1 [data-fm="c:folder"]');
ok('chip: ketuk badan chip membuka tingkat 2 dimensi itu',await page.locator(pop).isVisible()&&(await page.locator(pop+' .fm-ht').textContent())==='Folder'&&await page.locator(pop+' .fm-tl').count()===1);
ok('pohon: leluhur pilihan sekarang otomatis terbuka & ✓',await page.locator(pop+' [data-fm="f:b"] .fm-ck').innerText()==='✓');
await page.keyboard.press('Escape');
await page.click('#h1 .fm-reset');
ok('Reset menghapus semua',await page.evaluate(()=>JSON.stringify(FM.get()))==='{"status":"","folder":null,"warna":[],"sem":""}'&&await page.locator('#h1 .fm-chip').count()===0&&await page.locator('#h1 .fm-reset').isHidden());
await page.click(btn);
ok('"Hapus filter" tidak ada bila tak ada yang aktif',await page.locator(pop+' [data-fm="hx:"]').count()===0);
await page.keyboard.press('Escape');
await page.evaluate(()=>{FM.hitungan(3,12)});
ok('hitungan: teks "3 dari 12"',(await page.locator('#h1 .fm-n').innerText())==='3 dari 12');
await page.evaluate(()=>{FM.hitungan(12,12)});

/* gaya */
await page.click(btn);
const g=await page.evaluate(()=>{const p=document.querySelector('#h1 .fm-p'),r=document.querySelector('#h1 .fm-p .fm-r'),cs=getComputedStyle(p);
  return {mh:parseFloat(cs.maxHeight),w:p.getBoundingClientRect().width,rh:r.getBoundingClientRect().height,ta:getComputedStyle(r).textAlign,
    scrolls:[...p.querySelectorAll('*')].filter(e=>{const o=getComputedStyle(e).overflowY;return o==='auto'||o==='scroll'}).length,
    cres:p.querySelector('.cres,.cres-item')!==null}});
ok('gaya: tinggi baris 44 px di layar sentuh (pointer:coarse)',Math.round(g.rh)===44,String(g.rh));
ok('gaya: baris rata kiri, max-height ≤ 320 px, lebar ≤ 320 px, tanpa .cres',g.ta==='left'&&g.mh<=320&&g.w<=320.5&&!g.cres,JSON.stringify(g));
ok('gaya: satu area scroll (tidak ada scroll bersarang)',g.scrolls===0);
await page.click(pop+' [data-fm="d:folder"]');
ok('gaya: daftar panjang bisa di-scroll di popover itu saja',await page.evaluate(()=>{const p=document.querySelector('#h1 .fm-p');return p.scrollHeight>p.clientHeight}));
await page.keyboard.press('Escape');

/* buka ke atas */
await buat('h2');
await page.evaluate(()=>document.getElementById('h2').scrollIntoView({block:'end'}));
await page.click('#h2 .fm-b');
const arah=await page.evaluate(()=>{const p=document.querySelector('#h2 .fm-p'),b=document.querySelector('#h2 .fm-b');return {a:p.dataset.arah,pb:p.getBoundingClientRect().bottom,bt:b.getBoundingClientRect().top}});
ok('buka ke ATAS bila ruang bawah < 240 px',arah.a==='atas'&&arah.pb<=arah.bt+1,JSON.stringify(arah));
await page.keyboard.press('Escape');
await page.evaluate(()=>{document.getElementById('h2').innerHTML=''});

/* Esc tidak menutup dialog induk */
await page.evaluate(()=>{document.getElementById('dlgx').showModal()});
await buat('h3');
await page.click('#h3 .fm-b');
await page.keyboard.press('Escape');
ok('Esc saat popover terbuka TIDAK menutup dialog induk',await page.evaluate(()=>document.getElementById('dlgx').open)&&await page.locator('#h3 .fm-p').isHidden());
await page.keyboard.press('Escape');
ok('Esc berikutnya (popover tertutup) menutup dialog',!(await page.evaluate(()=>document.getElementById('dlgx').open)));
await page.evaluate(()=>{document.getElementById('h3').innerHTML=''});

/* 4. ingatan */
const ing=await page.evaluate(()=>{
  const dim=[
    {id:'status',judul:'Status',jenis:'satu',ingat:true,pilihan:[{v:'',t:'Semua'},{v:'fav',t:'F'}]},
    {id:'stf',judul:'S2',jenis:'satu',ingat:v=>v===''||v==='fav',pilihan:[{v:'',t:'Semua'},{v:'on',t:'On'},{v:'fav',t:'F'}]},
    {id:'folder',judul:'Folder',jenis:'pohon',ingat:true,pohon:{folders:[{id:'a',nama:'A',parent:null}],tanpa:true}},
    {id:'sem',judul:'Sem',jenis:'satu',ingat:false,pilihan:[{v:'',t:'Semua'},{v:'x',t:'X'}]}];
  localStorage.clear();window.__pref={};
  const r={};
  filterTulis('C1','sidebar',dim,{status:'fav',stf:'on',folder:'a',sem:'x'});
  r.kunci=Object.keys(localStorage).filter(k=>k.startsWith('editor.filter.'));
  r.isi=JSON.parse(localStorage.getItem('editor.filter.C1.sidebar'));
  r.baca=filterBaca('C1','sidebar',dim);
  r.cerita2=filterBaca('C2','sidebar',dim);
  r.tuan2=filterBaca('C1','pilih-bagian',dim);
  filterTulis('C1','pilih-bagian',dim,{status:'',stf:'fav',folder:'__root',sem:''});
  r.beda=[JSON.parse(localStorage.getItem('editor.filter.C1.pilih-bagian')),JSON.parse(localStorage.getItem('editor.filter.C1.sidebar')).status];
  /* nilai tidak valid dibuang diam-diam */
  localStorage.setItem('editor.filter.C3.sidebar',JSON.stringify({status:'ngawur',folder:'sudah-dihapus',dimensiAsing:'x',stf:'fav',sem:'x'}));
  r.bersih=filterBaca('C3','sidebar',dim);
  localStorage.setItem('editor.filter.C4.sidebar','{rusak');
  r.rusak=filterBaca('C4','sidebar',dim);
  /* mode tidak */
  window.__pref.ingatFilter='tidak';
  const n={g:0,s:0,r:0},G=Storage.prototype.getItem,S=Storage.prototype.setItem,R=Storage.prototype.removeItem;
  Storage.prototype.getItem=function(k){if(String(k).startsWith('editor.filter.'))n.g++;return G.call(this,k)};
  Storage.prototype.setItem=function(k,v){if(String(k).startsWith('editor.filter.'))n.s++;return S.call(this,k,v)};
  Storage.prototype.removeItem=function(k){if(String(k).startsWith('editor.filter.'))n.r++;return R.call(this,k)};
  r.tidakBaca=filterBaca('C1','sidebar',dim);filterTulis('C9','sidebar',dim,{status:'fav'});
  r.tidakSentuh=n;
  Storage.prototype.getItem=G;Storage.prototype.setItem=S;Storage.prototype.removeItem=R;
  window.__pref={};
  /* lewat filterMenu: kunci + onUbah */
  localStorage.clear();
  const h=document.createElement('div');document.body.appendChild(h);
  const fm=filterMenu(h,{dimensi:dim,kunci:{cerita:'C5',tuan:'skrip-bagian'}});
  h.querySelector('.fm-b').click();h.querySelector('[data-fm="d:status"]').click();h.querySelector('[data-fm="s:fav"]').click();
  r.viaMenu=localStorage.getItem('editor.filter.C5.skrip-bagian');
  const h2=document.createElement('div');document.body.appendChild(h2);
  r.muat=filterMenu(h2,{dimensi:dim,kunci:{cerita:'C5',tuan:'skrip-bagian'}}).get().status;
  return r});
ok('ingatan: kunci editor.filter.<cerita>.<tuanRumah>, hanya dimensi ingat:true',JSON.stringify(m.x)!=='' && JSON.stringify(ing.kunci)==='["editor.filter.C1.sidebar"]'&&JSON.stringify(ing.isi)==='{"status":"fav","folder":"a"}',JSON.stringify(ing.isi));
ok('ingatan: dibaca kembali (ingat:false tidak ikut, ingat fungsi menolak nilai "on")',ing.baca.status==='fav'&&ing.baca.folder==='a'&&ing.baca.sem===''&&ing.baca.stf==='',JSON.stringify(ing.baca));
ok('ingatan: terpisah per cerita dan per tuan rumah',ing.cerita2.status===''&&ing.tuan2.status===''&&ing.beda[0].stf==='fav'&&ing.beda[0].folder==='__root'&&ing.beda[1]==='fav');
ok('ingatan: nilai tidak valid (folder dihapus, dimensi asing, nilai tak dikenal) dibuang diam-diam',ing.bersih.status===''&&ing.bersih.folder===null&&ing.bersih.stf==='fav'&&ing.bersih.sem===''&&!('dimensiAsing' in ing.bersih),JSON.stringify(ing.bersih));
ok('ingatan: JSON rusak diabaikan tanpa galat',ing.rusak.status==='');
ok('ingatan: mode "tidak" tidak membaca & tidak menulis & tidak menghapus localStorage',ing.tidakBaca.status===''&&JSON.stringify(ing.tidakSentuh)==='{"g":0,"s":0,"r":0}',JSON.stringify(ing.tidakSentuh));
ok('ingatan: lewat filterMenu (kunci) tersimpan saat memilih dan dimuat saat dibuat ulang',ing.viaMenu==='{"status":"fav"}'&&ing.muat==='fav');
await ctx.close();
}

/* ═════════ B. aplikasi asli ═════════ */
{
const ctx=await br.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
const page=await ctx.newPage();
page.on('pageerror',e=>galat.push('B:'+e.message));
await page.goto(BASE+'index.html');
await page.waitForSelector('[data-a=demo]');
await page.click('[data-a=demo]');await page.waitForTimeout(300);
await page.click('[data-a=open]');await page.waitForTimeout(400);
const sid=await page.evaluate(()=>S().id);
const bukaCerita=async()=>{await page.reload();await page.waitForSelector('[data-a=open]');await page.click('[data-a=open]');await page.waitForSelector('#edfbar .fm-b');await page.waitForTimeout(400)};
const ids=await page.evaluate(()=>{const s=S();return {n:s.passages.length,bab:s.chapters.map(c=>({id:c.id,t:c.title,par:c.parent||null,n:s.passages.filter(p=>p.chapter===c.id).length}))}});

/* data bertingkat untuk uji sidebar: sub-bab di bawah Bab 2 */
const sub=await page.evaluate(()=>{const s=S(),b2=s.chapters.find(c=>c.title.startsWith('Bab 2'));
  s.chapters.push({id:'subx',title:'Sub dalam',parent:b2.id});
  const p=s.passages.find(p=>p.chapter===b2.id);const q={id:'pq1',title:'Bagian sub',content:'x',chapter:'subx',choices:[]};s.passages.push(q);
  const b3=s.chapters.find(c=>c.title.startsWith('Bab 3')),p3=s.passages.find(p=>p.chapter===b3.id);
  p3.fav=true;q.fav=true;save();render();return {b2:b2.id,b3:b3.id,p3:p3.id,favTotal:s.passages.filter(p=>p.fav).length}});
await page.waitForTimeout(300);

/* bar */
ok('Editor: satu bar (cari + tombol Filter) di atas daftar panel utama',await page.locator('#edfbar .edq').count()===1&&await page.locator('#edfbar .fm-b').count()===1);
ok('Editor: tombol Filter tepat di bawah kolom cari',await page.evaluate(()=>{const q=document.querySelector('#edfbar .edq').getBoundingClientRect(),b=document.querySelector('#edfbar .fm-b').getBoundingClientRect();return b.top>=q.bottom-1&&b.top-q.bottom<24}));
await page.click('#edfbar .fm-b');
ok('Editor: popover hanya dimensi Status (tanpa dimensi Folder)',(await page.locator('#edfbar .fm-p [data-fm^="d:"]').count())===1&&(await page.locator('#edfbar .fm-p [data-fm="d:status"]').count())===1);
await page.click('#edfbar [data-fm="d:status"]');await page.click('#edfbar [data-fm="s:fav"]');
await page.waitForTimeout(200);
const fav=await page.evaluate(()=>({cards:document.querySelectorAll('#edbody .card').length,folders:[...document.querySelectorAll('#edbody .folder-card b')].map(e=>e.textContent),n:document.querySelector('#edfbar .fm-n')?.textContent,chip:document.querySelector('#edfbar .fm-chip')?.textContent}));
ok('Editor: root hanya menampilkan bab yang punya bagian cocok; kartu bagian tanpa bab tersaring',fav.cards===0&&fav.folders.length===2,JSON.stringify(fav));
ok('Editor: "n dari m" dari seluruh cerita + chip tampil',fav.n==='2 dari 11'&&/Status: Favorit/.test(fav.chip),JSON.stringify(fav));
const sb=await page.evaluate(()=>[...document.querySelectorAll('.ed-side .sb-item')].map(e=>(e.querySelector('.sb-label')?.textContent||'')+'='+(e.querySelector('.cnt')?.textContent||'')));
ok('Sidebar: bab tanpa bagian cocok disembunyikan, induk (Bab 2) tetap tampil karena subbab cocok, jumlah = jumlah cocok',JSON.stringify(sb)===JSON.stringify(['Semua bab=','Bab 2: Di Dalam=','Sub dalam=1','Bab 3: Tingkat Lanjut=1']),JSON.stringify(sb));

/* masuk ke bab yang kosong akibat filter: edPath aktif tidak hilang */
const babKosong=ids.bab[0];
await page.evaluate(id=>{edPath=id;render()},babKosong.id);await page.waitForTimeout(300);
const kosong=await page.evaluate(()=>({pesan:document.querySelector('#edbody .ed-kosong')?.textContent,aktif:document.querySelector('.ed-side .sb-item.on .sb-label')?.textContent,cnt:document.querySelector('#edbody .cnt')?.textContent}));
ok('Di dalam bab tanpa hasil: pesan "Tidak ada bagian yang cocok."',kosong.pesan==='Tidak ada bagian yang cocok.',JSON.stringify(kosong));
ok('Sidebar: bab aktif (edPath) tidak dihapus dari tampilan walau kosong',kosong.aktif===babKosong.t,JSON.stringify(kosong));
await page.evaluate(()=>{edPath=null;render()});await page.waitForTimeout(300);

/* ingatan editor: render ulang & muat ulang halaman */
ok('Editor: filter terlihat lagi setelah render ulang (state bar bertahan)',await page.locator('#edfbar .fm-chip').count()===1);
const tersimpan=await page.evaluate(sid=>localStorage.getItem('editor.filter.'+sid+'.sidebar'),sid);
ok('Editor: filter diingat di kunci editor.filter.<cerita>.sidebar',tersimpan==='{"status":"fav"}',String(tersimpan));
await bukaCerita();
ok('Editor: filter diingat setelah muat ulang halaman (chip + daftar tersaring)',await page.locator('#edfbar .fm-chip').count()===1&&await page.locator('#edbody .folder-card').count()===2);

/* cari + status digabung, kolom cari tidak kehilangan fokus */
await page.fill('#edfbar .edq','Bagian sub');
await page.waitForTimeout(150);
const gb=await page.evaluate(()=>({f:document.activeElement.className,n:document.querySelector('#edfbar .fm-n')?.textContent,sb:[...document.querySelectorAll('.ed-side .sb-label')].map(e=>e.textContent)}));
ok('Cari + Status = DAN; tidak render ulang penuh (fokus tetap di kolom cari)',gb.f.includes('edq')&&gb.n==='1 dari 11'&&JSON.stringify(gb.sb)===JSON.stringify(['Semua bab','Bab 2: Di Dalam','Sub dalam']),JSON.stringify(gb));
await page.fill('#edfbar .edq','');
await page.click('#edfbar [data-fm="x:status"]');await page.waitForTimeout(150);
ok('Chip ×: filter dicabut, semua bab tampil lagi, "n dari m" hilang',await page.locator('#edbody .folder-card').count()===3&&await page.locator('#edfbar .fm-n').isHidden());
ok('Chip ×: kunci ingatan dibersihkan',await page.evaluate(sid=>localStorage.getItem('editor.filter.'+sid+'.sidebar'),sid)===null);

/* Terakhir dibuka */
await page.evaluate(s=>{recentPush('i',S().id,'pq1')},sid);
await page.click('#edfbar .fm-b');await page.click('#edfbar [data-fm="d:status"]');await page.click('#edfbar [data-fm="s:rec"]');await page.waitForTimeout(150);
ok('Terakhir dibuka: hanya bagian di riwayat',await page.evaluate(()=>document.querySelector('#edfbar .fm-n')?.textContent)==='1 dari 11');
await page.click('#edfbar [data-fm="x:status"]');

/* ★ di kartu */
await page.evaluate(id=>{edPath=id;render()},sub.b3);await page.waitForTimeout(300);
const kartuId=await page.evaluate(()=>document.querySelector('#edbody .card .ed-fav').dataset.id);
const sebelum=await page.evaluate(id=>({fav:!!P(S(),id).fav}),kartuId);
await page.evaluate(()=>{window.__saveN=0;const o=save;save=function(){window.__saveN++;return o.apply(this,arguments)}});
const tgt=await page.locator('#edbody .card .ed-fav').first();
const bb=await tgt.boundingBox();
ok('★ di kartu: ukuran sentuh ≥ 44 px',bb.width>=43.5&&bb.height>=43.5,JSON.stringify(bb));
await tgt.click();await page.waitForTimeout(200);
const sesudah=await page.evaluate(id=>({fav:!!P(S(),id).fav,dlg:document.getElementById('dlg').open,saveN:window.__saveN}),kartuId);
ok('★ di kartu: toggle p.fav + save() terpanggil',sesudah.fav===!sebelum.fav&&sesudah.saveN>=1,JSON.stringify([sebelum,sesudah]));
ok('★ di kartu: TIDAK membuka dialog bagian',sesudah.dlg===false);
ok('★ di kartu: tombol ikut berubah (aria-pressed)',await page.locator('#edbody .card .ed-fav').first().getAttribute('aria-pressed')===String(sesudah.fav));
await page.locator('#edbody .card .ed-fav').first().click();await page.waitForTimeout(100);
ok('★ di kartu: toggle kedua mengembalikan',await page.evaluate(id=>!!P(S(),id).fav,kartuId)===sebelum.fav);

/* dialog bagian: kotak Favorit + daftar skrip + filter */
await page.evaluate(id=>{edPath=id;render()},sub.b3);await page.waitForTimeout(300);
await page.click('[data-a=ep]');await page.waitForTimeout(300);
ok('Ubah bagian: daftar skrip memakai sistem filter baru (tombol Filter + chip)',await page.locator('#dlg #rfb .fm-b').count()===1&&await page.locator('#dlg #pfav').count()===1);
await page.click('#dlg #rfb .fm-b');
const dimSkrip=await page.locator('#dlg #rfb .fm-p [data-fm^="d:"]').allInnerTexts();
ok('Ubah bagian: dimensi Status + Folder',dimSkrip.length===2&&dimSkrip[0].startsWith('Status')&&dimSkrip[1].startsWith('Folder'),JSON.stringify(dimSkrip));
await page.click('#dlg #rfb [data-fm="d:status"]');
await page.click('#dlg #rfb [data-fm="s:on"]');
ok('Ubah bagian: status Tercentang tersaring & tidak diingat',await page.evaluate(sid=>localStorage.getItem('editor.filter.'+sid+'.skrip-bagian'),sid)===null&&await page.locator('#dlg #rfb .fm-chip').count()===1);
await page.click('#dlg #rfb [data-fm="x:status"]');
await page.click('#dlg #rfb .fm-b');await page.click('#dlg #rfb [data-fm="d:status"]');await page.click('#dlg #rfb [data-fm="s:fav"]');
ok('Ubah bagian: status ★ Favorit diingat (kunci skrip-bagian)',await page.evaluate(sid=>localStorage.getItem('editor.filter.'+sid+'.skrip-bagian'),sid)==='{"status":"fav"}');
await page.click('#dlg [data-a=dx]');
await page.click('[data-a=ep]');await page.waitForTimeout(300);
ok('Ubah bagian: filter diingat saat dialog dibuka lagi (chip + daftar tersaring + "n dari m")',await page.locator('#dlg #rfb .fm-chip').count()===1&&await page.locator('#dlg #rfb .fm-n').isVisible());
/* klik di dalam popover tidak memicu "simpan?" dari dialog-luar.js */
await page.evaluate(()=>{prefTulis('luarDialog','tanya')});
await page.click('#dlg #rfb .fm-b');
const kotak=await page.evaluate(()=>{const p=document.querySelector('#dlg #rfb .fm-p').getBoundingClientRect(),d=document.getElementById('dlg').getBoundingClientRect();return {pl:p.left>=d.left-1,pr:p.right<=d.right+1}});
await page.click('#dlg #rfb [data-fm="d:status"]');
ok('Ketuk di dalam popover tidak memunculkan pertanyaan "simpan?" dan dialog tetap terbuka',await page.evaluate(()=>!document.getElementById('dlgKeluar')?.open&&document.getElementById('dlg').open));
ok('Popover tidak terpotong di sisi kiri/kanan dialog',kotak.pl&&kotak.pr,JSON.stringify(kotak));
await page.keyboard.press('Escape');
ok('Esc di popover tidak menutup dialog Ubah bagian',await page.evaluate(()=>document.getElementById('dlg').open));
await page.evaluate(()=>{const d=document.getElementById('dlg');if(d.open)d.close()});

/* pemilih bagian (Pilihan cerita) */
await page.click('[data-a=ch]');await page.waitForTimeout(300);
await page.click('#dlg .tjb');await page.waitForTimeout(200);
ok('Pilihan cerita: pemilih punya tombol Filter dan 2 dimensi (Status, Bab)',await page.locator('#dlg .pbf .fm-b').count()===1);
await page.click('#dlg .pbf .fm-b');
const dm=await page.locator('#dlg .pbf .fm-p [data-fm^="d:"]').allInnerTexts();
ok('Pemilih: dimensi Status + Bab',dm.length===2,JSON.stringify(dm));
await page.click('#dlg .pbf [data-fm="d:status"]');
ok('Pemilih: status Semua/★ Favorit/Terakhir dibuka',(await page.locator('#dlg .pbf .fm-p [role=menuitemradio]').allInnerTexts()).map(t=>t.replace(/✓/g,'').trim()).join('|')==='Semua bagian|★ Favorit|Terakhir dibuka');
await page.click('#dlg .pbf [data-fm="s:fav"]');
const tn=await page.evaluate(()=>({baris:document.querySelectorAll('#dlg .pbl [data-p]:not([data-p=""])').length,fav:document.querySelectorAll('#dlg .pbl [data-p] [data-f]').length}));
ok('Pemilih: ★ Favorit menyaring daftar; kunci pilih-bagian tersimpan',tn.baris>=1&&await page.evaluate(sid=>localStorage.getItem('editor.filter.'+sid+'.pilih-bagian'),sid)==='{"status":"fav"}',JSON.stringify(tn));
await page.click('#dlg .pbf [data-fm="c:status"]');
ok('Pemilih: ketuk badan chip membuka tingkat 2',(await page.locator('#dlg .pbf .fm-ht').textContent())==='Status');
await page.keyboard.press('Escape');
await page.click('#dlg .pbf [data-fm="x:status"]');
await page.click('#dlg .pbf .fm-b');await page.click('#dlg .pbf [data-fm="d:folder"]');
ok('Pemilih: dimensi Bab memakai pohon ("Semua folder", "(tanpa folder)")',await page.locator('#dlg .pbf [data-fm="fr:"]').count()===1);
await page.keyboard.press('Escape');
await page.evaluate(()=>{const d=document.getElementById('dlg');if(d.open)d.close()});

/* Setting: Ingat filter */
await page.evaluate(()=>{prefDlg()});await page.waitForTimeout(150);
ok('Setting: opsi "Ingat filter" ada di Preferensi (bawaan = ya)',await page.locator('#dlg #pf2').count()===1&&await page.locator('#dlg #pf2').inputValue()==='ya');
await page.selectOption('#dlg #pf2','tidak');await page.click('#dlg [data-a=ds]');await page.waitForTimeout(300);
ok('Setting: tersimpan di editor.pref.ingatFilter = tidak',await page.evaluate(()=>localStorage.getItem('editor.pref.ingatFilter'))==='tidak');
await page.evaluate(sid=>localStorage.setItem('editor.filter.'+sid+'.sidebar','{"status":"fav"}'),sid);
await bukaCerita();
ok('Mode "tidak": setiap tempat mulai tanpa filter, data lama tidak dihapus',await page.locator('#edfbar .fm-chip').count()===0&&await page.evaluate(sid=>localStorage.getItem('editor.filter.'+sid+'.sidebar'),sid)==='{"status":"fav"}');
await page.evaluate(()=>localStorage.removeItem('editor.pref.ingatFilter'));
await ctx.close();
}

/* ═════════ 7. nama global ganda & galat halaman ═════════ */
{
const html=fs.readFileSync('index.html','utf8');
const src=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(s=>!s.startsWith('http'));
const dekl=new Map(),ganda=[];
for(const f of src){
  if(f==='editor/ekspor.js')continue; /* berisi kode boot game ekspor di dalam template literal (function render, dst.): bukan deklarasi global editor */
  const t=fs.readFileSync(f,'utf8');
  for(const m of t.matchAll(/^(?:async\s+)?(?:function\*?\s+([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/gm)){
    const n=m[1]||m[2];if(dekl.has(n)&&dekl.get(n)!==f)ganda.push(n+' ('+dekl.get(n)+' & '+f+')');else dekl.set(n,f);
  }
}
ok('tidak ada nama tingkat atas ganda antar berkas',ganda.length===0,ganda.join('; '));
ok('tidak ada galat halaman (pageerror)',galat.length===0,galat.join('; '));
const player=fs.readFileSync('editor/ekspor.js','utf8');
ok('tidak ada berkas filter di BERKAS_PLAYER',!/filter/.test((player.match(/BERKAS_PLAYER[\s\S]{0,300}/)||[''])[0]));
const pl=['player/mesin.js','player/dsl.js','player/player.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
ok('player/ tidak memakai apa pun dari filter',!/filterMenu|cocokFilter|turunanFolder|edFilter/.test(pl));
}
await br.close();
console.log(gagal?`\n${gagal} GAGAL`:'\nSEMUA LULUS');
process.exit(gagal?1:0);
