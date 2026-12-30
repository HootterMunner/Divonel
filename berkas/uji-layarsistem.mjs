/* Uji tampilan sistem: pemberitahuan (efek kabari, layar "kabar") di editor, game ekspor, dan formulir. Butuh server 8765. */
import { createRequire } from 'module';
import fs from 'fs';import os from 'os';import path from 'path';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const gambarDir=process.env.UJI_GAMBAR||path.join(os.tmpdir(),'uji-layarsistem');fs.mkdirSync(gambarDir,{recursive:true});
const halaman=async(w,h,sentuh)=>{
  const c=await br.newContext({viewport:{width:w,height:h},...(sentuh?{hasTouch:true,isMobile:true}:{})}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await p.goto(BASE+'index.html');await p.waitForTimeout(700);return p;
};
const CERITA=(id,o={})=>Object.assign({version:'1.2',id,title:'Uji Sistem',awal:'koin = 5\nhp = 70\nmhp = 100\nskill.api.nama = "Api"\nskill.api.level = 2\nskill.api.ket = "Membakar"\nskill.air.nama = "Air"\nskill.air.level = 1\nskill.air.ket = "Memadamkan"',menuUtama:false,chapters:[{id:'c1',title:'Bab'}],folders:[],passages:[
  {id:'p1',title:'Gerbang',chapter:'c1',x:0,y:0,start:true,content:'Kamu di gerbang.',choices:[
    {id:'k1',text:'Berlatih',to:'p1',efek:'koin + 2; kabari "Skill baru diperoleh", "Tebasan <b>{skill.api.nama}</b> ({koin})"'},
    {id:'k2',text:'Gagal',to:'p1',efek:'kabari "Tidak boleh muncul"; koin / 0'},
    {id:'k3',text:'Banyak',to:'p1',efek:'kabari satu; kabari dua; kabari tiga; kabari empat; kabari lima'}]}]},o);
const pasang=async(p,s)=>{await p.evaluate(s=>{db.stories=db.stories.filter(x=>x.id!==s.id);db.stories.push(s);db.active=s.id;diPustaka=false;docView='main';mapPath=null;render()},s);await p.waitForTimeout(200)};
const S_=(p,fn,a)=>p.evaluate(fn,a);
const kabar=p=>p.evaluate(()=>[...document.querySelectorAll('#kabar-host .ly-kabar')].map(d=>[...d.querySelectorAll('p')].map(x=>x.textContent).join(' | ')));
const ed=await halaman(1100,800);
const ekspor=s=>ed.evaluate(async s=>{db.stories=db.stories.filter(v=>v.id!==s.id);db.stories.push(s);inlineJanji.delete(s.id);await inlineSiap(s.id);return await bangunGame(denganInline(s))},s);
let urut=0;
const main=async(html,w,h)=>{const nama=`sis${++urut}.html`,c=await br.newContext({viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await p.route(BASE+nama,r=>r.fulfill({contentType:'text/html',body:html}));
  await p.goto(BASE+nama);await p.waitForTimeout(600);return p};
const pilih=async(p,t)=>{await p.click(`button.ch:has-text("${t}"), .vn button:has-text("${t}")`);await p.waitForTimeout(250)};

/* ── 1. bahasa: kabari ── */
let r=await S_(ed,()=>{const k=new Set(['koin']),ids=new Map(),P=t=>{try{return parseEfek(t,k,ids)}catch(e){return 'G:'+e.message}};
  return{satu:P('kabari "Halo, dunia"'),dua:P('kabari "Judul", "Isi a + b = c"'),polos:P('kabari Skill baru diperoleh'),putus:P('kabari "a; b"'),kosong:P('kabari ""'),variabel:P('kabari = 5'),
    kode:parseKode('if koin >= 1 {\n  kabari "Dapat += 1 // bukan komentar {koin}"\n}',k,ids,{}).efek,nama:[...collectKnown({awal:'',passages:[{masuk:'kabari "x = 5"',choices:[]}],files:[]})].includes('kabari "x')}});
ok('Bahasa: kabari "pesan"',JSON.stringify(r.satu)==='[{"kabar":"Halo, dunia"}]',JSON.stringify(r.satu));
ok('Bahasa: kabari "judul", "pesan"',JSON.stringify(r.dua)==='[{"kabar":"Isi a + b = c","judul":"Judul"}]',JSON.stringify(r.dua));
ok('Bahasa: kabari tanpa kutip',JSON.stringify(r.polos)==='[{"kabar":"Skill baru diperoleh"}]',JSON.stringify(r.polos));
ok('Bahasa: pesan berisi ; atau kosong ditolak dengan penjelasan',/^G:kabari/.test(r.putus)&&/^G:kabari/.test(r.kosong),JSON.stringify([r.putus,r.kosong]));
ok('Bahasa: nilai bernama "kabari" tetap bisa diisi seperti dulu',JSON.stringify(r.variabel)==='[{"kunci":"kabari","op":"set","nilai":5}]',JSON.stringify(r.variabel));
ok('Bahasa: tab Kode tidak merusak isi kutipan',r.kode[0].maka[0].kabar==='Dapat += 1 // bukan komentar {koin}'&&!r.nama,JSON.stringify(r.kode));
r=await S_(ed,()=>{const g=[],L=m=>g.push(m);MesinD.periksaEfek([{kabar:''},{kabar:5},{kabar:'a',judul:3},{kabar:'sah'}],L,()=>true,0);return g});
ok('Validasi: pesan kosong atau bukan teks dilaporkan',r.length===3&&r.every(x=>/pemberitahuan|judul/.test(x)),JSON.stringify(r));

/* ── 2. game ekspor ── */
let game=await ekspor(CERITA('s1'));
let q=await main(game,844,390);
ok('Awal: belum ada pemberitahuan',(await kabar(q)).length===0);
await pilih(q,'Berlatih');
let t=await kabar(q);
ok('Muncul: judul dan pesan, nilai terisi sesuai saat efek dijalankan',t.length===1&&t[0]==='Skill baru diperoleh | Tebasan <b>Api</b> (7)',JSON.stringify(t));
let h=await q.evaluate(()=>{const d=document.querySelector('#kabar-host .ly-kabar'),c=d.querySelector('.card').getBoundingClientRect();return{b:d.querySelectorAll('b').length,atas:c.top,kiri:c.left,kanan:innerWidth-c.right,role:d.parentNode.getAttribute('role'),blok:getComputedStyle(d.parentNode).pointerEvents,q:!!document.querySelector('dialog[open]')}});
ok('Tampilan: teks di-escape, di atas tengah (di bawah tombol ☰), bukan dialog, tidak menghalangi layar',h.b===0&&h.atas>=50&&h.atas<70&&Math.abs(h.kiri-h.kanan)<3&&h.role==='status'&&h.blok==='none'&&!h.q,JSON.stringify(h));
await q.screenshot({path:path.join(gambarDir,'kabar-844.png')});
await q.click('#kabar-host .ly-kabar');
ok('Ketuk: pemberitahuan hilang',(await kabar(q)).length===0&&await q.evaluate(()=>!document.getElementById('kabar-host')));
await q.click('button:has-text("Gagal")').catch(()=>{});await q.waitForTimeout(250);
ok('Aksi gagal: pemberitahuannya ikut dibatalkan',(await kabar(q)).length===0&&await q.evaluate(()=>eng.inti.ambilKabar().length===0&&eng.inti.status.baca('koin')===7),JSON.stringify(await kabar(q)));
await q.evaluate(()=>{if(D.open)D.close()});
await pilih(q,'Banyak');
t=await kabar(q);
ok('Banyak: paling banyak 3 tampil, sisanya antre berurutan',t.length===3&&/satu/.test(t[0])&&/tiga/.test(t[2]),JSON.stringify(t));
ok('Tanpa judul: baris judul tidak makan tempat',await q.evaluate(()=>getComputedStyle(document.querySelector('#kabar-host p')).display==='none'));
await q.click('#kabar-host .ly-kabar');
t=await kabar(q);
ok('Banyak: yang antre muncul setelah satu ditutup',t.length===3&&/empat/.test(t[2]),JSON.stringify(t));
await q.waitForTimeout(9500);
ok('Waktu: hilang sendiri',(await kabar(q)).length===0);
await pilih(q,'Berlatih');
await q.evaluate(()=>{aksiPlay('bk','',null);render()});await q.waitForTimeout(200);
ok('Mundur: pemberitahuan ikut dibersihkan dan tidak muncul lagi',(await kabar(q)).length===0);

/* ── 3. menunda di menu utama ── */
game=await ekspor(CERITA('s2',{menuUtama:true,passages:[{id:'p1',title:'A',chapter:'c1',x:0,y:0,start:true,content:'Halo.',masuk:'kabari "Selamat datang"',choices:[]}]}));
q=await main(game,390,780);
ok('Menu utama: pemberitahuan ditunda',await q.evaluate(()=>!!document.querySelector('#ly-host.ly-penuh'))&&(await kabar(q)).length===0);
await q.click('#ly-host button:has-text("Mulai")');await q.waitForTimeout(250);
ok('Menu utama ditutup: pemberitahuan baru muncul',/Selamat datang/.test((await kabar(q)).join()));
await q.screenshot({path:path.join(gambarDir,'kabar-390.png')});

/* ── 4. tampilannya bisa diubah: layar "kabar" + tema ── */
game=await ekspor(CERITA('s3',{tema:{latar:'#101820',aksen:'#ffcc00'},layar:{kabar:{tata:'berlapis',akar:{tipe:'kartu',tema:{latar:'#004400',teks:'#ffffff'},isi:[{tipe:'teks',teks:'★ {param.teks}'},{tipe:'teks',teks:'Koin {koin}'},{tipe:'tombol',label:'Oke',aksi:{aksi:'tutupLayar'}}]}}}}));
q=await main(game,740,360);
await pilih(q,'Berlatih');
h=await q.evaluate(()=>{const c=document.querySelector('#kabar-host .card'),b=c.querySelector('button');return{latar:getComputedStyle(c).backgroundColor,teks:c.textContent,aksi:b.hasAttribute('data-a')}});
ok('Buatan sendiri: memakai susunan dan warnanya, nilai game bisa ditampilkan',h.latar==='rgb(0, 68, 0)'&&/★ Tebasan/.test(h.teks)&&/Koin 7/.test(h.teks),JSON.stringify(h));
ok('Buatan sendiri: tombol di pemberitahuan hanya pajangan (mengetuk = menutup)',!h.aksi);
await q.screenshot({path:path.join(gambarDir,'kabar-740.png')});
await q.click('#kabar-host button');
ok('Buatan sendiri: ketukan menutup',(await kabar(q)).length===0);
game=await ekspor(CERITA('s4',{layar:{kabar:{akar:{tipe:'roket'}}}}));
q=await main(game,1280,720);
await q.evaluate(()=>{if(D.open)D.close()});
await pilih(q,'Berlatih');
ok('Layar "kabar" rusak: pesan tetap sampai lewat templat',/Skill baru diperoleh/.test((await kabar(q)).join()));
await q.screenshot({path:path.join(gambarDir,'kabar-1280.png')});

/* ── 5. formulir dan penyunting layar ── */
r=await S_(ed,()=>{const k={nama:new Set(['koin']),ids:new Map(),barang:new Set()};
  const a=fmBaca('efek','kabari "Judul", "Pesan"; kabari Halo; koin + 1',k),h=fmSusun('efek',{t:'kabari',a:'Dapat {koin}',v:''},k);
  return{a:a.baris.map(b=>b.r&&[b.r.t,b.r.a,b.r.v]),tetap:fmGabung(a),h,galat:fmPeriksaBaris('efek',{t:'kabari',a:'a;b'},k)}});
ok('Formulir: baris kabari dikenali, pesan dan judul terpisah',JSON.stringify(r.a.slice(0,2))==='[["kabari","Pesan","Judul"],["kabari","Halo",""]]'&&r.tetap==='kabari "Judul", "Pesan"; kabari Halo; koin + 1',JSON.stringify(r));
ok('Formulir: menyusun baris dan menolak tanda ;',r.h==='kabari "Dapat {koin}"'&&/;/.test(r.galat),JSON.stringify(r));
await pasang(ed,CERITA('s5'));
await ed.evaluate(()=>lvBuka(S(),'kabar'));
await ed.waitForFunction(()=>/Isi pesan untuk pemain/.test(document.querySelector('#lv-if')?.contentDocument?.body?.textContent||''),null,{timeout:5000});
ok('Penyunting layar: "kabar" ada di daftar dan pratinjaunya berisi contoh',await S_(ed,()=>[...document.querySelectorAll('#lv-layar option')].some(o=>o.value==='kabar')));
ok('Penyunting layar: membuka saja tidak mengubah cerita',await S_(ed,()=>!('layar' in S())));
await ed.screenshot({path:path.join(gambarDir,'kabar-penyunting.png')});

/* ── 6. layar status: dibuat dari penyunting di HP, dipakai di game ── */
const AWAL='koin = 5\nhp = 70\nmhp = 140\nenergi = 20\nskill.api.nama = "Api"\nskill.api.level = 2\nskill.api.ket = "Membakar <musuh>"\nskill.air.nama = "Air"\nskill.air.level = 1\nskill.air.ket = "Memadamkan"';
const CS=CERITA('st1',{awal:AWAL,passages:[{id:'p1',title:'Gerbang',chapter:'c1',x:0,y:0,start:true,content:'Kamu di gerbang.',choices:[
  {id:'k1',text:'Belajar angin',to:'p1',efek:'skill.angin.nama = "Angin"; skill.angin.level = 1; skill.angin.ket = "Menebas"; skill.api.level + 3; hp - 35; kabari "Skill baru diperoleh", "{skill.angin.nama}"'}]}]});
const hp=await halaman(360,740,true);
await pasang(hp,CS);
await hp.evaluate(()=>lvBuka(S(),'menu'));await hp.waitForSelector('#lv-layar option',{state:'attached'});
const ketuk=(a,id)=>hp.click(`#dlg [data-a="${a}"]`+(id===undefined?'':`[data-id="${id}"]`));
await ketuk('ide-lv-baru');await ketuk('ide-lv-status');
r=await S_(hp,()=>({kum:[...document.querySelectorAll('#lv-st-kum option')].map(o=>o.value),angka:[...document.querySelectorAll('#lv-isi [data-st]')].map(x=>x.dataset.st),
  potong:[...document.querySelectorAll('.lv-status label,.lv-status button')].filter(e=>e.scrollWidth>e.clientWidth+1).length,kecil:[...document.querySelectorAll('.lv-status label.lv-c,.lv-centang label')].filter(e=>e.offsetHeight<40).length}));
ok('Status: menawarkan kumpulan yang ada dan angka di luar kumpulan',JSON.stringify(r.kum)==='["","skill"]'&&JSON.stringify(r.angka)==='["koin","hp","mhp","energi"]',JSON.stringify(r));
ok('Status: label tidak terpotong di 360px dan cukup besar untuk jari',r.potong===0&&r.kecil===0,JSON.stringify(r));
await hp.screenshot({path:path.join(gambarDir,'status-isian-360.png')});
await ketuk('ide-lv-statusbuat');
ok('Status: tanpa pilihan angka, kumpulan saja sudah cukup',await S_(hp,()=>!!S().layar&&!!S().layar.status&&!!S().layar['rincian-status']));
await ketuk('ide-lv-urung');
ok('Status: sekali urungkan membatalkan seluruhnya (termasuk tombol menu)',await S_(hp,()=>!('layar' in S())));
await ketuk('ide-lv-baru');await ketuk('ide-lv-status');
await hp.check('[data-st="hp"]');await hp.check('[data-st="energi"]');
await ketuk('ide-lv-statusbuat');
r=await S_(hp,()=>{const L=S().layar,isi=L.status.akar.isi,w=[];(function j(n){if(n.label==='Status')w.push(n);(n.isi||[]).forEach(j)})(L.menu.akar);return{id:LV.id,bar:isi.filter(x=>x.tipe==='bar').map(x=>x.maks),menu:w.length,urut:L.menu.akar.isi[0].isi.map(x=>x.label),galat:layarPeriksa(layarSemua(S()))}});
ok('Status: dua layar sah, bar memakai nilai maksimum yang sepadan, tombol menu sebelum Tutup',r.id==='status'&&JSON.stringify(r.bar)==='["{mhp}","100"]'&&r.menu===1&&r.urut.at(-2)==='Status'&&r.urut.at(-1)==='Tutup'&&!r.galat.length,JSON.stringify(r));
await hp.screenshot({path:path.join(gambarDir,'status-penyunting-360.png')});
await hp.selectOption('#lv-layar','rincian-status');await hp.waitForTimeout(150);
ok('Status: pratinjau rincian berisi anggota contoh',/Api|Air/.test(await hp.evaluate(()=>document.querySelector('#lv-if').contentDocument.body.textContent)));
await ketuk('ide-lv-tab','susunan');
ok('Status: layar rincian sah disunting (daftar "anggota yang diketuk")',await S_(hp,()=>{LV.jalur='0';LV.tab='atur';lvGambar();return document.querySelector('#lv-isi [data-p="dari"]').selectedOptions[0].textContent==='anggota yang diketuk (rincian)'}));
const s=await S_(hp,()=>JSON.parse(JSON.stringify(S())));
await ketuk('ide-lv-tutup');

const gs=await ekspor(s);
for(const [w,h] of [[390,780],[844,390],[740,360],[1280,720]]){
  const g=await main(gs,w,h);
  /* ☰ melayang (tegak/lebar) langsung membuka menu; di HP miring ☰ hanya menampilkan bilah atas, lalu tombol Menu di bilah */
  const buka=async()=>{const z=await g.$('.bilah-zona');if(z&&await z.isVisible())await z.click();await g.waitForTimeout(150);
    if(!await g.evaluate(()=>D.open))await g.click('.kepala [data-a="ly-buka"][data-id="menu"]');await g.click('#dlg .ly-tombol >> text=Status')};
  await buka();
  let v=await g.evaluate(()=>({teks:D.textContent,bar:[...D.querySelectorAll('.ly-bar i')].map(i=>i.style.width),kartu:D.querySelectorAll('.card[data-a]').length,lebar:D.scrollWidth<=D.clientWidth+1,tinggi:Math.min(...[...D.querySelectorAll('button,.card[data-a]')].map(e=>e.offsetHeight))}));
  ok(`Status ${w}x${h}: angka, bar, dan daftar kumpulan`,/Hp: 70/.test(v.teks)&&JSON.stringify(v.bar)==='["50%","20%"]'&&v.kartu===2&&/Air/.test(v.teks)&&/Api/.test(v.teks),JSON.stringify(v));
  ok(`Status ${w}x${h}: tidak melebar, sasaran ketuk cukup besar`,v.lebar&&v.tinggi>=(w<1000?44:30),JSON.stringify(v));
  await g.screenshot({path:path.join(gambarDir,`status-${w}.png`)});
  await g.click('#dlg .card[data-a] >> text=Api');
  v=await g.evaluate(()=>D.textContent);
  ok(`Status ${w}x${h}: rincian anggota yang diketuk, teks di-escape`,/Rincian/.test(v)&&/Level: 2/.test(v)&&/Ket: Membakar <musuh>/.test(v)&&!/Memadamkan/.test(v),v);
  await g.screenshot({path:path.join(gambarDir,`rincian-${w}.png`)});
  await g.click('#dlg .ly-tombol >> text=Kembali');
  ok(`Status ${w}x${h}: Kembali ke daftar`,await g.evaluate(()=>/Status/.test(D.querySelector('h2').textContent)&&D.querySelectorAll('.card[data-a]').length===2));
  if(w===390){
    await g.click('#dlg .ly-tombol >> text=Tutup');await g.click('#dlg .ly-tombol >> text=Tutup');
    await pilih(g,'Belajar angin');
    ok('Status: kemampuan baru diberitahukan',/Skill baru diperoleh \| Angin/.test((await kabar(g)).join()),JSON.stringify(await kabar(g)));
    await g.click('#kabar-host .ly-kabar');
    await buka();
    v=await g.evaluate(()=>({teks:D.textContent,kartu:D.querySelectorAll('.card[data-a]').length,bar:D.querySelector('.ly-bar i').style.width}));
    ok('Status: daftar dan bar ikut berubah sesudah bermain',v.kartu===3&&/Angin/.test(v.teks)&&v.bar==='25%',JSON.stringify(v));
    await g.click('#dlg .card[data-a] >> text=Api');
    ok('Status: rincian memakai nilai terbaru',/Level: 5/.test(await g.evaluate(()=>D.textContent)));
  }
  await g.context().close();
}

ok('Tidak ada galat halaman',!gE.length,gE.join(' | '));
await br.close();
console.log(gagal?`\n${gagal} GAGAL`:'\nSEMUA LULUS');process.exit(gagal?1:0);
