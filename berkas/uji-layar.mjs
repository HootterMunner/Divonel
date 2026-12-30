/* Uji visual di GAME HASIL EKSPOR dengan gambar ukuran nyata (latar 1280x720, figur 420x900).
   Ukuran: 844x390, 740x360, 390x780, 1280x720. Butuh server 8765. */
import { createRequire } from 'module';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
export const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const ed=await br.newPage();ed.on('pageerror',e=>gE.push(e.message));
await ed.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await ed.goto(BASE+'index.html');await ed.waitForTimeout(800);
/* membuat cerita + aset gambar berukuran nyata lalu mengekspornya */
const ekspor=(story,gambar={})=>ed.evaluate(async([s,g])=>{
  if(s.menuUtama===undefined)s.menuUtama=false; /* uji ini tidak menguji menu utama */
  const buat=(w,h,c)=>new Promise(o=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='48px sans-serif';x.fillText(w+'x'+h,20,60);k.toBlob(o,'image/png')});
  db.stories=db.stories.filter(v=>v.id!==s.id);db.stories.push(s);
  for(const[id,[w,h,c]]of Object.entries(g))await tambahAset(s.id,id,await buat(w,h,c));
  inlineJanji.delete(s.id);await inlineSiap(s.id);return await bangunGame(denganInline(s))},[story,gambar]);
let urut=0;
const buka=async(html,w,h,simpan={})=>{const nama=`u${++urut}.html`,c=await br.newContext({viewport:{width:w,height:h},hasTouch:true}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|403/.test(m.text()))gE.push('console:'+m.text())});
  await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await p.route(BASE+nama,r=>r.fulfill({contentType:'text/html',body:html}));
  await p.addInitScript(o=>{if(!sessionStorage.getItem('siap')){sessionStorage.setItem('siap','1');localStorage.clear();for(const k in o)localStorage.setItem(k,o[k])}},simpan);
  await p.goto(BASE+nama);await p.waitForTimeout(500);return p};
const UKURAN=[[844,390],[740,360],[390,780],[1280,720]];
const GAMBAR={latar1:[1280,720,'#4a6fa5'],latar2:[1280,720,'#6f9a5a'],orang_a:[420,900,'#c98a5e'],orang_a2:[420,900,'#a0522d']};
const cerita=(id,ekstra={})=>({version:'1.2',id,title:'Uji '+id,awal:'panggung.kiri = "orang_a"',chapters:[{id:'c1',title:'B',mode:'vn'}],folders:[],files:[],
  passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,gambar:'latar1',content:'Ani: Halo, ini baris pertama yang cukup panjang untuk melihat bagaimana kotak teks membungkus kalimat di layar.\nBaris kedua.',choices:[{id:'a',text:'Pergi ke pasar',to:'p2'},{id:'b',text:'Tetap di rumah',to:'p2'},{id:'c',text:'Menunggu sebentar di teras',to:'p2'},{id:'d',text:'Tidur lagi',to:'p2'}]},
    {id:'p2',title:'Dua',chapter:'c1',x:0,y:0,gambar:'latar2',content:'Sampai.',choices:[]}],...ekstra});
/* semua tombol yang tampak: ukuran sentuh, ukuran huruf, dan tidak keluar layar */
const periksaTombol=(p,akar)=>p.evaluate(akar=>[...document.querySelectorAll(akar)].filter(b=>b.offsetParent!==null&&!b.matches('.vn-ketuk,.bilah-zona')).flatMap(b=>{const r=b.getBoundingClientRect(),f=parseFloat(getComputedStyle(b).fontSize),m=[];
  if(r.height<43.5||r.width<43.5)m.push(b.textContent.trim()+' kecil '+r.width+'x'+r.height);if(f<16)m.push(b.textContent.trim()+' huruf '+f);return m}),akar);
const tanpaGulir=p=>p.evaluate(()=>{const e=document.scrollingElement;return e.scrollHeight<=innerHeight+1&&e.scrollWidth<=innerWidth+1});

