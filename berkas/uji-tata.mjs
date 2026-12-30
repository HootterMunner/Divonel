/* Uji tata letak layar di GAME HASIL EKSPOR: dialog bisa digulir dan tidak terpotong (844x390 HP landscape, 390x780 HP tegak),
   properti "tata" (dialog | penuh | terbagi | berlapis), menu utama penuh sebelum bagian awal. Butuh server 8765. */
import { createRequire } from 'module';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch();
const ed=await br.newPage();const gE=[];ed.on('pageerror',e=>gE.push(e.message));
await ed.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
await ed.goto(BASE+'index.html');await ed.waitForTimeout(800);
const ekspor=(story)=>ed.evaluate(async(s)=>{if(s.menuUtama===undefined)s.menuUtama=false; /* uji ini tidak menguji menu utama */db.stories.push(s);inlineJanji.delete(s.id);await inlineSiap(s.id);return await bangunGame(denganInline(s))},story);
const buka=async(html,w,h,nama)=>{const p=await br.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>gE.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|403/.test(m.text()))gE.push('console:'+m.text())});
  await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await p.route(BASE+nama,r=>r.fulfill({contentType:'text/html',body:html}));await p.goto(BASE+nama);await p.waitForTimeout(600);return p};
const menu=async p=>{if(!await p.isVisible('button[data-a="ly-buka"]'))await p.click('.bilah-zona');await p.click('button[data-a="ly-buka"]')}; /* miring pendek: tombol ada di bilah tersembunyi */
const cepat=async(p,label)=>{const t=`.vn-cepat button:has-text("${label}")`;if(!await p.locator(t).count())await p.click('.vn-cepat button:has-text("⋯")');await p.click(t)}; /* miring pendek: tombol sekunder dilipat */
const dasar=(id,ekstra={})=>({version:'1.2',id,title:'Tata '+id,awal:'slot = 30\nskor = 1',chapters:[{id:'c1',title:'B'}],folders:[],files:[],
  passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,content:'Bagian satu',choices:[{id:'a',text:'Lanjut',to:'p2'}]},{id:'p2',title:'Dua',chapter:'c1',x:0,y:0,content:'Bagian dua',choices:[]}],...ekstra});
