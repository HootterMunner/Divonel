/* Uji "formulir, bukan sintaks": tombol 🧩 Formulir, contoh sisip di tab Kode, pesan galat (di mana, apa, cara, lompat),
   galat di panel Play dan saat bermain, Periksa, Simulasi, Nilai awal, ekspor sebagian, dan layar HP. Butuh server 8765. */
import { createRequire } from 'module';
import fs from 'fs';import os from 'os';import path from 'path';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const gambarDir=process.env.UJI_GAMBAR||path.join(os.tmpdir(),'uji-formulir');fs.mkdirSync(gambarDir,{recursive:true});
const halaman=async(w,h,sentuh)=>{
  const c=await br.newContext({viewport:{width:w,height:h},...(sentuh?{hasTouch:true,isMobile:true}:{})}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await p.goto(BASE+'index.html');await p.waitForTimeout(700);return p;
};
const CERITA=(id,o={})=>Object.assign({version:'1.2',id,title:'Uji Formulir',awal:'emas = 5\nnama = "Ana"',menuUtama:false,chapters:[{id:'c1',title:'Bab Satu'},{id:'c2',title:'Bab Dua'}],folders:[],files:[],passages:[
  {id:'p1',title:'Gerbang',chapter:'c1',x:0,y:0,start:true,content:'Kamu di gerbang.',choices:[
    {id:'k1',text:'Masuk',to:'p2',syarat:'emas  >=  1 dan punya kunci di rumah',efek:'emas + 5; tunggu 2;ambil kunci'}]},
  {id:'p2',title:'Taman',chapter:'c1',x:0,y:200,content:'Taman sepi.',choices:[]}]},o);
const pasang=async(p,s,pid)=>{await p.evaluate(([s,pid])=>{db.stories=db.stories.filter(x=>x.id!==s.id);db.stories.push(s);db.active=s.id;diPustaka=false;docView='main';mapPath=null;ideTab='teks';ideBukaBerkas('p',pid);render()},[s,pid||s.passages[0].id]);await p.waitForTimeout(150)};
const pil=(p,i=0)=>p.evaluate(i=>{const c=S().passages[0].choices[i];return{syarat:c.syarat,efek:c.efek}},i);
const bukaForm=async(p,id)=>{await p.evaluate(id=>{const t=document.querySelector(`.fm-tbl[data-id="${id}"]`);const d=t&&t.closest('details');if(d)d.open=true},id);await p.click(`.fm-tbl[data-id="${id}"]`);await p.waitForSelector('#fm')};
const hasilForm=p=>p.textContent('#fm-out');
const baris=p=>p.evaluate(()=>[...document.querySelectorAll('#fm-isi > div')].map(d=>d.classList.contains('fm-lain')?'lain':d.querySelector('.fm-t').value));
const pakai=async p=>{await p.click('#dlg [data-a="ds"]');await p.waitForTimeout(150)};
const terbuka=p=>p.evaluate(()=>D.open);
const barisKe=(n)=>`#fm-isi .fm-row >> nth=${n}`;

/* ── 1. Formulir tidak merusak yang tidak dipahami ── */
const a=await halaman(1100,800);
await pasang(a,CERITA('fm1'));
await bukaForm(a,'e:0');
let b=await baris(a);
ok('Formulir efek: baris dikenal jadi isian, "tunggu 2" tetap apa adanya',b.join()==='tambah,lain,ambil'&&/tunggu 2/.test(await a.textContent('#fm-isi .fm-lain')),b.join());
ok('Formulir efek: pratinjau sama persis dengan isi kolom',await hasilForm(a)==='emas + 5; tunggu 2;ambil kunci',await hasilForm(a));
await pakai(a);
ok('Formulir efek: Pakai tanpa mengubah apa pun tidak mengubah teks',(await pil(a)).efek==='emas + 5; tunggu 2;ambil kunci',(await pil(a)).efek);
await bukaForm(a,'e:0');
await a.fill(`${barisKe(0)} >> input[data-k="v"]`,'7');
await pakai(a);
ok('Formulir efek: mengubah satu baris tidak menyentuh baris lain',(await pil(a)).efek==='emas + 7; tunggu 2;ambil kunci',(await pil(a)).efek);
ok('Formulir efek: kotak teks di editor ikut berubah',await a.inputValue('#ide-pils .pil-e')==='emas + 7; tunggu 2;ambil kunci');

await bukaForm(a,'s:0');
b=await baris(a);
ok('Formulir syarat: perbandingan jadi isian, "punya … di …" tetap apa adanya',b.join()==='banding,lain',b.join());
await pakai(a);
ok('Formulir syarat: tanpa perubahan, spasi aslinya pun sama',(await pil(a)).syarat==='emas  >=  1 dan punya kunci di rumah',JSON.stringify((await pil(a)).syarat));
await bukaForm(a,'s:0');
await a.click('#fm [data-fm="contoh"][data-n="3"]');
ok('Formulir syarat: contoh satu ketuk menambah baris',await hasilForm(a)==='emas  >=  1 dan punya kunci di rumah dan peluang 30%',await hasilForm(a));
await a.locator('#fm-isi .fm-row').last().locator('[data-fm="hapus"]').click();
ok('Formulir syarat: menghapus baris baru mengembalikan teks asli',await hasilForm(a)==='emas  >=  1 dan punya kunci di rumah',await hasilForm(a));
await pakai(a);

/* ── 2. Menambah baris: kosong diabaikan, belum lengkap ditahan, nama baru bisa dibuat ── */
await bukaForm(a,'e:0');
await a.click('#fm [data-fm="tambah"]');
await pakai(a);
ok('Formulir: baris baru yang dibiarkan kosong diabaikan',!await terbuka(a)&&(await pil(a)).efek==='emas + 7; tunggu 2;ambil kunci',(await pil(a)).efek);
await bukaForm(a,'e:0');
await a.click('#fm [data-fm="tambah"]');
const akhirBaris=()=>a.locator('#fm-isi .fm-row').last();
await akhirBaris().locator('.fm-t').selectOption('atur');
await akhirBaris().locator('input[data-k="a"]').fill('pesan');
await pakai(a);
ok('Formulir: baris belum lengkap ditahan dengan tulisan merah',await terbuka(a)&&/belum lengkap/.test(await a.textContent('#derr'))&&/Isi angka atau teksnya/.test(await akhirBaris().locator('.fm-galat').textContent()));
await akhirBaris().locator('input[data-k="v"]').fill('halo dunia');
ok('Formulir: nama baru diberi tahu dan bisa dibuatkan di Nilai awal',/belum ada di cerita/.test(await akhirBaris().locator('.fm-pesan').textContent()));
await akhirBaris().locator('[data-fm="awal"]').click();
await pakai(a);
const awal=await a.evaluate(()=>S().awal);
ok('Formulir: teks diberi kutip, baris ditambah dengan pemisah ";"',(await pil(a)).efek==='emas + 7; tunggu 2;ambil kunci; pesan = "halo dunia"',(await pil(a)).efek);
ok('Formulir: "+ Buat di Nilai awal" menambah satu baris di akhir',awal==='emas = 5\nnama = "Ana"\npesan = 0',JSON.stringify(awal));
await bukaForm(a,'e:0');
await a.click('#fm [data-fm="tambah"]');
await akhirBaris().locator('input[data-k="a"]').fill('ema');
const saran=await akhirBaris().locator('[data-fm="ganti"]').textContent();
await akhirBaris().locator('[data-fm="ganti"]').click();
ok('Formulir: salah ketik nama diberi saran "Maksudmu …?"',/emas/.test(saran)&&await akhirBaris().locator('input[data-k="a"]').inputValue()==='emas',saran);
await a.click('#dlg [data-a="dx"]');
ok('Formulir: Batal tidak mengubah apa pun',(await pil(a)).efek==='emas + 7; tunggu 2;ambil kunci; pesan = "halo dunia"'&&await a.evaluate(()=>S().awal)===awal);

/* Baris berblok { } tidak dipecah sama sekali. */
await pasang(a,CERITA('fm2',{passages:[{id:'p1',title:'Gerbang',chapter:'c1',x:0,y:0,start:true,content:'x',choices:[{id:'k1',text:'Masuk',to:'p2',syarat:'',efek:'ulang (2) kali { emas + 1; emas + 2 }'}]},{id:'p2',title:'Taman',chapter:'c1',x:0,y:0,content:'y',choices:[]}]}));
await bukaForm(a,'e:0');
ok('Formulir: efek berblok { } ditampilkan utuh sebagai baris lanjutan',(await baris(a)).join()==='lain',(await baris(a)).join());
await a.click('#fm [data-fm="contoh"][data-n="0"]');await pakai(a);
ok('Formulir: baris baru ditambahkan setelah blok tanpa mengubahnya',(await pil(a)).efek==='ulang (2) kali { emas + 1; emas + 2 }; emas + 5'&&await a.evaluate(()=>{const b=bangun(S());return !b.masalah.length}),(await pil(a)).efek);

/* "Saat bagian ini dibuka" punya formulir yang sama. */
await a.evaluate(()=>{document.querySelector('details.masuk').open=true});
await bukaForm(a,'m');
await a.click('#fm [data-fm="contoh"][data-n="2"]');await pakai(a);
ok('Formulir: "Saat bagian ini dibuka" bisa diisi lewat formulir',await a.evaluate(()=>/^ambil /.test(S().passages[0].masuk))&&await a.inputValue('#ide-masuk')===await a.evaluate(()=>S().passages[0].masuk));

/* ── 3. Contoh sisip di tab Kode ── */
await pasang(a,CERITA('fm3'),'p2');
await a.evaluate(()=>{ideTab='kode';render()});
const jml=await a.locator('.fm-sisip [data-a="ide-fm-sisip"]').count();
for(let n=0;n<jml;n++){await a.locator('.fm-sisip [data-a="ide-fm-sisip"]').nth(n).click();await a.waitForTimeout(150)}
const kd=await a.evaluate(()=>{const s=S(),b=bangun(s);return{teks:document.querySelector('#ide-ke textarea.ke-t').value,masalah:b.masalah,galat:galatSemua(s).length}});
ok('Kode: lima contoh sisip masuk dan semuanya sah menurut mesin',jml===5&&/saat tick/.test(kd.teks)&&/saat pesta/.test(kd.teks)&&/else/.test(kd.teks)&&!kd.masalah.length&&kd.galat===0,JSON.stringify(kd.masalah)+' '+kd.teks);

/* ── 4. Pesan galat di tempatnya, Periksa, lompat ── */
await pasang(a,CERITA('fm4'));
await a.evaluate(()=>{document.querySelector('#ide-pils .pil details').open=true});
await a.fill('#ide-pils .pil-s','emas => 3');await a.waitForTimeout(500);
const gl=await a.textContent('#ide-pils [data-gl="0"]');
ok('Galat di bawah pilihan: menyebut kolom Syarat dan cara memperbaiki',/^Syarat: /.test(gl)&&/Cara memperbaiki: /.test(gl),gl);
await a.evaluate(()=>{idePanel=true;idePanelTab='periksa';idePanelTerapkan()});await a.waitForTimeout(400);
const pr=a.locator('.pr-item',{hasText:'Bagian "Gerbang", pilihan "Masuk" (Syarat)'});
ok('Periksa: galat punya tempat, penjelasan, cara memperbaiki, dan tombol "Lompat ke sana"',await pr.count()===1&&/Cara memperbaiki/.test(await pr.textContent())&&/Lompat ke sana/.test(await pr.textContent()),await a.textContent('#ide-pper'));
await a.evaluate(()=>{ideBukaBerkas('p','p2');render()});
await pr.locator('button',{hasText:'Lompat ke sana'}).click();await a.waitForTimeout(200);
let f=await a.evaluate(()=>({kelas:document.activeElement&&document.activeElement.className,i:document.activeElement&&document.activeElement.dataset.i,p:ideAktif&&ideAktif.id,panel:idePanel}));
ok('Periksa: "Lompat ke sana" membuka bagian dan menyorot kolom Syarat',/pil-s/.test(f.kelas)&&f.i==='0'&&f.p==='p1'&&f.panel===true,JSON.stringify(f));

/* ── 5. Panel Play: kartu galat, lompat, hilang setelah diperbaiki ── */
await a.evaluate(()=>{idePanel=true;idePanelTab='play';idePanelTerapkan()});await a.waitForTimeout(900);
const kartu=()=>a.evaluate(()=>{const k=document.getElementById('ide-galat'),f=document.getElementById('play-iframe');return{ada:!!k&&!k.hidden,teks:k?k.textContent:'',pratinjau:!!f&&getComputedStyle(f).display!=='none'}});
let k=await kartu();
ok('Play: galat tampil sebagai kartu di atas pratinjau dan game disembunyikan',k.ada&&/Cerita belum bisa dimainkan/.test(k.teks)&&/Cara memperbaiki/.test(k.teks)&&!k.pratinjau,JSON.stringify(k));
await a.screenshot({path:path.join(gambarDir,'play-galat-1100.png')});
await a.evaluate(()=>{ideBukaBerkas('p','p2');render()});
await a.click('#ide-galat [data-a="ide-lompat"]');await a.waitForTimeout(200);
ok('Play: tombol di kartu melompat ke kolom yang salah',await a.evaluate(()=>ideAktif.id==='p1'&&/pil-s/.test(document.activeElement.className)));
await a.fill('#ide-pils .pil-s','');await a.waitForTimeout(1300);
k=await kartu();
const fr=a.frameLocator('#play-iframe');
ok('Play: setelah diperbaiki kartu hilang dan game jalan lagi',!k.ada&&k.pratinjau&&/Kamu di gerbang/.test(await fr.locator('body').innerText()),JSON.stringify(k));

/* ── 6. Galat yang baru muncul saat dimainkan ── */
const main=(id,awal,efek,js)=>CERITA(id,{awal,files:js?[{id:'f2',name:'Taman',code:'js\n// hiasan\nfoo.bar()',mode:'biasa',milik:'p2'}]:[],passages:[
  {id:'p1',title:'Gerbang',chapter:'c1',x:0,y:0,start:true,content:'Kamu di gerbang.',choices:[{id:'k1',text:'Masuk',to:'p2',syarat:'',efek}]},
  {id:'p2',title:'Taman',chapter:'c1',x:0,y:200,content:'Taman sepi.',refs:js?['f2']:[],choices:[]}]});
await pasang(a,main('fm6','emas = 1','emas + 1',true));
await a.evaluate(()=>{idePanel=true;idePanelTab='play';idePanelTerapkan();ideLive()});await a.waitForTimeout(1200);
ok('Saat bermain: sebelum bagiannya dibuka belum ada kartu',!(await kartu()).ada);
await fr.getByRole('button',{name:/Masuk/}).click();await a.waitForTimeout(500);
k=await kartu();
ok('Saat bermain: galat JavaScript muncul dengan bahasa biasa dan tempatnya',k.ada&&/nama yang tidak ada: foo/.test(k.teks)&&/Bagian "Taman", JavaScript/.test(k.teks)&&!k.pratinjau,JSON.stringify(k));
await a.click('#ide-galat [data-a="ide-lompat"]');await a.waitForTimeout(300);
f=await a.evaluate(()=>{const t=document.querySelector('#ide-ke textarea.ke-t');return{p:ideAktif.id,tab:ideTab,pilih:t?t.value.slice(t.selectionStart,t.selectionEnd):''}});
ok('Saat bermain: lompat membuka tab Kode dan memilih baris yang salah',f.p==='p2'&&f.tab==='kode'&&f.pilih==='foo.bar()',JSON.stringify(f));
await pasang(a,main('fm7','nama = "Ana"','nama + 1'));
await a.evaluate(()=>{idePanel=true;idePanelTab='play';idePanelTerapkan();ideLive()});await a.waitForTimeout(1200);
await fr.getByRole('button',{name:/Masuk/}).click();await a.waitForTimeout(500);
k=await kartu();
ok('Saat bermain: efek yang gagal menunjuk pilihannya, game tetap tampil',k.ada&&/Bagian "Gerbang", pilihan "Masuk"/.test(k.teks)&&/Bukan angka/.test(k.teks)&&/harus angka/.test(k.teks)&&k.pratinjau,JSON.stringify(k));
await a.click('#ide-galat [data-a="ide-lompat"]');await a.waitForTimeout(200);
ok('Saat bermain: lompat ke pilihan itu',await a.evaluate(()=>ideAktif.id==='p1'&&/pil-t/.test(document.activeElement.className)));

/* ── 7. Nilai awal ── */
await pasang(a,CERITA('fm8'));
await a.evaluate(()=>{idePanel=false;render();aksiSkrip('awal',null,null,S())});await a.waitForSelector('#f1');
await a.fill('#f1','emas = 5\nnama "Ana"\nlagi = 1');await a.click('#dlg [data-a="ds"]');await a.waitForTimeout(200);
const na=await a.evaluate(()=>{const t=document.getElementById('f1');return{buka:D.open,err:D.querySelector('#derr')?D.querySelector('#derr').textContent:'',pilih:t.value.slice(t.selectionStart,t.selectionEnd)}});
ok('Nilai awal: galat tetap di dialog, menjelaskan caranya, dan memilih baris yang salah',na.buka&&/Cara memperbaiki/.test(na.err)&&na.pilih==='nama "Ana"',JSON.stringify(na));
await a.click('#dlg [data-a="dx"]');
ok('Nilai awal: isi lama tidak berubah',await a.evaluate(()=>S().awal)==='emas = 5\nnama = "Ana"');

/* ── 8. Simulasi dan ekspor sebagian ── */
await pasang(a,CERITA('fm9',{passages:[{id:'p1',title:'Gerbang',chapter:'c1',x:0,y:0,start:true,content:'x',choices:[{id:'k1',text:'Masuk',to:'p1',syarat:'emas =>',efek:''}]},{id:'p2',title:'Taman',chapter:'c2',x:0,y:0,content:'y',choices:[]}]}));
await a.evaluate(()=>{idePanel=true;idePanelTab='sim';idePanelTerapkan()});await a.waitForTimeout(300);
await a.click('#ide-psim [data-a="ide-sim-jalan"]');await a.waitForTimeout(300);
ok('Simulasi: cerita rusak menampilkan kartu galat dengan tombol lompat',await a.locator('#ide-psim .gl-kartu [data-a="ide-lompat"]').count()===1&&/belum bisa dijalankan/.test(await a.textContent('#ide-psim .gl-kartu')),await a.textContent('#ide-psim'));
await a.evaluate(()=>{idePanel=false;render();ekMulai(S().id);ekPilih.bab.add('c2');const b=document.createElement('button');b.dataset.a='exp';b.dataset.id=S().id;document.body.appendChild(b);b.click();b.remove()});
await a.waitForSelector('#ek-pilih');await a.click('#ek-pilih summary');await a.waitForTimeout(500);
const ekg=await a.locator('#ek-galat').textContent().catch(()=>'');
ok('Ekspor sebagian: peringatan galat menyebut tempat dan cara memperbaiki',/pilihan "Masuk"/.test(ekg)&&/Cara memperbaiki/.test(ekg),ekg);
ok('Ekspor sebagian: tanpa galat bila yang rusak ada di bab yang tidak ikut',await a.evaluate(async()=>{const s=S();s.passages[0].choices[0].to='p2';await ekSegar();const r=!document.getElementById('ek-galat');s.passages[0].choices[0].to='p1';return r}));
await a.evaluate(()=>{D.close();ekMulai('')});

/* ── 9. HP ── */
for(const[w,h,sentuh]of[[390,780,true],[844,390,true],[740,360,true],[1280,720,false]]){
  const m=await halaman(w,h,sentuh),min=sentuh?40:24;
  await pasang(m,CERITA('hp'+w));
  await m.evaluate(()=>{document.querySelector('#ide-pils .pil details').open=true});
  await m.locator('.fm-tbl[data-id="e:0"]').scrollIntoViewIfNeeded();
  await bukaForm(m,'e:0');
  const u=await m.evaluate(min=>{const d=document.getElementById('dlg'),r=d.getBoundingClientRect();
    const kecil=[...d.querySelectorAll('input,select')].filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).length;
    const pendek=[...d.querySelectorAll('button[data-fm]')].filter(e=>e.getBoundingClientRect().height<min).map(e=>e.textContent);
    return{lebar:d.scrollWidth<=d.clientWidth+1,layar:r.right<=innerWidth+1&&r.left>=-1,kecil,pendek}},min);
  ok(`Layar ${w}x${h}: formulir pas, isian ≥16px, tombol ≥${min}px`,u.lebar&&u.layar&&!u.kecil&&!u.pendek.length,JSON.stringify(u));
  await m.screenshot({path:path.join(gambarDir,`form-${w}x${h}.png`)});
  await m.click('#dlg [data-a="dx"]');
  await m.fill('#ide-pils .pil-s','emas => 1');await m.waitForTimeout(400);
  await m.evaluate(()=>{idePanel=true;idePanelTab='play';idePanelTerapkan()});await m.waitForTimeout(1100);
  await m.screenshot({path:path.join(gambarDir,`galat-${w}x${h}.png`)});
  const t=await m.evaluate(()=>{const b=document.querySelector('#ide-galat [data-a="ide-lompat"]'),k=document.querySelector('#ide-galat .gl-kartu');if(!b||!k)return null;const r=b.getBoundingClientRect();return{tinggi:r.height,lebar:k.scrollWidth<=k.clientWidth+1}});
  ok(`Layar ${w}x${h}: kartu galat muat dan tombolnya cukup besar`,!!t&&t.tinggi>=min&&t.lebar,JSON.stringify(t));
  if(!t)continue;
  await m.click('#ide-galat [data-a="ide-lompat"]');await m.waitForTimeout(300);
  const l=await m.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect();return{kelas:e.className,panel:idePanel,tampak:r.top>=0&&r.bottom<=innerHeight+1&&r.width>0&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===e}});
  await m.screenshot({path:path.join(gambarDir,`lompat-${w}x${h}.png`)});
  const tertutup=w<768?l.panel===false:true;
  ok(`Layar ${w}x${h}: lompat menutup panel bila menutupi, kolom terlihat`,/pil-s/.test(l.kelas)&&l.tampak&&tertutup,JSON.stringify(l));
  await m.context().close();
}