/* ── 1. panggung VN penuh layar ── */
const vn=await ekspor(cerita('pv'),GAMBAR);
for(const[w,h]of UKURAN){
  const E=`${w}x${h}`,p=await buka(vn,w,h,{'divonel-atur-kecepatan':'instan'});
  const m=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),v=r('.vn'),l=r('img.vn-latar'),i=document.querySelector('img.vn-latar');return{v:[v.left,v.top,v.width,v.height],l:[l.width,l.height],asli:[i.naturalWidth,i.naturalHeight],fit:getComputedStyle(i).objectFit}});
  ok(`Penuh layar ${E}: panggung VN = seluruh layar, latar menutupinya (tanpa margin)`,m.v[0]<=0.5&&m.v[1]<=0.5&&m.v[2]>=w-0.5&&m.v[3]>=h-0.5&&m.l[0]>=w-0.5&&m.l[1]>=h-0.5&&m.fit==='cover'&&m.asli.join('x')==='1280x720',JSON.stringify(m));
  ok(`Penuh layar ${E}: halaman tidak bisa digulir`,await tanpaGulir(p));
  ok(`Penuh layar ${E}: bilah atas tersembunyi`,await p.evaluate(()=>getComputedStyle(document.querySelector('.kepala')).display==='none'));
  await p.locator('.bilah-zona').click({position:{x:w/3,y:20}});await p.waitForTimeout(150);
  const b=await p.evaluate(()=>{const k=document.querySelector('.kepala'),r=k.getBoundingClientRect();return{d:getComputedStyle(k).display,dalam:[...k.querySelectorAll('button')].every(x=>{const q=x.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth+0.5&&q.top>=0&&q.bottom<=innerHeight}),teks:[...k.querySelectorAll('button')].map(x=>x.textContent.trim()).join('|'),h:r.height}});
  ok(`Penuh layar ${E}: ketuk tepi atas memunculkan bilah berisi Simpan, Muat, Menu, Mulai ulang, layar penuh`,b.d!=='none'&&b.dalam&&b.teks==='Simpan|Muat|Menu|Mulai ulang|⛶',JSON.stringify(b));
  let t=await periksaTombol(p,'.stage button');ok(`Penuh layar ${E}: semua tombol ≥44px dan huruf ≥16px`,!t.length,t.join('; '));
  await p.click('.kepala button[data-a="layar-penuh"]');await p.waitForTimeout(300);
  ok(`Penuh layar ${E}: tombol layar penuh meminta mode layar penuh browser`,await p.evaluate(()=>!!document.fullscreenElement));
  await p.evaluate(()=>document.exitFullscreen&&document.fullscreenElement&&document.exitFullscreen());await p.waitForTimeout(150);
  await p.locator('.bilah-zona').click();await p.waitForTimeout(150);
  ok(`Penuh layar ${E}: bilah bisa disembunyikan lagi`,await p.evaluate(()=>getComputedStyle(document.querySelector('.kepala')).display==='none'));
  await p.context().close();
}
/* ── 2. kelas ukuran bersama: miring pendek (dua kolom), tegak (satu kolom), lebar ── */
const PIL=Array.from({length:8},(_,i)=>({id:'c'+i,text:'Pilihan nomor '+(i+1),to:'p2'}));
const teksPanjang=Array.from({length:14},(_,i)=>'Paragraf '+(i+1)+': angin sore membawa bau hujan dari arah bukit, dan lampu jalan mulai menyala satu per satu di sepanjang gang.').join('\n\n');
const kl=c=>{const s=cerita(c);s.passages[0].choices=PIL;return s};
const tx=()=>({version:'1.2',id:'tx2',title:'Teks',awal:'skor = 1',chapters:[{id:'c1',title:'B'}],folders:[],files:[],passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,content:teksPanjang,choices:PIL},{id:'p2',title:'Dua',chapter:'c1',x:0,y:0,content:'Sampai.',choices:[]}]});
const vn2=await ekspor(kl('pv2'),GAMBAR),tx2=await ekspor(tx());
for(const[w,h]of UKURAN){
  const E=`${w}x${h}`,kelas=h>w?'tegak':h<500?'pendek':'lebar';
  let p=await buka(vn2,w,h,{'divonel-atur-kecepatan':'instan'});
  ok(`Kelas ${E}: VN memakai kelas "${kelas}"`,await p.locator('.vn.kel-'+kelas).count()===1);
  await p.click('.vn-ketuk',{position:{x:60,y:90}});await p.waitForTimeout(300);
  const m=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),k=r('.vn-kotak'),pl=r('.vn-pilihan'),c=r('.vn-cepat'),ch=[...document.querySelectorAll('.vn-pilihan .ch')].map(b=>b.getBoundingClientRect());
    return{kanan:pl.left>=k.right-1,kolom:new Set(ch.map(x=>Math.round(x.left))).size,bawah:c.bottom<=innerHeight+0.5&&k.bottom<=c.top+1,n:ch.length,cepat:[...document.querySelectorAll('.vn-cepat button')].map(b=>b.textContent).join('|')}});
  ok(`Kelas ${E}: VN ${kelas==='pendek'?'kotak teks kiri, pilihan kanan grid dua kolom':'satu kolom pilihan'}`,m.n===8&&m.bawah&&(kelas==='pendek'?m.kanan&&m.kolom===2:!m.kanan&&m.kolom===1),JSON.stringify(m));
  ok(`Kelas ${E}: menu cepat ${kelas==='pendek'?'dilipat jadi Mundur + ⋯':'lengkap'}`,m.cepat===(kelas==='pendek'?'Mundur|⋯':'Mundur|Riwayat|Lewati|Otomatis|Simpan cepat|Menu'),m.cepat);
  ok(`Kelas ${E}: VN tanpa gulir halaman`,await tanpaGulir(p));
  if(kelas==='pendek'){await p.click('.vn-cepat button:has-text("⋯")');await p.waitForTimeout(200);
    ok(`Kelas ${E}: ⋯ membuka tombol sekunder, semua ≥44px dan di dalam layar`,await p.locator('.vn-cepat button').count()===7&&!(await periksaTombol(p,'.vn-cepat button')).length&&await p.evaluate(()=>[...document.querySelectorAll('.vn-cepat button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})))}
  await p.context().close();
  p=await buka(tx2,w,h);
  if(kelas==='pendek'){
    const t=await p.evaluate(()=>{const j=document.querySelector('.tx-jendela').getBoundingClientRect();return{ada:!!document.querySelector('.tx-halaman'),dalam:j.bottom<=innerHeight+0.5&&j.right<=innerWidth+0.5,kol:getComputedStyle(document.querySelector('.tx-kolom')).columnCount,hal:document.querySelector('.tx-hal').textContent}});
    ok(`Kelas ${E}: teks berhalaman dua kolom, di dalam layar, ada nomor halaman`,t.ada&&t.dalam&&t.kol==='2'&&/^1 \/ \d+$/.test(t.hal),JSON.stringify(t));
    ok(`Kelas ${E}: teks tanpa gulir halaman, bilah tersembunyi`,await tanpaGulir(p)&&await p.evaluate(()=>getComputedStyle(document.querySelector('.kepala')).display==='none'));
    await p.mouse.click(w/2,h/2);await p.waitForTimeout(150);
    ok(`Kelas ${E}: ketuk tengah memunculkan bilah`,await p.evaluate(()=>getComputedStyle(document.querySelector('.kepala')).display!=='none'));
  }else ok(`Kelas ${E}: teks satu kolom seperti biasa`,await p.locator('.tx').count()===0&&await p.evaluate(()=>new Set([...document.querySelectorAll('#app .ch')].map(e=>Math.round(e.getBoundingClientRect().left))).size===1));
  const tb=await periksaTombol(p,'.stage button');ok(`Kelas ${E}: tombol mode teks ≥44px dan huruf ≥16px`,!tb.length,tb.join('; '));
  await p.context().close();
}
/* putar perangkat saat bermain: kelas ikut berubah tanpa kehilangan posisi */
{const p=await buka(vn2,390,780,{'divonel-atur-kecepatan':'instan'});await p.click('.vn-ketuk',{position:{x:60,y:90}});await p.waitForTimeout(200);
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(500);
  ok('Kelas: memutar HP mengganti kelas tanpa mengulang baris',await p.locator('.vn.kel-pendek').count()===1&&/Baris kedua/.test(await p.textContent('.vn-teks')));await p.context().close()}
/* ── 3. halaman berkolom, paritas, posisi baca ── */
const panjang=Array.from({length:40},(_,i)=>'Paragraf '+(i+1)+': angin sore membawa bau hujan dari arah bukit, dan lampu jalan mulai menyala satu per satu di sepanjang gang yang sepi itu.').join('\n\n');
const tx3=(n,pil,lebih={})=>({version:'1.2',id:'tx3'+n,title:'Panjang',awal:'skor = 1',chapters:[{id:'c1',title:'B'}],folders:[],files:[],passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,content:panjang,choices:pil},{id:'p2',title:'Dua',chapter:'c1',x:0,y:0,content:'Sampai.',choices:[]}],...lebih});
const dua=[{id:'a',text:'Terus berjalan',to:'p2'},{id:'b',text:'Pulang saja',to:'p2'}];
const h3=await ekspor(tx3('a',dua)),h8=await ekspor(tx3('b',PIL));
/* karakter paragraf yang benar-benar tampak di layar */
const tampak=p=>p.evaluate(()=>{let n=0;for(const el of document.querySelectorAll('#app [data-p]')){const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let t;while((t=w.nextNode()))for(let i=0;i<t.length;i++){const r=document.createRange();r.setStart(t,i);r.setEnd(t,i+1);const q=r.getClientRects()[0];if(q&&q.width>0&&q.left>=-1&&q.right<=innerWidth+1&&q.top>=-1&&q.bottom<=innerHeight+1)n++}}return n});
const awalTampak=p=>p.evaluate(()=>{const c=halCariKarakter(document.querySelector('.tx-kolom'),r=>r.left>=document.querySelector('.tx-jendela').getBoundingClientRect().left-2);return c});
const terlihat=(p,pos)=>p.evaluate(c=>{const el=document.querySelector(`[data-p="${c.p}"]`),r=halRange(el,c.o).getClientRects()[0];return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1},pos);
let dasarTegak;
{const p=await buka(h3,390,780);dasarTegak=await tampak(p);await p.context().close()}
for(const[w,h]of[[844,390],[740,360]]){
  const E=`${w}x${h}`,p=await buka(h3,w,h),n=await tampak(p);
  ok(`Paritas ${E}: karakter per layar ≥85% dari 390x780`,n>=0.85*dasarTegak,`${n} vs ${dasarTegak} (${Math.round(100*n/dasarTegak)}%)`);
  const k=await p.evaluate(()=>{const el=document.querySelector('[data-p="0"]'),cs=getComputedStyle(el),x=document.createElement('canvas').getContext('2d');x.font=cs.fontSize+' '+cs.fontFamily;return{lebar:el.getClientRects()[0].width,perBaris:el.getClientRects()[0].width/(x.measureText(el.textContent).width/el.textContent.length),font:cs.fontSize}});
  ok(`Kolom ${E}: sekitar 40-50 karakter per baris`,k.perBaris>=40&&k.perBaris<=52,JSON.stringify(k));
  const total=+(await p.textContent('.tx-hal')).split('/')[1];
  await p.mouse.click(w-5,h/2);await p.waitForTimeout(150);
  ok(`Halaman ${E}: ketuk tepi kanan maju, kiri mundur`,(await p.textContent('.tx-hal')).startsWith('2 /'));
  await p.mouse.click(15,h/2);await p.waitForTimeout(150);
  ok(`Halaman ${E}: ketuk tepi kiri kembali ke halaman 1`,(await p.textContent('.tx-hal')).startsWith('1 /'));
  await p.mouse.move(w*0.7,h/2);await p.mouse.down();await p.mouse.move(w*0.3,h/2,{steps:6});await p.mouse.up();await p.waitForTimeout(150);
  ok(`Halaman ${E}: geser mendatar pindah halaman`,(await p.textContent('.tx-hal')).startsWith('2 /'));
  for(let i=0;i<total+2;i++)await p.mouse.click(w-5,h/2);await p.waitForTimeout(200);
  const a=await p.evaluate(()=>{const c=[...document.querySelectorAll('.tx-pilih .ch')].map(b=>b.getBoundingClientRect()),j=document.querySelector('.tx-jendela').getBoundingClientRect();return{dalam:c.length===2&&c.every(r=>r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight),kanan:c[0]&&(c[0].left>j.left+j.width/2-30||![...document.querySelectorAll('[data-p]')].some(e=>[...e.getClientRects()].some(r=>r.right>j.left&&r.left<j.right))),hal:document.querySelector('.tx-hal').textContent}});
  ok(`Pilihan ${E}: ada di halaman terakhir, terjangkau; dua pilihan jadi panel di kanan teks (atau sendiri di halaman akhir)`,a.dalam&&a.kanan&&a.hal===`${total} / ${total}`,JSON.stringify(a));
  await p.context().close();
  const q=await buka(h8,w,h);for(let i=0;i<12;i++)await q.mouse.click(w-5,h/2);await q.waitForTimeout(200);
  const b=await q.evaluate(()=>{const c=[...document.querySelectorAll('.tx-pilih .ch')].map(b=>b.getBoundingClientRect());return{n:c.length,dalam:c.every(r=>r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight),kolom:new Set(c.map(r=>Math.round(r.left))).size,t:Math.min(...c.map(r=>r.height))}});
  ok(`Pilihan ${E}: delapan pilihan berupa grid dua kolom, semua di dalam layar, ≥44px`,b.n===8&&b.dalam&&b.kolom===2&&b.t>=43.5,JSON.stringify(b));
  await q.locator('.tx-pilih .ch').first().click();await q.waitForTimeout(300);
  ok(`Pilihan ${E}: memilih berpindah bagian`,/Sampai\./.test(await q.textContent('#app')));await q.context().close();
}
{const p=await buka(h3,844,390);await p.mouse.click(829,195);await p.mouse.click(829,195);await p.waitForTimeout(200);
  const pos=await p.evaluate(()=>eng.posisi);
  ok('Posisi: disimpan sebagai (paragraf, offset karakter), bukan nomor halaman',pos&&Number.isInteger(pos.p)&&Number.isInteger(pos.o)&&pos.p>0&&!('halaman' in pos),JSON.stringify(pos));
  await p.locator('.bilah-zona').click();await p.click('button[data-a="ly-buka"]');await p.click('dialog button:has-text("Pengaturan")');await p.click('dialog button:has-text("22")');await p.waitForTimeout(300);
  await p.click('dialog button:has-text("Tutup")');await p.click('dialog button:has-text("Tutup")');await p.waitForTimeout(300);
  ok('Posisi: ukuran huruf 22px diterapkan dan karakter yang tadi dibaca masih tampak',await p.evaluate(()=>getComputedStyle(document.querySelector('.stage .pc')).fontSize==='22px')&&await terlihat(p,pos));
  await p.setViewportSize({width:390,height:780});await p.waitForTimeout(600);
  ok('Posisi: diputar ke tegak, karakter yang sama tetap tampak',await terlihat(p,pos),JSON.stringify(await p.evaluate(()=>scrollY)));
  await p.setViewportSize({width:740,height:360});await p.waitForTimeout(600);
  ok('Posisi: diputar lagi ke miring, karakter yang sama tetap tampak; posisi tersimpan tidak bergeser',await terlihat(p,pos)&&await p.evaluate(c=>eng.posisi.p===c.p&&eng.posisi.o===c.o,pos));
  await p.reload();await p.waitForTimeout(700);
  ok('Posisi: dimuat ulang, kembali ke tempat yang sama',await terlihat(p,pos));
  await p.locator('.bilah-zona').click();await p.click('.kepala button[data-a="rs"]');await p.waitForTimeout(400);
  ok('Posisi: Mulai ulang kembali ke halaman pertama',(await p.textContent('.tx-hal')).startsWith('1 /'));await p.context().close()}
/* cara baca "gulir": gulir mendatar yang berhenti di kolom */
{const p=await buka(h3,844,390,{'divonel-atur-baca':'gulir'});
  const g=await p.evaluate(()=>{const j=document.querySelector('.tx-jendela');return{gulir:getComputedStyle(j).overflowX,snap:getComputedStyle(j).scrollSnapType,lebih:j.scrollWidth>j.clientWidth*2}});
  ok('Gulir: area baca bisa digulir mendatar dengan henti di kolom',g.gulir==='auto'&&/x/.test(g.snap)&&g.lebih,JSON.stringify(g));
  await p.mouse.move(400,200);await p.mouse.wheel(500,0);await p.waitForTimeout(900);
  const s=await p.evaluate(()=>{const j=document.querySelector('.tx-jendela'),k=document.querySelector('.tx-kolom'),c=parseFloat(getComputedStyle(k).columnGap),step=(k.getBoundingClientRect().width-c)/2+c;return{x:j.scrollLeft,sisa:Math.abs(j.scrollLeft/step-Math.round(j.scrollLeft/step)),pos:eng.posisi}});
  ok('Gulir: berhenti tepat di batas kolom dan posisi tersimpan',s.x>0&&s.sisa<0.03&&s.pos&&s.pos.p>0,JSON.stringify(s));
  for(let i=0;i<20;i++){await p.mouse.wheel(600,0);await p.waitForTimeout(60)}await p.waitForTimeout(700);
  ok('Gulir: sampai ujung, pilihan tampak',await p.evaluate(()=>[...document.querySelectorAll('.tx-pilih .ch')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight})));
  await p.context().close()}
/* ── 4. transisi dan ekspresi ── */
const trans=(extra='')=>({version:'1.2',id:'tr'+extra.length,title:'Transisi',awal:'panggung.kiri = "orang_a"'+extra,chapters:[{id:'c1',title:'B',mode:'vn'}],folders:[],files:[],passages:[
  {id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,gambar:'latar1',content:'Satu.\nSatu lagi.',choices:[{id:'a',text:'Maju',to:'p2',efek:'panggung.kiri = "orang_a2"'}]},
  {id:'p2',title:'Dua',chapter:'c1',x:0,y:0,gambar:'latar2',content:'Dua.',choices:[{id:'b',text:'Lagi',to:'p3'}]},
  {id:'p3',title:'Tiga',chapter:'c1',x:0,y:0,gambar:'latar2',content:'Tiga.',choices:[]}]});
const anim=p=>p.evaluate(()=>[...document.querySelectorAll('.vn img')].map(i=>{const c=getComputedStyle(i);return[i.dataset.gambar,i.classList.contains('vn-keluar')?'keluar':i.classList.contains('vn-masuk')?'masuk':'diam',c.animationName,c.animationDuration,c.animationDelay,c.display].join(':')}));
const ketukLalu=async p=>{await p.click('.vn-ketuk',{position:{x:60,y:90}});await p.waitForTimeout(150)};
const t1=await ekspor(trans(),GAMBAR),t2=await ekspor(trans('\npanggung.transisi = "fade"'),GAMBAR);
{const p=await buka(t1,844,390,{'divonel-atur-kecepatan':'instan'});
  await p.waitForTimeout(700);await ketukLalu(p);
  let a=await anim(p);ok('Transisi: baris berikutnya di adegan sama tidak menganimasikan ulang latar/figur',a.length===2&&a.every(x=>x.includes(':diam:none')),a.join(' '));
  await p.click('.vn-pilihan .ch');await p.waitForTimeout(60);a=await anim(p);
  ok('Transisi: ganti latar = dissolve (lama memudar, baru muncul bersamaan)',a.some(x=>x.startsWith('latar1:keluar:vn-hilang:0.5s:0s'))&&a.some(x=>x.startsWith('latar2:masuk:vn-muncul:0.5s:0s')),a.join(' '));
  ok('Ekspresi: ganti aset di posisi sama = transisi pendek 0,2 detik',a.some(x=>x.startsWith('orang_a:keluar:vn-hilang:0.2s'))&&a.some(x=>x.startsWith('orang_a2:masuk:vn-muncul:0.2s'))&&await p.locator('.vn-figur.vn-kiri.vn-ekspresi').count()===1,a.join(' '));
  await p.waitForTimeout(800);
  ok('Transisi: sesudah selesai gambar lama tak terlihat dan yang baru penuh',await p.evaluate(()=>[...document.querySelectorAll('.vn img')].every(i=>getComputedStyle(i).opacity===(i.classList.contains('vn-keluar')?'0':'1'))));
  await p.click('.vn-pilihan .ch');await p.waitForTimeout(100);a=await anim(p);
  ok('Transisi: latar/figur yang tidak berubah antar bagian tidak dianimasikan',a.length===2&&a.every(x=>x.includes(':diam:')),a.join(' '));await p.context().close()}
{const p=await buka(t2,844,390,{'divonel-atur-kecepatan':'instan'});await ketukLalu(p);await p.click('.vn-pilihan .ch');await p.waitForTimeout(60);const a=await anim(p);
  ok('Transisi: panggung.transisi = "fade" memudar keluar dulu baru masuk',a.some(x=>x.startsWith('latar1:keluar:vn-hilang:0.3s:0s'))&&a.some(x=>x.startsWith('latar2:masuk:vn-muncul:0.3s:0.3s')),a.join(' '));await p.context().close()}
{const p=await buka(t1,844,390,{'divonel-atur-kecepatan':'instan'});await p.emulateMedia({reducedMotion:'reduce'});await ketukLalu(p);await p.click('.vn-pilihan .ch');await p.waitForTimeout(60);const a=await anim(p);
  ok('Kurangi gerak: tanpa animasi, gambar lama tidak ditampilkan',a.every(x=>x.split(':')[2]==='none')&&a.filter(x=>x.includes(':keluar:')).every(x=>x.endsWith(':none')),a.join(' '));await p.context().close()}
{const p=await buka(t1,844,390,{'divonel-atur-kecepatan':'instan'});await p.evaluate(()=>{window.__jejak=[];new MutationObserver(()=>{window.__jejak.push(document.querySelectorAll('.vn-keluar,.vn-masuk').length)}).observe(document.getElementById('app'),{childList:true})});
  await p.click('.vn-cepat button:has-text("⋯")');await p.click('.vn-cepat button:has-text("Lewati")');await p.waitForTimeout(100);await p.evaluate(()=>{window.__jejak=[]});await p.waitForTimeout(500);
  const sampai=await p.locator('.vn-pilihan .ch').count();await p.evaluate(()=>{eng.ui.lewati=true});await p.click('.vn-pilihan .ch');await p.waitForTimeout(80);
  ok('Lewati: transisi dimatikan selama melompati',sampai===1&&await p.evaluate(()=>window.__jejak.length>0&&window.__jejak[0]===0),JSON.stringify(await p.evaluate(()=>window.__jejak)));await p.context().close()}
/* ── 5. placeholder dan skema aset ── */
const kosong={version:'1.2',id:'as1',title:'Aset',awal:'panggung.kiri = "belum_figur"',chapters:[{id:'c1',title:'B',mode:'vn'}],folders:[],files:[],
  layar:{menu:{akar:{tipe:'jendela',judul:'Menu',isi:[{tipe:'gambar',aset:'belum_ikon'},{tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}}},
  passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,gambar:'belum_latar',content:'Tanpa gambar.',choices:[{id:'a',text:'Lanjut',to:'p2'}]},{id:'p2',title:'Dua',chapter:'c1',x:0,y:0,mode:'teks',gambar:'belum_latar2',content:'Teks.',choices:[{id:'b',text:'Polos',to:'p3'}]},{id:'p3',title:'Tiga',chapter:'c1',x:0,y:0,content:'Polos.',choices:[]}]};
{const html=await ekspor(kosong);const p=await buka(html,844,390,{'divonel-atur-kecepatan':'instan'});
  const bersih=async()=>p.evaluate(()=>document.querySelectorAll('#app .rd-kosong,#dlg .rd-kosong,#app img[src=""]').length===0&&document.querySelectorAll('#app img').length===0);
  ok('Placeholder: hasil ekspor VN tidak memuat kotak aset yang belum ada',await bersih());
  await p.locator('.vn-cepat button:has-text("⋯")').click();await p.click('.vn-cepat button:has-text("Menu")');await p.waitForTimeout(200);
  ok('Placeholder: hasil ekspor layar tidak memuat kotak atau gambar rusak',await p.evaluate(()=>!document.querySelector('#dlg .rd-kosong,#dlg img')));
  await p.click('dialog button:has-text("Tutup")');await p.click('.vn-pilihan .ch');await p.waitForTimeout(250);ok('Placeholder: mode teks di ekspor juga polos',await bersih());
  await p.mouse.click(400,200);await p.locator('.tx-pilih .ch,#app .ch').first().click();await p.waitForTimeout(250);ok('Bagian tanpa referensi gambar tampil polos tanpa galat',await bersih()&&/Polos\./.test(await p.textContent('#app')));await p.context().close()}
/* pratinjau editor: kotak bernama; skema aset; pemeriksa */
await ed.setViewportSize({width:1100,height:800});
await ed.evaluate(s=>{db.stories=db.stories.filter(v=>v.id!==s.id);db.stories.push(JSON.parse(JSON.stringify(s)));db.active=s.id;diPustaka=false;docView='main';render()},kosong);await ed.waitForTimeout(400);
await ed.click('[data-a="ide-panel"][data-id="play"]');await ed.waitForTimeout(1800);
const fr=ed.frameLocator('#play-iframe');
ok('Placeholder: pratinjau editor menampilkan kotak bernama untuk latar dan figur',(await fr.locator('.vn .rd-kosong').allTextContents()).sort().join()==='belum_figur,belum_latar',(await fr.locator('.vn .rd-kosong').allTextContents()).join());
const temuan=await ed.evaluate(()=>periksa(S()).filter(x=>x.kode==='aset-hilang').map(x=>x.teks));
ok('Pemeriksa: semua rujukan aset yang tidak ada ditandai peringatan (latar, figur, layar)',temuan.length===4&&['belum_figur','belum_latar','belum_latar2','belum_ikon'].every(i=>temuan.some(t=>t.includes('"'+i+'"'))),temuan.join(' | '));
await ed.click('[data-a="ide-ptab"][data-id="periksa"]');await ed.waitForTimeout(300);
ok('Pemeriksa: panel Periksa menampilkan ikon ⚠️ pada temuan aset',await ed.locator('.pr-peringatan',{hasText:'belum_latar2'}).locator('.pr-ik').textContent()==='⚠️');
const skema=await ed.evaluate(async()=>{const s=S();s.aset={lama:{path:'aset/lama.png',tipe:'image/png'},lagu:{path:'aset/lagu.ogg',tipe:'audio/ogg'}};const a=metaAset(s,'lama'),b=metaAset(s,'lagu');
  const k=document.createElement('canvas');k.width=8;k.height=8;const blob=await new Promise(o=>k.toBlob(o,'image/png'));await tambahAset(s.id,'lama',blob);
  return{a,b,ukuran:s.aset.lama.ukuran===blob.size,utuh:s.aset.lagu}});
ok('Skema aset: entri lama sah tanpa migrasi (jenis ditebak dari tipe, bidang lain kosong); ukuran dicatat saat diunggah',skema.a.jenis==='latar'&&skema.b.jenis==='musik'&&skema.a.tag.length===0&&skema.a.lisensi===''&&skema.ukuran&&!('jenis' in skema.utuh),JSON.stringify(skema));
await ed.evaluate(()=>{ideBukaBerkas('a','lama');render()});await ed.waitForTimeout(500);
await ed.selectOption('#ide-am-jenis','karakter');await ed.fill('#ide-am-tag','tokoh, senyum');await ed.locator('#ide-am-tag').blur();await ed.fill('#ide-am-gaya','cat air');await ed.locator('#ide-am-gaya').blur();await ed.fill('#ide-am-prompt','potret <b>ramah</b>');await ed.locator('#ide-am-prompt').blur();await ed.fill('#ide-am-lisensi','CC0');await ed.locator('#ide-am-lisensi').blur();await ed.waitForTimeout(200);
ok('Skema aset: kolom keterangan di halaman aset tersimpan (jenis, tag, gaya, prompt, lisensi)',await ed.evaluate(()=>{const m=metaAset(S(),'lama');return m.jenis==='karakter'&&m.tag.join('|')==='tokoh|senyum'&&m.gaya==='cat air'&&m.prompt==='potret <b>ramah</b>'&&m.lisensi==='CC0'&&m.ukuran>0}));
/* ── 6. renderer komik: satu data, dua varian ── */
const komik={version:'1.2',id:'km1',title:'Komik',awal:'skor = 0',chapters:[{id:'c1',title:'B',mode:'komik'}],folders:[],files:[],
  passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,gambar:'latar1',content:'Narasi pembuka di atas gambar pertama.\n\n[panel: latar2]\nAni: Lihat ke sana.\nBudi: Mana?\n\n[panel: orang_a]\n\nAni: Panel tanpa gambar, hanya kata-kata.',choices:[{id:'a',text:'Ikuti',to:'p2',efek:'skor + 1'},{id:'b',text:'Diam',to:'p2'}]},{id:'p2',title:'Dua',chapter:'c1',x:0,y:0,content:'Tamat.',choices:[]}]};
