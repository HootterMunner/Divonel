/* Uji mesin dan DSL (tanpa browser): status bersarang, acak berbenih, event bus, tick, sistem skor, hitungan.
   Jalankan: `node berkas/uji-mesin.mjs` dari folder proyek. */
import fs from 'fs';import vm from 'vm';import path from 'path';import { fileURLToPath } from 'url';
const akar=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const ctx={console,JSON,Math,Object,Array,Map,Set,Error,Number,String,RegExp,Promise,setTimeout,clearTimeout,Blob:class{},URL,document:{getElementById:()=>null,addEventListener(){},querySelector:()=>null},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},window:{},navigator:{}};
vm.createContext(ctx);
const names_=['mesin', 'mesin-dasar', 'mesin-status', 'mesin-ekspresi', 'mesin-efek', 'mesin-periksa', 'mesin-tampilan', 'mesin-modul', 'mesin-inti', 'mesin-teks', 'mesin-akhir'];
const muat=f=>vm.runInContext(fs.readFileSync(path.join(akar,f),'utf8'),ctx,{filename:f});
['player/mesin.js','player/mesin-dasar.js','player/mesin-status.js','player/mesin-ekspresi.js','player/mesin-efek.js','player/mesin-periksa.js','player/mesin-tampilan.js','player/mesin-modul.js','player/mesin-inti.js','player/mesin-teks.js','player/mesin-akhir.js','player/dsl-ekspresi.js','player/dsl.js','player/player-data.js','player/player-ui.js','player/player-halaman.js','player/player-tampilan.js','player/layar-data.js','player/layar-tampilan.js','player/layar-awal.js','player/renderer.js','player/renderer-teks.js','player/renderer-vn.js','player/renderer-komik.js','player/player-aksi.js','player/player-simpan.js','player/player-riwayat.js','player/player-suara.js'].forEach(muat);
const g=n=>vm.runInContext(n,ctx);
const M=g('Mesin');
let gagal=0;const ok=(n,c,x='')=>{if(!c)gagal++;console.log((c?'LULUS ':'GAGAL ')+n+(!c&&x?' → '+x:''))};
const jalan=(fn)=>{try{return fn()}catch(e){return {galat:e.message}}};

/* cerita kecil: dua bagian, kode otomatis di bagian awal */
const buat=(awal,kode,extra={})=>{
  const s={id:'t',title:'Uji',awal,passages:[
    {id:'a',title:'Awal',content:'Halo',choices:[{id:'c1',text:'Lanjut',to:'b',efek:extra.efek||'',syarat:extra.syarat||''},{id:'c2',text:'Diam',to:null,efek:'',syarat:''}],start:true,masuk:'',refs:kode?['fk']:[]},
    {id:'b',title:'Dua',content:'Selesai',choices:[],masuk:'',kode:''}],files:[...(extra.files||[]),...(kode?[{id:'fk',name:'kode bagian awal',mode:'biasa',code:kode,folder:null}]:[])],folders:[],chapters:[]};
  return s};
const main=(s)=>{ctx.__s=s;vm.runInContext('mulaiMain(__s)',ctx);return vm.runInContext('eng',ctx)};
const stat=(e,k)=>e.inti.status.baca(k);

/* ═══ UJI GEMPUR: mencari bug tersembunyi dengan masukan acak. Jalankan: node berkas/uji-gempur.mjs [putaran] ═══
   Semua acak di sini berbenih tetap, jadi kegagalan bisa diulang persis. */
if(process.env.TANPA_INDEKS)vm.runInContext('globalThis.__tanpaIndeks=true',ctx);
const PUTARAN=+process.argv[2]||300;
let sd=+process.argv[3]||12345;const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};const ri=(n)=>Math.floor(R()*n);const pilihR=a=>a[ri(a.length)];
const cerita=()=>JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-dunia.js'),'utf8')+';DEMO_DUNIA'));
const pil=(x)=>x.inti.tampilan().elemen.filter(q=>q.jenis==='pilihan');
const adaNaN=(o,jalur='')=>{if(typeof o==='number'&&!Number.isFinite(o))return jalur;if(o&&typeof o==='object'){for(const k of Object.keys(o)){const r=adaNaN(o[k],jalur+'.'+k);if(r)return r}}return null};
const semuaStatus=(e)=>e.inti.status.potret();

