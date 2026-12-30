/* Uji media + slot simpan: suara latar (satu pemutar, tidak mulai ulang tiap klik, berhenti di bagian tanpa suara, tombol bisu),
   ikut terbungkus ke game ekspor, dan jumlah slot diatur "slot = N". Jalankan: server 8765 di folder proyek, lalu `node berkas/uji-media.mjs`. */
import { createRequire } from 'module';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
/* WAV hening 0,3 detik, 8 kHz mono 8-bit */
const n=2400,buf=Buffer.alloc(44+n,128);buf.write('RIFF',0);buf.writeUInt32LE(36+n,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(8000,24);buf.writeUInt32LE(8000,28);buf.writeUInt16LE(1,32);buf.writeUInt16LE(8,34);buf.write('data',36);buf.writeUInt32LE(n,40);
const wavB64=buf.toString('base64');
const br=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ed=await br.newPage();const gE=[];ed.on('pageerror',e=>gE.push(e.message));
await ed.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
await ed.goto(BASE+'index.html');await ed.waitForTimeout(800);
const html=await ed.evaluate(async(b64)=>{
  const blob=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'audio/wav'});
  const s={version:'1.2',id:'med',title:'Media',awal:'slot = 5',chapters:[{id:'c1',title:'B'}],folders:[],files:[],
    passages:[
      {id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,content:'Bagian satu',suara:'musik',choices:[{id:'a',text:'Ke dua',to:'p2'}]},
      {id:'p2',title:'Dua',chapter:'c1',x:0,y:0,content:'Bagian dua',suara:'musik',choices:[{id:'b',text:'Ke tiga',to:'p3'}]},
      {id:'p3',title:'Tiga',chapter:'c1',x:0,y:0,content:'Bagian tiga tanpa suara',choices:[]}]};
  db.stories.push(s);
  await tambahAset('med','musik',blob);
  inlineJanji.delete('med');await inlineSiap('med');
  return await bangunGame(denganInline({...s,menuUtama:false}));
},wavB64);
/* ── tiga saluran suara dengan volume sendiri ── */
{const html3=await ed.evaluate(async b64=>{
    const blob=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'audio/wav'});
    const s={version:'1.2',id:'sal',title:'Saluran',menuUtama:false,awal:'',chapters:[{id:'c1',title:'B'}],folders:[],files:[],
      passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,content:'Satu',suara:'musik',choices:[{id:'a',text:'Ke dua',to:'p2'}]},
        {id:'p2',title:'Dua',chapter:'c1',x:0,y:0,content:'Dua',suara:'musik',bunyi:'pintu',ucapan:'sapa',choices:[]}]};
    db.stories.push(s);for(const id of ['musik','pintu','sapa'])await tambahAset('sal',id,blob);
    inlineJanji.delete('sal');await inlineSiap('sal');return await bangunGame(denganInline(s))},wavB64);
  const q=await br.newPage({viewport:{width:390,height:780}});const gq=[];q.on('pageerror',e=>gq.push(e.message));
  await q.addInitScript(()=>{const A=window.Audio;window.__bunyi=[];window.Audio=function(){const a=new A();window.__bunyi.push(a);return a}});
  await q.route(BASE+'saluran.html',r=>r.fulfill({contentType:'text/html',body:html3}));await q.goto(BASE+'saluran.html');await q.waitForTimeout(600);
  ok('Saluran: di bagian tanpa efek/ucapan hanya musik yang dibuat',await q.evaluate(()=>__bunyi.length===1&&__bunyi[0].loop));
  await q.click('button.ch');await q.waitForTimeout(700);
  const v=()=>q.evaluate(()=>__bunyi.map(a=>[a.loop?1:0,a.volume].join(':')).join());
  ok('Saluran: efek dan ucapan diputar sekali dengan volume bawaan sendiri; musik tidak diulang',await v()==='1:0.6,0:0.8,0:1',await v());
  await q.click('[data-a="ly-buka"][data-id="menu"] >> nth=0');await q.click('dialog button:has-text("Pengaturan")');
  const teks=await q.textContent('#dlg');
  ok('Saluran: pengaturan punya volume musik, efek, dan suara terpisah',/Volume musik/.test(teks)&&/Volume efek/.test(teks)&&/Volume suara/.test(teks));
  const tekan=(judul,n)=>q.evaluate(([j,n])=>{const d=document.getElementById('dlg'),semua=[...d.querySelectorAll('*')],t=semua.find(e=>!e.children.length&&e.textContent===j),b=semua.slice(semua.indexOf(t)).filter(e=>e.tagName==='BUTTON'&&e.textContent.trim()===n)[0];b.click()},[judul,n]);
  await tekan('Volume efek','20');await q.waitForTimeout(150);
  ok('Saluran: mengubah volume efek hanya mengubah efek',await v()==='1:0.6,0:0.2,0:1',await v());
  await tekan('Volume suara','0');await tekan('Volume musik','100');await q.waitForTimeout(150);
  ok('Saluran: volume suara dan musik terpisah dan tersimpan',await v()==='1:1,0:0.2,0:0'&&await q.evaluate(()=>[localStorage.getItem('divonel-atur-volume'),localStorage.getItem('divonel-atur-volume-efek'),localStorage.getItem('divonel-atur-volume-suara')].join()==='100,20,0'),await v());
  ok('Saluran: tanpa galat JavaScript',!gq.length,gq.join('|'));await q.close()}