const km=await ekspor(komik,GAMBAR);
const panelTampak=p=>p.evaluate(()=>[...document.querySelectorAll('.km-panel')].filter(e=>{const r=e.getBoundingClientRect();return r.left<innerWidth-2&&r.right>2&&r.top<innerHeight&&r.bottom>0}).map(e=>+e.dataset.p));
for(const[w,h]of UKURAN){
  const E=`${w}x${h}`,miring=w>h,p=await buka(km,w,h);
  const d=await p.evaluate(()=>({n:document.querySelectorAll('.km-panel').length,img:[...document.querySelectorAll('.km-img')].map(i=>i.dataset.gambar+':'+i.naturalWidth+'x'+i.naturalHeight).join(),nama:[...document.querySelectorAll('.km-nama')].map(x=>x.textContent).join(),mentah:/\[panel/.test(document.getElementById('app').textContent)}));
  ok(`Komik ${E}: empat panel dari isi bagian, gambar ukuran nyata ikut terekspor, "Nama:" jadi balon`,d.n===4&&d.img==='latar1:1280x720,latar2:1280x720,orang_a:420x900'&&d.nama==='Ani,Budi,Ani'&&!d.mentah,JSON.stringify(d));
  if(miring){
    ok(`Komik ${E}: satu panel per layar, tanpa gulir halaman`,(await panelTampak(p)).join()==='0'&&await tanpaGulir(p)&&await p.textContent('.tx-hal')==='1 / 4');
    const g=await p.evaluate(()=>{const s=document.querySelector('.km-panel'),a=s.querySelector('.km-gbr').getBoundingClientRect(),b=s.querySelector('.km-teks').getBoundingClientRect();return{a:a.bottom<=innerHeight&&a.width>innerWidth*0.45,b:b.right<=innerWidth+0.5&&b.left>=a.right}});
    ok(`Komik ${E}: gambar di kiri, teks di kanan, keduanya di dalam layar`,g.a&&g.b,JSON.stringify(g));
    await p.mouse.click(w-5,h/2);await p.waitForTimeout(150);const a=(await panelTampak(p)).join();
    await p.mouse.move(w*0.6,h/2);await p.mouse.down();await p.mouse.move(w*0.2,h/2,{steps:5});await p.mouse.up();await p.waitForTimeout(150);
    ok(`Komik ${E}: ketuk tepi dan geser pindah panel`,a==='1'&&(await panelTampak(p)).join()==='2',a);
    await p.mouse.click(w-5,h/2);await p.waitForTimeout(150);
    ok(`Komik ${E}: pilihan di panel terakhir, ≥44px, di dalam layar`,await p.evaluate(()=>{const c=[...document.querySelectorAll('.km-pilih .ch')];return c.length===2&&c.every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>=43.5})}));
    await p.mouse.click(w/2,10);await p.waitForTimeout(150);
    await p.click('.km-pilih .ch >> nth=0');await p.waitForTimeout(300);
    ok(`Komik ${E}: memilih menjalankan efek dan pindah bagian`,await p.evaluate(()=>eng.inti.status.baca('skor')===1)&&/Tamat\./.test(await p.textContent('#app')));
  }else{
    const v=await p.evaluate(()=>({kol:new Set([...document.querySelectorAll('.km-panel')].map(e=>Math.round(e.getBoundingClientRect().left))).size,turun:[...document.querySelectorAll('.km-panel')].every((e,i,a)=>!i||e.getBoundingClientRect().top>=a[i-1].getBoundingClientRect().bottom),gulir:document.scrollingElement.scrollHeight>innerHeight,lebar:document.scrollingElement.scrollWidth<=innerWidth,hal:!!document.querySelector('.km-halaman')}));
    ok(`Komik ${E}: tegak = semua panel bergulir ke bawah`,v.kol===1&&v.turun&&v.gulir&&v.lebar&&!v.hal,JSON.stringify(v));
  }
  const tb=await periksaTombol(p,'.stage button');ok(`Komik ${E}: tombol ≥44px dan huruf ≥16px`,!tb.length,tb.join('; '));
  await p.context().close();
}
{const p=await buka(km,844,390);await p.mouse.click(839,195);await p.mouse.click(839,195);await p.waitForTimeout(200);
  await p.setViewportSize({width:390,height:780});await p.waitForTimeout(700);
  ok('Komik posisi: diputar ke tegak, panel yang dibaca (ke-3) tampak di atas',await p.evaluate(()=>{const r=document.querySelector('.km-panel[data-p="2"]').getBoundingClientRect();return r.top>=-4&&r.top<innerHeight*0.6}),await p.evaluate(()=>JSON.stringify([eng.posisi,scrollY,[...document.querySelectorAll('.km-panel')].map(e=>e.getBoundingClientRect().top)])));
  await p.setViewportSize({width:740,height:360});await p.waitForTimeout(700);
  ok('Komik posisi: diputar lagi ke miring, tetap di panel ke-3',(await panelTampak(p)).join()==='2');
  await p.reload();await p.waitForTimeout(600);ok('Komik posisi: dimuat ulang, tetap di panel ke-3',(await panelTampak(p)).join()==='2');await p.context().close()}