/* A. Ekspresi acak: tidak boleh melempar selain Error berpesan, tidak boleh menggantung */
{const nilai=[0,1,-1,0.5,1e9,-1e9,1e308,NaN,Infinity,'a','',true,null,undefined];
 const op=['+','-','*','/','%'];const fn=['min','maks','abs','bulat','jepit'];
 const bangun=(d)=>{if(d>3||R()<0.3)return R()<0.5?pilihR(nilai):{dari:'v'+ri(3)};const t=ri(3);
  if(t===0)return {hitung:[pilihR(op),bangun(d+1),bangun(d+1)]};
  if(t===1)return {hitung:[pilihR(fn),bangun(d+1),bangun(d+1),bangun(d+1)]};
  return {jika:{bandingkan:[pilihR(['<','>','==','!=']),bangun(d+1),bangun(d+1)]},maka:bangun(d+1),selain:bangun(d+1)}};
 let buruk=[],t0=Date.now();
 for(let i=0;i<PUTARAN*20;i++){const x=bangun(0);const sah=[0,1,-1,0.5,1e9,-1e9,1e300,'a','',true,false];const S=M.buatStatus({v0:pilihR(sah),v1:pilihR(sah),v2:pilihR(sah)});
  try{M.hitung(x,S,R)}catch(er){if(er.name==='RangeError'&&!globalThis.__rec){globalThis.__rec=1;fs.writeFileSync('/tmp/rec.txt',s)}if(!(er instanceof Error)||!er.message)buruk.push(JSON.stringify(x)+' → '+er)}}
 ok('Gempur A: '+PUTARAN*20+' ekspresi acak, semua galat berupa Error berpesan',buruk.length===0,buruk.slice(0,2).join(' ; '));
 ok('Gempur A: selesai cepat (<5 dtk)',Date.now()-t0<5000,(Date.now()-t0)+' ms')}

/* B. Teks kode diacak: parser hanya boleh sukses atau Error berpesan, tidak menggantung */
{const pk=g('parseKode');const sumber=['saat mulai {\n  a = 1\n  untuk setiap x.* {\n    @.b = acak(1, 9)\n  }\n}','saat tick {\n  if a > 2 {\n    pancar hore\n  } else {\n    a + 1\n  }\n}','tawarkan tempat.* jika @.buka == 1 utamakan @.dekat maks 3 "Pergi ke {@.nama}" lalu ke Desa { sekarang = @nama }','u = rakit("#s# #t#.", kamus : @[j] * jepit((w - @.z) / 4, 0.1, 1) tandai z = w)'];
 const sisip=['{','}','(',')','"','@','#','*','.','[',']',',',':','=','jika','saat','untuk setiap','\n','  ','-','9e99','pancar','tandai','rakit('];
 let buruk=[],t0=Date.now(),lambat=0;
 for(let i=0;i<PUTARAN*10;i++){let s=pilihR(sumber);const m=1+ri(4);
  for(let j=0;j<m;j++){const p=ri(s.length+1);const c=ri(3);if(c===0)s=s.slice(0,p)+pilihR(sisip)+s.slice(p);else if(c===1)s=s.slice(0,p)+s.slice(p+1+ri(4));else s=s.slice(0,p)+s.slice(ri(s.length))}
  const t1=Date.now();try{pk(s,new Set(),new Map(),{})}catch(er){if(er.name==='RangeError'&&!globalThis.__rec){globalThis.__rec=1;fs.writeFileSync('/tmp/rec.txt',s)}if(!(er instanceof Error)||!er.message||/undefined|is not|Cannot read/.test(er.message))buruk.push(JSON.stringify(s.slice(0,80))+' → '+er)}
  if(Date.now()-t1>300)lambat++}
 ok('Gempur B: '+PUTARAN*10+' kode rusak acak, galat selalu pesan jelas (bukan TypeError mentah)',buruk.length===0,buruk.slice(0,3).join(' ; '));
 ok('Gempur B: tak ada yang lambat (>300 ms)',lambat===0,String(lambat))}

/* C. Pemain monyet pada Dunia kecil: klik acak banyak benih, tak boleh ada galat, NaN, atau HP di luar batas */
{let galat=[],nan=[],hp=[];const benih=Math.max(10,Math.floor(PUTARAN/10));
 for(let b=1;b<=benih;b++){const c=cerita();c.awal=c.awal.replace('benih = 7','benih = '+b);let e;
  try{e=main(c);for(let k=0;k<120;k++){const p=pil(e);if(!p.length)break;const x=pilihR(p);e.inti.kirim({aksi:'pilih',id:x.id});e.inti.tampilan()}}
  catch(er){galat.push('benih '+b+': '+er.message);continue}
  const n=adaNaN(semuaStatus(e));if(n)nan.push('benih '+b+' '+n);
  for(const t of ['rani','budi','dika']){const v=stat(e,'tokoh.'+t+'.hp');if(!(v<=10&&v>-50))hp.push('benih '+b+' '+t+'='+v)}}
 ok('Gempur C: '+benih+' permainan monyet tanpa galat',galat.length===0,galat.slice(0,2).join(' ; '));
 ok('Gempur C: tak ada NaN/Infinity di status',nan.length===0,nan.slice(0,3).join(' ; '));
 ok('Gempur C: HP tokoh selalu masuk akal',hp.length===0,hp.slice(0,3).join(' ; '))}

