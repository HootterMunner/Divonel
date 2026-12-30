/* Uji penyunting layar visual: pohon, isian, pratinjau, tambah/gandakan/geser/hapus/urungkan, layar baru, tema cerita dan timpaan,
   hasilnya di game ekspor, dan tampilan di HP. Butuh server 8765. */
import { createRequire } from 'module';
import fs from 'fs';import os from 'os';import path from 'path';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const gambarDir=process.env.UJI_GAMBAR||path.join(os.tmpdir(),'uji-visual');fs.mkdirSync(gambarDir,{recursive:true});
const halaman=async(w,h,sentuh)=>{
  const c=await br.newContext({viewport:{width:w,height:h},...(sentuh?{hasTouch:true,isMobile:true}:{})}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await p.goto(BASE+'index.html');await p.waitForTimeout(700);return p;
};
const CERITA=(id,o={})=>Object.assign({version:'1.2',id,title:'Uji Layar',awal:'koin = 5\nhp = 70\nskill.api.nama = "Api"\nskill.air.nama = "Air"',menuUtama:false,chapters:[{id:'c1',title:'Bab'}],folders:[],files:[],passages:[
  {id:'p1',title:'Gerbang',chapter:'c1',x:0,y:0,start:true,content:'Kamu di gerbang.',choices:[{id:'k1',text:'Masuk',to:'p2'}]},
  {id:'p2',title:'Taman',chapter:'c1',x:0,y:200,content:'Taman sepi.',choices:[]}]},o);
const pasang=async(p,s)=>{await p.evaluate(s=>{db.stories=db.stories.filter(x=>x.id!==s.id);db.stories.push(s);db.active=s.id;diPustaka=false;docView='main';mapPath=null;render()},s);await p.waitForTimeout(150)};
const buka=async(p,id)=>{await p.evaluate(id=>lvBuka(S(),id),id||'menu');await p.waitForFunction(()=>document.querySelector('#lv-if')?.contentDocument?.querySelector('.ly-jendela'),null,{timeout:5000})};
const pra=(p,fn,arg)=>p.evaluate(([f,a])=>new Function('d','a','return ('+f+')(d,a)')(document.getElementById('lv-if').contentDocument,a),[fn.toString(),arg??null]);
const S_=(p,fn)=>p.evaluate(fn);
const pohon=p=>p.evaluate(()=>[...document.querySelectorAll('.lv-simpul')].map(b=>b.querySelector('b').textContent+':'+b.querySelector('small').textContent));
const ketuk=(p,a,id)=>p.click(`#dlg [data-a="${a}"]`+(id===undefined?'':`[data-id="${id}"]`));
const simpul=async(p,j)=>{if(!await p.evaluate(j=>LV.jalur===j,j==='akar'?'':j))await ketuk(p,'ide-lv-pilih',j)}; /* mengetuk yang sudah terpilih membuka tab Atur */
const tab=(p,t)=>ketuk(p,'ide-lv-tab',t);
const isi=(p,prop)=>p.locator(`#lv-isi [data-p="${prop}"]`);
const pesan=p=>p.evaluate(()=>{const e=document.querySelector('#lv-pesan');return e.hidden?'':e.textContent});
const menu=p=>p.evaluate(()=>((S().layar||{}).menu||{akar:{isi:[{isi:[]}]}}).akar.isi[0].isi.map(x=>x.label||x.teks||x.tipe));

/* ── 1. buka dari menu + Baru, pohon dan pratinjau ── */
const a=await halaman(1100,800);
await pasang(a,CERITA('lv1'));
await a.click('[data-a="ide-baru-menu"]');await a.click('[data-a="ide-layar"]');
await a.waitForFunction(()=>document.querySelector('#lv-if')?.contentDocument?.querySelector('.ly-jendela'),null,{timeout:5000});
ok('Buka: dari "+ Baru › Layar" terbuka penyunting visual pada layar menu',await S_(a,()=>D.open&&D.className==='lv-dlg'&&document.querySelector('#lv-layar').value==='menu'));
let t=await pohon(a);
ok('Pohon: wadah, kolom, dan enam tombol menu',t.length===8&&t[0]==='Jendela:Menu'&&t[1]==='Kolom:6 isi'&&t[2]==='Tombol:Simpan',JSON.stringify(t));
ok('Pratinjau: digambar oleh layarHTML, komponen terpilih ditandai, tombol tanpa aksi',await pra(a,d=>d.querySelectorAll('.ly-tombol').length===6&&!!d.querySelector('.ly-jendela[data-sorot]')&&!d.querySelector('[data-a]')&&!!d.querySelector('dialog[open]')));
ok('Pratinjau: dokumennya melarang skrip',await pra(a,d=>/script-src 'none'/.test(d.querySelector('meta[http-equiv]').content)));
ok('Membuka saja tidak mengubah cerita',await S_(a,()=>!('layar' in S())&&!('tema' in S())));

/* ── 2. ubah isian + urungkan ── */
await simpul(a,'0.0');await tab(a,'atur');
await isi(a,'label').fill('');await isi(a,'label').pressSequentially('Simpan game');
ok('Isian: tulisan tombol tersimpan ke cerita.layar (salinan templat)',await S_(a,()=>S().layar.menu.akar.isi[0].isi[0].label==='Simpan game'&&Object.keys(S().layar).join()==='menu'));
ok('Isian: templat bawaan tidak tersentuh',await S_(a,()=>LAYAR_AWAL.menu.akar.isi[0].isi[0].label==='Simpan'));
ok('Isian: fokus tetap di kotak yang sedang diketik',await S_(a,()=>document.activeElement&&document.activeElement.dataset.p==='label'));
ok('Pratinjau: ikut berubah saat mengetik',await pra(a,d=>[...d.querySelectorAll('.ly-tombol')][0].textContent==='Simpan game'));
await ketuk(a,'ide-lv-urung');
ok('Urungkan: satu kali urungkan membatalkan seluruh ketikan itu dan salinan templat ikut hilang',await S_(a,()=>!('layar' in S()))&&await pra(a,d=>d.querySelector('.ly-tombol').textContent==='Simpan'));
await ketuk(a,'ide-lv-urung');
ok('Urungkan: tanpa riwayat memberi tahu, tidak merusak',/Belum ada/.test(await pesan(a)));

/* ── 3. tambah, gandakan, naik/turun, hapus ── */
await tab(a,'susunan');await simpul(a,'0');
await ketuk(a,'ide-lv-tambahbuka');
ok('Tambah: menyebut tempatnya (ke dalam Kolom)',/Tambah ke dalam Kolom/.test(await a.textContent('.lv-alat')));
await ketuk(a,'ide-lv-tambah','teks');
let m=await menu(a);
ok('Tambah: teks baru di ujung kolom dan langsung terpilih',m.length===7&&m[6]==='Teks baru'&&await S_(a,()=>LV.jalur==='0.6'),JSON.stringify(m));
await ketuk(a,'ide-lv-tambahbuka');
ok('Tambah: pada komponen bukan wadah, ditaruh sesudahnya',/Tambah sesudah Teks/.test(await a.textContent('.lv-alat')));
await ketuk(a,'ide-lv-tambah','bar');
m=await menu(a);
ok('Tambah: bar masuk sesudah teks',m.length===8&&m[7]==='bar',JSON.stringify(m));
await simpul(a,'0.0');await ketuk(a,'ide-lv-ganda');
m=await menu(a);
ok('Gandakan: salinan tepat di bawahnya',m[0]==='Simpan'&&m[1]==='Simpan'&&m.length===9,JSON.stringify(m));
await simpul(a,'0.2');await ketuk(a,'ide-lv-naik');
m=await menu(a);
ok('Naik: bertukar dengan yang di atas, pilihan ikut pindah',m[1]==='Muat'&&m[2]==='Simpan'&&await S_(a,()=>LV.jalur==='0.1'),JSON.stringify(m));
await ketuk(a,'ide-lv-turun');
m=await menu(a);
ok('Turun: kembali ke tempatnya',m[1]==='Simpan'&&m[2]==='Muat',JSON.stringify(m));
await simpul(a,'0.0');
ok('Geser: tombol naik mati di urutan pertama',await a.locator('[data-a="ide-lv-naik"]').isDisabled());
await ketuk(a,'ide-lv-hapus');
m=await menu(a);
ok('Hapus: komponen terpilih hilang',m.length===8&&m[0]==='Simpan',JSON.stringify(m));
await ketuk(a,'ide-lv-urung');
ok('Urungkan: hapus dibatalkan',(await menu(a)).length===9);
await simpul(a,'akar');
ok('Wadah utama tidak bisa dihapus, digandakan, atau digeser',await a.locator('[data-a="ide-lv-hapus"],[data-a="ide-lv-ganda"],[data-a="ide-lv-naik"]').count()===0);
for(let i=0;i<10;i++){if(!await S_(a,()=>LV.tambah))await ketuk(a,'ide-lv-tambahbuka');await ketuk(a,'ide-lv-tambah','kolom')}
await S_(a,()=>{LV.tambah=false});
ok('Batas kedalaman: tambahan yang terlalu dalam ditolak dengan alasan, data tetap sah',/terlalu dalam/.test(await pesan(a))&&await S_(a,()=>layarPeriksa(layarSemua(S())).length===0),await pesan(a));
while(await S_(a,()=>LV.urung.length))await ketuk(a,'ide-lv-urung');
ok('Urungkan sampai habis mengembalikan cerita seperti semula',await S_(a,()=>!('layar' in S())));

/* ── 4. aksi tombol: isian mengikuti pilihan ── */
await simpul(a,'0.0');await tab(a,'atur');
await isi(a,'aksi.aksi').selectOption('pindahKe');
await isi(a,'aksi.id').selectOption('p2');
ok('Aksi: "Pindah ke bagian" menawarkan daftar bagian',await S_(a,()=>JSON.stringify(S().layar.menu.akar.isi[0].isi[0].aksi)==='{"aksi":"pindahKe","id":"p2"}'),await S_(a,()=>JSON.stringify(S().layar.menu.akar.isi[0].isi[0].aksi)));
await isi(a,'aksi.aksi').selectOption('ubahNilai');
await isi(a,'aksi.nilai').fill('10');
ok('Aksi: "Ubah nilai" memberi nama nilai dari Nilai awal',await S_(a,()=>{const x=S().layar.menu.akar.isi[0].isi[0].aksi;return x.kunci==='koin'&&x.nilai==='10'}));
await isi(a,'aksi.aksi').selectOption('halamanSlot');
await isi(a,'aksi.arah').selectOption('-1');
ok('Aksi: arah halaman disimpan sebagai angka',await S_(a,()=>S().layar.menu.akar.isi[0].isi[0].aksi.arah===-1));
await a.evaluate(()=>{LV.urung=[];delete S().layar;LV.jalur='';lvGambar()});

/* ── 5. layar baru, rujukan, hapus dan kembalikan templat ── */
await ketuk(a,'ide-lv-baru');await a.fill('#lv-nama','9salah');await ketuk(a,'ide-lv-buat');
ok('Layar baru: nama tidak sah ditolak dengan penjelasan',/awali dengan huruf/.test(await pesan(a)));
await a.fill('#lv-nama','status');await a.press('#lv-nama','Enter');
ok('Layar baru: dibuat, terpilih, berisi tombol Tutup, dan diberi tahu cara membukanya',await S_(a,()=>LV.id==='status'&&S().layar.status.akar.isi[0].label==='Tutup')&&/Buka layar lain/.test(await pesan(a)));
await simpul(a,'akar');await ketuk(a,'ide-lv-tambahbuka');await ketuk(a,'ide-lv-tambah','daftar');
ok('Daftar baru: otomatis mengulang kumpulan yang ada di Nilai awal',await S_(a,()=>S().layar.status.akar.isi[1].dari==='skill.*')&&await pra(a,d=>/Api/.test(d.body.textContent)&&/Air/.test(d.body.textContent)));
await a.selectOption('#lv-layar','menu');await simpul(a,'0');await ketuk(a,'ide-lv-tambahbuka');await ketuk(a,'ide-lv-tambah','tombol');await tab(a,'atur');
await isi(a,'label').fill('Status');await isi(a,'aksi.aksi').selectOption('bukaLayar');await isi(a,'aksi.id').selectOption('status');
await a.selectOption('#lv-layar','status');await tab(a,'susunan');await ketuk(a,'ide-lv-hapuslayar');
ok('Hapus layar: ditolak selama masih dibuka tombol lain, dengan menyebut letaknya',/menu/.test(await pesan(a))&&await S_(a,()=>!!S().layar.status),await pesan(a));
await a.selectOption('#lv-layar','menu');
ok('Layar yang disunting ditandai di daftar',await a.locator('#lv-layar option',{hasText:'menu (diubah)'}).count()===1&&await a.locator('#lv-layar option',{hasText:'status (buatan)'}).count()===1);
await ketuk(a,'ide-lv-hapuslayar');
ok('Kembalikan templat: menu kembali ke bawaan, layar buatan tetap',await S_(a,()=>!('menu' in S().layar)&&!!S().layar.status));
await a.selectOption('#lv-layar','status');await ketuk(a,'ide-lv-hapuslayar');
ok('Hapus layar: sesudah tidak dirujuk, terhapus dan kembali ke menu',await S_(a,()=>!('layar' in S())&&LV.id==='menu'));

/* ── 6. layar yang memakai dasar (simpan/muat) ── */
await a.selectOption('#lv-layar','simpan');
ok('Layar "simpan": dijelaskan memakai dasar "slot"',/memakai dasar "slot"/.test(await a.textContent('#lv-isi')));
await tab(a,'atur');await isi(a,'@param.judul').fill('Catat perjalanan');
ok('Layar "simpan": judulnya bisa diganti tanpa menyalin dasarnya',await S_(a,()=>S().layar.simpan.pakai==='slot'&&S().layar.simpan.param.judul==='Catat perjalanan'&&!S().layar.slot)&&await pra(a,d=>/Catat perjalanan/.test(d.querySelector('h2').textContent)));
await tab(a,'susunan');await ketuk(a,'ide-lv-layar','slot');
ok('Layar "simpan": tombol "Sunting dasar" berpindah ke slot',await S_(a,()=>LV.id==='slot')&&(await pohon(a)).length>5);
await a.evaluate(()=>{delete S().layar;LV.urung=[]});

/* ── 7. klik di pratinjau memilih komponennya ── */
await a.selectOption('#lv-layar','menu');await tab(a,'susunan');
await a.frameLocator('#lv-if').locator('.ly-tombol',{hasText:'Pengaturan'}).click();
ok('Pratinjau: mengetuk komponen memilihnya dan membuka isiannya',await S_(a,()=>LV.jalur==='0.3'&&LV.tab==='atur'&&document.querySelector('#lv-isi [data-p="label"]').value==='Pengaturan'));

/* ── 8. tema cerita dan timpaan ── */
await tab(a,'tema');
const warna=async(prop,v)=>{await isi(a,prop).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v)};
await warna('@tema.latar','#102030');await warna('@tema.aksen','#ffaa00');await isi(a,'@tema.font').selectOption('serif');await isi(a,'@tema.sudut').selectOption('24');await isi(a,'@tema.bayangan').selectOption('tebal');
ok('Tema: tersimpan di cerita.tema',await S_(a,()=>JSON.stringify(S().tema)==='{"latar":"#102030","aksen":"#ffaa00","font":"serif","sudut":24,"bayangan":"tebal"}'),await S_(a,()=>JSON.stringify(S().tema)));
let g=await pra(a,d=>{const dg=d.querySelector('dialog'),b=d.querySelector('.ly-tombol'),c=d.defaultView.getComputedStyle.bind(d.defaultView);return{latar:c(dg).backgroundColor,sudut:c(b).borderTopLeftRadius,teks:c(b).color,huruf:c(b).fontFamily,bayang:c(b).boxShadow,judul:c(d.querySelector('h2')).color}});
ok('Tema: pratinjau memakai latar, aksen, sudut, huruf, dan bayangan',g.latar==='rgb(16, 32, 48)'&&g.sudut==='24px'&&g.teks==='rgb(255, 170, 0)'&&/Georgia/.test(g.huruf)&&g.bayang!=='none',JSON.stringify(g));
ok('Tema: warna teks otomatis terang di atas latar gelap',g.judul==='rgb(245, 245, 245)',g.judul);
await warna('@tema.teks','#152535');
ok('Tema: kombinasi sulit dibaca diberi peringatan',/sulit dibaca/.test(await a.textContent('#lv-isi')));
await a.click('#lv-isi [data-a="ide-lv-kosong"][data-id="@tema.teks"]');
ok('Tema: satu warna bisa dikembalikan ke bawaan',await S_(a,()=>!('teks' in S().tema)));
await a.selectOption('#lv-layar','menu');await tab(a,'susunan');await simpul(a,'0.0');await tab(a,'atur');
await a.click('#lv-isi summary:has-text("Tampilan khusus")');
await warna('tema.latar','#aa0000');await isi(a,'tema.sudut').selectOption('0');
ok('Timpaan: disimpan di komponen itu saja',await S_(a,()=>{const x=S().layar.menu.akar.isi[0].isi;return JSON.stringify(x[0].tema)==='{"latar":"#aa0000","sudut":0}'&&!x[1].tema}));
ok('Timpaan: panel "Tampilan khusus" tetap terbuka sesudah memilih',await a.locator('#lv-isi details[data-buka="tampilan"][open]').count()===1);
g=await pra(a,d=>[...d.querySelectorAll('.ly-tombol')].slice(0,2).map(b=>{const c=d.defaultView.getComputedStyle(b);return c.backgroundColor+' '+c.borderTopLeftRadius}));
ok('Timpaan: mengalahkan tema cerita hanya pada komponennya',g[0]==='rgb(170, 0, 0) 0px'&&/24px$/.test(g[1])&&!g[1].startsWith('rgb(170'),JSON.stringify(g));
await tab(a,'tema');await ketuk(a,'ide-lv-tema-hapus');
ok('Tema: "Kembalikan tema bawaan" menghapus cerita.tema',await S_(a,()=>!('tema' in S())));
await ketuk(a,'ide-lv-urung');
ok('Tema: penghapusannya bisa diurungkan',await S_(a,()=>!!S().tema&&S().tema.latar==='#102030'));

