/* Uji "Ekspor paket": ZIP sah, isinya lengkap, manifest mengikuti pengaturan cerita, ikon berukuran benar, index.html bisa dimainkan. Butuh server 8765. */
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';import os from 'os';import path from 'path';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const c=await br.newContext({viewport:{width:1100,height:800},acceptDownloads:true}),ed=await c.newPage();ed.on('pageerror',e=>gE.push(e.message));
await ed.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await ed.goto(BASE+'index.html');await ed.waitForTimeout(800);
await ed.evaluate(()=>{db.stories.push({version:'1.2',id:'pk1',title:'Petualangan Senja',awal:'skor = 0',chapters:[{id:'c1',title:'B'}],folders:[],files:[],passages:[{id:'p1',title:'Satu',chapter:'c1',x:0,y:0,start:true,content:'Halo paket.',choices:[]}]})});
const bukaDialog=async()=>{await ed.evaluate(()=>{const b=document.createElement('button');b.dataset.a='exp';b.dataset.id='pk1';b.id='uji-exp';b.textContent='x';document.body.appendChild(b);b.click();b.remove()});await ed.waitForTimeout(300)};
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'paket-'));let n=0;
const unduh=async()=>{const[d]=await Promise.all([ed.waitForEvent('download'),ed.click('#dlg [data-a="dlp"]')]);const zip=path.join(dir,`p${++n}.zip`),isi=path.join(dir,`isi${n}`);await d.saveAs(zip);
  const daftar=execFileSync('python3',['-I','-c','import zipfile,sys\nz=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;z.extractall(sys.argv[2]);print(",".join(sorted(z.namelist())))',zip,isi]).toString().trim();
  return{nama:d.suggestedFilename(),daftar,baca:f=>fs.readFileSync(path.join(isi,f))}};