/* D. Simpan lalu pulihkan di tengah jalan harus menghasilkan permainan yang SAMA persis dengan yang tak pernah berhenti */
{let beda=[];const benih=Math.max(8,Math.floor(PUTARAN/20));
 for(let b=1;b<=benih;b++){const pakai=()=>{const c=cerita();c.awal=c.awal.replace('benih = 7','benih = '+b);return c};
  try{const klik=(e,k)=>{const p=pil(e);if(!p.length)return false;const x=p[k%p.length];e.inti.kirim({aksi:'pilih',id:x.id});return true};
   const urut=[];for(let i=0;i<40;i++)urut.push(ri(1000));
   const A=main(pakai());for(let i=0;i<20;i++)klik(A,urut[i]);const simpanan=JSON.parse(JSON.stringify(A.inti.simpanGame()));
   for(let i=20;i<40;i++)klik(A,urut[i]);
   const B=main(pakai());B.inti.muatGame(simpanan);for(let i=20;i<40;i++)klik(B,urut[i]);
   const sa=JSON.stringify(semuaStatus(A)),sb=JSON.stringify(semuaStatus(B));if(sa!==sb)beda.push('benih '+b)}
  catch(er){beda.push('benih '+b+' galat: '+er.message)}}
 ok('Gempur D: '+benih+' kali simpan→pulihkan→lanjut identik dengan tanpa henti (determinisme)',beda.length===0,beda.slice(0,3).join(' ; '))}

/* E. Beban: kumpulan besar + banyak detak */
{const S=M.buatStatus({});for(let i=0;i<2000;i++){S.tulis('w.'+i+'.a',i%7);S.tulis('w.'+i+'.b',0)}
 const t0=Date.now();let h=0;for(let i=0;i<200;i++)h+=M.hitung({kumpul:{op:'jumlah',pola:'w.*.a'}},S,R);
 ok('Gempur E: 200 kali jumlah atas 2000 anggota <3 dtk ('+(Date.now()-t0)+' ms)',Date.now()-t0<3000&&h>0)}


/* F. Cerita utuh dengan kode diubah acak: menyusun cerita tidak boleh melempar; bila ada galat harus tercatat rapi, dan memainkannya tidak boleh macet */
{let lempar=[],macet=[],t0=Date.now();const n=Math.max(30,Math.floor(PUTARAN/5));
 const sisipF=['{','}','"','@','*','.','[',']','(',')','=','jika','pancar','\n','#','tawarkan','rakit(','terbaik(','untuk setiap','selama 9 {','9e99',':','-'];
 for(let i=0;i<n;i++){const c=cerita();const fs_=c.files.filter(f=>f.code);const f=pilihR(fs_);let s=f.code;const m=1+ri(5);
  for(let j=0;j<m;j++){const p=ri(s.length+1);const k=ri(3);if(k===0)s=s.slice(0,p)+pilihR(sisipF)+s.slice(p);else if(k===1)s=s.slice(0,p)+s.slice(p+1+ri(8));else{const q=ri(s.length);s=s.slice(0,p)+s.slice(q,q+ri(20))+s.slice(p)}}
  f.code=s;
  const t1=Date.now();
  try{const e=main(c);if(e.err.length&&!e.inti)continue;for(let k=0;k<15;k++){const p=pil(e);if(!p.length)break;e.inti.kirim({aksi:'pilih',id:pilihR(p).id});e.inti.tampilan()}}
  catch(er){if(!/^(Error|)$/.test(er.name)||!er.message||/is not|Cannot read|undefined/.test(er.message))lempar.push(er.name+': '+er.message.slice(0,90)+' ['+JSON.stringify(s.slice(0,0))+']');}
  if(Date.now()-t1>3000)macet.push(Date.now()-t1)}
 ok('Gempur F: '+n+' cerita dengan kode diacak tidak melempar galat mentah',lempar.length===0,lempar.slice(0,4).join(' ; '));
 ok('Gempur F: tidak ada yang macet (>3 dtk)',macet.length===0,macet.join(','))}

