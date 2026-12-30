/* Uji "alur menulis": [[…]] di editor, tanda masalah di Peta, saringan cari, sambung dari Peta, uji dari bagian, cerita 80 bagian. Butuh server 8765. */
import { createRequire } from 'module';
import fs from 'fs';import os from 'os';import path from 'path';
let pw;try{pw=createRequire(import.meta.url)('playwright')}catch(_){pw=createRequire('/opt/npm-tools/node_modules/')('playwright')}
const BASE='http://localhost:8765/';let gagal=0;const ok=(n,c,d='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(c?'':' :: '+d))};
const br=await pw.chromium.launch(),gE=[];
const gambarDir=process.env.UJI_GAMBAR||path.join(os.tmpdir(),'uji-alur');fs.mkdirSync(gambarDir,{recursive:true});
const halaman=async(w,h,sentuh)=>{
  const c=await br.newContext({viewport:{width:w,height:h},...(sentuh?{hasTouch:true,isMobile:true}:{})}),p=await c.newPage();
  p.on('pageerror',e=>gE.push(e.message));await p.route(/googleapis|jsdelivr|gstatic/,r=>r.abort());await p.goto(BASE+'index.html');await p.waitForTimeout(700);return p;
};
/* Cerita kecil: p1 (awal) di bab B1, p2 di B1. */
const CERITA=id=>({version:'1.2',id,title:'Uji Alur',awal:'skor = 0',menuUtama:false,chapters:[{id:'c1',title:'Bab Satu'},{id:'c2',title:'Bab Dua'}],folders:[],files:[],passages:[
  {id:'p1',title:'Gerbang',chapter:'c1',x:0,y:0,start:true,content:'Kamu di gerbang.',choices:[]},
  {id:'p2',title:'Taman',chapter:'c1',x:0,y:200,content:'Taman sepi.',choices:[]}]});
const pasang=async(p,s)=>p.evaluate(s=>{db.stories.push(s);db.active=s.id;diPustaka=false;docView='main';mapPath=null;ideBukaBerkas('p',s.passages[0].id);render()},s);
const buka=async(p,pid)=>p.evaluate(pid=>{docView='main';ideBukaBerkas('p',pid);render()},pid);
const data=(p)=>p.evaluate(()=>{const s=S();return{passages:s.passages.map(x=>({id:x.id,title:x.title,chapter:x.chapter,x:x.x,y:x.y,content:x.content,choices:x.choices.map(c=>({text:c.text,to:c.to}))}))}});
const ketik=async(p,teks)=>{await p.click('#wys');await p.keyboard.press('Control+End');await p.keyboard.type(teks);await p.waitForTimeout(120)};
const judul=(d,id)=>(d.passages.find(x=>x.id===id)||{}).title;
const cari=(d,t)=>d.passages.find(x=>x.title===t);
const pilihan=(d,pid)=>d.passages.find(x=>x.id===pid).choices.map(c=>c.text+'>'+judul(d,c.to)).join(' | ');

/* ── 1. [[…]] saat mengetik ── */
const a=await halaman(1100,800);
await pasang(a,CERITA('al1'));
await ketik(a,'\n[[Gudang]]');
let d=await data(a);const g=cari(d,'Gudang');
ok('Tautan: [[Nama]] membuat bagian baru di bab yang sama dan satu pilihan',!!g&&g.chapter==='c1'&&pilihan(d,'p1')==='Gudang>Gudang',JSON.stringify(d.passages));
ok('Tautan: baris yang isinya cuma tautan dibuang dari cerita',d.passages[0].content.trim()==='Kamu di gerbang.',JSON.stringify(d.passages[0].content));
ok('Tautan: tanpa sambungan otomatis "Lanjut ke/Kembali ke"',g.choices.length===0&&d.passages[1].choices.length===0,JSON.stringify(d.passages));
ok('Tautan: bagian baru diberi posisi di Peta di dekat asalnya',g.x>=180&&Math.abs(g.y)<200,g.x+','+g.y);
ok('Tautan: daftar pilihan di editor langsung menampilkan tujuannya',await a.locator('#ide-pils .pil').count()===1&&(await a.textContent('#ide-pils .tjb')).includes('Gudang'));
await ketik(a,' Lalu kamu [[berjalan ke taman->taman]] sendirian.');
d=await data(a);
ok('Tautan: [[teks->Nama]] dipakai sebagai label di kalimat dan memakai bagian yang sudah ada (tanpa beda huruf besar)',/Lalu kamu berjalan ke taman sendirian\./.test(d.passages[0].content)&&d.passages.length===3&&pilihan(d,'p1')==='Gudang>Gudang | berjalan ke taman>Taman',d.passages[0].content+' / '+pilihan(d,'p1'));
await ketik(a,' [[Gudang]]');
d=await data(a);
ok('Tautan: mengetik tautan yang sama tidak menggandakan pilihan',d.passages.length===3&&d.passages[0].choices.length===2,pilihan(d,'p1'));
await ketik(a,'\n[[Naik ke atap→Atap]]');
d=await data(a);
ok('Tautan: panah → juga diterima',!!cari(d,'Atap')&&/Naik ke atap>Atap$/.test(pilihan(d,'p1')),pilihan(d,'p1'));
await ketik(a,'\nAngka [1] dan [[ ]] dibiarkan.');
d=await data(a);
ok('Tautan: kurung biasa dan [[ ]] kosong tidak diubah',/Angka \[1\] dan \[\[ \]\] dibiarkan\./.test(d.passages[0].content)&&d.passages.length===4,d.passages[0].content);

await ketik(a,'\n[[ ]] lalu [[Sumur]]');d=await data(a);
ok('Tautan: kurung kosong di depan tidak menghalangi tautan sesudahnya',!!cari(d,'Sumur'),pilihan(d,'p1'));
await a.click('#wys');await a.keyboard.press('Control+End');await a.keyboard.type('\nSebelum [[Loteng]] sesudah, tanpa jeda.',{delay:0});await a.waitForTimeout(150);d=await data(a);
ok('Tautan: huruf sesudah "]]" yang diketik cepat tetap masuk di tempatnya',/Sebelum Loteng sesudah, tanpa jeda\./.test(d.passages[0].content)&&!!cari(d,'Loteng'),d.passages[0].content);

/* ── 2. Tempel dan sisa [[…]] ── */
await buka(a,'p2');
await a.click('#wys');await a.keyboard.press('Control+End');
await a.evaluate(()=>{const t=new DataTransfer();t.setData('text/plain','\nJalan bercabang.\n[[Sungai]]\n[[Lewat hutan->Hutan]]\nAngin [[dingin->Bukit]] bertiup.');document.getElementById('wys').dispatchEvent(new ClipboardEvent('paste',{clipboardData:t,bubbles:true,cancelable:true}))});
await a.waitForTimeout(200);d=await data(a);
const p2=d.passages.find(x=>x.id==='p2');
ok('Tautan: tempel banyak tautan sekaligus membuat semua bagian dan pilihan',!!cari(d,'Sungai')&&!!cari(d,'Hutan')&&!!cari(d,'Bukit')&&pilihan(d,'p2')==='Sungai>Sungai | Lewat hutan>Hutan | dingin>Bukit',pilihan(d,'p2'));
ok('Tautan: tempel membuang baris tautan dan memberi label di kalimat',p2.content.replace(/\n+/g,'\n').trim()==='Taman sepi.\nJalan bercabang.\nAngin dingin bertiup.',JSON.stringify(p2.content));
await a.evaluate(()=>{const s=S(),p=P(s,'p2');p.content='Dari impor.\n[[Menara]]\n[[Ke gua-&gt;Gua]] sekarang.';render()});
ok('Tautan: isi yang masih berisi [[…]] diberi tombol "Jadikan pilihan"',await a.locator('[data-a="ide-tautkan"]').count()===1);
await a.click('[data-a="ide-tautkan"]');await a.waitForTimeout(200);d=await data(a);
const q2=d.passages.find(x=>x.id==='p2');
ok('Tautan: tombol itu mengubah semuanya jadi pilihan',!!cari(d,'Menara')&&!!cari(d,'Gua')&&q2.content.replace(/\n+/g,'\n').trim()==='Dari impor.\nKe gua sekarang.'&&q2.choices.length===5,JSON.stringify(q2));
ok('Tautan: tombol hilang setelah tidak ada lagi [[…]]',await a.locator('[data-a="ide-tautkan"]').count()===0);
/* "+ Bagian" di kartu pilihan juga tidak menyambung otomatis antar bagian bab. */
await buka(a,'p1');await a.click('[data-a="ide-pil-tambah"]');
await a.fill('#ide-pils .pil:last-child .pil-t','Buka peti');await a.click('#ide-pils .pil:last-child [data-a="ide-pil-baru"]');await a.waitForTimeout(150);
d=await data(a);const peti=cari(d,'Buka peti');
ok('Tautan: "+ Bagian" di pilihan tidak menambah sambungan otomatis',!!peti&&peti.choices.length===0&&d.passages.filter(x=>x.choices.some(c=>c.to===peti.id)).length===1,JSON.stringify(d.passages.map(x=>x.title+':'+x.choices.length)));

/* ── 3. Pemutar: hasil [[…]] adalah pilihan biasa ── */
const main=await a.evaluate(()=>{const b=bangun(S());return{masalah:b.masalah,l:b.cerita.scene.p1.pilihan.map(x=>x.label),isi:b.cerita.scene.p1.isi.join(' ')}});
ok('Pemutar: pilihan dari [[…]] jalan dan teksnya bersih',!main.masalah.length&&main.l.includes('berjalan ke taman')&&!/\[\[(?! \]\])/.test(main.isi),JSON.stringify(main));
/* Pesan galat tawarkan menyebut bagian tujuan yang salah, bukan label pilihannya. */
const galat=await a.evaluate(()=>bangun({id:'x',passages:[{id:'z',title:'Z',start:true,content:'',choices:[]}],files:[{id:'f',name:'Z',code:'tawarkan daftar.* "Lihat {@.nama}" lalu ke Kandang'}],awal:'daftar.a.nama = 1'}).masalah.join(' '));
ok('Galat tawarkan menyebut bagian yang tidak ditemukan',/Bagian "Kandang" tidak ditemukan/.test(galat),galat);

/* ── 4. Tanda masalah di Peta ── */
const PETA=id=>({version:'1.2',id,title:'Peta Alur',awal:'skor = 0',menuUtama:false,chapters:[{id:'c1',title:'Bab Satu'}],folders:[],files:[],passages:[
  {id:'p1',title:'Gerbang',chapter:null,x:20,y:20,start:true,content:'Isi gerbang.',choices:[{id:'a',text:'Ke taman',to:'p2'},{id:'b',text:'Buka peti',to:null}]},
  {id:'p2',title:'Taman',chapter:null,x:220,y:140,content:'Isi taman.',choices:[]},
  {id:'p3',title:'Loteng',chapter:null,x:20,y:260,content:'Isi loteng.',choices:[{id:'c',text:'Turun',to:'p1'}]},
  {id:'p4',title:'Dapur',chapter:'c1',x:0,y:0,content:'Isi dapur.',choices:[]}]});
const m=await halaman(390,780,true);
await pasang(m,PETA('al2'));await m.evaluate(()=>{docView='map';mapPath=null;render()});await m.waitForTimeout(300);
const tanda=()=>m.evaluate(()=>({node:[...document.querySelectorAll('#ng .nd:not(.folder)')].map(n=>n.dataset.id+':'+[...n.classList].filter(c=>c.startsWith('al-')).join()).join(' '),
  folder:(document.querySelector('#ng .nd.folder .al-lencana text')||{}).textContent||'',tbl:document.getElementById('al-tbl').hidden?'':document.getElementById('al-tbl').textContent}));
let t=await tanda();
ok('Peta: tautan putus, jalan buntu, dan tak terjangkau ditandai di simpulnya',t.node==='p1:al-putus p2:al-buntu p3:al-lepas',t.node);
ok('Peta: folder bab menghitung bagian bermasalah di dalamnya dan tombol ⚠ Alur menghitung semuanya',t.folder==='1'&&t.tbl==='⚠ Alur (4)',JSON.stringify(t));
ok('Peta: simpul bermasalah diberi keterangan teks',/tautan putus/.test(await m.textContent('#ng .nd[data-id="p1"]'))&&/jalan buntu/.test(await m.textContent('#ng .nd[data-id="p2"]')));
const lebar=await m.evaluate(()=>[...document.querySelectorAll('.peta-top button')].map(b=>{const r=b.getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=0&&b.scrollWidth<=b.clientWidth+1?'':b.textContent}).filter(Boolean).join());
ok('Peta di HP: semua tombol atas terlihat utuh',!lebar,lebar);
await m.evaluate(()=>{sel='p2';drawMap()});await m.waitForTimeout(150);
const bilah=await m.evaluate(()=>{const r=document.getElementById('mtb').getBoundingClientRect();return{l:r.left,r:r.right,b:r.bottom,h:[...document.querySelectorAll('#mtb button')].map(b=>Math.round(b.getBoundingClientRect().height)),t:[...document.querySelectorAll('#mtb button')].map(b=>b.textContent).join(' | ')}});
ok('Peta di HP: aksi simpul terpilih muncul sebagai bilah bawah, tombol minimal 44px',bilah.l>=0&&bilah.r<=390&&bilah.b<=780&&bilah.b>700&&bilah.h.every(h=>h>=44)&&bilah.t==='Buka di Editor | + Tersambung | ▶ Uji dari sini | ✓ Memang akhir',JSON.stringify(bilah));
await m.click('#mtb [data-a="ide-akhir"]');await m.waitForTimeout(250);t=await tanda();
ok('Peta: "Memang akhir" memberi tag akhir dan menghapus tanda buntu',/p2: /.test(t.node+' ')&&t.tbl==='⚠ Alur (3)'&&await m.evaluate(()=>(P(S(),'p2').tags||[]).join()==='akhir'),JSON.stringify(t));
await m.evaluate(()=>{sel='p2';drawMap()});
await m.click('#mtb [data-a="ide-peta-sambung"]');await m.fill('#f1','Kolam');await m.click('#dlg [data-a="ds"]');await m.waitForTimeout(400);
let dp=await data(m);const kolam=cari(dp,'Kolam');
ok('Peta: "+ Tersambung" membuat bagian dan pilihannya tanpa sambungan otomatis',!!kolam&&pilihan(dp,'p2')==='Kolam>Kolam'&&kolam.choices.length===0&&await m.evaluate(id=>sel===id,kolam&&kolam.id),JSON.stringify(dp.passages));
ok('Peta: bagian baru terlihat di layar',await m.evaluate(id=>{const n=document.querySelector(`#ng .nd[data-id="${id}"] rect`);if(!n)return false;const r=n.getBoundingClientRect(),s=document.getElementById('msv').getBoundingClientRect();return r.left>=s.left&&r.right<=s.right&&r.top>=s.top&&r.bottom<=s.bottom},kolam&&kolam.id));

/* ── 5. Cari dengan saringan bab dan masalah ── */
const judulHasil=()=>m.evaluate(()=>[...document.querySelectorAll('#cres .cres-item b')].map(b=>b.textContent).join());
await m.click('#al-tbl');await m.waitForTimeout(250);
ok('Cari: "⚠ Alur" membuka daftar bagian bermasalah tanpa memunculkan papan ketik',await judulHasil()==='Gerbang,Loteng,Dapur,Kolam'&&await m.evaluate(()=>document.activeElement&&document.activeElement.id==='cres'),await judulHasil());
ok('Cari: pesan tautan putus menyebut pilihan yang salah',/pilihan “Buka peti” belum punya tujuan/.test(await m.textContent('#cres')));
await m.selectOption('#cjenis','lepas');ok('Cari: saring "tak terjangkau"',await judulHasil()==='Loteng,Dapur',await judulHasil());
await m.selectOption('#cbab','c1');ok('Cari: saring bab digabung dengan masalah',await judulHasil()==='Dapur',await judulHasil());
await m.selectOption('#cbab','');ok('Cari: "Tanpa bab"',await judulHasil()==='Loteng',await judulHasil());
await m.selectOption('#cbab','*');await m.selectOption('#cjenis','buntu');await m.click('#cres [data-akhir="'+cari(await data(m),'Dapur').id+'"]');await m.waitForTimeout(150);
ok('Cari: "Memang akhir" di daftar langsung mengeluarkan bagian itu',await judulHasil()==='Kolam',await judulHasil());
await m.selectOption('#cjenis','');await m.fill('#cfind','tam');ok('Cari: ketik judul',await judulHasil()==='Taman',await judulHasil());
await m.click('#cres .cres-item');await m.waitForTimeout(300);
ok('Cari: memilih hasil melompat ke bagian itu di Peta',await m.evaluate(()=>docView==='map'&&sel==='p2'&&!D.open));

/* ── 6. Jalan lain: aturan, layar, JavaScript, salah nama ── */
const ah=await m.evaluate(()=>{
  const P=(id,title,lebih={})=>({id,title,content:'',choices:[],...lebih});
  const s={id:'al3',awal:'skor = 0',layar:{peta:{judul:'Peta',isi:[{jenis:'tombol',teks:'Ke pasar',aksi:'pindahKe',id:'pl'}]}},
    files:[{id:'f1',name:'Aturan',mode:'tiap',code:'saat tick if skor > 5 {\n pergi ke Menang\n}'},{id:'f2',name:'Awal',code:'js\ng.pergi("Rahasia")'}],
    passages:[P('a','Awal',{start:true,choices:[{id:'1',text:'x',efek:'skor + 1'}]}),P('m','Menang'),P('pl','Pasar'),P('r','Rahasia'),P('t','Terlupa',{choices:[{id:'2',text:'y',efek:'pergi ke Tidak Ada'}]})]};
  const h=alurCerita(s);
  return{lepas:[...h.lepas].join(),buntu:[...h.buntu].join(),putus:[...h.putus].map(([k,v])=>k+':'+v.join()).join(),ragu:h.ragu};
});
ok('Alur: tujuan aturan "saat", tombol layar, dan g.pergi dihitung sebagai jalan masuk',ah.lepas==='t'&&ah.ragu===true,JSON.stringify(ah));
ok('Alur: "pergi ke" yang salah nama dilaporkan sebagai tautan putus',ah.putus==='t:tujuan “Tidak Ada” tidak ditemukan',ah.putus);
ok('Alur: bagian yang hanya mengubah nilai bukan jalan buntu bila ada aturan yang bisa memindahkan',ah.buntu==='m,pl,r,t',ah.buntu);

/* ── 7. Uji dari bagian ini ── */
const u=await halaman(1100,800);
await pasang(u,PETA('al4'));await buka(u,'p3');await u.click('.ide-uji-btn');await u.waitForTimeout(1500);
const bingkai=u.frameLocator('#play-iframe');
const isiMain=async()=>(await bingkai.locator('#app').textContent());
ok('Uji dari sini: pratinjau langsung main dari bagian itu',/Isi loteng\./.test(await isiMain())&&!/Isi gerbang\./.test(await isiMain()),(await isiMain()).slice(0,200));
ok('Uji dari sini: ada keterangan dan tombol "Dari awal"',/Uji dari Loteng/.test(await u.textContent('#ide-uji'))&&await u.locator('#ide-uji [data-a="ide-uji-awal"]').isVisible());
ok('Uji dari sini: tanda "Awal" tidak pindah dan cerita asli tidak berubah',!await bingkai.locator('.badge').filter({hasText:'Awal'}).count()&&await u.evaluate(()=>!S().mulaiUji&&S().passages.filter(p=>p.start).map(p=>p.id).join()==='p1'));
await bingkai.locator('button.ch',{hasText:'Turun'}).click();await u.waitForTimeout(900);
ok('Uji dari sini: simpanan otomatis memakai id uji, bukan milik cerita asli',await u.evaluate(()=>!!localStorage.getItem('cerita-autosave-al4~uji')&&!localStorage.getItem('cerita-autosave-al4')));
await u.click('#ide-uji [data-a="ide-uji-awal"]');await u.waitForTimeout(900);
ok('Uji dari sini: "Dari awal" kembali ke permainan biasa',/Isi gerbang\./.test(await isiMain())&&await u.locator('#ide-uji').isHidden(),(await isiMain()).slice(0,200));
await u.click('.ide-uji-btn');await u.waitForTimeout(900);await u.click('.tb-d [data-a="ide-panel"][data-id="play"]');await u.click('.tb-d [data-a="ide-panel"][data-id="play"]');await u.waitForTimeout(900);
ok('Uji dari sini: tombol ▶ Play biasa mulai lagi dari awal',/Isi gerbang\./.test(await isiMain())&&await u.locator('#ide-uji').isHidden(),(await isiMain()).slice(0,200));

/* ── 8. Cerita 80 bagian ── */
const b=await halaman(390,780,true);
await pasang(b,{version:'1.2',id:'al5',title:'Delapan Puluh',awal:'',menuUtama:false,chapters:[1,2,3,4].map(i=>({id:'c'+i,title:'Bab '+i})),folders:[],files:[],
  passages:Array.from({length:80},(_,i)=>{const bab=Math.floor(i/20)+1,n=i+1;return{id:'q'+n,title:'Bagian '+n,chapter:'c'+bab,x:30+(i%3)*200,y:30+Math.floor((i%20)/3)*120,start:n===1,content:'Isi '+n+'.',
    choices:n===80?[]:n===45?[{id:'k'+n,text:'Putus',to:null}]:[{id:'k'+n,text:'Lanjut',to:'q'+(n+1)}]}})});
await b.evaluate(()=>{P(S(),'q80').tags=['akhir'];docView='map';mapPath=null;render()});await b.waitForTimeout(400);
const petaAkar=await b.evaluate(()=>({folder:[...document.querySelectorAll('#ng .nd.folder')].map(f=>f.dataset.id+':'+((f.querySelector('.al-lencana text')||{}).textContent||'0')).join(),tbl:document.getElementById('al-tbl').textContent}));
ok('80 bagian: Peta akar menampilkan 4 bab dengan jumlah masalahnya',petaAkar.folder==='c1:0,c2:0,c3:16,c4:20'&&petaAkar.tbl==='⚠ Alur (36)',JSON.stringify(petaAkar));
const waktu=await b.evaluate(()=>{const s=S();let t=performance.now();_alurKunci=null;alurCerita(s);const hitung=performance.now()-t;t=performance.now();for(let i=0;i<20;i++)drawMap();return{hitung,gambar:(performance.now()-t)/20}});
ok('80 bagian: analisis dan gambar Peta cepat',waktu.hitung<150&&waktu.gambar<30,JSON.stringify(waktu));
await b.evaluate(()=>{mapPath='c3';view={x:20,y:20,k:1};render()});await b.waitForTimeout(300);
ok('80 bagian: di dalam bab hanya 20 simpulnya yang digambar',await b.locator('#ng .nd:not(.folder)').count()===20&&await b.locator('#ng .nd.al-putus').count()===1);
await b.screenshot({path:path.join(gambarDir,'80-peta-bab3.png')});
await b.click('.peta-top [data-a="cari"]');await b.fill('#cfind','bagian 67');await b.waitForTimeout(100);
const cr=await b.evaluate(()=>[...document.querySelectorAll('#cres .cres-item b')].map(x=>x.textContent).join());
ok('80 bagian: cari judul menemukan yang dimaksud',cr==='Bagian 67',cr);
await b.fill('#cfind','');await b.selectOption('#cbab','c2');
ok('80 bagian: saring bab menampilkan 20 bagiannya',await b.locator('#cres .cres-item').count()===20);
await b.selectOption('#cbab','*');await b.selectOption('#cjenis','putus');
ok('80 bagian: saring "tautan putus" langsung ke yang salah',await b.locator('#cres .cres-item').count()===1&&/Bagian 45/.test(await b.textContent('#cres')));
ok('Cari: bagian dengan tautan putus tidak ditawari "Memang akhir"',await b.locator('#cres [data-akhir]').count()===0);
await b.screenshot({path:path.join(gambarDir,'80-cari.png')});
await b.click('#cres .cres-item');await b.waitForTimeout(400);
ok('80 bagian: memilih hasil membuka bab yang benar di Peta',await b.evaluate(()=>mapPath==='c3'&&sel==='q45'));
await b.evaluate(()=>{ideBukaBerkas('p','q45');docView='main';render()});await b.waitForTimeout(300);
ok('80 bagian: editor bagian tetap terbuka dengan tombol uji',await b.locator('.ide-uji-btn').isVisible()&&/Isi 45\./.test(await b.textContent('#wys')));

/* ── 9. HP mendatar ── */
for(const[w,h]of[[844,390],[740,360]]){
  const v=await halaman(w,h,true);
  await pasang(v,PETA('al6'+w));await v.evaluate(()=>{docView='map';mapPath=null;render()});await v.waitForTimeout(300);
  await v.evaluate(()=>{sel='p2';drawMap()});await v.waitForTimeout(200);
  const r=await v.evaluate(()=>{
    const tampak=e=>e.offsetParent!==null||getComputedStyle(e).position==='absolute';
    const b=[...document.querySelectorAll('.tb button, .peta-top .peta-acts button')].filter(e=>tampak(e)&&e.getBoundingClientRect().width>0).map(e=>({t:e.textContent.trim(),r:e.getBoundingClientRect()}));
    const tumpuk=[];b.forEach((x,i)=>b.slice(i+1).forEach(y=>{if(x.r.left<y.r.right-1&&y.r.left<x.r.right-1&&x.r.top<y.r.bottom-1&&y.r.top<x.r.bottom-1)tumpuk.push(x.t+'/'+y.t)}));
    const luar=b.filter(x=>x.r.right>innerWidth+1||x.r.bottom>innerHeight+1).map(x=>x.t);
    const peta=document.getElementById('msv').getBoundingClientRect(),bilah=document.getElementById('mtb').getBoundingClientRect();
    return{tumpuk,luar,sisa:Math.round(bilah.top-peta.top),tinggi:Math.round(bilah.height)};
  });
  ok(`Mendatar ${w}x${h}: tombol atas tidak bertumpuk atau keluar layar`,!r.tumpuk.length&&!r.luar.length,JSON.stringify(r));
  ok(`Mendatar ${w}x${h}: bilah aksi ramping, peta masih terlihat di atasnya`,r.tinggi<=70&&r.sisa>=150,JSON.stringify(r));
  await v.screenshot({path:path.join(gambarDir,`peta-${w}x${h}.png`)});
}

ok('Tidak ada galat halaman',!gE.length,gE.join(' | '));
await br.close();process.exit(gagal?1:0);