/* ── 9. JSON, tutup, buka lagi ── */
await ketuk(a,'ide-lv-json');await a.waitForSelector('#ly-ed-teks');
ok('JSON: editor teks tetap ada dan memuat perubahan dari penyunting visual',/"#aa0000"/.test(await a.inputValue('#ly-ed-teks'))&&await S_(a,()=>LV===null&&D.className===''));
ok('JSON: tombol yang membuka layar bawaan dianggap sah (sama seperti di game)',await S_(a,()=>/Sah/.test(document.getElementById('ly-ed-galat').textContent)));
ok('JSON: pratinjaunya ikut memakai tema',await S_(a,()=>/--bg: ?#102030/.test(document.getElementById('ly-ed-pra').getAttribute('style'))),await S_(a,()=>JSON.stringify([document.getElementById('ly-ed-galat').textContent,S().tema,document.getElementById('ly-ed-teks').value.slice(0,900)])));
await a.fill('#ly-ed-teks','{\n "menu": {"akar": {"tipe": "jendela", "isi": [\n   {"tipe": "roket"}\n ]}}\n}');await a.waitForTimeout(200);
await a.click('#ly-ed-galat [data-a="ide-layar-baris"]');
ok('JSON: kesalahan skema juga bisa dilompati ke barisnya',await S_(a,()=>{const e=document.getElementById('ly-ed-teks');return e.value.slice(e.selectionStart,e.selectionEnd).includes('roket')}));
await a.fill('#ly-ed-teks','{"menu":{"akar":{"tipe":"jendela","judul":"Dari JSON","isi":[]}}}');await a.click('#dlg [data-a="ds"]');
await a.waitForFunction(()=>document.querySelector('#lv-layar')?.value==='menu',null,{timeout:4000});
ok('JSON: sesudah disimpan kembali ke penyunting visual',(await pohon(a))[0]==='Jendela:Dari JSON');
await ketuk(a,'ide-lv-tutup');
await a.waitForTimeout(150);
ok('Selesai: dialog tertutup dan keadaannya dilepas',await S_(a,()=>!D.open&&LV===null),await S_(a,()=>JSON.stringify([D.open,!!LV,D.className,D.textContent.slice(0,100)])));
await buka(a,'menu');await a.keyboard.press('Escape');await a.waitForTimeout(150);
ok('Esc: menutup dengan rapi, perubahan tetap tersimpan',await S_(a,()=>!D.open&&LV===null&&S().layar.menu.akar.judul==='Dari JSON'));
await a.evaluate(()=>ask('uji dialog biasa?',()=>{}));
ok('Dialog lain sesudahnya kembali bergaya biasa',await S_(a,()=>D.open&&D.className===''&&!D.getAttribute('style')));
await a.click('#dlg [data-a="dx"]');
ok('Ekspor sebagian: tema ikut bersama layar, dan ikut dibuang bila layar tidak disertakan',await S_(a,()=>{const s=S(),ikut=potongCerita(s,new Set(),new Set(),{}),tanpa=potongCerita(s,new Set(),new Set(),{tanpaLayar:true});return !!ikut.tema&&!!ikut.layar&&!tanpa.tema&&!tanpa.layar&&!!s.tema}));
await a.context().close();

/* ── 10. di game hasil ekspor ── */
const ed=await halaman(1100,800);
const ekspor=s=>ed.evaluate(async s=>{db.stories=db.stories.filter(v=>v.id!==s.id);db.stories.push(s);inlineJanji.delete(s.id);await inlineSiap(s.id);return await bangunGame(denganInline(s))},s);
let urut=0;
const main=async(html,w,h)=>{const nama=`lv${++urut}.html`,c=await br.newContext({viewport:{width:w,height:h},hasTouch:true}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await p.route(BASE+nama,r=>r.fulfill({contentType:'text/html',body:html}));
  await p.goto(BASE+nama);await p.waitForTimeout(500);return p};
const LAYAR={menu:{akar:{tipe:'jendela',judul:'Menu <b>x</b>',isi:[{tipe:'tombol',label:'Status',aksi:{aksi:'bukaLayar',id:'status'}},{tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}},
  status:{tata:'berlapis',akar:{tipe:'jendela',judul:'Status',isi:[
    {tipe:'kartu',isi:[{tipe:'teks',teks:'Koin: {koin}'},{tipe:'bar',nilai:'{hp}',maks:'100',tema:{aksen:'#00aa55'}},{tipe:'tombol',label:'Tambah koin',aksi:{aksi:'ubahNilai',kunci:'koin',nilai:'9'}}]},
    {tipe:'daftar',dari:'skill.*',isi:[{tipe:'teks',teks:'{@.nama}'}]},
    {tipe:'tombol',label:'Tutup',aksi:{aksi:'tutupLayar'}}]}}};
const game=await ekspor(CERITA('lvg',{layar:LAYAR,tema:{latar:'#f4ecd8',kartu:'#fffaf0',aksen:'#8a3b12',sudut:0,font:'serif'}}));
const q=await main(game,844,390);
await q.click('.bilah-zona');await q.click('.kepala [data-a="ly-buka"][data-id="menu"]');
let h=await q.evaluate(()=>{const b=D.querySelector('.ly-tombol'),c=getComputedStyle(b);return{open:D.open,latar:getComputedStyle(D).backgroundColor,warna:c.color,sudut:c.borderTopLeftRadius,sudutD:getComputedStyle(D).borderTopLeftRadius,huruf:c.fontFamily,judul:D.querySelector('h2').textContent,b:D.querySelectorAll('h2 b').length}});
ok('Game: menu memakai tema cerita (latar kotak, aksen, sudut siku, huruf)',h.open&&h.latar==='rgb(255, 250, 240)'&&h.warna==='rgb(138, 59, 18)'&&h.sudut==='0px'&&h.sudutD==='0px'&&/Georgia/.test(h.huruf),JSON.stringify(h));
ok('Game: teks layar tetap di-escape',h.judul==='Menu <b>x</b>'&&h.b===0,JSON.stringify(h));
await q.click('#dlg .ly-tombol >> text=Status');
h=await q.evaluate(()=>{const host=document.getElementById('ly-host'),k=host.querySelector('.card'),bar=host.querySelector('.ly-bar'),b=[...host.querySelectorAll('.ly-tombol')][0];return{kelas:host.className,redup:getComputedStyle(k).opacity,bar:getComputedStyle(bar).color,hidup:!b.disabled,teks:host.textContent}});
ok('Game: layar buatan sendiri terbuka dengan tema, nilai, dan daftar',/ly-berlapis ly-tema/.test(h.kelas)&&/Koin: 5/.test(h.teks)&&/Api/.test(h.teks)&&/Air/.test(h.teks),JSON.stringify(h));
ok('Game: kartu pajangan (tanpa aksi) tidak redup dan tombol di dalamnya bisa dipakai',h.redup==='1'&&h.hidup,JSON.stringify(h));
ok('Game: timpaan warna bar berlaku',h.bar==='rgb(0, 170, 85)',h.bar);
await q.click('#ly-host .ly-tombol >> text=Tambah koin');await q.waitForTimeout(200);
ok('Game: tombol di layar buatan mengubah nilai',await q.evaluate(()=>eng.inti.status.baca('koin')===9));
await q.screenshot({path:path.join(gambarDir,'game-status.png')});
await q.context().close();
const polos=await ekspor(CERITA('lvp',{layar:LAYAR,tema:{latar:'red;background:url(x)',font:'"><script>',sudut:999}}));
const r=await main(polos,844,390);
await r.click('.bilah-zona');await r.click('.kepala [data-a="ly-buka"][data-id="menu"]');
ok('Game: nilai tema yang tidak sah diabaikan seluruhnya',await r.evaluate(()=>D.open&&D.className===''&&!D.getAttribute('style')));
await r.context().close();
ok('Skema: tema komponen yang tidak sah dilaporkan; data lama tetap sah',await ed.evaluate(()=>{const g=layarPeriksa({x:{akar:{tipe:'teks',teks:'a',tema:{latar:'merah'}}}});return g.length===1&&/tema "latar" tidak sah/.test(g[0])&&layarPeriksa(LAYAR_AWAL).length===0}));
await ed.context().close();

/* ── 11. HP dan layar lebar ── */
for(const[w,hh]of[[844,390],[740,360],[390,780],[360,740],[1280,720]]){
  const E=`${w}x${hh}`,p=await halaman(w,hh,w<1000);
  await pasang(p,CERITA('lv'+w));await buka(p,'menu');await p.waitForTimeout(200);
  const ukur=()=>p.evaluate(()=>{const kel=[...D.querySelectorAll('.lv-atas > *, .lv-tabs button, .lv-ukur button, .lv-alat button')].filter(e=>e.offsetParent);
    const luar=kel.filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+.5}).map(e=>e.textContent.trim()||e.id);
    const potong=kel.filter(e=>e.tagName==='BUTTON'&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)).map(e=>e.textContent.trim());
    const b=D.querySelector('.lv-bingkai').getBoundingClientRect(),k=D.querySelector('.lv-kanvas').getBoundingClientRect(),i=D.querySelector('#lv-isi').getBoundingClientRect(),a=D.querySelector('.lv-alat');
    return{luar,potong,pra:[b.width,b.height],muat:b.width<=k.width+.5&&b.height<=k.height+.5,isi:i.height,gulirSamping:D.querySelector('#lv-isi').scrollWidth>D.querySelector('#lv-isi').clientWidth+1,alat:a?a.getBoundingClientRect().bottom<=innerHeight:true}});
  let u=await ukur();
  ok(`HP ${E}: semua kontrol di dalam layar dan tidak terpotong`,!u.luar.length&&!u.potong.length&&!u.gulirSamping&&u.alat,JSON.stringify(u));
  ok(`HP ${E}: pratinjau terlihat utuh dan panel isian cukup tinggi`,u.muat&&u.pra[0]>60&&u.pra[1]>60&&u.isi>=150,JSON.stringify(u));
  await p.screenshot({path:path.join(gambarDir,`susunan-${E}.png`)});
  await simpul(p,'0');await ketuk(p,'ide-lv-tambahbuka');u=await ukur();
  ok(`HP ${E}: pilihan "Tambah" muat, tidak terpotong, dan pohon masih terlihat`,!u.luar.length&&!u.potong.length&&!u.gulirSamping&&await p.evaluate(()=>{const i=D.querySelector('#lv-isi').getBoundingClientRect(),a=D.querySelector('.lv-alat').getBoundingClientRect();return i.height-a.height>=60}),JSON.stringify(u));
  await p.screenshot({path:path.join(gambarDir,`tambah-${E}.png`)});await ketuk(p,'ide-lv-tambahbuka');
  await simpul(p,'0.0');await tab(p,'atur');
  const font=await p.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#lv-isi input')).fontSize));
  if(w<1000)ok(`HP ${E}: huruf isian minimal 16px (tidak memicu zoom)`,font>=16,String(font));
  await p.screenshot({path:path.join(gambarDir,`atur-${E}.png`)});
  await tab(p,'tema');u=await ukur();
  ok(`HP ${E}: tab Tema muat ke samping`,!u.gulirSamping&&!u.potong.length,JSON.stringify(u));
  await p.screenshot({path:path.join(gambarDir,`tema-${E}.png`)});
  for(const i of[0,1,2]){await ketuk(p,'ide-lv-ukuran',i);await p.waitForTimeout(80);u=await ukur();if(!u.muat||u.pra[0]<40)break}
  ok(`HP ${E}: tiga ukuran pratinjau muat`,u.muat&&u.pra[0]>=40,JSON.stringify(u));
  await p.screenshot({path:path.join(gambarDir,`lebar-${E}.png`)});
  await p.context().close();
}

/* papan ketik muncul di HP tegak: tinggi menyusut, susunan tetap atas-bawah dan isian yang diketik tetap terlihat */
{const p=await halaman(360,640,true);await pasang(p,CERITA('lvk'));await buka(p,'menu');await simpul(p,'0.0');await tab(p,'atur');await isi(p,'label').focus();
  await p.setViewportSize({width:360,height:340});await p.waitForTimeout(250);
  const u=await p.evaluate(()=>{const k=D.querySelector('.lv-kerja').getBoundingClientRect(),r=D.querySelector('.lv-pra').getBoundingClientRect(),e=document.activeElement,i=D.querySelector('#lv-isi').getBoundingClientRect(),q=e.getBoundingClientRect();return{susun:getComputedStyle(D.querySelector('.lv-badan')).flexDirection,lebar:k.width,pra:r.height,fokus:e.dataset.p,terlihat:q.top>=i.top-1&&q.bottom<=i.bottom+1,isi:i.height}});
  ok('Papan ketik (360x340): tetap atas-bawah, isian yang diketik masih terlihat',u.susun==='column'&&u.lebar>300&&u.fokus==='label'&&u.terlihat,JSON.stringify(u));
  await p.screenshot({path:path.join(gambarDir,'papan-ketik-360.png')});await p.context().close()}

ok('Tidak ada galat halaman',!gE.length,gE.join(' | '));
await br.close();process.exit(gagal?1:0);
