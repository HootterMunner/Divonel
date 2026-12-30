/* Uji penutupan v1.0: cadangan proyek lengkap pulang-pergi, lalu game hasil ekspor dibuka sebagai berkas TANPA internet:
   menu di ketiga mode, simpan lalu muat sesudah muat ulang, suara sesudah ketukan pertama, dan layar penuh. Butuh server 8765. */
import { createRequire } from 'module';
import fs from 'fs';import os from 'os';import path from 'path';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
/* seperti HP: suara ditahan sampai pemain mengetuk */
const br=await pw.chromium.launch({args:['--autoplay-policy=document-user-activation-required']}),gE=[];
const tmp=process.env.UJI_GAMBAR||path.join(os.tmpdir(),'uji-tutup');fs.mkdirSync(tmp,{recursive:true});
const wav=(()=>{const n=8000,b=Buffer.alloc(44+n);b.write('RIFF',0);b.writeUInt32LE(36+n,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(8000,28);b.writeUInt16LE(1,32);b.writeUInt16LE(8,34);b.write('data',36);b.writeUInt32LE(n,40);b.fill(128,44);return b.toString('base64')})();

async function editor(){
  const c=await br.newContext({viewport:{width:390,height:780},acceptDownloads:true}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
  await p.goto(BASE+'index.html');await p.waitForTimeout(700);return p;
}
const isi=p=>p.evaluate(async()=>{const s=db.stories[0];return{teks:proyekTeks(s),tema:JSON.stringify(s.tema),layar:Object.keys(s.layar||{}).sort().join(),
  aset:(await Promise.all(Object.keys(daftarAset(s)).sort().map(async i=>i+':'+(await asetGet(s.id,i)).hash))).join()}});
const unduh=async(p,tombol,nama)=>{await p.evaluate(()=>{diPustaka=true;render()});await p.click('[data-a="exp"]');
  const[u]=await Promise.all([p.waitForEvent('download'),p.click(`#dlg [data-a="${tombol}"]`)]);const f=path.join(tmp,nama);await u.saveAs(f);await p.evaluate(()=>D.close());return f};

/* ── 1. cadangan lengkap: cerita, aset, layar, tema ── */
const a=await editor();
await a.click('[data-a="demo"][data-id="tulis"]');
await a.waitForFunction(async()=>{const s=S();if(!s)return false;const v=Object.values((await buatManifest(s.id)).aset);return v.length===5&&v.every(x=>x.ukuran>0)},null,{timeout:8000});
await a.evaluate(async b64=>{const s=S();s.tema={latar:'#102030',teks:'#F5F5F5',aksen:'#F59E0B',sudut:12};
  s.aset.musik={path:'aset/musik.wav',tipe:'audio/wav',ukuran:0};
  await tambahAset(s.id,'musik',new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'audio/wav'}));
  s.passages.forEach(q=>q.suara='musik');save();render()},wav);
await a.waitForTimeout(600);
const asal=await isi(a),zip=await unduh(a,'dlz','cadangan.zip');
const b=await editor();
await b.click('[data-a="imp"]');await b.setInputFiles('#ff',zip);
await b.waitForFunction(()=>db.stories.length===1,null,{timeout:8000});await b.waitForTimeout(700);
const balik=await isi(b);
ok('Cadangan lengkap: cerita sama persis',balik.teks===asal.teks);
ok('Cadangan lengkap: tema ikut',balik.tema===asal.tema&&balik.tema.includes('#102030'),balik.tema);
ok('Cadangan lengkap: layar ikut',balik.layar===asal.layar&&balik.layar.includes('status'),balik.layar);
ok('Cadangan lengkap: enam aset (gambar dan suara) sama isinya',balik.aset===asal.aset&&balik.aset.split(',').length===6,balik.aset);
await b.reload();await b.waitForTimeout(900);
ok('Cadangan lengkap: masih utuh sesudah editor dimuat ulang',await b.evaluate(()=>db.stories.length===1)&&(await isi(b)).aset===asal.aset);

/* ── 2. game hasil ekspor dari proyek yang dipulihkan, sebagai berkas, tanpa internet ── */
const game=await unduh(b,'dlh','game.html');
const c=await br.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true}),g=await c.newPage(),gG=[],luar=[];
g.on('pageerror',e=>gG.push(e.message));g.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))luar.push(r.url())});
await g.addInitScript(()=>{const A=window.Audio;window.__bunyi=[];window.Audio=function(){const x=new A();window.__bunyi.push(x);return x}});
await c.setOffline(true);await g.goto('file://'+game);await g.waitForTimeout(900);
ok('Game: terbuka tanpa internet',await g.locator('#app .stage').count()===1&&!gG.length,gG.join('|'));
ok('Suara: ditahan sebelum ada ketukan',await g.evaluate(()=>!!suara.el&&suara.el.paused));
const utama=g.locator('#ly-host button:has-text("Mulai")').first();
ok('Menu utama tampil di awal',await utama.count()===1);
await utama.tap();await g.waitForTimeout(700);
ok('Suara: berbunyi sesudah ketukan pertama',await g.evaluate(()=>!!suara.el&&!suara.el.paused&&suara.id==='musik'));
await g.screenshot({path:path.join(tmp,'game-vn-390.png')});