const png=b=>b.subarray(1,4).toString()==='PNG'?b.readUInt32BE(16)+'x'+b.readUInt32BE(20):'bukan png';
await bukaDialog();
ok('Paket: dialog Ekspor punya pilihan Paket (.zip) beserta pengaturan layar penuh, orientasi, warna',await ed.locator('#dlg [data-a="dlp"]').count()===1&&await ed.locator('#dlg [data-pk]').count()===3);
const a=await unduh();
ok('Paket: ZIP sah berisi index.html, manifest, ikon biasa dan maskable, README',a.nama==='petualangan-senja-paket.zip'&&a.daftar==='README.md,icon-192.png,icon-512.png,icon-maskable-192.png,icon-maskable-512.png,index.html,manifest.webmanifest',a.nama+' '+a.daftar);
let m=JSON.parse(a.baca('manifest.webmanifest'));
ok('Paket: manifest bawaan (nama, warna, layar penuh, orientasi bebas, ikon)',m.name==='Petualangan Senja'&&m.display==='fullscreen'&&m.orientation==='any'&&m.theme_color==='#111111'&&m.icons.map(i=>i.sizes+' '+i.purpose).join()==='192x192 any,512x512 any,192x192 maskable,512x512 maskable',JSON.stringify(m));
ok('Paket: ikon sementara berukuran 192 dan 512',png(a.baca('icon-192.png'))==='192x192'&&png(a.baca('icon-512.png'))==='512x512');
ok('Paket: README menyebut Capacitor dan layanan pembuat APK',/Capacitor/.test(a.baca('README.md'))&&/PWABuilder/.test(a.baca('README.md')));
await ed.uncheck('#dlg [data-pk="layarPenuh"]');await ed.selectOption('#dlg [data-pk="orientasi"]','miring');await ed.fill('#dlg [data-pk="warna"]','#aa3300');await ed.waitForTimeout(150);
await ed.evaluate(async()=>{const k=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d');g.fillStyle='#00ff00';g.fillRect(0,0,64,64);const blob=await new Promise(o=>k.toBlob(o,'image/png'));await tambahAset('pk1','logo',blob);ubahMetaAset(db.stories.find(x=>x.id==='pk1'),'logo',{jenis:'ikon'})});
await bukaDialog();const b=await unduh();m=JSON.parse(b.baca('manifest.webmanifest'));
ok('Paket: manifest mengikuti pengaturan cerita (tanpa layar penuh, miring, warna)',m.display==='standalone'&&m.orientation==='landscape'&&m.theme_color==='#aa3300',JSON.stringify(m));
const hijau=await ed.evaluate(async b64=>{const i=new Image();i.src='data:image/png;base64,'+b64;await i.decode();const k=document.createElement('canvas');k.width=k.height=192;const g=k.getContext('2d');g.drawImage(i,0,0);return[...g.getImageData(96,96,1,1).data].join()},b.baca('icon-192.png').toString('base64'));
ok('Paket: ikon diambil dari aset berjenis "ikon"',hijau==='0,255,0,255',hijau);
const tepi=await ed.evaluate(async b64=>{const i=new Image();i.src='data:image/png;base64,'+b64;await i.decode();const k=document.createElement('canvas');k.width=k.height=512;const g=k.getContext('2d');g.drawImage(i,0,0);return[[4,4],[256,60],[256,256]].map(([x,y])=>[...g.getImageData(x,y,1,1).data].join())},b.baca('icon-maskable-512.png').toString('base64'));
ok('Paket: ikon maskable berlatar penuh dengan gambar di area aman',png(b.baca('icon-maskable-512.png'))==='512x512'&&tepi[0]==='170,51,0,255'&&tepi[1]==='170,51,0,255'&&tepi[2]==='0,255,0,255',tepi.join(' | '));
ok('Paket: orientasi miring dikunci juga dijelaskan untuk APK Capacitor',/sensorLandscape/.test(b.baca('README.md')));
const html=b.baca('index.html').toString();
ok('Paket: index.html menaut manifest dan warna tema',/<link rel="manifest" href="manifest\.webmanifest">/.test(html)&&/name="theme-color" content="#aa3300"/.test(html));
const p=await br.newPage({viewport:{width:844,height:390}});p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
await p.route(BASE+'pk/index.html',r=>r.fulfill({contentType:'text/html',body:html}));await p.route(BASE+'pk/manifest.webmanifest',r=>r.fulfill({contentType:'application/manifest+json',body:b.baca('manifest.webmanifest')}));
await p.goto(BASE+'pk/index.html');await p.waitForTimeout(600);
ok('Paket: index.html bisa dimainkan',/Halo paket\./.test(await p.textContent('#app')));
/* ── ekspor sebagian, muat bertahap, anggaran aset ── */
await ed.evaluate(async()=>{
  const gbr=(warna)=>new Promise(o=>{const k=document.createElement('canvas');k.width=64;k.height=36;const g=k.getContext('2d');g.fillStyle=warna;g.fillRect(0,0,64,36);k.toBlob(o,'image/png')});
  const P=(id,title,chapter,gambar,choices,lebih={})=>({id,title,chapter,x:0,y:0,content:'Isi '+title+'.',gambar,choices,...lebih});
  const s={version:'1.2',id:'sb1',title:'Sebagian',menuUtama:false,awal:'skor = 0',chapters:[{id:'c1',title:'Bab Umum'},{id:'c2',title:'BabRahasiaZZ'}],folders:[{id:'fo',name:'MapRahasiaZZ'}],
    files:[{id:'f2',name:'SkripRahasiaZZ',folder:'fo',code:'panggung.kiri = "figurRahasiaZZ"',lib:false},{id:'g1',name:'SkripGlobalZZ',folder:null,mode:'tiap',code:'globalZZ = 1',lib:false}],
    passages:[P('p1','Awal','c1','latarsatu',[{id:'a',text:'Lanjut',to:'p2'},{id:'r',text:'PilihanRahasiaZZ',to:'px'}],{start:true}),P('p2','Kedua','c1','latardua',[{id:'b',text:'Lanjut',to:'p3'}]),P('p3','Ketiga','c1','latartiga',[]),
      P('px','BagianRahasiaZZ','c2','latarRahasiaZZ',[],{refs:['f2'],content:'TeksRahasiaZZ'})]};
  db.stories.push(s);
  let i=0;for(const id of ['latarsatu','latardua','latartiga','latarRahasiaZZ','figurRahasiaZZ'])await tambahAset('sb1',id,await gbr(['#111111','#222222','#333333','#ff00ff','#00ffff'][i++]));
  ubahMetaAset(s,'latarsatu',{prompt:'PromptRahasiaZZ'});
});
const dialog=async()=>{await ed.evaluate(()=>{const b=document.createElement('button');b.dataset.a='exp';b.dataset.id='sb1';document.body.appendChild(b);b.click();b.remove()});await ed.waitForTimeout(300)};
const unduhGame=async()=>{const[d]=await Promise.all([ed.waitForEvent('download'),ed.click('#dlg [data-a="dlh"]')]);const f=path.join(dir,`g${++n}.html`);await d.saveAs(f);return fs.readFileSync(f).toString()};
await dialog();
ok('Ekspor sebagian: dialog menawarkan daftar bab dan skrip seluruh cerita',await ed.locator('#dlg [data-ep="bab"]').count()===2&&await ed.locator('#dlg [data-ep="skrip"]').count()===1);
const utuh=await unduhGame();
ok('Ekspor utuh: semua bab ikut; keterangan prompt aset tidak ikut',/TeksRahasiaZZ/.test(utuh)&&!/PromptRahasiaZZ/.test(utuh));
await dialog();await ed.click('#ek-pilih summary');await ed.uncheck('#dlg [data-ep="bab"][data-id="c2"]');
const sebagian=await unduhGame();
/* data gambar yang tidak boleh ada */
const data64=await ed.evaluate(async()=>{const o={};for(const id of ['latarsatu','latarRahasiaZZ','figurRahasiaZZ']){const r=await asetGet('sb1',id);o[id]=(await keDataUrl(r.blob)).split(',')[1]}return o});
ok('Ekspor sebagian: tidak ada judul, teks, pilihan, skrip, folder, atau id aset bab yang tidak dipilih',!/RahasiaZZ/.test(sebagian),(sebagian.match(/.{0,40}RahasiaZZ.{0,20}/g)||[]).slice(0,3).join(' | '));
ok('Ekspor sebagian: data gambar bab yang tidak dipilih juga tidak ada; yang dipilih ada',!sebagian.includes(data64.latarRahasiaZZ)&&!sebagian.includes(data64.figurRahasiaZZ)&&sebagian.includes(data64.latarsatu)&&/SkripGlobalZZ/.test(sebagian));
await dialog();ok('Ekspor sebagian: pilihan diingat saat dialog dibuka lagi',!await ed.isChecked('#dlg [data-ep="bab"][data-id="c2"]'));
await ed.click('#ek-pilih summary');await ed.uncheck('#dlg [data-ep="skrip"][data-id="g1"]');
const[dz]=await Promise.all([ed.waitForEvent('download'),ed.click('#dlg [data-a="dlp"]')]);const zip=path.join(dir,'sb.zip'),isi=path.join(dir,'sbisi');await dz.saveAs(zip);
const daftar=execFileSync('python3',['-I','-c','import zipfile,sys\nz=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;z.extractall(sys.argv[2]);print(",".join(sorted(z.namelist())))',zip,isi]).toString().trim();
const hz=fs.readFileSync(path.join(isi,'index.html')).toString();
ok('Paket sebagian: hanya aset bab terpilih sebagai berkas terpisah; skrip yang dicabut tidak ikut',daftar.split(',').filter(x=>x.startsWith('aset/')).join()==='aset/latardua.png,aset/latarsatu.png,aset/latartiga.png'&&!/RahasiaZZ|SkripGlobalZZ/.test(hz)&&!hz.includes(data64.latarsatu),daftar);
{const q=await br.newPage({viewport:{width:844,height:390}});q.on('pageerror',e=>gE.push(e.message));await q.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());const minta=[];
  await q.route(BASE+'sb/**',r=>{const f=r.request().url().slice((BASE+'sb/').length);if(f.startsWith('aset/'))minta.push(f);const jalur=path.join(isi,f);return fs.existsSync(jalur)?r.fulfill({contentType:f.endsWith('.png')?'image/png':'text/html',body:fs.readFileSync(jalur)}):r.fulfill({status:404,body:''})});
  await q.goto(BASE+'sb/index.html');await q.waitForTimeout(700);
  ok('Muat bertahap: di awal hanya gambar bagian ini dan bagian berikutnya yang diminta',[...new Set(minta)].sort().join()==='aset/latardua.png,aset/latarsatu.png',minta.join());
  ok('Muat bertahap: gambar tampil; pilihan ke bab yang tidak ikut sudah hilang',await q.evaluate(()=>{const i=document.querySelector('img.bgi');return !!i&&i.naturalWidth===64})&&await q.locator('button.ch').count()===1);
  await q.click('button.ch');await q.waitForTimeout(600);
  ok('Muat bertahap: pindah bagian memuat gambar berikutnya',minta.includes('aset/latartiga.png'),minta.join());await q.close()}
ok('Anggaran aset: pemeriksa memperingatkan bagian yang melebihi batas, dan diam bila tidak',await ed.evaluate(()=>{const s=db.stories.find(x=>x.id==='sb1');const a=periksa(s).filter(t=>t.kode==='anggaran-aset').length;s.aset.latarsatu.ukuran=3*1048576;const b=periksa(s).filter(t=>t.kode==='anggaran-aset');s.anggaranAdegan=4096;const c=periksa(s).filter(t=>t.kode==='anggaran-aset').length;return a===0&&b.length===1&&/Bagian "Awal" memuat 3\.0 MB/.test(b[0].teks)&&b[0].tujuan.id==='p1'&&c===0}));
/* ── Nilai awal/layar bisa dicabut, peringatan rujukan, anggaran total ── */
await ed.evaluate(async()=>{const s=db.stories.find(x=>x.id==='sb1');delete s.anggaranAdegan;
  s.awal='skor = 0\ncatatanAwalZZ = "BagianRahasiaZZ"\nlain = 1';s.layar={info:{judul:'LayarKhususZZ',pakai:'menu'}};ekMulai('');ekMulai('sb1')});
await dialog();await ed.click('#ek-pilih summary');await ed.waitForTimeout(300);
ok('Nilai awal dan layar: ikut secara bawaan dan isinya ditampilkan',await ed.isChecked('#dlg [data-ep="awal"]')&&await ed.isChecked('#dlg [data-ep="layar"]')&&/catatanAwalZZ/.test(await ed.textContent('#ek-info'))&&/LayarKhususZZ/.test(await ed.textContent('#ek-info')));
ok('Rujukan: tanpa bab yang dicabut tidak ada peringatan',await ed.locator('#ek-rujuk').count()===0);
await ed.uncheck('#dlg [data-ep="bab"][data-id="c2"]');await ed.waitForTimeout(400);
ok('Rujukan: dialog memperingatkan baris yang menyebut bab yang tidak ikut',/Nilai awal baris 2.*BagianRahasiaZZ/.test(await ed.textContent('#ek-rujuk')),await ed.textContent('#ek-info'));
ok('Rujukan: pemeriksa memperingatkan dan menampilkan isinya',await ed.evaluate(()=>{const t=periksa(db.stories.find(x=>x.id==='sb1'));return t.filter(y=>y.kode==='ekspor-rujuk').length===1&&t.filter(y=>y.kode==='ekspor-isi').length===2}));
await ed.uncheck('#dlg [data-ep="awal"]');await ed.uncheck('#dlg [data-ep="layar"]');await ed.waitForTimeout(400);
ok('Dicabut: peringatan baris itu hilang',await ed.locator('#ek-rujuk').count()===0);
const tanpa=await unduhGame();
ok('Dicabut: hasil ekspor tidak memuat Nilai awal maupun layar buatan',!/catatanAwalZZ|LayarKhususZZ|RahasiaZZ/.test(tanpa),(tanpa.match(/.{0,30}(AwalZZ|KhususZZ|RahasiaZZ).{0,20}/g)||[]).slice(0,3).join('|'));
await ed.evaluate(()=>{ekPilih=ekKosong('sb1');const s=db.stories.find(x=>x.id==='sb1');s.aset.latardua.ukuran=41*1048576});
ok('Anggaran total: pemeriksa memperingatkan di atas 40 MB dan bisa diubah',await ed.evaluate(()=>{const s=db.stories.find(x=>x.id==='sb1'),n=()=>periksa(s).filter(t=>t.kode==='anggaran-total').length,a=n();s.anggaranTotal=100;const b=n();delete s.anggaranTotal;return a===1&&b===0}));
await ed.evaluate(()=>{db.stories.find(x=>x.id==='sb1').anggaranTotal=0.0001});await dialog();await ed.waitForTimeout(400);
ok('Anggaran total: peringatan tampil di dialog Ekspor',await ed.locator('#ek-lebih').count()===1&&/anggaran total/.test(await ed.textContent('#ek-total')));
ok('Anggaran total: ekspor tetap jalan walau melebihi (hanya peringatan)',/<\/html>\s*$/.test(await unduhGame()));
/* ── tingkat kesulitan sebagai kriteria ekspor sebagian ── */
await ed.evaluate(()=>{const P=(id,title,choices,lebih={})=>({id,title,chapter:'c1',x:0,y:0,content:'Isi '+title+'.',choices,...lebih});
  db.stories.push({version:'1.2',id:'tk1',title:'Tingkat',menuUtama:false,chapters:[{id:'c1',title:'Bab'}],folders:[],
    awal:'skor = 0\nkesulitan = "sedang"\npengaliKini = 0\ntingkat.mudah.label = "Mudah"\ntingkat.mudah.pengali = 0.7\ntingkat.sedang.label = "Sedang"\ntingkat.sedang.pengali = 1\ntingkat.sulit.label = "LabelSulitZZ"\ntingkat.sulit.pengali = 9.875',
    files:[{id:'fk',name:'menu',folder:null,milik:'p1',code:'tawarkan tingkat.* "{@.label}" lalu ke Kedua { kesulitan = @nama; pengaliKini = tingkat[kesulitan].pengali }',lib:false}],
    passages:[P('p1','Awal',[{id:'s',text:'TombolSulitZZ',to:'p2',efek:'kesulitan = "sulit"'},{id:'t',text:'SalinSulitZZ',to:'p2',efek:'salin tingkat.sulit ke aktif'},{id:'m',text:'Tombol Mudah',to:'p2',efek:'kesulitan = "mudah"'}],{start:true,refs:['fk']}),
      P('p2','Kedua',[],{content:'Pengali {pengaliKini}. Rahasia {tingkat.sulit.pengali}'})]});
  ekPilih=ekKosong(null);});
const dialogT=async()=>{await ed.evaluate(()=>{const b=document.createElement('button');b.dataset.a='exp';b.dataset.id='tk1';document.body.appendChild(b);b.click();b.remove()});await ed.waitForTimeout(300)};
await dialogT();await ed.click('#ek-pilih summary');
ok('Tingkat: dialog menawarkan tiap tingkat dari Kumpulan "tingkat", semua tercentang',await ed.locator('#dlg [data-ep="tingkat"]').count()===3&&await ed.locator('#dlg [data-ep="tingkat"]:checked').count()===3);
await ed.uncheck('#dlg [data-ep="tingkat"][data-id="sulit"]');await ed.waitForTimeout(400);
ok('Tingkat: dialog menyebut pilihan yang ikut dibuang',/TombolSulitZZ/.test(await ed.textContent('#ek-hilang'))&&/SalinSulitZZ/.test(await ed.textContent('#ek-hilang'))&&!/Tombol Mudah/.test(await ed.textContent('#ek-hilang')),await ed.textContent('#ek-info'));
ok('Tingkat: rujukan yang tersisa diperingatkan di dialog',/Kedua.*menyebut tingkat "sulit"/.test(await ed.textContent('#ek-rujuk')),await ed.textContent('#ek-info'));
ok('Tingkat: pemeriksa juga memperingatkan',await ed.evaluate(()=>periksa(db.stories.find(x=>x.id==='tk1')).some(t=>t.kode==='ekspor-rujuk'&&/tingkat "sulit"/.test(t.teks))));
await ed.evaluate(()=>{const s=db.stories.find(x=>x.id==='tk1');s.passages[1].content='Pengali {pengaliKini}.'});
await dialogT();
ok('Tingkat: pilihan tingkat diingat dan peringatan hilang setelah rujukan dihapus',!await ed.isChecked('#dlg [data-ep="tingkat"][data-id="sulit"]')&&await ed.locator('#ek-rujuk').count()===0);
const gt=await unduhGame();
ok('Tingkat: hasil ekspor tidak memuat tingkat yang tidak dipilih',!/tingkat\.sulit|LabelSulitZZ|TombolSulitZZ|SalinSulitZZ|9\.875/.test(gt)&&/tingkat\.mudah\.pengali/.test(gt),(gt.match(/.{0,30}(tingkat\.sulit|SulitZZ|9\.875).{0,20}/g)||[]).slice(0,3).join('|'));
{const q=await br.newPage({viewport:{width:844,height:390}});q.on('pageerror',e=>gE.push(e.message));await q.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());
  await q.route(BASE+'tk/index.html',r=>r.fulfill({contentType:'text/html',body:gt}));await q.goto(BASE+'tk/index.html');await q.waitForTimeout(600);
  const t=await q.locator('button.ch').allTextContents();
  ok('Tingkat: menu dari data hanya menawarkan tingkat yang ikut',t.length===3&&t.join('|').includes('Mudah')&&t.join('|').includes('Sedang')&&!/Sulit/.test(t.join('|')),t.join('|'));
  await q.locator('button.ch span',{hasText:/^Mudah$/}).click();await q.waitForTimeout(500);
  ok('Tingkat: memilih tingkat mengisi angka parameternya',/Pengali 0\.7/.test(await q.textContent('#app')),(await q.textContent('#app')).slice(0,200));await q.close()}
