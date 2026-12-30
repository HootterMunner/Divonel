/* Uji Tulis (Tahap G): contoh "Akademi Angin" dari Pustaka sampai dimainkan, plus perbaikan hambatan yang ditemukan. Butuh server 8765. */
import { createRequire } from 'module';
import fs from 'fs';import os from 'os';import path from 'path';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const gambarDir=process.env.UJI_GAMBAR||path.join(os.tmpdir(),'uji-tulis');fs.mkdirSync(gambarDir,{recursive:true});
const c=await br.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,acceptDownloads:true}),p=await c.newPage();
p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
await p.goto(BASE+'index.html');await p.waitForTimeout(800);

/* ── 1. contoh dimuat dari Pustaka ── */
await p.click('[data-a="demo"][data-id="tulis"]');
await p.waitForFunction(async()=>{const s=S();if(!s)return false;const m=await buatManifest(s.id),v=Object.values(m.aset);return v.length===5&&v.every(a=>a.ukuran>0)},null,{timeout:8000}).catch(()=>{});
let r=await p.evaluate(async()=>{const s=S(),m=await buatManifest(s.id),q=s.passages.find(x=>x.title==='Gerbang');
  return{n:s.passages.map(x=>x.title),aset:Object.values(m.aset).filter(a=>a.ukuran>0).length,milik:(s.files||[]).filter(f=>f.milik).map(f=>f.milik===q.id),lap:ttLaporanImpor(s),
    periksa:periksa(s).filter(x=>x.tingkat!=='info').map(x=>x.teks),pakai:Object.keys(daftarAset(s)).filter(id=>!ideTersambungA(s,id)),figur:ideAsetDipakai(s,'guru').map(x=>x.title),panel:ideAsetDipakai(s,'komik2').map(x=>x.title),layar:Object.keys(s.layar||{})}});
ok('Contoh: empat bagian',r.n.length===4&&['Gerbang','Lapangan latihan','Perpustakaan','Senja'].every(t=>r.n.includes(t)),JSON.stringify(r.n));
ok('Contoh: lima gambar tersimpan sebagai aset',r.aset===5,String(r.aset));
ok('Contoh: layar status, rincian, dan menu ikut',['status','rincian-status','menu'].every(x=>r.layar.includes(x)),JSON.stringify(r.layar));
ok('Impor: skrip milik bagian tetap tertaut ke bagiannya',r.milik.length===1&&r.milik[0]===true,JSON.stringify(r.milik));
ok('Pemeriksa: contoh bersih tanpa galat dan peringatan',r.periksa.length===0&&r.lap.galat.length===0,JSON.stringify(r.periksa));
ok('Aset: figur dan panel komik terhitung dipakai',r.pakai.length===0&&r.figur[0]==='Gerbang'&&r.panel[0]==='Lapangan latihan',JSON.stringify([r.pakai,r.figur,r.panel]));

/* ── 2. pemeriksa: layar dihitung sebagai pembaca, yang benar-benar tak dipakai tetap dilaporkan ── */
r=await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(S()));s.passages[0].choices[1].efek+='; sisa = 3';const a=periksa(s).filter(x=>x.kode==='tak-dibaca').map(x=>x.teks);delete s.layar;
  return{a,b:periksa(s).filter(x=>x.kode==='tak-dibaca').map(x=>x.teks)}});
ok('Pemeriksa: nilai yang memang tak dipakai tetap diperingatkan',r.a.length===1&&r.a[0].includes('"sisa"'),JSON.stringify(r.a));
ok('Pemeriksa: tanpa layar, nilai status kembali dianggap tak dibaca',r.b.some(t=>t.includes('"tenaga"')),JSON.stringify(r.b));

/* ── 3. editor di HP ── */
const buka=async t=>p.evaluate(t=>{const q=S().passages.find(x=>x.title===t);diPustaka=false;ideBukaBerkas('p',q.id,'teks');render()},t);
for(const w of [390,360]){
  await p.setViewportSize({width:w,height:780});
  for(const t of ['Gerbang','Lapangan latihan']){
    await buka(t);await p.waitForTimeout(350);
    r=await p.evaluate(()=>{const i=document.querySelector('.ide-head .ti'),e=document.getElementById('ide-ti')||i,st=document.querySelector('.ide-head .ide-st');
      return{pas:e.scrollWidth<=e.clientWidth+1,lebar:e.clientWidth,bawah:!st||st.getBoundingClientRect().top>=e.getBoundingClientRect().bottom-2,dok:document.documentElement.scrollWidth<=innerWidth}});
    ok(`Judul "${t}" utuh di ${w}px, status di baris sendiri`,r.pas&&r.bawah&&r.dok,JSON.stringify(r));
  }
}
await p.setViewportSize({width:390,height:780});
await buka('Lapangan latihan');await p.waitForTimeout(350);await p.screenshot({path:path.join(gambarDir,'komik-editor-390.png')});
await p.click('[data-a=ide-komik-panel]');await p.waitForTimeout(500);await p.screenshot({path:path.join(gambarDir,'komik-pilih-390.png')});
ok('Komik: pemilih panel menampilkan semua gambar',await p.locator('[data-a=ide-komik-pilih]').count()===5);
await p.click('[data-a=ide-komik-pilih][data-id=komik1]');await p.waitForTimeout(600);
r=await p.evaluate(()=>S().passages.find(x=>x.title==='Lapangan latihan').content);
ok('Komik: panel ditambahkan di akhir teks',/\[panel: komik1\]\s*$/.test(r)&&r.split('[panel:').length===5,r.slice(-80));