/* lebar panggung berubah tanpa mengubah jendela (layar terbagi): halaman dihitung ulang */
{const s=tx3('t',dua,{layar:{peta:{tata:'terbagi',akar:{tipe:'jendela',judul:'Panel',isi:[{tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}},menu:{akar:{tipe:'jendela',judul:'Menu',isi:[{tipe:'tombol',label:'Panel',aksi:{aksi:'bukaLayar',id:'peta'}}]}}}});
  const p=await buka(await ekspor(s),844,390);await p.locator('.bilah-zona').click();await p.click('button[data-a="ly-buka"]');await p.click('#dlg button:has-text("Panel")');await p.waitForTimeout(600);
  const rapi=()=>p.evaluate(()=>{const j=document.querySelector('.tx-jendela').getBoundingClientRect();return[...document.querySelectorAll('.tx-kolom [data-p]')].flatMap(e=>[...e.getClientRects()]).filter(r=>r.right>j.left+2&&r.left<j.right-2).every(r=>r.left>=j.left-1&&r.right<=j.right+1)&&Math.abs(hal.langkah-(hal.kolom.getBoundingClientRect().width+24)/2)<1});
  await p.evaluate(()=>halGeser(1));await p.waitForTimeout(150);ok('Halaman: dengan panel terbagi terbuka, kolom tetap pas (tidak terpotong)',await rapi());
  await p.click('.ly-host button:has-text("Tutup")');await p.waitForTimeout(400);
  if(await p.evaluate(()=>!!document.querySelector('#dlg[open]')))await p.keyboard.press('Escape');await p.waitForTimeout(600);
  ok('Halaman: panel ditutup, kolom dihitung ulang lagi',await rapi());await p.context().close()}
/* ── 7. menu utama bawaan dan ikon ☰ di semua mode ── */
{const s=cerita('mn');s.menuUtama=true;const p=await buka(await ekspor({...s,id:'mn0'},GAMBAR),844,390);await p.context().close();
  const t=tx3('mu',dua);
  const bawaan=await ed.evaluate(async s=>{inlineJanji.delete(s.id);db.stories.push(s);await inlineSiap(s.id);return await bangunGame(denganInline(s))},{...t,id:'mn1'});
  const mati=await ekspor({...t,id:'mn2',menuUtama:false});
  for(const[w,h]of UKURAN){const E=`${w}x${h}`;
    const q=await buka(bawaan,w,h);
    ok(`Menu utama ${E}: bawaan tampil tanpa diminta; Mulai masuk ke cerita`,await q.evaluate(()=>!!document.querySelector('.ly-penuh'))&&(await q.click('#ly-host button:has-text("Mulai")'),await q.waitForTimeout(300),await q.evaluate(()=>!document.getElementById('ly-host'))));
    await q.context().close();
    const r=await buka(mati,w,h);ok(`Menu utama ${E}: bisa dimatikan`,await r.evaluate(()=>!document.getElementById('ly-host')));await r.context().close();
  }}
{const semua=[['teks',await ekspor(tx3('ik',dua))],['vn',vn],['komik',km]];
  for(const[nama,html]of semua)for(const[w,h]of UKURAN){const E=`${nama} ${w}x${h}`,p=await buka(html,w,h,{'divonel-atur-kecepatan':'instan'});
    const m=await p.evaluate(()=>{const b=[...document.querySelectorAll('.bilah-zona span')];if(b.length!==1)return{n:b.length};const e=b[0],r=e.getBoundingClientRect(),cs=getComputedStyle(e);let op=1;for(let x=e;x;x=x.parentElement)op*=+getComputedStyle(x).opacity;
      const atas=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      const tabrak=[...document.querySelectorAll('#app p[data-p],#app .km-balon,#app .kepala button,#app .ch,#app h2')].filter(x=>x.offsetParent).flatMap(x=>[...x.getClientRects()]).filter(q=>q.left<r.right-1&&q.right>r.left+1&&q.top<r.bottom-1&&q.bottom>r.top+1&&q.left<innerWidth).length;
      return{n:1,w:r.width,h:r.height,kanan:innerWidth-r.right,atas:r.top,op,bg:cs.backgroundColor,kena:!!atas&&!!atas.closest('.bilah-zona'),tabrak}});
    ok(`☰ ${E}: terlihat semi-transparan di pojok kanan atas, ≥44px, bisa diketuk, tidak menimpa teks/tombol`,m.n===1&&m.w>=43.5&&m.h>=43.5&&m.kanan<=16&&m.atas<=12&&m.op===1&&/rgba\(.*0\.\d+\)/.test(m.bg)&&m.kena&&!m.tabrak,JSON.stringify(m));
    await p.locator('.bilah-zona span').click();await p.waitForTimeout(250);
    ok(`☰ ${E}: ketukan membuka bilah atau menu`,await p.evaluate(()=>{const k=document.querySelector('.kepala');return document.getElementById('dlg').open||(!!k&&getComputedStyle(k).display!=='none')}));
    await p.context().close();}}
/* ── 8. titik fokus latar dan bingkai hitam ── */
{const s=cerita('fk');const html=await ed.evaluate(async([s,g])=>{
    const buat=(w,h)=>new Promise(o=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');x.fillStyle='#f00';x.fillRect(0,0,w/2,h);x.fillStyle='#00f';x.fillRect(w/2,0,w/2,h);k.toBlob(o,'image/png')});
    s.menuUtama=false;s.awal='';db.stories.push(s);await tambahAset(s.id,'latar1',await buat(1280,720));await tambahAset(s.id,'latar2',await buat(1280,720));
    ubahMetaAset(s,'latar1',{fokusX:'100',fokusY:'0'});ubahMetaAset(s,'latar2',{bingkai:true});
    inlineJanji.delete(s.id);await inlineSiap(s.id);return await bangunGame(denganInline(s))},[s,{}]);
  const p=await buka(html,390,780,{'divonel-atur-kecepatan':'instan'});
  const gaya=()=>p.evaluate(()=>{const i=document.querySelector('img.vn-latar:not(.vn-keluar)'),c=getComputedStyle(i);return[c.objectFit,c.objectPosition,c.backgroundColor].join(' ')});
  ok('Fokus: latar dipotong mengikuti titik fokus',await gaya().then(v=>v.startsWith('cover 100% 0%')),await gaya());
  const px=await p.screenshot({clip:{x:10,y:150,width:1,height:1}});
  const warna=await p.evaluate(async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.drawImage(i,0,0);return[...x.getImageData(0,0,1,1).data]},px.toString('base64'));
  ok('Fokus: di layar tegak yang terlihat adalah sisi kanan gambar (biru)',warna[2]>warna[0]+100,warna.join());
  await p.click('.vn-ketuk',{position:{x:60,y:90}});await p.waitForTimeout(150);await p.click('.vn-pilihan .ch >> nth=0');await p.waitForTimeout(900);
  ok('Fokus: opsi bingkai hitam menampilkan gambar utuh',await gaya().then(v=>v.startsWith('contain')&&/rgb\(0, 0, 0\)/.test(v)),await gaya());
  await p.context().close();
  await ed.setViewportSize({width:1100,height:800});
  await ed.evaluate(()=>{db.active='fk';diPustaka=false;docView='main';render()});await ed.waitForTimeout(400);
  await ed.evaluate(()=>{ideBukaBerkas('a','latar1');ideSbRender();ideEditorRender()});await ed.waitForSelector('#ide-apv img');
  const k=await ed.locator('#ide-apv img').boundingBox();await ed.mouse.click(k.x+k.width*.25,k.y+k.height*.75);await ed.waitForTimeout(200);
  ok('Editor: ketuk pratinjau mengubah titik fokus',await ed.evaluate(()=>{const a=db.stories.find(v=>v.id==='fk').aset.latar1;return Math.abs(a.fokus.x-25)<=2&&Math.abs(a.fokus.y-75)<=2&&+document.getElementById('ide-am-fokusX').value===a.fokus.x}));
  await ed.check('#ide-am-bingkai');await ed.waitForTimeout(150);
  ok('Editor: centang bingkai hitam tersimpan',await ed.evaluate(()=>db.stories.find(v=>v.id==='fk').aset.latar1.bingkai===true));
}
ok('Tanpa galat JavaScript',!gE.length,gE.join('|'));
await br.close();console.log(gagal?`\n${gagal} GAGAL`:'\nSemua lulus');process.exit(gagal?1:0);