/* ── 10. Editor layar (JSON), kumpulan, dan pesan cloud ── */
await pasang(a,CERITA('fm10'));
await a.evaluate(()=>{idePanel=false;render();ideLayar(S())});await a.waitForSelector('#ly-ed-teks');
await a.fill('#ly-ed-teks','{\n  "menu": {\n    "tata": "dialog"\n    "akar": {}\n  }\n}');await a.waitForTimeout(200);
const ly=await a.textContent('#ly-ed-galat');
ok('Layar: JSON salah dijelaskan dengan bahasa biasa dan nomor baris',/JSON salah di baris 4: kurang koma/.test(ly)&&!/in JSON at position/.test(ly),ly);
await a.click('#ly-ed-galat [data-a="ide-layar-baris"]');
ok('Layar: tombol lompat memilih baris yang salah',await a.evaluate(()=>{const t=document.getElementById('ly-ed-teks');return t.value.slice(t.selectionStart,t.selectionEnd).includes('"akar"')}));
await a.click('#dlg [data-a="dx"]');
ok('Kumpulan: nilai tidak sah ditolak dengan cara memperbaikinya',await a.evaluate(()=>{const s=S(),lama=s.awal,r=kmRows(s);r.push({n:'x',v:'"belum ditutup'});const g=kmCommit(s,r);return /Cara memperbaiki/.test(g||'')&&s.awal===lama}));
ok('Cloud: pesan server berbahasa Inggris diterjemahkan',await a.evaluate(()=>galatAwan({message:'Invalid login credentials'})==='Email atau password salah.'&&galatAwan('Gagal hapus: TypeError: Failed to fetch')==='Gagal hapus: Tidak bisa terhubung. Periksa internet, lalu coba lagi.'&&galatAwan('lain')==='lain'));

ok('Tidak ada galat halaman',!gE.length,gE.join(' | '));
await br.close();process.exit(gagal?1:0);