/* menu di setiap mode: ☰ (bilah melayang/zona) atau tombol Menu */
async function cekMenu(mode){
  const nama=await g.evaluate(()=>{const z=document.querySelector('#app .stage .bilah-zona');return z?z.dataset.a:''});
  if(nama==='bilah'){await g.tap('#app .bilah-zona');await g.waitForTimeout(300);await g.locator('#app [data-a="ly-buka"][data-id="menu"]').first().tap()}
  else await g.locator('[data-a="ly-buka"][data-id="menu"], #app button:has-text("Menu")').first().tap();
  await g.waitForTimeout(400);
  const teks=await g.evaluate(()=>{const d=document.getElementById('dlg');return d.open?d.textContent:''});
  ok(`Menu terbuka di mode ${mode}`,teks.includes('Simpan')&&teks.includes('Muat'),teks.slice(0,120));
  await g.locator('#dlg button:has-text("Tutup")').last().tap();await g.waitForTimeout(300);
}
const bagian=()=>g.evaluate(()=>P(S(),eng.inti.tampilan().scene).title);
const pilih=async t=>{ // di VN pilihan baru muncul sesudah teks selesai; ketuk dulu bila perlu
  for(let i=0;i<8;i++){const k=g.locator(`#app button:has-text("${t}")`);if(await k.count()&&await k.first().isVisible()){await k.first().tap();await g.waitForTimeout(700);return true}
    await g.mouse.click(195,600);await g.waitForTimeout(450)}
  return false};
await cekMenu('adegan (VN)');
ok('Pilihan bisa diketuk (VN)',await pilih('Baca catatan lama dulu')&&await bagian()==='Perpustakaan',await bagian());
await cekMenu('teks');

/* simpan ke slot, muat ulang halaman, lanjut ke tempat lain, muat kembali */
await g.evaluate(()=>saveGame(S(),1));
ok('Simpan: slot 1 terisi',await g.evaluate(()=>!!bacaRec(S().id,1)));
await pilih('Menuju lapangan');
ok('Pindah ke komik',await bagian()==='Lapangan latihan',await bagian());
await cekMenu('komik');
await g.reload();await g.waitForTimeout(900);
ok('Muat ulang: slot dan autosave masih ada',await g.evaluate(()=>!!bacaRec(S().id,1)&&!!bacaRec(S().id,'auto')));
await g.locator('#ly-host button:has-text("Lanjutkan")').first().tap();await g.waitForTimeout(700);
ok('Lanjutkan: kembali ke tempat terakhir',await bagian()==='Lapangan latihan',await bagian());
// lewat tombol, seperti pemain: menu → Muat
if(await g.locator('#app .stage .bilah-zona[data-a="bilah"]').count()){await g.tap('#app .bilah-zona');await g.waitForTimeout(300)}
await g.locator('#app [data-a="ly-buka"][data-id="menu"]').first().tap();await g.waitForTimeout(400);
await g.locator('#dlg button:has-text("Muat")').first().tap();await g.waitForTimeout(400);
await g.locator('#dlg [data-a="ly"]').filter({hasText:'Slot 1'}).first().tap();await g.waitForTimeout(700);
if(await g.locator('#dlg [data-a="askyes"]').count()){await g.tap('#dlg [data-a="askyes"]');await g.waitForTimeout(600)}
ok('Muat slot 1: kembali ke tempat yang disimpan',await bagian()==='Perpustakaan',await bagian());

/* layar penuh */
const tombol=g.locator('#app [data-a="layar-penuh"]');
ok('Layar penuh: tombol tersedia',await tombol.count()===1);
if(await g.locator('#app .stage.penuh').count()){await g.tap('#app .bilah-zona');await g.waitForTimeout(300)}
await tombol.tap();await g.waitForTimeout(600);
ok('Layar penuh: aktif sesudah diketuk',await g.evaluate(()=>!!document.fullscreenElement));
ok('Game: tanpa permintaan ke internet',!luar.length,luar.join(' '));
ok('Game: tanpa galat sampai akhir',!gG.length&&!gE.length,[...gG,...gE].join('|'));
await br.close();process.exit(gagal?1:0);