/* unggah beberapa berkas sekaligus; id yang sama tidak ditimpa */
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
await p.evaluate(()=>{ideBukaBerkas('a',null);render()});await p.waitForTimeout(400);
await p.setInputFiles('#ide-af',['satu.png','dua.png','guru.png'].map(name=>({name,mimeType:'image/png',buffer:png})));
await p.waitForTimeout(600);
r=await p.evaluate(()=>({k:Object.keys(daftarAset(S())),jenis:daftarAset(S()).guru.jenis}));
ok('Aset: beberapa berkas sekaligus, id kembar diberi akhiran',['satu','dua','guru-2'].every(x=>r.k.includes(x))&&r.jenis==='karakter',JSON.stringify(r));

/* kotak centang di dialog ekspor */
await p.evaluate(()=>{diPustaka=true;render()});await p.waitForTimeout(300);
await p.click('[data-a="exp"]');await p.waitForTimeout(600);await p.click('#dlg summary').catch(()=>{});await p.waitForTimeout(300);
r=await p.evaluate(()=>[...document.querySelectorAll('dialog input[type=checkbox]')].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().width)));
ok('Dialog ekspor: kotak centang tidak melebar',r.length>0&&r.every(w=>w<=24),JSON.stringify(r));
const [d]=await Promise.all([p.waitForEvent('download',{timeout:10000}),p.click('[data-a=dlh]')]);
const berkas=path.join(gambarDir,'contoh.html');await d.saveAs(berkas);
const html=fs.readFileSync(berkas,'utf8');
ok('Ekspor: tidak memuat font atau berkas dari luar',!/<(link|script|img)[^>]+(href|src)="https?:/i.test(html.slice(0,html.indexOf('const STORY='))));

/* ── 4. dimainkan di empat ukuran ── */
for(const [w,h] of [[390,780],[844,390],[740,360],[1280,720]]){
  const cx=await br.newContext({viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000}),g=await cx.newPage(),luar=[];
  g.on('pageerror',e=>gE.push(e.message));g.on('request',q=>{if(/^https?:/.test(q.url()))luar.push(q.url())});
  await g.goto('file://'+berkas);await g.waitForTimeout(700);
  const klik=async(t,j=600)=>{await g.locator('button:visible,[data-a]:visible').filter({hasText:t}).last().click({timeout:4000});await g.waitForTimeout(j)};
  const isi=()=>g.evaluate(()=>[...document.querySelectorAll('.ly')].map(e=>e.textContent).join(' '));
  const tutup=async()=>{const re=/^\s*(Tutup|‹ Kembali)\s*$/;for(let i=0;i<4&&await g.locator('.ly button:visible').filter({hasText:re}).count();i++)await klik(re,400)};
  try{
    await klik('Mulai');await g.screenshot({path:path.join(gambarDir,`${w}x${h}-1-adegan.png`)});
    await klik('Langsung berlatih');
    const k=await g.evaluate(()=>(document.getElementById('kabar-host')||{}).textContent||'');
    ok(`${w}x${h}: pemberitahuan skill muncul`,k.includes('Tebasan Angin'),k);
    await g.screenshot({path:path.join(gambarDir,`${w}x${h}-2-komik.png`)});
    await g.locator('#kabar-host .ly-kabar').first().click();await g.waitForTimeout(400);
    const menu=async()=>{if(!await g.locator('button:visible').filter({hasText:/^Menu$/}).count())await klik('☰');await klik(/^\s*Menu\s*$/)};
    await menu();await klik(/^\s*Status\s*$/);
    const s1=await isi();ok(`${w}x${h}: layar status berisi tenaga dan skill`,s1.includes('Tenaga: 80')&&s1.includes('Tebasan Angin'),s1.slice(0,120));
    await g.screenshot({path:path.join(gambarDir,`${w}x${h}-3-status.png`)});
    await klik('Tebasan Angin');const s2=await isi();ok(`${w}x${h}: rincian skill terbuka`,s2.includes('Ayunan yang mengikuti arah angin'),s2.slice(0,160));
    await tutup();
    if(w===390){
      await klik('← Kembali');await menu();await klik(/^\s*Status\s*$/);const s3=await isi();
      ok('Mundur: tenaga dan skill kembali seperti sebelum pilihan',s3.includes('Tenaga: 100')&&!s3.includes('Tebasan Angin'),s3.slice(0,120));
      await tutup();
      await klik('Baca catatan');await g.screenshot({path:path.join(gambarDir,'390x780-4-teks.png')});
      await klik('Menuju lapangan');await klik('Akhiri latihan');
      await g.reload();await g.waitForTimeout(700);await klik('Lanjutkan');
      ok('Muat ulang: Lanjutkan kembali ke akhir cerita',(await g.evaluate(()=>document.body.innerText)).includes('Latihan selesai'));
    }
    ok(`${w}x${h}: tanpa gulir ke samping dan tanpa permintaan jaringan`,await g.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&!luar.length,luar.join(' '));
  }catch(e){ok(`${w}x${h}: alur bermain selesai`,false,e.message.split('\n').slice(0,3).join(' ')+' :: '+(await g.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,300))))}
  await cx.close();
}
ok('Tanpa galat halaman',!gE.length,gE.join(' | '));
await br.close();process.exit(gagal?1:0);
