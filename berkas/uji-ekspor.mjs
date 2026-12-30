/* Uji game hasil ekspor: bangun HTML mandiri dari cerita contoh "Dunia kecil", mainkan di viewport HP, periksa tampilan (menu dari data, "Lainnya").
   Jalankan: `python3 -m http.server 8765` di folder proyek, lalu `node berkas/uji-ekspor.mjs` (butuh playwright). Tangkapan layar: /tmp/ekspor-*.png */
import { createRequire } from 'module';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c)=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n)};
const br=await pw.chromium.launch();
const ed=await br.newPage();const gE=[];ed.on('pageerror',e=>gE.push(e.message));
await ed.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
await ed.goto(BASE+'index.html');await ed.waitForTimeout(800);
const html=await ed.evaluate(async()=>{const s=JSON.parse(DEMO_DUNIA);s.id='dunia';s.menuUtama=false;return await bangunGame(s)});
ok('Ekspor: HTML mandiri terbangun ('+Math.round(html.length/1024)+' KB)',typeof html==='string'&&html.length>20000);
const g=await br.newPage({viewport:{width:390,height:780}});const gG=[];g.on('pageerror',e=>gG.push(e.message));
await g.setContent(html);await g.waitForTimeout(800);
const tombol=()=>g.$$eval('button.ch',b=>b.map(x=>x.textContent.trim()));
ok('Game ekspor: tiga tingkat kesulitan tampil',(await tombol()).length===3);
await g.click('button.ch:has-text("Hard")');await g.waitForTimeout(400);
let t=await tombol();
ok('Game ekspor: menu tempat dan tokoh dibuat dari data',t.some(x=>/Pergi ke/.test(x))&&t.some(x=>/Bicara dengan/.test(x)),t.join(' | '));
await g.screenshot({path:'/tmp/ekspor-desa.png'});
const bicara=g.locator('button.ch:has-text("Bicara dengan")').first();
if(await bicara.count()){await bicara.click();await g.waitForTimeout(400);t=await tombol();
 ok('Game ekspor: menu niat tampil',t.some(x=>/Bertanya/.test(x)),t.join(' | '));
 await g.click('button.ch:has-text("Bertanya")');await g.waitForTimeout(300);
 const teks=await g.evaluate(()=>document.body.innerText);
 ok('Game ekspor: jawaban dirakit tampil tanpa tanda #',/Kamu berbicara dengan/.test(teks)&&!/#\w+#/.test(teks));
 for(let i=0;i<2;i++){await g.click('button.ch:has-text("Mengancam")');await g.waitForTimeout(300)}
 ok('Game ekspor: aksi terkunci tampil abu-abu dan tidak bisa diklik, dengan alasan',await g.locator('button.ch.terkunci[disabled]').count()>=1&&/Butuh percaya/.test(await g.locator('button.ch.terkunci').first().innerText()));
 await g.screenshot({path:'/tmp/ekspor-bicara.png'});
}else ok('Game ekspor: ada tokoh di balai',false);
/* "Lainnya": cerita kecil dengan 6 tempat, maks 2 */
const mini=await ed.evaluate(async()=>{const s={version:'1.2',id:'mini',menuUtama:false,title:'Mini',awal:['a.nama = "Satu"','b.nama = "Dua"','c.nama = "Tiga"','d.nama = "Empat"','e.nama = "Lima"','f.nama = "Enam"'].join('\n'),chapters:[{id:'c1',title:'B'}],folders:[],files:[{id:'f1',name:'menu',folder:null,mode:'tiap',lib:false,code:'tawarkan * maks 2 "Pilih {@.nama}"'}],passages:[{id:'p1',title:'Awal',chapter:'c1',x:0,y:0,start:true,content:'Mulai',choices:[]}]};return await bangunGame(s)});
const m=await br.newPage({viewport:{width:390,height:780}});const gM=[];m.on('pageerror',e=>gM.push(e.message));
await m.setContent(mini);await m.waitForTimeout(600);
const nb=await m.$$eval('button.ch',b=>b.length),det=await m.$$eval('details.lainnya',d=>d.length);
ok('"Lainnya": 6 pilihan terbagi 2 tampil + 4 di dalam Lainnya',det===1&&await m.$eval('details.lainnya',d=>d.querySelectorAll('button.ch').length)===4&&nb===6,`tombol ${nb}, details ${det}`);
const terlihat=await m.$$eval('button.ch',b=>b.filter(x=>x.checkVisibility({contentVisibilityAuto:true,visibilityProperty:true})).length);
ok('"Lainnya": tertutup bawaan (hanya 2 tombol terlihat)',terlihat===2,String(terlihat));
await m.click('details.lainnya summary');await m.waitForTimeout(200);
ok('"Lainnya": dibuka menampilkan 6 tombol',await m.$$eval('button.ch',b=>b.filter(x=>x.checkVisibility({contentVisibilityAuto:true,visibilityProperty:true})).length)===6);
await m.screenshot({path:'/tmp/ekspor-lainnya.png'});
ok('Tanpa galat JavaScript (editor, game, mini)',gE.length+gG.length+gM.length===0,[...gE,...gG,...gM].join('|'));
await br.close();console.log(gagal?`\n${gagal} GAGAL`:'\nSemua lulus');process.exit(gagal?1:0);
