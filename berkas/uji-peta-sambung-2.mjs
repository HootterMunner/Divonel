/* Uji Peta: tarik garis, skrip di Peta, lembar bawah HP. Jalankan: `python3 -m http.server 8765` di folder proyek, lalu `node berkas/<nama>.mjs`. */
import { createRequire } from 'module';
const require=createRequire('/opt/npm-tools/node_modules/');
const { chromium }=require('playwright');
let gagal=0;const ok=(n,c,x='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(!c&&x?' → '+x:''))};
const br=await chromium.launch();const galat=[];
const ctx=await br.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true});
const page=await ctx.newPage();page.on('pageerror',e=>galat.push(e.message));
await page.goto('http://localhost:8765/index.html');await page.waitForTimeout(1000);
await page.evaluate(()=>document.querySelector('[data-a="demo"]').click());await page.waitForTimeout(800);
const info=await page.evaluate(()=>{const s=db.stories[db.stories.length-1];db.active=s.id;diPustaka=false;docView='map';mapPath=null;
 s.passages.forEach(p=>{p.chapter=null;p.x=null;p.y=null});s.chapters.forEach(c=>{c.x=null;c.y=null});
 s.files=[{id:'fk9',name:'zzz-skrip',code:'',folder:null}];
 // skrip harus tampil: sambungkan manual ke passage 3
 const a=s.passages[0],c=s.passages[2];const b=s.passages.find(p=>p.id!==a.id&&p.id!==c.id&&!a.choices.some(x=>x.to===p.id));c.refs=['fk9'];
 view={x:10,y:10,k:.45};render();return{a:a.id,b:b.id,c:c.id,f:s.chapters[0].id}});
await page.waitForTimeout(300);
const ctr=async sel=>{const b=await page.locator(sel).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
// 1. ketuk 2x sentuh -> lembar bawah
const A=await ctr(`.nd[data-id="${info.a}"]`);
await page.touchscreen.tap(A.x,A.y);await page.touchscreen.tap(A.x,A.y);await page.waitForTimeout(600);
ok('HP: ketuk 2x → lembar bawah muncul',(await page.locator('#lembar').count())===1);
await page.locator(`#lembar [data-l="sambung"]`).click();await page.waitForTimeout(600);
ok('HP: daftar tujuan tampil',(await page.locator('#lembar .lembar-baris').count())>3);
await page.locator('#lembar .lq').fill('');
await page.locator(`#lembar [data-p="${info.b}"]`).click();await page.waitForTimeout(300);
ok('HP: sambung lewat lembar berhasil',await page.evaluate(([a,b])=>P(S(),a).choices.some(c=>c.to===b),[info.a,info.b]));
ok('HP: lembar tertutup',(await page.locator('#lembar').count())===0);
// 2. desktop: tarik ke skrip & ke folder
const ctx2=await br.newContext({viewport:{width:1200,height:800}});const p2=await ctx2.newPage();p2.on('pageerror',e=>galat.push(e.message));
await p2.goto('http://localhost:8765/index.html');await p2.waitForTimeout(1000);
await p2.evaluate(()=>document.querySelector('[data-a="demo"]').click());await p2.waitForTimeout(800);
const i2=await p2.evaluate(()=>{const s=db.stories[db.stories.length-1];db.active=s.id;diPustaka=false;docView='map';mapPath=null;
 s.passages.forEach(p=>{p.chapter=null;p.x=null;p.y=null});s.files=[{id:'fk9',name:'zzz-skrip',code:'',folder:null}];
 const a=s.passages[0];const c=s.passages[2];c.refs=['fk9'];view={x:10,y:10,k:.45};render();
 return{a:a.id,f:s.chapters[0].id,fn:s.passages.filter(p=>p.chapter===s.chapters[0].id).length}});
await p2.waitForTimeout(300);
const c2=async sel=>{const b=await p2.locator(sel).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
const drag=async(from,to)=>{await p2.mouse.move(from.x,from.y);await p2.mouse.down();await p2.mouse.up();await p2.mouse.down();await p2.mouse.move(to.x,to.y,{steps:6});await p2.mouse.up();await p2.waitForTimeout(200)};
const A2=await c2(`.nd[data-id="${i2.a}"]`);
const K=await c2('.nd.kode');
await drag(A2,K);
ok('tarik ke skrip → refs terisi',await p2.evaluate(a=>(P(S(),a).refs||[]).includes('fk9'),i2.a));
// folder: pindahkan passage ke dalam folder dulu agar folder punya bagian
await p2.evaluate(([f])=>{const s=S();const q=s.passages[5];q.chapter=f;render()},[i2.f]);await p2.waitForTimeout(300);
const A3=await c2(`.nd[data-id="${i2.a}"]`),F=await c2(`.nd.folder[data-id="${i2.f}"]`);
await drag(A3,F);
ok('tarik ke folder → tersambung ke bagian di folder',await p2.evaluate(([a,f])=>{const s=S();return P(s,a).choices.some(c=>{const t=P(s,c.to);return t&&t.chapter===f})},[i2.a,i2.f]));
// geser node skrip
const K2=await c2('.nd.kode');
await p2.mouse.move(K2.x,K2.y);await p2.mouse.down();await p2.mouse.move(K2.x-60,K2.y+40,{steps:5});await p2.mouse.up();await p2.waitForTimeout(150);
ok('node skrip bisa digeser',await p2.evaluate(()=>S().files[0].x<650));
ok('tanpa galat JS',galat.length===0,galat.join(' | '));
await br.close();console.log(gagal?'ADA GAGAL':'SEMUA LULUS');
