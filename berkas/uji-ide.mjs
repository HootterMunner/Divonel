/* Uji IDE: ketik WYSIWYG, format, pilihan, tag/warna, kode (css/js), bagian baru, menu, Play, Peta (klik dua kali).
   Jalankan: `python3 -m http.server 8765` di folder proyek, lalu `node berkas/uji-ide.mjs` (butuh playwright). */
import { createRequire } from 'module';
const require=createRequire('/opt/npm-tools/node_modules/');
const { chromium }=require('playwright');
const BASE='http://localhost:8765/';
let gagal=0;const ok=(n,c)=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n)};
const br=await chromium.launch();
for(const mobile of [false,true]){
  const p=await br.newPage({viewport:mobile?{width:390,height:780}:{width:1280,height:800}});
  const galat=[];p.on('pageerror',e=>galat.push(e.message));
  await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
  await p.goto(BASE+'index.html');await p.waitForTimeout(800);
  await p.click('text=Muat cerita contoh');await p.waitForTimeout(800);
  await p.click('[data-a="open"]');await p.waitForTimeout(1000);
  ok((mobile?'HP ':'Desktop ')+'tanpa scroll halaman',await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1));
  if(mobile){await p.click('[data-a="laci"]');await p.waitForTimeout(300)}
  await p.click('.tr-row[data-k="p"]');await p.waitForTimeout(400);
  if(mobile)continue;
  const w=await p.$('.wys');await w.click();await p.keyboard.press('Control+End');await p.keyboard.press('Enter');await p.keyboard.type('Baris baru');await p.waitForTimeout(600);
  ok('Enter menjadi baris baru',/\nBaris baru$/.test(await p.evaluate(()=>P(S(),ideAktif.id).content)));
  await p.keyboard.down('Shift');for(let i=0;i<5;i++)await p.keyboard.press('ArrowLeft');await p.keyboard.up('Shift');
  await p.click('[data-a="fmt"][data-id="bold"]');await p.waitForTimeout(500);
  ok('Tebal → <b>',/<b>/.test(await p.evaluate(()=>P(S(),ideAktif.id).content)));
  const n0=await p.evaluate(()=>P(S(),ideAktif.id).choices.length);
  await p.click('[data-a="ide-pil-tambah"]');await p.keyboard.type('Pilihan X');await p.waitForTimeout(500);
  ok('Pilihan baru tersimpan',await p.evaluate(n=>P(S(),ideAktif.id).choices.length===n+1&&P(S(),ideAktif.id).choices[n].text==='Pilihan X',n0));
  await p.click('[data-a="ide-tab"][data-id="prop"]');
  await p.fill('input[placeholder^="Tambah tag"]','uji');await p.keyboard.press('Enter');await p.waitForTimeout(300);
  ok('Tag tersimpan',await p.evaluate(()=>(P(S(),ideAktif.id).tags||[]).includes('uji')));
  await p.click('[data-a="ide-warna"][data-id="#ef4444"]');await p.waitForTimeout(300);
  ok('Warna node tersimpan',await p.evaluate(()=>P(S(),ideAktif.id).warna==='#ef4444'));
  await p.click('[data-a="ide-tab"][data-id="kode"]');
  await (await p.$('.ke textarea')).click();await p.keyboard.type('css\nbody{background:#222}\njs\nconsole.log(1)');await p.waitForTimeout(800);
  ok('Kode bagian tersimpan sebagai skrip milik',await p.evaluate(()=>(S().files||[]).some(f=>f.milik===ideAktif.id&&/background/.test(f.content||f.code||''))));
  await p.click('[data-a="ide-baru-menu"]');await p.click('[data-a="ide-baru"][data-id="cerita"]');await p.fill('#f1','Uji Baru');
  await p.click('dialog button:last-of-type');await p.waitForTimeout(500);
  ok('Passage cerita baru',await p.evaluate(()=>S().passages.some(x=>x.title==='Uji Baru')));
  for(const m of ['file','edit','format','pengaturan']){await p.click(`[data-a="menu"][data-id="${m}"]`);await p.waitForTimeout(150);ok('Menu '+m,await p.$$eval('.ide-dd button',e=>e.length)>0);await p.keyboard.press('Escape')}
  await p.click('[data-a="ide-panel"][data-id="play"]');await p.waitForTimeout(1500);
  ok('Panel Play memuat iframe',await p.$('#play-iframe')!==null);
  await p.click('[data-a="view"][data-id="map"]');await p.waitForTimeout(700);
  const f=await p.$('g.nd.folder'),fb=await f.boundingBox();await p.mouse.dblclick(fb.x+fb.width/2,fb.y+fb.height/2);await p.waitForTimeout(500);
  const nd=await p.$('g.nd:not(.folder)'),nb=await nd.boundingBox();await p.mouse.dblclick(nb.x+nb.width/2,nb.y+nb.height/2);await p.waitForTimeout(500);
  ok('Peta: klik dua kali membuka Editor',await p.evaluate(()=>docView==='main'&&ideAktif.t==='p'));
  ok('Tanpa galat JS',galat.length===0);if(galat.length)console.log(galat);
}
await br.close();process.exit(gagal?1:0);
