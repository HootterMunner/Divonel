/* Uji Peta: tarik garis, skrip di Peta, lembar bawah HP. Jalankan: `python3 -m http.server 8765` di folder proyek, lalu `node berkas/<nama>.mjs`. */
import { createRequire } from 'module';
const require=createRequire('/opt/npm-tools/node_modules/');
const { chromium }=require('playwright');
const BASE='http://localhost:8765/';
let gagal=0;const ok=(n,c,x='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(!c&&x?' → '+x:''))};
const br=await chromium.launch();const galat=[];
for(const mobile of [false,true]){
const ctx=await br.newContext({viewport:mobile?{width:390,height:780}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile});
const page=await ctx.newPage();page.on('pageerror',e=>galat.push(e.message));
await page.goto(BASE+'index.html');await page.waitForTimeout(1200);
// buka cerita demo & Peta lewat state langsung
await page.evaluate(()=>{const b=document.querySelector('[data-a="demo"]');if(b)b.click()});await page.waitForTimeout(800);
const info=await page.evaluate(()=>{
  const s=db.stories[db.stories.length-1]; if(!s)return null;
  db.active=s.id;diPustaka=false;docView='map';mapPath=null;
  // pastikan ada 2 bagian root + 1 skrip tersambung
  s.passages.forEach(p=>{p.chapter=null;p.x=null;p.y=null});
  s.files=s.files||[];
  const a=s.passages[0];
  s.files.push({id:'fk1',name:a.title,code:'',folder:null});
  view={x:10,y:10,k:.45};render();
  const b=s.passages.find(p=>p.id!==a.id&&!a.choices.some(c=>c.to===p.id)&&!p.start);
  return {n:s.passages.length,a:a.id,b:b.id,t:a.title};
});
ok((mobile?'HP ':'Desktop ')+'cerita demo ada',!!info);
if(!info)continue;
await page.waitForTimeout(300);
ok('tombol 🎯 hilang',(await page.locator('[data-a="resetview"]').count())===0);
ok('node skrip tampil',(await page.locator('.nd.kode').count())>=1);
ok('tombol lama (Rapikan/Pilih) hilang',(await page.locator('#mtb [data-a="mlay"], #mtb [data-a="selmode"]').count())===0);
const box=async id=>{const b=await page.locator(`.nd[data-id="${id}"]`).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
const A=await box(info.a),B=await box(info.b);
const sebelum=await page.evaluate(([a,b])=>P(S(),a).choices.filter(c=>c.to===b).length,[info.a,info.b]);ok('awal belum tersambung',sebelum===0);
// ketuk, ketuk lagi + tahan + geser ke B
await page.mouse.move(A.x,A.y);await page.mouse.down();await page.mouse.up();
await page.mouse.down();await page.mouse.move((A.x+B.x)/2,(A.y+B.y)/2,{steps:4});
ok('garis sementara muncul',(await page.locator('#tmpl').count())===1);
await page.mouse.move(B.x,B.y,{steps:4});
ok('tujuan disorot',(await page.locator('.nd.tujuan').count())===1);
await page.mouse.up();await page.waitForTimeout(200);
const sesudah=await page.evaluate(([a,b])=>P(S(),a).choices.filter(c=>c.to===b).length,[info.a,info.b]);
ok('sambungan A→B terbentuk tepat 1',sesudah===1,`sesudah ${sesudah}`);
ok('garis sementara hilang',(await page.locator('#tmpl').count())===0);
// ketuk 2x tanpa geser
const A2=await box(info.a);
await page.mouse.click(A2.x,A2.y);await page.mouse.click(A2.x,A2.y,{delay:20});await page.waitForTimeout(200);
ok('ketuk 2x desktop buka dialog',await page.evaluate(()=>D.open||!!document.getElementById('lembar')));
await page.evaluate(()=>{if(D.open)D.close();});
await ctx.close();
}
ok('tanpa galat JS',galat.length===0,galat.join(' | '));
await br.close();console.log(gagal?'ADA GAGAL':'SEMUA LULUS');