/* ── 1. dialog bisa digulir, tidak terpotong ── */
const panjang=Array.from({length:30},(_,i)=>({tipe:'teks',teks:'Baris panjang nomor '+(i+1)}));
const html1=await ekspor(dasar('tt1',{layar:{menu:{akar:{tipe:'jendela',judul:'Menu panjang',isi:[...panjang,{tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}}}}));
for(const [w,h] of [[844,390],[390,780]]){
  const p=await buka(html1,w,h,`g1-${w}.html`);
  await menu(p);await p.waitForTimeout(400);
  const m=await p.evaluate(()=>{const d=document.getElementById('dlg'),r=d.getBoundingClientRect(),cs=getComputedStyle(d);return{buka:d.open,atas:r.top,bawah:r.bottom,kiri:r.left,kanan:r.right,vh:innerHeight,vw:innerWidth,sh:d.scrollHeight,ch:d.clientHeight,oy:cs.overflowY}});
  ok(`Dialog ${w}x${h}: seluruh kotak dialog berada di dalam layar`,m.buka&&m.atas>=0&&m.bawah<=m.vh+0.5&&m.kiri>=0&&m.kanan<=m.vw+0.5,JSON.stringify(m));
  ok(`Dialog ${w}x${h}: isi panjang bisa digulir (overflow auto/scroll dan scrollHeight > clientHeight)`,/auto|scroll/.test(m.oy)&&m.sh>m.ch,JSON.stringify(m));
  const kotak=await p.evaluate(()=>{const r=document.getElementById('dlg').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}});
  await p.mouse.move(kotak.x,kotak.y);await p.mouse.wheel(0,5000);await p.waitForTimeout(300);
  const u=await p.evaluate(()=>{const d=document.getElementById('dlg'),t=[...d.querySelectorAll('button')].find(b=>/Tutup/.test(b.textContent)),r=t.getBoundingClientRect();return{top:d.scrollTop,atas:r.top,bawah:r.bottom,vh:innerHeight}});
  ok(`Dialog ${w}x${h}: roda/geser benar-benar menggulir dan tombol Tutup di dasar terlihat penuh di layar`,u.top>0&&u.atas>=0&&u.bawah<=u.vh+0.5,JSON.stringify(u));
  await p.click('dialog button:has-text("Tutup")');await p.waitForTimeout(200);
  ok(`Dialog ${w}x${h}: tombol Tutup menutup dialog`,await p.evaluate(()=>!document.getElementById('dlg').open));
  await p.close();
}
/* ── 2. tata layar: penuh (menu utama sebelum bagian awal), berlapis, terbagi ── */
const lapis=(tata,judul,n=3)=>({akar:{tipe:'jendela',judul,isi:[...Array.from({length:n},(_,i)=>({tipe:'teks',teks:judul+' baris '+(i+1)})),{tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]},tata});
const html2=await ekspor(dasar('tt2',{menuUtama:true,layar:{
  menu:{akar:{tipe:'jendela',judul:'Menu',isi:[{tipe:'tombol',label:'Buka lapis',aksi:{aksi:'bukaLayar',id:'lapis'}},{tipe:'tombol',label:'Buka bagi',aksi:{aksi:'bukaLayar',id:'bagi'}},{tipe:'tombol',label:'Buka penuh panjang',aksi:{aksi:'bukaLayar',id:'penuhpanjang'}},{tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}},
  lapis:lapis('berlapis','Jendela lapis'),bagi:lapis('terbagi','Panel bagi'),penuhpanjang:lapis('penuh','Penuh panjang',40)}}));
for(const [w,h] of [[844,390],[390,780]]){
  const p=await buka(html2,w,h,`g2-${w}.html`);const E=`${w}x${h}`;
  const geo=()=>p.evaluate(()=>{const q=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{x:r.left,y:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}};return{host:q('#ly-host'),panel:q('#ly-host .ly-panel'),app:q('#app'),cls:(document.getElementById('ly-host')||{}).className||'',vw:innerWidth,vh:innerHeight}});
  let m=await geo();
  ok(`Menu utama ${E}: tampil otomatis sebelum bagian awal dengan tata penuh, menutupi seluruh layar`,/ly-penuh/.test(m.cls)&&m.host&&m.host.x<=0.5&&m.host.y<=0.5&&m.host.r>=m.vw-0.5&&m.host.b>=m.vh-0.5,JSON.stringify(m));
  ok(`Menu utama ${E}: berjudul cerita, tombol Mulai/Lanjutkan/Muat/Pengaturan, Lanjutkan nonaktif (belum ada simpanan otomatis)`,await p.evaluate(()=>{const h=document.getElementById('ly-host');const b=[...h.querySelectorAll('button')].map(x=>x.textContent.trim()+(x.disabled?'#':''));return /Tata tt2/.test(h.textContent)&&b.join('|')==='Mulai|Lanjutkan#|Muat|Pengaturan'}));
  ok(`Menu utama ${E}: panel tidak terpotong (semua tombol di dalam layar atau bisa digulir)`,await p.evaluate(()=>{const h=document.getElementById('ly-host');return h.scrollHeight<=h.clientHeight+1||/auto|scroll/.test(getComputedStyle(h).overflowY)}));
  await p.click('#ly-host button:has-text("Muat")');await p.waitForTimeout(300);
  ok(`Menu utama ${E}: membuka Muat sebagai dialog DI ATAS menu penuh (menu tetap ada di bawahnya)`,await p.evaluate(()=>document.getElementById('dlg').open&&!!document.getElementById('ly-host')&&/Muat permainan/.test(document.getElementById('dlg').textContent)));
  await p.click('dialog button:has-text("Tutup")');await p.waitForTimeout(300);
  ok(`Menu utama ${E}: menutup dialog tidak menutup menu penuh`,await p.evaluate(()=>!document.getElementById('dlg').open&&/ly-penuh/.test((document.getElementById('ly-host')||{}).className||'')));
  await p.click('#ly-host button:has-text("Mulai")');await p.waitForTimeout(300);
  ok(`Menu utama ${E}: Mulai menutup menu penuh dan bagian awal terlihat`,await p.evaluate(()=>!document.getElementById('ly-host'))&&/Bagian satu/.test(await p.textContent('#app')));
  /* berlapis */
  await menu(p);await p.waitForTimeout(250);await p.click('dialog button:has-text("Buka lapis")');await p.waitForTimeout(300);
  m=await geo();
  ok(`Berlapis ${E}: jendela melayang di atas adegan (tidak menutup seluruh layar) dan berada di dalam layar`,/ly-berlapis/.test(m.cls)&&m.panel.w<m.vw&&m.panel.x>=0&&m.panel.r<=m.vw+0.5&&m.panel.y>=0&&m.panel.b<=m.vh+0.5,JSON.stringify(m));
  ok(`Berlapis ${E}: adegan di belakangnya tetap bisa dipakai (klik Lanjut di luar jendela berpindah bagian)`,await (async()=>{const bb=await p.evaluate(()=>{const b=document.querySelector('#app button.ch');if(!b)return null;const r=b.getBoundingClientRect(),pn=document.querySelector('#ly-host .ly-panel').getBoundingClientRect();const tabrak=!(r.right<pn.left||r.left>pn.right||r.bottom<pn.top||r.top>pn.bottom);return{tabrak}});
    if(!bb)return false;if(bb.tabrak)return true; /* tombol tertutup jendela: tak bisa diuji klik; pointer-events diperiksa di bawah */
    await p.click('#app button.ch');await p.waitForTimeout(250);return /Bagian dua/.test(await p.textContent('#app'))})());
  ok(`Berlapis ${E}: lapisan luar jendela tidak menangkap klik (pointer-events: none)`,await p.evaluate(()=>getComputedStyle(document.getElementById('ly-host')).pointerEvents==='none'&&getComputedStyle(document.querySelector('#ly-host .ly-panel')).pointerEvents==='auto'));
  await p.click('#ly-host button:has-text("Tutup")');await p.waitForTimeout(250);
  ok(`Berlapis ${E}: Tutup menghapus jendela dan kembali ke layar sebelumnya (menu)`,await p.evaluate(()=>!document.getElementById('ly-host')&&document.getElementById('dlg').open&&/Buka lapis/.test(document.getElementById('dlg').textContent)));
  await p.click('dialog button:has-text("Tutup")');await p.waitForTimeout(250);
  /* terbagi */
  await menu(p);await p.waitForTimeout(250);await p.click('dialog button:has-text("Buka bagi")');await p.waitForTimeout(300);
  m=await geo();
  const bagi=await p.evaluate(()=>{const a=document.getElementById('app').getBoundingClientRect(),h=document.getElementById('ly-host').getBoundingClientRect();return{aKanan:a.right,aBawah:a.bottom,hKiri:h.left,hAtas:h.top,por:matchMedia('(orientation:portrait)').matches}});
  ok(`Terbagi ${E}: panel dan adegan tidak saling menimpa (adegan menyisih ke ${bagi.por?'atas':'kiri'})`,/ly-terbagi/.test(m.cls)&&(bagi.por?bagi.aBawah<=bagi.hAtas+1:bagi.aKanan<=bagi.hKiri+1),JSON.stringify(bagi));
  ok(`Terbagi ${E}: panel di dalam layar`,m.host.x>=0&&m.host.r<=m.vw+0.5&&m.host.y>=0&&m.host.b<=m.vh+0.5,JSON.stringify(m));
  await p.keyboard.press('Escape');await p.waitForTimeout(250);
  ok(`Terbagi ${E}: tombol Esc menutup panel dan adegan kembali selebar semula`,await p.evaluate(()=>!document.getElementById('ly-host')&&!document.body.classList.contains('ly-ada-terbagi')));
  await p.click('dialog button:has-text("Tutup")');await p.waitForTimeout(250);
  /* penuh panjang: bisa digulir */
  await menu(p);await p.waitForTimeout(250);await p.click('dialog button:has-text("Buka penuh panjang")');await p.waitForTimeout(300);
  const bm=await p.evaluate(()=>{const h=document.getElementById('ly-host');return{sh:h.scrollHeight,ch:h.clientHeight,oy:getComputedStyle(h).overflowY}});
  ok(`Penuh ${E}: isi panjang bisa digulir`,bm.sh>bm.ch&&/auto|scroll/.test(bm.oy),JSON.stringify(bm));
  await p.mouse.move(w/2,h/2);await p.mouse.wheel(0,6000);await p.waitForTimeout(250);
  ok(`Penuh ${E}: setelah digulir tombol Tutup di dasar terlihat penuh`,await p.evaluate(()=>{const h=document.getElementById('ly-host'),t=[...h.querySelectorAll('button')].find(b=>/Tutup/.test(b.textContent)),r=t.getBoundingClientRect();return h.scrollTop>0&&r.top>=0&&r.bottom<=innerHeight+0.5}));
  await p.close();
}
/* ── 3. renderer teks & vn, mode/orientasi, di game ekspor ── */
const PNG='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const html3=await ed.evaluate(async(b64)=>{
  const blob=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/png'});
  const s={version:'1.2',id:'vn1',title:'VN',awal:'skor = 0\npanggung.kiri = "orang_a"',chapters:[{id:'c1',title:'Bab VN',mode:'vn'}],folders:[],files:[],
    passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,gambar:'latar1',content:'Ani: Halo, ini baris pertama yang cukup panjang untuk terlihat diketik huruf demi huruf.\nBaris kedua.\nBaris ketiga.',choices:[{id:'a',text:'Ke dua',to:'p2',efek:'skor + 1'}]},
      {id:'p2',title:'Dua',chapter:'c1',x:0,y:0,orientasi:'miring',content:'Di bagian dua.',choices:[{id:'b',text:'Ke teks',to:'p3'}]},
      {id:'p3',title:'Tiga',chapter:'c1',x:0,y:0,mode:'teks',content:'Ini mode teks.',choices:[]}]};
  s.menuUtama=false;db.stories.push(s);await tambahAset('vn1','latar1',blob);await tambahAset('vn1','orang_a',blob);
  inlineJanji.delete('vn1');await inlineSiap('vn1');return await bangunGame(denganInline(s));
},PNG);
for(const [w,h] of [[844,390],[390,780]]){
  const p=await buka(html3,w,h,`g3-${w}.html`);const E=`${w}x${h}`;
  await p.evaluate(()=>{localStorage.clear()});await p.reload();await p.waitForTimeout(500);
  const t0=await p.textContent('.vn-teks');await p.waitForTimeout(500);const t1=await p.textContent('.vn-teks');
  ok(`VN ${E}: efek ketik (teks bertambah seiring waktu)`,t1.length>t0.length,`${t0.length}->${t1.length}`);
  const im=await p.$$eval('.vn img[data-gambar]',l=>l.map(i=>i.dataset.gambar+':'+i.getAttribute('src').slice(0,10)));
  ok(`VN ${E}: latar dan gambar figur (disebut di Nilai awal) ikut terbungkus di ekspor`,im.join()==='latar1:data:image,orang_a:data:image',im.join());
  const geo=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();const v=r('.vn'),k=r('.vn-kotak'),c=r('.vn-cepat');return{v:[v.left,v.top,v.right,v.bottom],kb:k.bottom,ct:c.top,cb:c.bottom,vw:innerWidth,vh:innerHeight}});
  ok(`VN ${E}: panggung di dalam layar, menu cepat di bawah kotak teks tanpa menimpa`,geo.v[0]>=0&&geo.v[2]<=geo.vw+0.5&&geo.v[3]<=geo.vh+0.5&&geo.kb<=geo.ct+0.5&&geo.cb<=geo.v[3]+0.5,JSON.stringify(geo));
  const klik=async()=>{await p.click('.vn-ketuk',{position:{x:60,y:90}});await p.waitForTimeout(150)};
  await klik();
  ok(`VN ${E}: ketukan saat mengetik menampilkan baris utuh dulu`,/huruf demi huruf\.$/.test(await p.textContent('.vn-teks')));
  await klik();await klik();await p.waitForTimeout(100);await klik().catch(()=>{});
  await p.waitForTimeout(600);
  ok(`VN ${E}: pilihan muncul di baris terakhir`,await p.locator('.vn-pilihan .ch').count()===1&&/Baris ketiga/.test(await p.textContent('.vn-teks')));
  await p.click('.vn-cepat button:has-text("Mundur")');await p.waitForTimeout(700);
  ok(`VN ${E}: Mundur kembali satu baris`,/Baris kedua/.test(await p.textContent('.vn-teks')));
  await cepat(p,'Riwayat');await p.waitForTimeout(250);
  ok(`VN ${E}: Riwayat menampilkan baris yang sudah dibaca`,/Riwayat/.test(await p.textContent('#dlg'))&&/Baris kedua/.test(await p.textContent('#dlg')));
  await p.click('dialog button:has-text("Tutup")');await p.waitForTimeout(200);
  await cepat(p,'Lewati');await p.waitForTimeout(700);
  ok(`VN ${E}: Lewati melaju sampai pilihan lalu berhenti`,await p.locator('.vn-pilihan .ch').count()===1&&await p.evaluate(()=>!eng.ui.lewati));
  await p.click('.vn-pilihan .ch');await p.waitForTimeout(500);
  ok(`VN ${E}: memilih menjalankan efek dan pindah bagian`,await p.evaluate(()=>eng.inti.status.baca('skor')===1)&&/bagian dua/.test(await p.textContent('.vn-teks')));
  const putar=await p.evaluate(()=>{const e=document.querySelector('.putar');return e?getComputedStyle(e).display:'tak ada'});
  ok(`Orientasi ${E}: bagian "miring" mengajak memutar HP hanya saat HP tegak`,w>h?putar==='none':putar==='flex',putar);
  if(w<h){await p.click('.putar button');await p.waitForTimeout(250);ok(`Orientasi ${E}: ajakan bisa dilewati (bukan paksaan)`,await p.locator('.putar').count()===0)}
  await p.click('.vn-cepat button:has-text("Mundur")');await p.waitForTimeout(300);
  ok(`VN ${E}: Mundur di baris pertama membatalkan pilihan (kembali ke bagian satu, baris terakhir, skor 0)`,await p.evaluate(()=>eng.inti.status.baca('skor')===0)&&/Baris ketiga/.test(await p.textContent('.vn-teks')));
  await cepat(p,'Simpan cepat');await p.waitForTimeout(200);
  ok(`VN ${E}: Simpan cepat menulis simpanan`,await p.evaluate(()=>!!localStorage.getItem('cerita-save-vn1-cepat')));
  await cepat(p,'Otomatis');await cepat(p,'Menu');await p.waitForTimeout(200);
  await p.click('dialog button:has-text("Pengaturan")');await p.click('dialog button:has-text("instan")');await p.click('dialog button:has-text("singkat")');await p.click('dialog button:has-text("Tutup")');await p.click('dialog button:has-text("Tutup")');await p.waitForTimeout(200);
  ok(`VN ${E}: pengaturan kecepatan teks dan jeda tersimpan`,await p.evaluate(()=>localStorage.getItem('divonel-atur-kecepatan')==='instan'&&localStorage.getItem('divonel-atur-jeda')==='singkat'));
  await p.click('.vn-pilihan .ch');await p.waitForTimeout(400);await p.click('.vn-pilihan .ch');await p.waitForTimeout(400);
  ok(`VN ${E}: bagian bermode teks memakai renderer teks (bukan panggung VN)`,await p.locator('.vn').count()===0&&/Ini mode teks/.test(await p.textContent('#app')));
  await p.close();
}
/* Otomatis maju sendiri */
{const p=await buka(html3,844,390,'g3-oto.html');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('divonel-atur-kecepatan','instan');localStorage.setItem('divonel-atur-jeda','singkat')});await p.reload();await p.waitForTimeout(400);
  await cepat(p,'Otomatis');await p.waitForTimeout(2600);
  ok('VN: Otomatis maju sendiri sampai pilihan tanpa diketuk',await p.locator('.vn-pilihan .ch').count()===1);await p.close()}
