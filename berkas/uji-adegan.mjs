/* Uji formulir "properti adegan": menulis sintaks panggung.* yang sama, membaca skrip yang sudah ada, dan hasilnya tampil di game. Butuh server 8765. */
import { createRequire } from 'module';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const ed=await br.newPage({viewport:{width:1100,height:800}});ed.on('pageerror',e=>gE.push(e.message));
await ed.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await ed.goto(BASE+'index.html');await ed.waitForTimeout(800);
await ed.evaluate(async()=>{
  const gbr=(w,h,c)=>new Promise(o=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,w,h);k.toBlob(o,'image/png')});
  const s={version:'1.2',id:'ad',title:'Adegan',menuUtama:false,awal:'',chapters:[{id:'c1',title:'B',mode:'vn'}],folders:[{id:'fo',name:'Bagian'}],
    files:[{id:'f1',name:'Satu',folder:'fo',code:'skor = 1; panggung.kanan = "orang_b"\nif skor > 0 {\n  panggung.tengah = "orang_b"\n}',lib:false}],
    passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,gambar:'latar1',content:'Halo.',masuk:'',refs:['f1'],choices:[{id:'a',text:'Lanjut',to:'p2'}]},
      {id:'p2',title:'Dua',chapter:'c1',x:0,y:0,content:'Dua.',masuk:'panggung.kiri = "orang_a"',choices:[]}]};
  db.stories.push(s);await tambahAset('ad','latar1',await gbr(1280,720,'#336'));await tambahAset('ad','orang_a',await gbr(420,900,'#a63'));await tambahAset('ad','orang_b',await gbr(420,900,'#3a6'));
  db.active='ad';diPustaka=false;docView='main';render();
});
await ed.waitForTimeout(400);
const buka=async id=>{await ed.evaluate(id=>{ideBukaBerkas('p',id);ideSbRender();ideEditorRender()},id);await ed.waitForTimeout(200);await ed.locator('.ide-tabs button',{hasText:'Properti'}).click();await ed.waitForTimeout(300)};
const nilai=k=>ed.inputValue('#ide-adg-'+k);
const s=()=>ed.evaluate(()=>{const s=db.stories.find(x=>x.id==='ad');return{f:s.files.map(f=>({n:f.name,c:f.code,m:f.milik||''})),m:s.passages.map(p=>p.masuk||'')}});
await buka('p1');
ok('Adegan: panel bagian punya latar, figur kiri/tengah/kanan, transisi',await ed.locator('#ide-gbr').count()===1&&await ed.locator('#ide-adg select').count()===4);
ok('Adegan: membaca skrip yang sudah ada',await nilai('kanan')==='=orang_b'&&await nilai('kiri')==='-',await nilai('kanan'));
ok('Adegan: pengaturan bersyarat diberi tahu dan tidak dianggap nilai tetap',await nilai('tengah')==='-'&&/bersyarat/.test(await ed.textContent('#ide-adg')));
await ed.selectOption('#ide-adg-kiri','=orang_a');await ed.waitForTimeout(150);
await ed.selectOption('#ide-adg-kanan','=');await ed.waitForTimeout(150);
await ed.selectOption('#ide-adg-transisi','=fade');await ed.waitForTimeout(150);
let d=await s();const milik=d.f.find(f=>f.m==='p1');
ok('Adegan: menulis sintaks panggung.* di skrip bagian',!!milik&&/^panggung\.kiri = "orang_a"$/m.test(milik.c)&&/^panggung\.kanan = ""$/m.test(milik.c)&&/^panggung\.transisi = "fade"$/m.test(milik.c),JSON.stringify(d));
ok('Adegan: baris lama diganti, baris lain dan bagian bersyarat utuh',d.f[0].c==='skor = 1\nif skor > 0 {\n  panggung.tengah = "orang_b"\n}',JSON.stringify(d.f[0].c));
ok('Adegan: formulir menampilkan nilai yang baru ditulis',await nilai('kiri')==='=orang_a'&&await nilai('kanan')==='='&&await nilai('transisi')==='=fade');
await ed.selectOption('#ide-adg-kanan','-');await ed.waitForTimeout(150);
d=await s();ok('Adegan: "Tidak diubah" menghapus barisnya',!/panggung\.kanan/.test(d.f.find(f=>f.m==='p1').c));
await buka('p2');
ok('Adegan: membaca kolom "Saat bagian ini dibuka"',await nilai('kiri')==='=orang_a');
await ed.selectOption('#ide-adg-kiri','=orang_b');await ed.waitForTimeout(150);
d=await s();ok('Adegan: nilai lama di kolom "saat dibuka" dipindah, tidak dobel',d.m[1]===''&&d.f.some(f=>f.m==='p2'&&f.c==='panggung.kiri = "orang_b"'),JSON.stringify(d));
const html=await ed.evaluate(async()=>{const s=db.stories.find(x=>x.id==='ad');inlineJanji.delete('ad');await inlineSiap('ad');return await bangunGame(denganInline(s))});
const g=await br.newPage({viewport:{width:844,height:390}});g.on('pageerror',e=>gE.push(e.message));await g.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
await g.route(BASE+'adegan.html',r=>r.fulfill({contentType:'text/html',body:html}));await g.goto(BASE+'adegan.html');await g.waitForTimeout(700);
const figur=()=>g.evaluate(()=>['kiri','tengah','kanan'].map(k=>{const i=document.querySelector(`.vn-${k} img:not(.vn-keluar)`);return i?i.dataset.gambar:''}).join());
ok('Adegan: di game, figur sesuai formulir dan skrip',await figur()==='orang_a,orang_b,',await figur());
await g.click('.vn-pilihan .ch');await g.waitForTimeout(900);
ok('Adegan: bagian berikutnya mengganti figur kiri',(await figur()).startsWith('orang_b,'),await figur());
ok('Tanpa galat JavaScript',!gE.length,gE.join('|'));
await br.close();console.log(gagal?`\n${gagal} GAGAL`:'\nSemua lulus');process.exit(gagal?1:0);