ok('Ekspor: HTML terbangun dan membawa data audio',typeof html==='string'&&/data:audio\/wav;base64,/.test(html));
const g=await br.newPage({viewport:{width:390,height:780}});const gG=[];g.on('pageerror',e=>gG.push(e.message));
await g.route(BASE+'game-uji.html',r=>r.fulfill({contentType:'text/html',body:html}));await g.goto(BASE+'game-uji.html');await g.waitForTimeout(700);
ok('Suara: pemutar dibuat di bagian bersuara',await g.evaluate(()=>!!(suara.el&&suara.id==='musik'&&suara.el.loop)));
ok('Suara: tombol 🔊 tampil karena cerita memakai suara',await g.locator('button[data-a="bisu"]').count()===1);
await g.evaluate(()=>{window.__e=suara.el});
await g.click('button.ch:has-text("Ke dua")');await g.waitForTimeout(500);
ok('Suara: pindah ke bagian yang memakai suara sama TIDAK membuat pemutar baru (musik tidak mulai ulang)',await g.evaluate(()=>suara.el===window.__e&&suara.id==='musik'));
await g.click('button[data-a="bisu"]');await g.waitForTimeout(200);
ok('Suara: tombol bisu menjeda dan mengganti ikon',await g.evaluate(()=>suara.el.paused===true)&&/🔇/.test(await g.locator('button[data-a="bisu"]').textContent()));
await g.click('button[data-a="bisu"]');await g.waitForTimeout(300);
ok('Suara: tombol bisu kedua memutar lagi',await g.evaluate(()=>suara.el.paused===false));
await g.click('button.ch:has-text("Ke tiga")');await g.waitForTimeout(500);
ok('Suara: bagian tanpa suara menghentikan musik',await g.evaluate(()=>suara.el===null&&suara.id===null));
/* slot */
await g.click('button[data-a="sv"]');await g.waitForTimeout(300);
const kartu=await g.$$eval('dialog .card',c=>c.length);
ok('Slot: "slot = 5" di Nilai awal menghasilkan 5 slot simpan manual',kartu===5,String(kartu));
await g.click('dialog .card[data-tanda="5"]');await g.waitForTimeout(300);
ok('Slot: menyimpan ke slot 5 berhasil',await g.evaluate(()=>!!localStorage.getItem('cerita-save-med-5')));
await g.click('button[data-a="ld"]');await g.waitForTimeout(300);
ok('Slot: dialog muat menampilkan 5 slot + otomatis',await g.$$eval('dialog .card',c=>c.length)===6);
await g.evaluate(()=>document.querySelector('dialog').close());
/* gudang bisa diganti: simpanan masuk ke objek pengganti, bukan localStorage */
await g.evaluate(()=>{window.__m={};window.__g=gudang;gudang={baca:k=>(k in __m?__m[k]:null),tulis:(k,v)=>{__m[k]=v},hapus:k=>{delete __m[k]}}});
await g.click('button[data-a="sv"]');await g.waitForTimeout(200);await g.click('dialog .card[data-tanda="2"]');await g.waitForTimeout(300);
ok('Gudang: simpanan masuk ke penyimpanan pengganti, bukan localStorage',await g.evaluate(()=>!!__m['cerita-save-med-2']&&!localStorage.getItem('cerita-save-med-2')));
await g.evaluate(()=>{gudang=window.__g});
/* penyimpanan penuh */
await g.evaluate(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){const e=new Error('penuh');e.name='QuotaExceededError';throw e};window.__o=o});
await g.click('button[data-a="sv"]');await g.waitForTimeout(200);await g.click('dialog .card[data-tanda="1"]');await g.waitForTimeout(300);
const toast=await g.evaluate(()=>document.getElementById('toast')&&document.getElementById('toast').textContent);
ok('Penyimpanan penuh: pesan jelas (bukan sekadar gagal)',/Penyimpanan browser penuh/.test(toast||''),toast);
await g.evaluate(()=>{Storage.prototype.setItem=window.__o});
/* layar sebagai data: menu, halaman slot, layar buatan cerita (menimpa templat), aksi ubahNilai/pindahKe dengan undo */
const html2=await ed.evaluate(async()=>{
  const s={version:'1.2',id:'lay',title:'Layar',awal:'slot = 8\nskor = 1',chapters:[{id:'c1',title:'B'}],folders:[],files:[],
    layar:{menu:{akar:{tipe:'jendela',judul:'Menu Rahasia',isi:[{tipe:'teks',teks:'Skor kini {skor}'},{tipe:'tombol',label:'Naik skor',aksi:{aksi:'ubahNilai',kunci:'skor',nilai:'9'}},{tipe:'tombol',label:'Ke bagian dua',aksi:{aksi:'pindahKe',id:'p2'}},{tipe:'tombol',label:'Simpan',aksi:{aksi:'bukaLayar',id:'simpan'}},{tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}}},
    passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,content:'Bagian satu',choices:[]},{id:'p2',title:'Dua',chapter:'c1',x:0,y:0,content:'Bagian dua',choices:[]}]};
  db.stories.push(s);inlineJanji.delete('lay');await inlineSiap('lay');return await bangunGame(denganInline({...s,menuUtama:false}));
});
await g.unroute(BASE+'game-uji.html');await g.route(BASE+'game-uji2.html',r=>r.fulfill({contentType:'text/html',body:html2}));await g.goto(BASE+'game-uji2.html');await g.waitForTimeout(600);
await g.click('button[data-a="ly-buka"]');await g.waitForTimeout(300);
ok('Layar: cerita menimpa layar menu templat (judul "Menu Rahasia", teks berikatan nilai "Skor kini 1")',/Menu Rahasia/.test(await g.textContent('dialog h2'))&&/Skor kini 1/.test(await g.textContent('dialog')));
await g.click('dialog button:has-text("Naik skor")');await g.waitForTimeout(300);
ok('Layar: aksi ubahNilai mengubah nilai game',await g.evaluate(()=>eng.inti.status.baca('skor')===9));
await g.click('button[data-a="ly-buka"]');await g.waitForTimeout(300);
await g.click('dialog button:has-text("Ke bagian dua")');await g.waitForTimeout(300);
ok('Layar: aksi pindahKe memindahkan bagian',await g.evaluate(()=>eng.inti.tampilan().scene==='p2')&&/Bagian dua/.test(await g.textContent('#app')));
await g.click('button:has-text("← Kembali")');await g.waitForTimeout(200);await g.click('button:has-text("← Kembali")');await g.waitForTimeout(200);
ok('Layar: langkah dari layar bisa dimundurkan (kembali ke bagian satu dan skor 1)',await g.evaluate(()=>eng.inti.tampilan().scene==='p1'&&eng.inti.status.baca('skor')===1));
await g.click('button[data-a="ly-buka"]');await g.waitForTimeout(200);await g.click('dialog button:has-text("Simpan")');await g.waitForTimeout(300);
ok('Layar: bukaLayar dari menu membuka layar simpan; 8 slot = 2 halaman, halaman 1 memuat 6 kartu',/Simpan permainan/.test(await g.textContent('dialog h2'))&&await g.$$eval('dialog .card',c=>c.length)===6&&/Halaman 1 dari 2/.test(await g.textContent('dialog')));
await g.click('dialog button:has-text("›")');await g.waitForTimeout(250);
ok('Layar: tombol halaman berikutnya menampilkan slot 7 dan 8',/Halaman 2 dari 2/.test(await g.textContent('dialog'))&&await g.$$eval('dialog .card',c=>c.length)===2&&await g.locator('dialog .card[data-tanda="7"]').count()===1);
await g.click('dialog .card[data-tanda="7"]');await g.waitForTimeout(300);
ok('Layar: menyimpan dari halaman 2 masuk ke slot 7',await g.evaluate(()=>!!localStorage.getItem('cerita-save-lay-7')));
await g.click('button[data-a="ly-buka"]');await g.waitForTimeout(200);await g.click('dialog button:has-text("Tutup")');await g.waitForTimeout(200);
ok('Layar: tutupLayar menutup dialog',await g.evaluate(()=>!document.querySelector('dialog').open));
/* editor: pemilih suara + dipakai oleh */
const e2=await ed.evaluate(()=>{const s=db.stories.find(x=>x.id==='med');return {dipakai:ideAsetDipakai(s,'musik').length,aset:Object.keys(s.aset||{})}});
ok('Editor: aset audio terhitung "dipakai" oleh bagian yang memakai suara',e2.dipakai===2,JSON.stringify(e2));
const e3=await ed.evaluate(async()=>{const s=db.stories.find(x=>x.id==='med');const d=document.createElement('div');d.id='ide-sua';document.body.appendChild(d);ideSuaraPasang(s,s.passages[0]);const chips=[...d.querySelectorAll('button')].map(b=>b.textContent.trim()+(b.classList.contains('on')?'*':''));const u=await kaitSuara('med','musik');return{chips,blob:String(u).startsWith('blob:')}});
ok('Editor: pemilih suara menampilkan "Tanpa suara" + aset audio, yang terpilih ditandai',e3.chips.length===2&&/musik\*$/.test(e3.chips[1]),JSON.stringify(e3));
ok('Editor: Play di editor mendapat URL blob dari aset audio (kaitSuara)',e3.blob);
ok('Tanpa galat JavaScript',gE.length+gG.length===0,[...gE,...gG].join('|'));
await br.close();console.log(gagal?`\n${gagal} GAGAL`:'\nSemua lulus');process.exit(gagal?1:0);