/* Menu utama + Lanjutkan */
{const html4=await ekspor(dasar('tt4',{menuUtama:true}));const p=await buka(html4,844,390,'g4.html');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);
  await p.click('#ly-host button:has-text("Mulai")');await p.click('button.ch');await p.waitForTimeout(1000);await p.reload();await p.waitForTimeout(600);
  ok('Menu utama: setelah main, Lanjutkan aktif dan kartu lanjutkan lama tidak dobel di bawahnya',await p.evaluate(()=>!document.querySelector('#ly-host button[disabled]')&&!document.querySelector('[data-a="lanjut"]')));
  await p.click('#ly-host button:has-text("Lanjutkan")');await p.waitForTimeout(500);
  ok('Menu utama: Lanjutkan memuat simpanan otomatis dan menutup menu',await p.evaluate(()=>!document.getElementById('ly-host')&&eng.inti.tampilan().scene==='p2'));await p.close()}
/* ── 4. editor: dropdown mode/orientasi, bawaan bab, centang menu utama, penyunting layar JSON ── */
await ed.setViewportSize({width:1100,height:800});
await ed.evaluate(()=>{db.active='tt1';diPustaka=false;docView='main';render()});await ed.waitForTimeout(500);
await ed.click('[data-a="ide-buka"][data-id="p1"]');await ed.waitForTimeout(300);
await ed.locator('.ide-tabs button',{hasText:'Properti'}).click();await ed.waitForTimeout(300);
ok('Editor: panel Properti punya dropdown Mode dan Orientasi',await ed.locator('#ide-p-mode').count()===1&&await ed.locator('#ide-p-ori').count()===1,await ed.evaluate(()=>(document.getElementById('app')||document.body).textContent.slice(0,200)));
await ed.selectOption('#ide-p-mode','vn');await ed.selectOption('#ide-p-ori','miring');await ed.selectOption('#ide-b-mode','vn');await ed.check('#ide-p-menu');await ed.waitForTimeout(300);
ok('Editor: pilihan tersimpan di bagian, bab, dan cerita',await ed.evaluate(()=>{const s=db.stories.find(x=>x.id==='tt1');return s.passages[0].mode==='vn'&&s.passages[0].orientasi==='miring'&&s.chapters[0].mode==='vn'&&!('menuUtama' in s)}));
await ed.selectOption('#ide-p-mode','');await ed.waitForTimeout(200);
ok('Editor: mengosongkan mode kembali ikut bawaan bab (label menyebut Visual novel)',await ed.evaluate(()=>!('mode' in db.stories.find(x=>x.id==='tt1').passages[0])&&/Visual novel/.test(document.querySelector('#ide-p-mode option').textContent)));
await ed.evaluate(()=>ideLayar(S()));await ed.waitForTimeout(300);
ok('Penyunting layar: terbuka dengan pratinjau templat dan status sah',/Sah/.test(await ed.textContent('#ly-ed-galat'))&&await ed.locator('#ly-ed-pra .ly-jendela').count()===1&&await ed.locator('#ly-ed-pra [data-a]').count()===0);
await ed.fill('#ly-ed-teks','{ "menu": { "akar": ');await ed.waitForTimeout(150);
ok('Penyunting layar: JSON rusak menampilkan pesan yang jelas',/JSON salah/.test(await ed.textContent('#ly-ed-galat')));
await ed.click('#dlg button[data-a="ds"]');await ed.waitForTimeout(200);
ok('Penyunting layar: Simpan ditolak selama salah',await ed.evaluate(()=>document.getElementById('dlg').open&&db.stories.find(x=>x.id==='tt1').layar.menu.akar.judul==='Menu panjang'));
await ed.fill('#ly-ed-teks','{"menu":{"akar":{"tipe":"roket"}}}');await ed.waitForTimeout(150);
ok('Penyunting layar: kesalahan skema dijelaskan',/tipe "roket" tidak dikenal/.test(await ed.textContent('#ly-ed-galat')));
await ed.fill('#ly-ed-teks','{"menu":{"tata":"berlapis","akar":{"tipe":"jendela","judul":"Punyaku","isi":[{"tipe":"teks","teks":"Skor {skor}"}]}}}');await ed.waitForTimeout(200);
ok('Penyunting layar: pratinjau langsung menggambar layar yang diketik (dengan nilai awal cerita)',/Punyaku/.test(await ed.textContent('#ly-ed-pra'))&&/Skor 1/.test(await ed.textContent('#ly-ed-pra'))&&/berlapis/.test(await ed.textContent('#ly-ed-tata')));
await ed.selectOption('#ly-ed-pilih','pengaturan');await ed.click('[data-a="ide-layar-salin"]');await ed.waitForTimeout(200);
ok('Penyunting layar: "Salin templat" menambah layar terpilih ke teks tanpa membuang yang lain',await ed.evaluate(()=>{const d=JSON.parse(document.getElementById('ly-ed-teks').value);return !!d.menu&&!!d.pengaturan}));
await ed.click('#dlg button[data-a="ds"]');await ed.waitForTimeout(300);
ok('Penyunting layar: Simpan menyimpan cerita.layar',await ed.evaluate(()=>db.stories.find(x=>x.id==='tt1').layar.menu.akar.judul==='Punyaku'));
/* Play di editor (iframe) memakai VN */
await ed.evaluate(()=>{db.active='vn1';diPustaka=false;docView='main';render()});await ed.waitForTimeout(500);
await ed.click('[data-a="ide-panel"][data-id="play"]');await ed.waitForTimeout(1800);
const fr=ed.frameLocator('#play-iframe');
const gbr=await fr.locator('.vn img[data-gambar]').evaluateAll(l=>l.map(i=>i.dataset.gambar+':'+i.getAttribute('src').slice(0,10))).catch(e=>[e.message]);
ok('Editor: Play menggambar bagian VN lengkap dengan gambar dari penyimpanan aset',gbr.join()==='latar1:data:image,orang_a:data:image',gbr.join());
await ed.close().catch(()=>{});
ok('Tanpa galat JavaScript',gE.length===0,gE.join('|'));
await br.close();console.log(gagal?`\n${gagal} GAGAL`:'\nSemua lulus');process.exit(gagal?1:0);