await ed.evaluate(()=>{ekPilih=ekKosong('tk1');['mudah','sedang','sulit'].forEach(n=>ekPilih.tingkat.add(n))});await dialogT();await ed.waitForTimeout(400);
ok('Tingkat: tidak boleh mencabut semuanya',/minimal satu tingkat/.test(await ed.textContent('#ek-total')),await ed.textContent('#ek-total'));
await ed.evaluate(()=>{ekPilih=ekKosong(null);const d=document.getElementById('dlg');if(d.open)d.close();db.stories.push({version:'1.2',id:'tk2',title:'Kosong',awal:'',chapters:[{id:'c1',title:'B'}],folders:[],files:[],passages:[{id:'z',title:'Z',chapter:'c1',x:0,y:0,start:true,content:'',choices:[]}]});kmBaru(db.stories.find(x=>x.id==='tk2'))});
await ed.selectOption('#dlg #f2','tingkat');
ok('Templat tingkat: nama terisi otomatis',await ed.inputValue('#dlg #f1')==='tingkat');
await ed.click('#dlg [data-a="ds"]');await ed.waitForTimeout(300);
ok('Templat tingkat: tiga tingkat dengan label dan pengali, plus nilai kesulitan',await ed.evaluate(()=>{const s=db.stories.find(x=>x.id==='tk2'),a=parseAwal(s.awal);return ekTingkat(s).join()==='mudah,sedang,sulit'&&a['tingkat.mudah.pengali']===0.7&&a['tingkat.sedang.pengali']===1&&a['tingkat.sulit.pengali']===1.5&&a['tingkat.sulit.label']==='Sulit'&&a.kesulitan==='sedang'}),await ed.evaluate(()=>db.stories.find(x=>x.id==='tk2').awal));
ok('Tanpa galat JavaScript',!gE.length,gE.join('|'));
await br.close();fs.rmSync(dir,{recursive:true,force:true});console.log(gagal?`\n${gagal} GAGAL`:'\nSemua lulus');process.exit(gagal?1:0);