/* G. Undo bertahap: mundur k langkah harus persis sama dengan keadaan k langkah lalu (status, scene, acak), dan permainan sesudahnya berjalan sama */
{let beda=[];const benih=Math.max(8,Math.floor(PUTARAN/20));
 for(let b=1;b<=benih;b++){const pakai=()=>{const c=cerita();c.awal=c.awal.replace('benih = 7','benih = '+b);return c};
  try{const E=main(pakai());const rek=[];
   const aksi=(e,k)=>{const p=pil(e);if(!p.length)return null;const id=p[k%p.length].id;const snap=JSON.stringify(e.inti.simpanGame());e.inti.mulaiCatat();const ok_=e.inti.kirim({aksi:'pilih',id});const u=e.inti.selesaiCatat();return ok_&&u?{snap,u,k}:null};
   const urut=[];for(let i=0;i<40;i++)urut.push(ri(1000));
   for(let i=0;i<30;i++){const r=aksi(E,urut[i]);if(r)rek.push(r)}
   const mundur=Math.min(12,rek.length);for(let i=0;i<mundur;i++){const r=rek.pop();E.inti.urungkan(r.u);if(JSON.stringify(E.inti.simpanGame())!==r.snap){beda.push('benih '+b+': keadaan setelah mundur berbeda (langkah '+i+')');break}}
   /* lanjut dengan klik yang sama pada permainan yang mundur dan pada permainan murni: harus identik */
   const P=main(pakai());for(const r of rek){const p=pil(P);P.inti.kirim({aksi:'pilih',id:p[r.k%p.length].id})}
   if(JSON.stringify(E.inti.simpanGame())!==JSON.stringify(P.inti.simpanGame())){beda.push('benih '+b+': keadaan mundur berbeda dari permainan murni');continue}
   for(let i=30;i<40;i++){aksi(E,urut[i]);const p=pil(P);if(p.length)P.inti.kirim({aksi:'pilih',id:p[urut[i]%p.length].id})}
   if(JSON.stringify(E.inti.simpanGame())!==JSON.stringify(P.inti.simpanGame()))beda.push('benih '+b+': lanjutan setelah mundur menyimpang')}
  catch(er){beda.push('benih '+b+' galat: '+er.message)}}
 ok('Gempur G: '+benih+' permainan mundur lalu lanjut: persis sama dengan yang tak pernah mundur',beda.length===0,beda.slice(0,3).join(' ; '))}

/* H. Indeks nilai: untuk rangkaian tulis/hapus/timpa/jurnal-balik/pulihkan acak, cocokDengan harus SELALU sama dengan menyaring semua anggota */
{let beda=[];const N=PUTARAN*3;const S=M.buatStatus({});const nilai=[0,1,2,'a','b',true,false,null];
 const benar=(A,f,v)=>S.cocok(A+'.*').filter(m=>S.ada(m.kunci+'.'+f)&&S.baca(m.kunci+'.'+f)===v).map(m=>m.kunci).join(',');
 const semuaPunya=(A,f)=>S.cocok(A+'.*').every(m=>S.ada(m.kunci+'.'+f));
 let cek=0,dipakai=0;
 for(let i=0;i<N;i++){const a=pilihR(['w','v']),n=ri(12),f=pilihR(['on','x']);const op=ri(10);
  try{if(op<6){S.tulis(`${a}.m${n}.on`,pilihR(nilai));S.tulis(`${a}.m${n}.x`,pilihR(nilai))}
   else if(op<7)S.hapus(`${a}.m${n}`);
   else if(op<8){if(ri(4)===0)S.hapus(`${a}.m${n}.${f}`);else S.tulis(`${a}.m${n}.${f}`,pilihR(nilai))}
   else if(op<9){if(ri(6)===0)S.tulis(`${a}.m${n}`,pilihR(nilai))} // menimpa kelompok dengan satu nilai
   else {const sn=JSON.parse(JSON.stringify(S.potret()));S.tulis(`${a}.m${n}.${f}`,7);S.pulihkan(sn)}}catch(e){}
  if(i%3===0){for(const A of ['w','v'])for(const F of ['on','x'])for(const v of [0,1,'a',true,null]){const r=S.cocokDengan(A,F,v);cek++;
    if(r===null){if(semuaPunya(A,F)&&S.anak(A).every(nm=>S.cocok(A+'.'+nm).length&&S.anak(A+'.'+nm).length>0))beda.push('null padahal semua anggota punya '+A+'.*.'+F+' anak='+JSON.stringify(S.anak(A))+' cocok='+S.cocok(A+'.*').map(m=>m.kunci+'['+S.anak(m.kunci)+']').join(';'));continue}
    dipakai++;const e1=r.map(m=>m.kunci).join(','),e2=benar(A,F,v);if(e1!==e2){beda.push(`${A}.*.${F}==${JSON.stringify(v)}: indeks [${e1}] vs benar [${e2}] (langkah ${i})`);break}}}
  if(beda.length)break}
 ok('Gempur H: '+cek+' pencarian berindeks ('+dipakai+' dijawab indeks) selalu sama dengan menyaring penuh',beda.length===0,beda.slice(0,3).join(' ; '))}

console.log(gagal?`\n${gagal} GAGAL`:'\nSemua lulus');process.exit(gagal?1:0);
