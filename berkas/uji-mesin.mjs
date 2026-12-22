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

/* 1. status bersarang */
{const S=M.buatStatus({});
 S.tulis('npc.rani.hubungan',5);S.tulis('npc.rani.mood','senang');S.tulis('npc.budi.hubungan',2);
 ok('Status bersarang: baca jalur',S.baca('npc.rani.hubungan')===5);
 const p=S.baca('npc.rani');ok('Status bersarang: baca kelompok jadi pohon',p&&p.hubungan===5&&p.mood==='senang');
 ok('Status bersarang: anak()',JSON.stringify(S.anak('npc'))==='["budi","rani"]');
 ok('Status bersarang: ada()',S.ada('npc.rani')&&!S.ada('npc.dodi'));
 ok('Status bersarang: nilai di dalam kelompok tidak bisa menimpa nilai biasa',!!jalan(()=>{S.tulis('x',1);S.tulis('x.y',2)}).galat);
 ok('Status bersarang: hapus kelompok',S.hapus('npc.rani')&&!S.ada('npc.rani')&&S.ada('npc.budi'));
 ok('Status bersarang: kunci berbahaya ditolak',!!jalan(()=>S.tulis('a.__proto__.b',1)).galat);
 S.tulis('dunia',{kota:{nama:'Arga',penduduk:10}});ok('Status bersarang: tulis objek diratakan',S.baca('dunia.kota.penduduk')===10);
 const potret=S.potret(),S2=M.buatStatus({});S2.pulihkan(potret);ok('Status bersarang: simpan dan pulihkan',S2.baca('dunia.kota.nama')==='Arga');
 const T=M.buatStatus({});T.tulis('a_b',7);ok('Simpanan lama a_b tetap terbaca lewat a.b',T.baca('a.b')===7);
 const L=M.buatStatus({tas:['kunci']});ok('Daftar tetap bekerja',L.punya('kunci','tas'));
}
/* 2. acak berbenih */
{const a=M.acakBenih(42),b=M.acakBenih(42),c=M.acakBenih(43);
 const xs=[a(),a(),a()],ys=[b(),b(),b()],zs=[c(),c(),c()];
 ok('Acak berbenih: benih sama, urutan sama',JSON.stringify(xs)===JSON.stringify(ys));
 ok('Acak berbenih: benih beda, urutan beda',JSON.stringify(xs)!==JSON.stringify(zs));
 ok('Acak berbenih: teks sebagai benih',M.acakBenih('halo')()===M.acakBenih('halo')());
 const d=M.acakBenih(9);d();const k=d.keadaan(),n1=d(),n2=d();d.pulihkan(k);ok('Acak berbenih: keadaan bisa dipulihkan',d()===n1&&d()===n2);
}
/* 3. hitungan di DSL */
{const e=main(buat('emas = 10\nnyawa = 3','emas = emas * 2 + nyawa\nnama = "Tuan " + "Budi"\nkecil = min(emas, 5)\njepit1 = jepit(emas, 0, 12)\nbulat1 = bulat(7 / 2)\nneg = -nyawa'));
 ok('Hitungan: tidak ada masalah',e.err.length===0,e.err.join('|'));
 ok('Hitungan: emas*2+nyawa',stat(e,'emas')===23,String(stat(e,'emas')));
 ok('Hitungan: teks digabung',stat(e,'nama')==='Tuan Budi');
 ok('Hitungan: min / jepit / bulat / minus',stat(e,'kecil')===5&&stat(e,'jepit1')===12&&stat(e,'bulat1')===4&&stat(e,'neg')===-3);
 const t=main(buat('catatan = ok','pesan = Dr. Budi-Ani'));ok('Teks tanpa kutip tetap teks (perilaku lama)',t.err.length===0&&stat(t,'pesan')==='Dr. Budi-Ani',t.err.join('|'));
 const kondisi=main(buat('emas = 10\nnyawa = 3','',{syarat:'emas * 2 > nyawa + 3 dan bukan emas < 5'}));
 ok('Syarat berhitungan diterima',kondisi.err.length===0,kondisi.err.join('|'));
 const sal=main(buat('emas = 1','emas + > 3'));ok('Hitungan salah memberi pesan galat yang jelas',sal.err.length>0&&/mengerti|syarat|Perubahan/.test(sal.err[0]),sal.err.join('|'));
 const ob=main(buat('npc.rani.hubungan = 5\ntas = daftar kunci','npc.rani.hubungan + 2\nambil peta di tas\nnpc.budi.mood = "baik"'));
 ok('DSL: nama bertitik jadi status bersarang',stat(ob,'npc.rani.hubungan')===7&&stat(ob,'npc.budi.mood')==='baik'&&stat(ob,'npc').rani.hubungan===7,ob.err.join('|'));
 ok('DSL: ambil … di daftar tertentu',ob.inti.status.punya('peta','tas'));
}
/* 4. event bus + tick + berubah */
{const kode='saat tick {\n  lapar + 1\n}\nsaat tick jika lapar >= 3 {\n  nyawa - 1\n  lapar = 0\n}\nsaat berubah nyawa {\n  catatan + 1\n}\nsaat pesta {\n  emas + 5\n}\nsaat mulai {\n  mulai_ok = ya\n}';
 const files=[{id:'f1',name:'Aturan',mode:'tiap',code:kode,folder:null}];
 const e=main(buat('lapar = 0\nnyawa = 5\ncatatan = 0\nemas = 0',"",{files,efek:'pancar pesta'}));
 ok('Bus: aturan terbaca tanpa masalah',e.err.length===0,e.err.join('|'));
 ok('Bus: peristiwa "mulai" berjalan',stat(e,'mulai_ok')===true);
 e.inti.tick(2);ok('Tick: tiap tick memicu "saat tick"',stat(e,'lapar')===2&&stat(e,'_tick')===2);
 e.inti.tick(1);ok('Tick + aturan bersyarat',stat(e,'nyawa')===4&&stat(e,'lapar')===0);
 ok('Bus: "saat berubah nyawa" bereaksi',stat(e,'catatan')===1,String(stat(e,'catatan')));
 const tampil=e.inti.tampilan().elemen.filter(x=>x.jenis==='pilihan');
 e.inti.kirim({aksi:'pilih',id:0});
 ok('Bus: pancar dari efek pilihan memicu aturan',stat(e,'emas')===5);
 ok('Tick otomatis: tiap pilihan = satu tick',stat(e,'_tick')===4&&stat(e,'lapar')===1,`${stat(e,'_tick')} ${stat(e,'lapar')}`);
 /* simpan dan muat menjaga status dan acak */
 const simpan=e.inti.simpanGame();ok('Simpanan memuat status bersarang/tick',simpan.status._tick===4);
}
/* 5. siklus peristiwa dihentikan */
{const files=[{id:'f1',name:'Siklus',mode:'tiap',code:'saat a {\n  pancar b\n}\nsaat b {\n  pancar a\n}\nsaat mulai {\n  pancar a\n}',folder:null}];
 const r=jalan(()=>main(buat('x = 1','',{files})));
 ok('Siklus peristiwa tidak membuat macet',(r.galat||(r.err&&r.err.length))?true:false,JSON.stringify(r.galat||r.err));
}
/* 6. sistem skor + acak berbenih menghasilkan hasil yang bisa diulang */
{const kode='mood = terbaik("marah": 3 + marah, "tenang": 5, "sedih": 1)\nplih = acakSkor("a": 1, "b": 1, "c": 8)\nlucky = peluang_dummy';
 const awal='marah = 4\nbenih = 7';
 const jalankan=()=>{const e=main(buat(awal,'mood = terbaik("marah": 3 + marah, "tenang": 5, "sedih": 1)\nplih = acakSkor("a": 1, "b": 1, "c": 8)\nr1 = acak(1, 100)'));return e};
 const e1=jalankan(),e2=jalankan();
 ok('Skor: terbaik memilih skor tertinggi',e1.err.length===0&&stat(e1,'mood')==='marah',e1.err.join('|'));
 ok('Skor: acakSkor mengembalikan salah satu opsi',['a','b','c'].includes(stat(e1,'plih')));
 ok('Benih: hasil acak sama di dua permainan',stat(e1,'plih')===stat(e2,'plih')&&stat(e1,'r1')===stat(e2,'r1'),`${stat(e1,'r1')} ${stat(e2,'r1')}`);
 const nol=main(buat('x = 0','x = acakSkor("a": 0, "b": -1)'));ok('Skor: semua skor 0 memberi galat jelas',nol.err.length>0||!nol.inti,nol.err&&nol.err.join('|'));
 const fn=M.hitung,S=M.buatStatus({a:1});
 let hitungSeri=[];for(let i=0;i<200;i++)hitungSeri.push(fn({terbaik:[['x',5],['y',5]]},S,M.acakBenih(i)));
 ok('Skor: seri dipecah acak (kedua opsi muncul)',hitungSeri.includes('x')&&hitungSeri.includes('y'));
 let ya=0;const rng=M.acakBenih(1);for(let i=0;i<2000;i++)if(M.evaluasiSyarat({peluang:30},S,rng))ya++;
 ok('Peluang 30%: mendekati 30%',ya>480&&ya<720,String(ya));
}
/* 7. kompatibilitas cerita lama */
{const e=main(buat('emas = 5\nnyawa = 3\ntas = daftar peta','if emas >= 5 {\n  emas - 2\n  ambil kunci\n}\nteks "Emas: {emas}"'));
 ok('Cerita lama: if/ambil/teks tetap berjalan',e.err.length===0&&stat(e,'emas')===3&&e.inti.status.punya('kunci'),e.err.join('|'));
 const v=e.inti.tampilan().elemen.find(x=>x.jenis==='teks'&&/Emas/.test(x.isi));ok('Cerita lama: templat {emas}',!!v&&/Emas: 3/.test(v.isi));
}
/* 8. Kumpulan: alamat dengan "*", agregat, pilihan berskor, untukSetiap, salin cetakan, jejak alasan.
   Contoh sengaja di luar game (toko, kuis, cuaca) untuk membuktikan mesinnya umum. */
{const S=()=>M.buatStatus({toko:{pedang:{harga:100,stok:2},perisai:{harga:60,stok:10},busur:{harga:80,stok:0}}});
 const T=S();
 const c=T.cocok('toko.*');ok('Kumpulan: cocok("toko.*") terurut dan lengkap',c.map(x=>x.nama).join()==='busur,pedang,perisai'&&c[0].kunci==='toko.busur');
 ok('Kumpulan: cocok("toko.*.harga") memberi nilai',T.cocok('toko.*.harga').map(x=>x.nilai).join()==='80,100,60');
 ok('Kumpulan: pola tanpa kecocokan = kosong',T.cocok('gudang.*').length===0);
 ok('Kumpulan: pola salah ditolak',!!jalan(()=>T.cocok('toko.a*b')).galat&&!!jalan(()=>T.cocok('')).galat);
 ok('Kumpulan: "*" tidak boleh jadi nama kunci',!!jalan(()=>T.tulis('toko.*.harga',1)).galat);
 const k=(op,pola,extra={})=>M.hitung({kumpul:{op,pola,...extra}},T,Math.random);
 ok('Agregat: jumlah/rata/maks/min/hitung',k('jumlah','toko.*.harga')===240&&k('rata','toko.*.harga')===80&&k('maks','toko.*.harga')===100&&k('min','toko.*.harga')===60&&k('hitung','toko.*')===3);
 ok('Agregat: kumpulan kosong = 0',k('jumlah','gudang.*.x')===0&&k('hitung','gudang.*')===0);
 ok('Agregat: skor per anggota dengan "@"',k('jumlah','toko.*',{skor:{hitung:['*',{dari:'@.harga'},{dari:'@.stok'}]}})===100*2+60*10+0);
 ok('Agregat: saring dengan syarat',k('hitung','toko.*',{syarat:{kunci:'@.stok',op:'>',nilai:0}})===2);
 ok('Agregat: selisih dua teratas',k('selisih','toko.*.harga')===100-80);
 const pil=(cara,skor,seed=1,extra={})=>M.hitung({pilih:{pola:'toko.*',cara,skor,...extra}},T,M.acakBenih(seed));
 ok('Pilih terbaik: skor tertinggi menang',pil('terbaik',{dari:'@.stok'})==='perisai');
 ok('Pilih: hasil "kunci" memberi alamat penuh',pil('terbaik',{dari:'@.stok'},1,{hasil:'kunci'})==='toko.perisai');
 ok('Pilih: skor tak positif tidak terpilih (acakSkor)',pil('acakSkor',{dari:'@.stok'},3,{syarat:{kunci:'@.stok',op:'>',nilai:5}})==='perisai');
 ok('Pilih: tidak ada kandidat = null',M.hitung({pilih:{pola:'gudang.*',skor:1}},T,Math.random)===null);
 let sebar={};for(let i=0;i<300;i++){const v=pil('acakSkor',{dari:'@.harga'},i);sebar[v]=(sebar[v]||0)+1}
 ok('Pilih acakSkor: semua anggota berskor positif bisa muncul',sebar.pedang>0&&sebar.perisai>0&&sebar.busur>0,JSON.stringify(sebar));
 ok('Pilih: deterministik untuk benih sama',pil('acakSkor',{dari:'@.harga'},7)===pil('acakSkor',{dari:'@.harga'},7));
 ok('"@" di luar kumpulan memberi galat jelas',/@/.test(jalan(()=>M.hitung({dari:'@.harga'},T,Math.random)).galat||''));
 /* alamat dirakit dari bagian */
 ok('Alamat dirakit: ["toko", ekspresi, "harga"]',M.hitung({dari:['toko',{dari:'pilihan'},'harga']},M.buatStatus({pilihan:'busur',toko:{busur:{harga:80}}}),Math.random)===80);
 /* untukSetiap: satu aturan untuk semua anggota */
 const U=S();M.terapkanEfek([{untukSetiap:{pola:'toko.*',syarat:{kunci:'@.stok',op:'<',nilai:3},maka:[{kunci:'@.harga',op:'kali',nilai:2}]}}],U,{acak:Math.random});
 ok('untukSetiap: hanya anggota yang lolos syarat berubah',U.baca('toko.pedang.harga')===200&&U.baca('toko.busur.harga')===160&&U.baca('toko.perisai.harga')===60);
 /* salin cetakan */
 const V=M.buatStatus({cetakan:{barang:{harga:50,stok:5}},i:7});
 M.terapkanEfek([{salin:{dari:'cetakan.barang',ke:['toko',{dari:'i'}]}},{kunci:['toko',{dari:'i'},'harga'],op:'tambah',nilai:5}],V,{acak:Math.random});
 ok('Salin cetakan: tujuan dirakit, cetakan tetap utuh',V.baca('toko.7.harga')===55&&V.baca('toko.7.stok')===5&&V.baca('cetakan.barang.harga')===50);
 ok('Salin: sumber tak ada / tumpang tindih memberi galat',!!jalan(()=>M.terapkanEfek([{salin:{dari:'ghoib',ke:'x'}}],V,{})).galat&&!!jalan(()=>M.terapkanEfek([{salin:{dari:'toko',ke:'toko.baru'}}],V,{})).galat);
 /* hapus dengan alamat dirakit */
 M.terapkanEfek([{hapus:['toko',{dari:'i'}]}],V,{});ok('Hapus dengan alamat dirakit',!V.ada('toko.7'));
 /* pemeriksa statis mengenali bentuk baru dan menolak yang salah */
 const lap=[];M.periksaEfek([{untukSetiap:{pola:'toko.*',maka:[{salin:{dari:'a',ke:['b',{dari:'i'}]}}]}},{kunci:['x',{dari:'i'}],nilai:{kumpul:{op:'jumlah',pola:'toko.*.harga'}}}],m=>lap.push(m));
 ok('Pemeriksa: bentuk baru sah lolos',lap.length===0,lap.join('|'));
 const lap2=[];M.periksaEfek([{untukSetiap:{maka:[]}},{salin:{dari:'a'}},{kunci:'x',nilai:{kumpul:{op:'ngawur',pola:'a.*'}}}],m=>lap2.push(m));
 ok('Pemeriksa: bentuk baru yang salah ditolak',lap2.length>=3,lap2.join('|'));
}
/* 9. Jejak alasan */
{const T=M.buatStatus({toko:{a:{x:10},b:{x:9},c:{x:1}}});
 M.hitung({pilih:{pola:'toko.*',skor:{dari:'@.x'}}},T,M.acakBenih(1));
 const j=T.jejak.daftar();
 ok('Jejak: pilihan tercatat dengan kandidat, skor, terpilih',j.length===1&&j[0].jenis==='pilih'&&j[0].terpilih==='a'&&j[0].kandidat[0].id==='a'&&j[0].kandidat[0].skor===10&&j[0].jumlah===3);
 ok('Jejak: selisih dua teratas (tanda "ragu" bila kecil)',j[0].selisih===1);
 M.hitung({terbaik:[['x',3],['y',5]]},T,M.acakBenih(1));M.hitung({acakSkor:[['x',3],['y',5]]},T,M.acakBenih(1));
 const j2=T.jejak.daftar();ok('Jejak: terbaik dan acakSkor biasa ikut tercatat',j2.length===3&&j2[1].jenis==='terbaik'&&j2[2].jenis==='acakSkor');
 T.jejak.bersihkan();ok('Jejak: bisa dibersihkan',T.jejak.daftar().length===0);
 for(let i=0;i<700;i++)T.jejak.catat({jenis:'x',i});ok('Jejak: dibatasi (tidak membengkak)',T.jejak.daftar().length<=500&&T.jejak.daftar().at(-1).i===699);
 const cer={mulai:'a',scene:{a:{jenis:'teks',judul:'A',isi:['x'],pilihan:[]}},aturan:[{saat:'tick',efek:[{kunci:'n',op:'tambah',nilai:1}]},{saat:'tick',jika:{kunci:'n',op:'>',nilai:100},efek:[{kunci:'z',nilai:1}]}]};
 const inti=M.buatInti({cerita:cer,status:M.buatStatus({n:0})}).pasang(M.teksDasar);inti.mulai();inti.tick(3);
 const ha=inti.jejak.aturan();ok('Jejak: hitungan aturan (terpicu vs dilewati)',ha['tick#1']&&ha['tick#1'].terpicu===3&&ha['tick#2']&&ha['tick#2'].dilewati===3&&!ha['tick#2'].terpicu,JSON.stringify(ha));
 ok('Jejak: aturan yang jalan tercatat dengan tick',inti.jejak.daftar().filter(e=>e.jenis==='aturan').length===3&&inti.jejak.daftar().at(-1).tick===3);
 ok('Jejak: tidak ikut simpanan game',!JSON.stringify(inti.simpanGame()).includes('kandidat')&&!JSON.stringify(inti.simpanGame()).includes('terpicu'));
}
/* 10. Tiga contoh di luar game, pakai mesin yang SAMA tanpa mengubah mesin */
{/* toko: harga naik bila stok menipis */
 const cer={mulai:'a',scene:{a:{jenis:'teks',judul:'Toko',isi:['x'],pilihan:[]}},aturan:[
  {saat:'tick',efek:[{untukSetiap:{pola:'toko.*',syarat:{kunci:'@.stok',op:'<',nilai:3},maka:[{kunci:'@.harga',op:'tambah',nilai:{hitung:['*',{dari:'@.harga'},0.1]}}]}}]}]};
 const inti=M.buatInti({cerita:cer,status:M.buatStatus({toko:{a:{harga:100,stok:1},b:{harga:100,stok:9}}})}).pasang(M.teksDasar);inti.mulai();inti.tick(2);
 ok('Contoh toko: harga barang yang langka naik, yang lain tetap',Math.abs(inti.status.baca('toko.a.harga')-121)<1e-6&&inti.status.baca('toko.b.harga')===100);
 /* kuis: pilih soal yang paling cocok dengan level murid, kurangi yang baru keluar */
 const st=M.buatStatus({murid:{level:5},soal:{s1:{tingkat:2,baru:0},s2:{tingkat:5,baru:0},s3:{tingkat:5,baru:1}}});
 const hasil=M.hitung({pilih:{pola:'soal.*',cara:'terbaik',skor:{hitung:['-',{hitung:['-',10,{hitung:['abs',{hitung:['-',{dari:'@.tingkat'},{dari:'murid.level'}]}]}]},{hitung:['*',{dari:'@.baru'},5]}]}}},st,M.acakBenih(1));
 ok('Contoh kuis: soal paling cocok dan belum baru keluar terpilih',hasil==='s2',String(hasil));
 /* cuaca: acak berbenih bisa diulang */
 const hari=(b)=>{const q=M.acakBenih(b),s=M.buatStatus({});const o=[];for(let i=0;i<5;i++)o.push(M.hitung({acakBerbobot:[['cerah',5],['hujan',2],['badai',1]]},s,q));return o.join()};
 ok('Contoh cuaca: benih sama = urutan cuaca sama',hari(11)===hari(11)&&hari(11)!==hari(12));
}
/* 11. Sintaks DSL untuk Kumpulan (tanpa menulis JSON) */
{const awal='toko.pedang.harga = 100\ntoko.pedang.stok = 1\ntoko.perisai.harga = 60\ntoko.perisai.stok = 10\nbenih = 5';
 const kode='total = jumlah(toko.*.harga)\nrata2 = rata(toko.*.harga)\nn = banyak(toko.*)\nnilai = jumlah(toko.* : @.harga * @.stok)\ngap = selisihTeratas(toko.* : @.stok)\nterpilih = pilihTerbaik(toko.* : @.stok)\nuntuk setiap toko.* jika @.stok < 3 {\n  @.harga = @.harga * 2\n}\nbarang = "busur"\nsalin toko.pedang ke toko[barang]\ntoko[barang].harga = 5\nhapus toko[barang].stok\nbaca = toko[barang].harga + 1';
 const e=main(buat(awal,kode));
 ok('DSL kumpulan: tanpa galat penyusunan',e.err.length===0&&!!e.inti,(e.err||[]).join('|'));
 if(e.inti){
  ok('DSL: jumlah/rata/banyak',stat(e,'total')===160&&stat(e,'rata2')===80&&stat(e,'n')===2);
  ok('DSL: skor per anggota dengan @ dan selisihTeratas',stat(e,'nilai')===700&&stat(e,'gap')===9);
  ok('DSL: pilihTerbaik memberi nama anggota',stat(e,'terpilih')==='perisai');
  ok('DSL: untuk setiap + jika (@ = anggota)',stat(e,'toko.pedang.harga')===200&&stat(e,'toko.perisai.harga')===60);
  ok('DSL: salin ke alamat dirakit, lalu ubah dan hapus bagiannya',stat(e,'toko.busur.harga')===5&&!e.inti.status.ada('toko.busur.stok')&&stat(e,'toko.busur')!==undefined&&stat(e,'baca')===6,JSON.stringify(e.inti.status.baca('toko')));
 }
 /* aturan peristiwa memakai untuk setiap: satu aturan untuk banyak anggota */
 const e2=main(buat('toko.a.stok = 5\ntoko.b.stok = 2\ntoko.c.stok = 9','saat tick {\n  untuk setiap toko.* jika @.stok > 0 {\n    @.stok - 1\n  }\n}'));
 ok('DSL: aturan saat tick + untuk setiap',e2.err.length===0&&!!e2.inti,(e2.err||[]).join('|'));
 if(e2.inti){e2.inti.inti?0:0;e2.inti.tick(3);ok('DSL: aturan berlaku ke semua anggota tiap tick (berhenti di 0)',stat(e2,'toko.a.stok')===2&&stat(e2,'toko.b.stok')===0&&stat(e2,'toko.c.stok')===6)}
 /* jejak lewat DSL */
 const e3=main(buat('m.a.s = 3\nm.b.s = 4','x = pilihAcak(m.* : @.s)'));
 ok('DSL: jejak mencatat pilihAcak',e3.inti&&e3.inti.jejak.daftar().some(j=>j.jenis==='pilih'&&j.cara==='acakSkor'&&j.jumlah===2));
 /* galat yang jelas */
 const g1=main(buat('a = 1','x = pilihTerbaik(toko.*)'));ok('DSL: pilihTerbaik tanpa skor memberi pesan jelas',g1.err.some(m=>/skor/.test(m)),g1.err.join('|'));
 const g2=main(buat('a = 1','x = jumlah(5)'));ok('DSL: jumlah tanpa pola memberi pesan jelas',g2.err.some(m=>/pola/.test(m)),g2.err.join('|'));
 const g3=main(buat('a = 1','salin ke x'));ok('DSL: perintah salin yang salah tidak diam-diam diterima',g3.err.length>0);
 /* cerita lama tetap sama: nama bertitik biasa dan teks bebas */
 const l=main(buat('npc.rani.hubungan = 5','npc.rani.hubungan + 2\nteks "Hubungan: {npc.rani.hubungan}"'));
 ok('DSL: nama bertitik biasa tetap berjalan',l.err.length===0&&stat(l,'npc.rani.hubungan')===7,(l.err||[]).join('|'));
}
/* 12. BUKTI KONSEP: satu "Kamus contoh" (isi game) dijalankan mesin yang sama tanpa kode mesin khusus.
   Pola: kejadian -> pilih reaksi (skor dari nilai subjek) -> pilih kalimat (skor mutu, dikurangi bila baru dipakai).
   Nama seperti amarah/sabar/bentak hanya ADA di Kamus ini, tidak di mesin. */
{const frasa=(jenis,teks)=>teks.map((t,i)=>`frasa.${jenis}.f${i+1}.teks = "${t}"\nfrasa.${jenis}.f${i+1}.mutu = 3\nfrasa.${jenis}.f${i+1}.terakhir = -100`).join('\n');
 const awal=['benih = 11','waktu = 0','subjek = "rani"','ucapan = ""','reaksiDipilih = ""','kalimat = ""',
  'warga.rani.amarah = 6','warga.rani.sabar = 2','warga.budi.amarah = 1','warga.budi.sabar = 8','warga.dika.amarah = 3.5','warga.dika.sabar = 3.5',
  'reaksi.bentak.wa = 2','reaksi.bentak.ws = -1','reaksi.tahan.wa = -1','reaksi.tahan.ws = 2',
  frasa('bentak',['Pergi sana!','Jangan ganggu aku!','Sudah cukup!','Aku tidak mau dengar!','Diam!']),
  frasa('tahan',['Baiklah, aku coba mengerti.','Tarik napas dulu.','Mari bicara pelan-pelan.','Aku dengar kok.','Tidak apa-apa.'])].join('\n');
 const kode='saat sapa {\n  reaksiDipilih = pilihAcak(reaksi.* : maks(0.1, @.wa * warga[subjek].amarah + @.ws * warga[subjek].sabar))\n  kalimat = pilihAcak(frasa[reaksiDipilih].* : @.mutu + 1 - maks(0, 6 - (waktu - @.terakhir)))\n  ucapan = frasa[reaksiDipilih][kalimat].teks\n  frasa[reaksiDipilih][kalimat].terakhir = waktu\n  waktu + 1\n}\nsaat tick {\n  untuk setiap warga.* {\n    @.amarah = maks(0, @.amarah - 1)\n  }\n}';
 const bukaGame=(benih)=>{const e=main(buat(awal.replace('benih = 11','benih = '+benih),kode));return e};
 const sapa=(e,siapa,n)=>{const o=[],r=[];for(let i=0;i<n;i++){e.inti.status.tulis('subjek',siapa);e.inti.pancar('sapa');o.push(stat(e,'ucapan'));r.push(stat(e,'reaksiDipilih'))}return{o,r}};
 const e=bukaGame(11);
 ok('Kamus contoh: tersusun tanpa galat',e.err.length===0&&!!e.inti,(e.err||[]).join('|'));
 if(e.inti){
  const a=sapa(e,'rani',12),b=sapa(e,'budi',12);
  ok('Kamus contoh: tokoh yang mudah marah lebih sering membentak',a.r.filter(x=>x==='bentak').length>=10,a.r.join());
  ok('Kamus contoh: tokoh yang sabar lebih sering menahan diri',b.r.filter(x=>x==='tahan').length>=10,b.r.join());
  ok('Kamus contoh: kalimat tidak pernah sama dua kali berturut-turut (anti-ulang)',[...a.o,...b.o].every((x,i,l)=>i===0||x!==l[i-1])&&new Set(a.o).size>=3,a.o.join(' | '));
  ok('Kamus contoh: ucapan sesuai jenis reaksi',a.o.every((x,i)=>x.length>0)&&b.o.every(x=>/\.$|!$/.test(x)));
  const e2=bukaGame(11),e3=bukaGame(12);const x1=sapa(e2,'rani',8).o.join('|'),x2=sapa(bukaGame(11),'rani',8).o.join('|'),x3=sapa(e3,'rani',8).o.join('|');
  ok('Kamus contoh: benih sama = percakapan sama persis; benih lain = beda',x1===x2&&x1!==x3);
  /* ragu: skor kedua reaksi sama persis -> selisih 0 di jejak */
  const e4=bukaGame(5);e4.inti.jejak.bersihkan();e4.inti.status.tulis('subjek','dika');e4.inti.pancar('sapa');
  const jr=e4.inti.jejak.daftar().find(j=>j.jenis==='pilih'&&j.pola==='reaksi.*');
  ok('Kamus contoh: jejak menunjukkan keraguan (selisih skor 0, dua kandidat)',!!jr&&jr.selisih===0&&jr.kandidat.length===2,JSON.stringify(jr));
  const jf=e4.inti.jejak.daftar().find(j=>j.jenis==='pilih'&&/^frasa\./.test(j.pola));
  ok('Kamus contoh: jejak kalimat mencatat pola yang dirakit dan alasannya',!!jf&&jf.pola==='frasa.'+stat(e4,'reaksiDipilih')+'.*'&&jf.kandidat.length>=3);
  /* emosi mereda tiap detak oleh satu aturan untuk semua warga */
  e.inti.tick(3);ok('Kamus contoh: satu aturan tick menurunkan amarah semua warga',stat(e,'warga.rani.amarah')===3&&stat(e,'warga.dika.amarah')===0.5&&stat(e,'warga.budi.amarah')===0);
  /* bukti netral: mesin dan DSL tidak mengenal kata-kata isi game */
  const sumber=names_.map(n=>fs.readFileSync(path.join(akar,'player/'+n+'.js'),'utf8')).join('\n')+fs.readFileSync(path.join(akar,'player/dsl.js'),'utf8');
  const kode2=sumber.split('\n').filter(l=>!/^\s*(\/\/|\/?\*)/.test(l)).join('\n');
  ok('Netral: kode mesin dan DSL tidak memuat kata amarah/sabar/bentak/npc/tokoh',!/amarah|sabar|bentak|\bnpc\b|tokoh/i.test(kode2.replace(/npc\.rani/g,'')),(kode2.match(/amarah|sabar|bentak|\bnpc\b|tokoh/i)||[''])[0]);
 }
}
/* 13. Cerita contoh Kumpulan (editor/demo-kumpulan.js) tetap sah dan berjalan */
{const dm=fs.readFileSync(path.join(akar,'editor/demo-kumpulan.js'),'utf8');
 const cerita=JSON.parse(vm.runInNewContext(dm+';DEMO_KUMPULAN'));
 const e=main(cerita);
 ok('Contoh Kumpulan: tersusun tanpa galat',e.err.length===0&&!!e.inti,(e.err||[]).join('|'));
 if(e.inti){
  const kirimPilihan=(teks)=>{const v=e.inti.tampilan();const c=v.elemen.find(x=>x.jenis==='pilihan'&&x.label.includes(teks));return e.inti.kirim({aksi:'pilih',id:c.id})};
  kirimPilihan('Sapa Rani');
  ok('Contoh Kumpulan: sapaan mengubah ucapan dan mencatat jejak',stat(e,'ucapan')!=='(belum ada)'&&e.inti.jejak.daftar().some(j=>j.jenis==='pilih'));
  kirimPilihan('Bikin semua orang kesal');
  ok('Contoh Kumpulan: pilihan "untuk setiap" mengubah semua warga (lalu mereda satu detak)',stat(e,'warga.rani.amarah')===7&&stat(e,'warga.budi.amarah')===7&&stat(e,'warga.dika.amarah')===7);
 }
}
/* 14. Kumpulan di editor: lapisan data (baca/tulis Nilai awal sebagai tabel) */
{const km=vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/ide/ide-kumpulan-data.js'),'utf8')+';({kmRows,kmSimpan,kmAnak,kmTabel,kmSet,kmGanti,kmSalin,kmHapus,kmTambahIsian,kmHapusIsian,kmNormal,kmTampil,kmAda,kmNamaOk,kmNilai})');
 const awal='emas = 5\nwarga.rani.amarah = 6\nwarga.rani.nama = "Rani"\nwarga.budi.amarah = 1\nwarga.budi.nama = "Budi"\nfrasa.a.f1.teks = "Halo"\nfrasa.a.f1.mutu = 3';
 const R=()=>km.kmRows({awal});
 const t=km.kmTabel(R(),'warga');
 ok('Kumpulan data: anggota dan kolom terbaca',t.anggota.map(a=>a.nama).join()==='rani,budi'&&t.kol.join()==='amarah,nama'&&t.sub.length===0&&t.isian.length===0);
 ok('Kumpulan data: kelompok bersarang terbaca sebagai sub',km.kmTabel(R(),'frasa').anggota.length===1&&km.kmTabel(R(),'frasa.a').anggota.map(a=>a.nama).join()==='f1');
 ok('Kumpulan data: nilai tunggal (emas) bukan kumpulan',km.kmAnak(R(),'').filter(a=>a.grup).map(a=>a.nama).join()==='warga,frasa');
 let r=R();km.kmSet(r,'warga.rani.amarah','9');const o={awal:''};km.kmSimpan(o,r);
 ok('Kumpulan data: ubah sel menulis ulang teks Nilai awal',/warga\.rani\.amarah = 9/.test(o.awal)&&km.kmRows(o).length===7);
 r=R();km.kmSet(r,'warga.dika.amarah','2');
 ok('Kumpulan data: isian baru disisipkan dekat kelompoknya (bukan di ujung)',r.findIndex(x=>x.n==='warga.dika.amarah')<r.findIndex(x=>x.n.startsWith('frasa')));
 r=R();ok('Kumpulan data: salin anggota',km.kmSalin(r,'warga.rani','warga.eka')&&km.kmTabel(r,'warga').anggota.length===3&&km.kmNilai(r,'warga.eka.amarah')==='6');
 r=R();ok('Kumpulan data: salin ke nama yang ada ditolak',!km.kmSalin(r,'warga.rani','warga.budi'));
 r=R();ok('Kumpulan data: ganti nama anggota (semua isiannya ikut)',km.kmGanti(r,'warga.rani','warga.rina')&&km.kmAda(r,'warga.rina.nama')&&!km.kmAda(r,'warga.rani'));
 r=R();ok('Kumpulan data: ganti nama ke nama yang ada ditolak',!km.kmGanti(r,'warga.rani','warga.budi'));
 r=km.kmHapus(R(),'warga.rani');ok('Kumpulan data: hapus anggota',!km.kmAda(r,'warga.rani')&&km.kmAda(r,'warga.budi'));
 r=R();ok('Kumpulan data: isian baru untuk semua anggota',km.kmTambahIsian(r,'warga','sabar','0')===2&&km.kmTabel(r,'warga').kol.includes('sabar'));
 r=km.kmHapusIsian(R(),'warga','nama');ok('Kumpulan data: hapus isian dari semua anggota',!km.kmAda(r,'warga.rani.nama')&&!km.kmAda(r,'warga.budi.nama')&&km.kmAda(r,'warga.rani.amarah'));
 ok('Kumpulan data: teks yang diketik dinormalkan',km.kmNormal('12')==='12'&&km.kmNormal('ya')==='ya'&&km.kmNormal('Halo dunia')==='"Halo dunia"'&&km.kmNormal('')==='""'&&km.kmNormal('a;b')==='"a, b"'&&km.kmNormal('acak(1, 6)')==='acak(1, 6)'&&km.kmNormal('"sudah"')==='"sudah"'&&km.kmNormal('acak(1')===null);
 ok('Kumpulan data: tampilan sel membuang kutip',km.kmTampil('"Halo"')==='Halo'&&km.kmTampil('6')==='6');
 ok('Kumpulan data: nama yang sah dan tidak',km.kmNamaOk('rani_2')&&km.kmNamaOk('Ünal')&&!km.kmNamaOk('a b')&&!km.kmNamaOk('a.b')&&!km.kmNamaOk('')&&!km.kmNamaOk('a*'));
 /* hasil tulis ulang tetap dimengerti mesin */
 r=R();km.kmSalin(r,'warga.rani','warga.eka');km.kmSet(r,'warga.eka.amarah',km.kmNormal('acak(1, 6)'));km.kmSimpan(o,r);
 const hasil=main(buat(o.awal,'x = banyak(warga.*)'));ok('Kumpulan data: Nilai awal hasil tulis ulang dijalankan mesin',hasil.err.length===0&&!!hasil.inti&&stat(hasil,'x')===3,(hasil.err||[]).join('|'));
}
/* 15. Simulasi: satu peristiwa dijalankan berkali-kali, hasilnya dirangkum */
{muat('editor/ide/ide-simulasi-data.js');
 const sim=g('simulasi'),perist=g('simPeristiwa');
 const cerita=JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-kumpulan.js'),'utf8')+';DEMO_KUMPULAN'));
 ok('Simulasi: peristiwa yang ada disarankan',perist(cerita).includes('sapa')&&perist(cerita).includes('tick'));
 const jalanSim=(siapa,extra={})=>sim(cerita,{peristiwa:'sapa',kali:300,cara:'terpisah',siapkan:`subjek = "${siapa}"`,amati:['reaksiDipilih'],benih:1,...extra});
 const pers=(h,nilai)=>{const b=h.ringkas[0].baris.find(x=>x.nilai===nilai);return b?b.persen:0};
 const r=jalanSim('rani');
 ok('Simulasi: tokoh yang mudah marah hampir selalu membentak',!r.galat&&r.jumlah===300&&pers(r,'bentak')>85,JSON.stringify(r).slice(0,300));
 ok('Simulasi: tokoh sabar hampir selalu menahan diri',pers(jalanSim('budi'),'tahan')>85);
 const d=jalanSim('dika'),kd=d.keputusan.find(x=>x.pola==='reaksi.*');
 ok('Simulasi: tokoh yang seimbang terbagi dua dan selalu ragu-ragu',pers(d,'bentak')>35&&pers(d,'bentak')<65&&!!kd&&kd.jumlah===300&&kd.ragu>95,JSON.stringify(kd));
 ok('Simulasi: keputusan memilih kalimat juga tercatat',!!jalanSim('rani').keputusan.find(x=>/^frasa\./.test(x.pola)));
 const tanpaMs=h=>JSON.stringify({...h,ms:0});
 ok('Simulasi: benih sama = hasil sama, benih lain = beda',tanpaMs(jalanSim('dika'))===tanpaMs(jalanSim('dika',{}))&&tanpaMs(jalanSim('dika'))!==tanpaMs(jalanSim('dika',{benih:2})));
 const be=jalanSim('rani',{cara:'berurutan',kali:60,amati:['ucapan']});
 ok('Simulasi: mode berurutan memakai satu mesin (anti-ulang membuat kalimat bervariasi)',!be.galat&&be.jumlah===60&&be.ringkas[0].baris.length>=5,JSON.stringify(be).slice(0,200));
 ok('Simulasi: mode berurutan tidak memunculkan kalimat sama berturut-turut terlalu dominan',be.ringkas[0].baris[0].persen<35);
 const ang=sim(cerita,{peristiwa:'tick',kali:20,cara:'berurutan',amati:['warga.rani.amarah'],benih:1});
 ok('Simulasi: tick berurutan menurunkan amarah dan dirangkum sebagai sebaran angka/nilai',!ang.galat&&ang.ringkas[0].baris.some(x=>x.nilai==='0'));
 ok('Simulasi: peristiwa yang tidak ada memberi pesan jelas',/Tidak ada aturan "saat ngawur"/.test(sim(cerita,{peristiwa:'ngawur',kali:5,amati:[]}).galat||''));
 ok('Simulasi: jumlah tidak sah dan siapkan yang salah memberi pesan jelas',!!sim(cerita,{peristiwa:'sapa',kali:0}).galat&&/Siapkan/.test(sim(cerita,{peristiwa:'sapa',kali:3,siapkan:'x = acak(1)'}).galat||''));
 const acak=sim(cerita,{peristiwa:'sapa',kali:100,cara:'terpisah',siapkan:'subjek = "rani"',amati:['waktu'],benih:3});
 ok('Simulasi: nilai yang diamati tanpa variasi tetap dirangkum',!acak.galat&&acak.ringkas[0].baris.length===1);
 const batas=sim(cerita,{peristiwa:'sapa',kali:99999,cara:'terpisah',siapkan:'subjek = "rani"',amati:[],benih:1});
 ok('Simulasi: jumlah dibatasi dan ditandai sebagian',!batas.galat&&batas.sebagian===true&&batas.jumlah<=2000);
}
/* 16. Kumpulan besar: banyak kolom, banyak baris, batas, dan kecepatan */
{const waktu=(fn)=>{const t=Date.now();const h=fn();return{h,ms:Date.now()-t}};
 const besar={};for(let i=0;i<500;i++)for(let j=0;j<20;j++)besar[`kum.m${i}.k${j}`]=i+j;
 const b=waktu(()=>M.buatStatus(besar));
 ok('Besar: 10.000 nilai (500 anggota x 20 kolom) dibuat cepat',b.ms<1500&&b.h.cocok('kum.*').length===500,b.ms+' ms');
 ok('Besar: agregat atas 500 anggota benar',M.hitung({kumpul:{op:'jumlah',pola:'kum.*',skor:{dari:'@.k3'}}},b.h,Math.random)===(()=>{let t=0;for(let i=0;i<500;i++)t+=i+3;return t})());
 const lebih={};for(let i=0;i<10001;i++)lebih['x.'+i]=1;
 ok('Besar: lebih dari 10.000 nilai ditolak dengan pesan jelas',/Terlalu banyak nilai \(maksimal 10000/.test(jalan(()=>M.buatStatus(lebih)).galat||''));
 const ang={};for(let i=0;i<5001;i++)ang['m.a'+i+'.v']=1;
 ok('Besar: lebih dari 5000 anggota satu pola ditolak dengan pesan jelas',/terlalu banyak anggota \(maksimal 5000/.test(jalan(()=>M.buatStatus(ang).cocok('m.*')).galat||''));
 const st=M.buatStatus({a:{b:1,c:2}});M.terapkanEfek([{kunci:'a',nilai:5}],st,{acak:Math.random});
 ok('Indeks awalan: menimpa kelompok dengan satu nilai, lalu kelompok dibuat lagi',st.baca('a')===5&&!st.ada('a.b')&&(M.terapkanEfek([{hapus:'a'},{kunci:'a.z',nilai:1}],st,{acak:Math.random}),st.ada('a')&&st.baca('a.z')===1));
 const st2=M.buatStatus({p:{q:{r:1}}});st2.hapus('p.q.r');ok('Indeks awalan: hapus sampai kosong membuat kelompok tidak ada lagi',!st2.ada('p')&&!st2.ada('p.q'));
 const st3=M.buatStatus({u:{v:1}});const pt=st3.potret();st3.hapus('u');st3.pulihkan(pt);ok('Indeks awalan: pulihkan potret membangun ulang indeks',st3.ada('u')&&(st3.tulis('u',9),st3.baca('u')===9&&!st3.ada('u.v')));
 /* tabel di editor: 60 kolom x 3000 baris */
 const km=vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/ide/ide-kumpulan-data.js'),'utf8')+';({kmRows,kmTabel,kmIndeks})');
 const baris=[];for(let i=0;i<150;i++)for(let j=0;j<60;j++)baris.push(`besar.m${i}.k${j} = ${i*j}`);
 const rows=km.kmRows({awal:baris.join('\n')});
 const tb=waktu(()=>km.kmTabel(rows,'besar'));
 ok('Besar: tabel 60 kolom tidak dibatasi 3 kolom dan cepat dihitung',tb.h.kol.length===60&&tb.h.anggota.length===150&&tb.ms<500,tb.ms+' ms');
 const ro=km.kmRows({awal:Array.from({length:9000},(_,i)=>`t.m${i%3000}.k${i%3}= ${i}`).join('\n')});
 const tb2=waktu(()=>km.kmTabel(ro,'t'));ok('Besar: 3000 anggota dihitung cepat',tb2.h.anggota.length===3000&&tb2.ms<500,tb2.ms+' ms');
}
/* 17. Hubungan: siapa mengubah dan siapa membaca tiap nilai (murni, dihitung dari isi cerita) */
{muat('editor/hubungan-jelajah.js');muat('editor/hubungan.js');
 const hub=g('hubungan'),di=g('hubunganDi');
 const demo=JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-kumpulan.js'),'utf8')+';DEMO_KUMPULAN'));
 const ind=hub(demo);
 const lab=(a,k)=>di(ind,a)[k].map(x=>x.sumber.label+'|'+x.kepastian);
 const ada=(a,k,teks,kep)=>lab(a,k).some(x=>x.includes(teks)&&(!kep||x.endsWith('|'+kep)));
 ok('Hubungan: cerita contoh dibaca tanpa masalah dan tanpa JavaScript bebas',ind.masalah.length===0&&ind.takTerlacak.length===0,ind.masalah.join('|'));
 ok('Hubungan: warga.rani.amarah diubah oleh pilihan "Bikin semua orang kesal" (pasti)',ada('warga.rani.amarah','diubah','pilihan "Bikin semua orang kesal"','pasti'),JSON.stringify(lab('warga.rani.amarah','diubah')));
 ok('Hubungan: warga.rani.amarah diubah oleh aturan waktu (pasti)',ada('warga.rani.amarah','diubah','saat tick','pasti'));
 ok('Hubungan: warga.rani.amarah dibaca oleh teks Balai Desa (pasti)',ada('warga.rani.amarah','dibaca','Bagian "Balai Desa" (teks)','pasti'));
 ok('Hubungan: warga.rani.amarah dibaca oleh aturan sapa, ditandai perkiraan (alamat dirakit)',ada('warga.rani.amarah','dibaca','saat sapa','perkiraan'),JSON.stringify(lab('warga.rani.amarah','dibaca')));
 ok('Hubungan: aturan waktu juga membaca amarah (mengurangi satu)',ada('warga.budi.amarah','dibaca','saat tick','pasti'));
 ok('Hubungan: kelompok "warga" dipakai pilihan dan aturan',ada('warga','diubah','Bikin semua orang kesal')&&ada('warga','diubah','saat tick')&&ada('warga','dibaca','saat sapa'));
 ok('Hubungan: reaksi.bentak.wa dibaca aturan sapa (pola pasti) dan tidak ada yang mengubahnya',ada('reaksi.bentak.wa','dibaca','saat sapa','pasti')&&di(ind,'reaksi.bentak.wa').diubah.length===0);
 ok('Hubungan: ucapan diubah aturan sapa dan dibaca teks Balai Desa',ada('ucapan','diubah','saat sapa','pasti')&&ada('ucapan','dibaca','Balai Desa'));
 ok('Hubungan: frasa.bentak.f1.terakhir ditulis dan dibaca lewat alamat dirakit (perkiraan)',ada('frasa.bentak.f1.terakhir','diubah','saat sapa','perkiraan')&&ada('frasa.bentak.f1.terakhir','dibaca','saat sapa','perkiraan'));
 ok('Hubungan: nilai yang tidak dipanggil siapa pun kosong di kedua arah',(()=>{const r=di(ind,'tidak.ada.sama.sekali');return r.diubah.length===0&&r.dibaca.length===0})());
 ok('Hubungan: nilai awal bukan pemanggil (subjek hanya diubah pilihan Sapa, bukan "Nilai awal")',di(ind,'subjek').diubah.every(x=>x.sumber.jenis==='pilihan'||x.sumber.jenis==='aturan'||x.sumber.jenis==='masuk')&&ada('subjek','diubah','Sapa Rani'));
 ok('Hubungan: pilihan memicu peristiwa tercatat (pancar sapa)',ind.memicu.some(m=>m.peristiwa==='sapa'));
 /* cerita lama (contoh besar) dan penanganan skrip */
 const lama=JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo.js'),'utf8')+';DEMO'));
 const il=hub(lama);ok('Hubungan: cerita contoh lama tetap terbaca (tanpa galat, ada sumber)',il.masalah.length===0&&il.sumber.length>5,il.masalah.join('|'));
 const cjs=JSON.parse(JSON.stringify(demo));cjs.files.push({id:'fjs',name:'efek-khusus',folder:'fk',mode:'tiap',lib:false,code:'x = 1\njs\nconsole.log(1)'});
 cjs.files.push({id:'fnganggur',name:'belum-dipakai',folder:'fk',mode:'biasa',lib:false,code:'zzz = 1'});
 const ij=hub(cjs);
 ok('Hubungan: JavaScript bebas ditandai tak terlacak, tidak ditebak',ij.takTerlacak.length===1&&/efek-khusus/.test(ij.sumber[ij.takTerlacak[0].sumber].label));
 ok('Hubungan: skrip yang belum tersambung dicatat dan tidak dihitung',ij.catatan.some(c=>/belum-dipakai/.test(c))&&di(ij,'zzz').diubah.length===0);
 const ib=JSON.parse(JSON.stringify(demo));ib.files[0].code='saat sapa {\n  x = (((\n';
 ok('Hubungan: skrip yang rusak dilaporkan sebagai masalah, bukan membuat error',(()=>{const r=jalan(()=>hub(ib));return!r.galat&&r.masalah.length>0})());
 /* penyusur: bentuk-bentuk efek */
 const catat=[];const cx={catat:(a,j,o)=>catat.push(a+':'+j+(o&&o.perkiraan?'~':'')),pancar:()=>{}};
 const H=g('hjEfek');
 H([{kunci:'a.b',op:'set',nilai:{dari:'c'}},{kunci:'x',op:'tambah',nilai:1},{salin:{dari:'cet.k',ke:['t',{dari:'i'}]}},{hapus:'g.h'},{item:'kunci'},{jika:{kunci:'z',op:'>',nilai:1},maka:[{kunci:'w',nilai:2}]}],cx);
 ok('Penyusur: set menulis saja, tambah membaca dan menulis',catat.includes('tulis:a.b')&&!catat.includes('baca:a.b')&&catat.includes('baca:x')&&catat.includes('tulis:x'));
 ok('Penyusur: nilai di sisi kanan dibaca; salin membaca sumber dan menulis tujuan dirakit (perkiraan)',catat.includes('baca:c')&&catat.includes('baca:cet.k')&&catat.includes('tulis:t.*~')&&catat.includes('baca:i'));
 ok('Penyusur: hapus menulis, item memakai daftar inventaris, syarat jika dibaca',catat.includes('tulis:g.h')&&catat.includes('tulis:inventaris')&&catat.includes('baca:z')&&catat.includes('tulis:w'));
 const c2=[];g('hjEfek')([{untukSetiap:{pola:'w.*',maka:[{kunci:'@.v',op:'kurang',nilai:{kumpul:{op:'jumlah',pola:'q.*',skor:{dari:'@.r'}}}}]}}],{catat:(a,j)=>c2.push(a+':'+j)});
 ok('Penyusur: "@" diganti pola anggota (w.*.v) dan bersarang (q.*.r)',c2.includes('tulis:w.*.v')&&c2.includes('baca:w.*.v')&&c2.includes('baca:q.*.r')&&c2.includes('baca:w.*')&&c2.includes('baca:q.*'));
 /* kecepatan: 10.000 nilai, 200 bagian x 3 pilihan, 60 aturan */
 const besar={version:'1.2',title:'Besar',awal:Array.from({length:10000},(_,i)=>`k.m${Math.floor(i/10)}.f${i%10} = ${i}`).join('\n'),chapters:[],folders:[],files:[{id:'fb',name:'aturan-besar',mode:'tiap',lib:false,code:Array.from({length:60},(_,i)=>`saat e${i} {\n  untuk setiap k.* jika @.f1 > ${i} {\n    @.f2 + 1\n  }\n}`).join('\n')}],
   passages:Array.from({length:200},(_,i)=>({id:'p'+i,title:'B'+i,start:i===0,content:`Teks {k.m${i}.f0}`,choices:[0,1,2].map(j=>({id:'c'+i+j,text:'Pilih'+j,to:'p'+((i+1)%200),syarat:`k.m${i}.f1 > ${j}`,efek:`k.m${i}.f2 + ${j}`}))}))};
 const tb=Date.now(),ib2=hub(besar),t1=Date.now()-tb;
 const tq=Date.now();for(let i=0;i<1000;i++)di(ib2,`k.m${i%1000}.f${i%10}`);const t2=Date.now()-tq;
 ok('Hubungan: cerita 10.000 nilai dihitung cepat dan 1000 pertanyaan cepat',ib2.masalah.length===0&&t1<1500&&t2<1500,`hitung ${t1}ms, 1000 tanya ${t2}ms, sumber ${ib2.sumber.length}, rujukan ${ib2.rujukan.length}, masalah ${ib2.masalah[0]||'-'}`);
 ok('Hubungan: hasil besar benar (m5.f2 diubah pilihan Bagian B5 dan aturan)',di(ib2,'k.m5.f2').diubah.some(x=>/Bagian "B5"/.test(x.sumber.label))&&di(ib2,'k.m5.f2').diubah.some(x=>x.sumber.jenis==='aturan'));
 ok('Hubungan: tidak mengubah cerita yang dipindai',JSON.stringify(demo)===JSON.stringify(JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-kumpulan.js'),'utf8')+';DEMO_KUMPULAN'))));
}
/* 18. DATA TETAP: katalog hanya-baca yang tidak ikut potret/simpanan, dengan timpaan di status */
{const cat={skill:{a:{harga:10,nama:'Api',tag:{x:1,y:2}},b:{harga:30,nama:'Air'},c:{harga:20,nama:'Angin'}}};
 const st=M.buatStatus({gold:5},cat);
 ok('Tetap: dibaca lewat alamat yang sama (nilai, kelompok, ada, anak)',st.baca('skill.a.harga')===10&&st.ada('skill')&&st.ada('skill.a.tag.x')&&st.baca('skill.a.tag').y===2&&st.anak('skill').join()==='a,b,c');
 ok('Tetap: tidak dihitung ke status dan tidak ikut potret',JSON.stringify(st.potret())==='{"gold":5}'&&st.ukuran().tetap===8&&st.ukuran().berubah===1);
 ok('Tetap: kumpulan, agregat, dan pilihan bekerja atas data tetap',st.cocok('skill.*').map(m=>m.nama).join()==='a,b,c'&&M.hitung({kumpul:{op:'jumlah',pola:'skill.*.harga'}},st,Math.random)===60&&M.hitung({pilih:{pola:'skill.*',skor:{dari:'@.harga'}}},st,Math.random)==='b');
 M.terapkanEfek([{kunci:'skill.a.harga',op:'tambah',nilai:5}],st,{acak:Math.random});
 ok('Tetap: menulis membuat timpaan di status, katalog asli tetap utuh',st.baca('skill.a.harga')===15&&JSON.stringify(st.potret())==='{"gold":5,"skill.a.harga":15}'&&st.ukuran().berubah===2);
 ok('Tetap: kumpulan membaca nilai timpaan',M.hitung({kumpul:{op:'jumlah',pola:'skill.*.harga'}},st,Math.random)===65&&st.baca('skill').a.harga===15&&st.baca('skill').b.harga===30);
 const ptr=st.potret();M.terapkanEfek([{kunci:'skill.b.harga',nilai:99}],st,{acak:Math.random});st.pulihkan(ptr);
 ok('Tetap: pulihkan potret mengembalikan timpaan, katalog tidak ikut berubah',st.baca('skill.b.harga')===30&&st.baca('skill.a.harga')===15);
 st.hapus('skill.a.harga');ok('Tetap: menghapus timpaan mengembalikan nilai asli',st.baca('skill.a.harga')===10);
 ok('Tetap: data tetap tidak bisa dihapus dan kelompoknya tidak bisa ditimpa utuh (pesan jelas)',/data tetap: tidak bisa dihapus/.test(jalan(()=>st.hapus('skill.c')).galat||'')&&/data tetap: tidak bisa ditimpa utuh/.test(jalan(()=>st.tulis('skill',{z:1})).galat||'')&&/kelompok data tetap/.test(jalan(()=>st.tulis('skill.a',5)).galat||''));
 ok('Tetap: nilai baru di bawah data tetap yang berupa nilai ditolak',!!jalan(()=>st.tulis('skill.a.harga.x',1)).galat);
 ok('Tetap: salin dari katalog ke status membuat salinan yang bisa diubah (cetakan)',(()=>{M.terapkanEfek([{salin:{dari:'skill.c',ke:'punya.c'}},{kunci:'punya.c.harga',op:'kali',nilai:2}],st,{acak:Math.random});return st.baca('punya.c.harga')===40&&st.baca('skill.c.harga')===20&&st.baca('punya.c.nama')==='Angin'})());
 ok('Tetap: kunci yang bentrok antara nilai dan kelompok ditolak',!!jalan(()=>M.buatStatus({},{a:1,'a.b':2})).galat);
 const terlalu={};for(let i=0;i<200001;i++)terlalu['x.'+i]=1;
 ok('Tetap: lebih dari 200.000 ditolak dengan pesan jelas',/Terlalu banyak data tetap/.test(jalan(()=>M.buatStatus({},terlalu)).galat||''));
 /* skala target: 100 role x 10 skill x 4 tingkat x 8 isian = 32.000 nilai tetap */
 const kat={};for(let r=0;r<100;r++)for(let k=0;k<10;k++)for(let t=0;t<4;t++){const id=`r${r}k${k}t${t}`;kat[`skill.${id}.nama`]='S'+id;kat[`skill.${id}.role`]='r'+r;kat[`skill.${id}.tingkat`]=t;kat[`skill.${id}.v1`]=(r*7+k*3+t*11)%50;kat[`skill.${id}.v2`]=(r*13+k*5+t*7)%50;kat[`skill.${id}.v3`]=(r*3+k*17+t*5)%50;kat[`skill.${id}.daya`]=10+t*5+k;kat[`skill.${id}.evolusi`]=t<3?`r${r}k${k}t${t+1}`:'';}
 const w0=Date.now(),big=M.buatStatus({gold:0},kat),wb=Date.now()-w0;
 ok('Skala: katalog 32.000 nilai dibuat cepat dan potret status tetap kecil',wb<1500&&big.ukuran().tetap===32000&&JSON.stringify(big.potret())==='{"gold":0}',wb+' ms');
 const w1=Date.now(),sub=big.cocok('skill.r5k3t0.*').length,wc0=Date.now()-w1;big.cocok('skill.*');const wc=Date.now()-w1;
 ok('Skala: pencarian satu skill (awalan) dan seluruh katalog cepat',sub===8&&big.cocok('skill.*').length===4000&&wc<800&&wc0<50,wc0+' / '+wc+' ms');
 /* evolusi = rujukan ke skill berikutnya (bukan salinan) */
 ok('Skala: evolusi lewat rujukan id (rantai 3 tingkat)',M.hitung({dari:['skill',{dari:['skill','r5k3t0','evolusi']},'nama']},big,Math.random)==='Sr5k3t1');
 /* kombinasi lewat aturan: hasil = skill di katalog yang paling dekat dengan rata-rata dua skill, tanpa daftar pasangan */
 const jarak=(v)=>({hitung:['abs',{hitung:['-',{dari:'@.'+v},{hitung:['/',{hitung:['+',{dari:['skill',{dari:'a'},v]},{dari:['skill',{dari:'b'},v]}]},2]}]}]});
 const st2=M.buatStatus({a:'r5k3t1',b:'r40k2t2',hasil:''},kat);
 const w2=Date.now();const h=M.hitung({pilih:{pola:'skill.*',cara:'terbaik',skor:{hitung:['-',100,{hitung:['+',{hitung:['+',jarak('v1'),jarak('v2')]},jarak('v3')]}]}}},st2,M.acakBenih(1));const wk=Date.now()-w2;
 ok('Skala: kombinasi dua skill dihitung dari 4.000 skill dengan satu aturan, tanpa daftar pasangan',typeof h==='string'&&h.startsWith('r')&&wk<1500,h+' '+wk+' ms');
 ok('Skala: kombinasi sama untuk benih sama; jejak mencatat alasannya',(()=>{const j=st2.jejak.daftar().pop();return j&&j.jenis==='pilih'&&j.jumlah===4000&&j.kandidat.length===10})());
 /* lewat cerita: tetapKelompok memisahkan katalog dari nilai awal */
 const awalTeks=Object.entries(kat).map(([k,v])=>`${k} = ${typeof v==='string'?'"'+v+'"':v}`).join('\n')+'\ngold = 0\nrole = "r5"\npilihan = ""';
 const cer=buat(awalTeks,'saat beli {\n  gold + skill[pilihan].daya\n}');cer.tetapKelompok=['skill'];
 const w3=Date.now();const e=main(cer);const wm=Date.now()-w3;
 ok('Cerita: katalog 32.000 nilai lewat tetapKelompok jalan tanpa galat',e.err.length===0&&!!e.inti,(e.err||[]).join('|').slice(0,200)+' '+wm+' ms');
 if(e.inti){
  const sg=JSON.stringify(e.inti.simpanGame());
  ok('Cerita: simpanan game kecil (katalog tidak ikut disimpan)',sg.length<3000&&!sg.includes('skill.'),String(sg.length));
  e.inti.status.tulis('pilihan','r5k3t2');e.inti.pancar('beli');
  ok('Cerita: aturan membaca katalog tetap (gold bertambah daya skill)',stat(e,'gold')===10+2*5+3,String(stat(e,'gold')));
  ok('Cerita: ukuran dilaporkan terpisah (berubah vs tetap)',e.inti.status.ukuran().tetap===32000&&e.inti.status.ukuran().berubah<10);
 }
 const cer2=buat('skill.a.harga = 1\ngold = 0','saat x {\n  gold + 1\n}');const e2=main(cer2);
 ok('Cerita tanpa tetapKelompok berjalan seperti biasa (tidak ada data tetap)',e2.err.length===0&&e2.inti.status.ukuran().tetap===0);
}
/* 19. Cerita contoh Kumpulan dengan frasa dan reaksi sebagai data tetap: perilaku sama, simpanan lebih kecil */
{const demo=JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-kumpulan.js'),'utf8')+';DEMO_KUMPULAN'));
 const dt=JSON.parse(JSON.stringify(demo));dt.tetapKelompok=['frasa','reaksi'];
 const hasil=(cer)=>{const e=main(cer);const o=[];for(let i=0;i<6;i++){e.inti.status.tulis('subjek','rani');e.inti.pancar('sapa');o.push(stat(e,'ucapan'))}return{e,o}};
 const a=hasil(demo),b=hasil(dt);
 ok('Tetap di cerita: berjalan tanpa galat dan hasil percakapan sama persis dengan versi biasa',b.e.err.length===0&&a.o.join('|')===b.o.join('|'),(b.e.err||[]).join('|'));
 const sa=JSON.stringify(a.e.inti.simpanGame()),sb=JSON.stringify(b.e.inti.simpanGame());
 ok('Tetap di cerita: simpanan game memuat hanya nilai yang berubah (timpaan), bukan seluruh frasa',sb.length<sa.length&&!sb.includes('"frasa.bentak.f1.teks"')&&sb.includes('terakhir'),sa.length+' -> '+sb.length);
 const sim=g('simulasi');const r=sim(dt,{peristiwa:'sapa',kali:100,cara:'terpisah',siapkan:'subjek = "rani"',amati:['reaksiDipilih'],benih:1});
 ok('Tetap di cerita: simulasi memakai data tetap dan tetap benar',!r.galat&&r.ringkas[0].baris.find(x=>x.nilai==='bentak').persen>80,JSON.stringify(r.galat||''));
 const ih=g('hubungan')(dt);ok('Tetap di cerita: indeks hubungan tidak terpengaruh (nilai awal tetap sumber)',ih.masalah.length===0&&g('hubunganDi')(ih,'frasa.bentak.f1.terakhir').diubah.length>0);
}
/* 20. Pemeriksa cerdas: temuan dalam bahasa biasa, tanpa tebakan */
{muat('editor/ide/ide-kumpulan-data.js');muat('editor/pemeriksa.js');
 const per=g('periksa');
 const demo=JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-kumpulan.js'),'utf8')+';DEMO_KUMPULAN'));
 const t0=per(demo);
 ok('Pemeriksa: cerita contoh bersih (tanpa galat atau peringatan palsu)',t0.filter(x=>x.tingkat!=='info').length===0,JSON.stringify(t0.map(x=>x.teks)));
 const lama=JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo.js'),'utf8')+';DEMO'));
 ok('Pemeriksa: cerita contoh lama berjalan tanpa error',!jalan(()=>per(lama)).galat);
 const dasar=()=>JSON.parse(JSON.stringify(demo));
 /* 1. dibaca tetapi tidak ada, dengan saran salah ketik */
 const c1=dasar();c1.passages[0].content+='\n\nAmarah: {warga.rani.amarahh}. Lain: {zzz.qqq}';
 const r1=per(c1).filter(x=>x.kode==='tak-ada');
 ok('Pemeriksa: nilai yang dibaca tapi tidak ada dilaporkan dengan saran salah ketik',r1.some(x=>/warga\.rani\.amarahh/.test(x.teks)&&/Maksudmu "warga\.rani\.amarah"/.test(x.teks))&&r1.some(x=>/zzz\.qqq/.test(x.teks)&&!/Maksudmu/.test(x.teks)),JSON.stringify(r1.map(x=>x.teks)));
 ok('Pemeriksa: temuan menunjuk ke bagian yang bermasalah (bisa dibuka)',r1[0].tujuan&&r1[0].tujuan.jenis==='p');
 /* 2. diubah tetapi tidak pernah dibaca */
 const c2=dasar();c2.files[0].code+='\nsaat sapa {\n  cacatan.sapaan + 1\n}';c2.awal+='\ncacatan.sapaan = 0';
 ok('Pemeriksa: nilai yang hanya diubah dan tak pernah dibaca dilaporkan',per(c2).some(x=>x.kode==='tak-dibaca'&&/cacatan\.sapaan/.test(x.teks)),JSON.stringify(per(c2).map(x=>x.teks)));
 /* 3. anggota kurang isian */
 const c3=dasar();c3.awal=c3.awal.replace('warga.dika.sabar = 3.5\n','');
 ok('Pemeriksa: anggota yang kurang isian dilaporkan (dika kurang sabar)',per(c3).some(x=>x.kode==='kurang-isian'&&/"dika"/.test(x.teks)&&/sabar/.test(x.teks)),JSON.stringify(per(c3).map(x=>x.teks)));
 /* 4. Kumpulan belum dipanggil */
 const c4=dasar();c4.awal+='\nzzz.a.v = 1';
 ok('Pemeriksa: Kumpulan yang belum dipanggil dilaporkan sebagai info',per(c4).some(x=>x.kode==='tak-dipanggil'&&x.tingkat==='info'&&/zzz/.test(x.teks)));
 /* 5. aturan tak pernah dipicu */
 const c5=dasar();c5.files[0].code+='\nsaat ngawur {\n  waktu + 1\n}';
 ok('Pemeriksa: aturan yang tidak pernah dipicu dilaporkan',per(c5).some(x=>x.kode==='tak-terpicu'&&/ngawur/.test(x.teks)));
 ok('Pemeriksa: aturan yang memang dipicu (sapa) dan waktu (tick) tidak dilaporkan',!per(demo).some(x=>x.kode==='tak-terpicu'));
 /* 6. menulis ke data tetap */
 const c6=dasar();c6.tetapKelompok=['warga'];
 ok('Pemeriksa: menulis ke data tetap diberi info (jadi timpaan)',per(c6).some(x=>x.kode==='tulis-tetap'&&/timpaan/.test(x.teks)));
 /* 7. JavaScript tak terlacak: pemeriksaan "tidak dibaca/tidak dipanggil" dilewati */
 const c7=dasar();c7.files.push({id:'fjs',name:'efek',folder:'fk',mode:'tiap',lib:false,code:'js\nx=1'});c7.awal+='\nzzz.a.v = 1';c7.files[0].code+='\nsaat ngawur {\n  waktu + 1\n}';
 const r7=per(c7);
 ok('Pemeriksa: ada JavaScript bebas -> satu catatan, tanpa tuduhan "tidak dipanggil/tidak dipicu"',r7.some(x=>x.kode==='js-bebas')&&!r7.some(x=>['tak-dipanggil','tak-terpicu','tak-dibaca'].includes(x.kode)));
 /* 8. skrip rusak = galat */
 const c8=dasar();c8.files[0].code='saat sapa {\n  x = (((\n';
 ok('Pemeriksa: skrip yang rusak dilaporkan sebagai galat',per(c8).some(x=>x.tingkat==='galat'));
 ok('Pemeriksa: urutan galat, peringatan, info; tiap temuan punya teks salin',(()=>{const t=per(c7).concat(per(c3));const u={galat:0,peringatan:1,info:2};return per(c7).every((x,i,l)=>i===0||u[l[i-1].tingkat]<=u[x.tingkat])&&t.every(x=>x.salin&&x.teks)})());
 ok('Pemeriksa: tidak mengubah cerita',JSON.stringify(demo)===JSON.stringify(JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-kumpulan.js'),'utf8')+';DEMO_KUMPULAN'))));
 const besar={version:'1.2',title:'B',awal:Array.from({length:10000},(_,i)=>`k.m${Math.floor(i/10)}.f${i%10} = ${i}`).join('\n'),chapters:[],folders:[],files:[{id:'fb',name:'a',mode:'tiap',lib:false,code:Array.from({length:60},(_,i)=>`saat e${i} {\n  untuk setiap k.* jika @.f1 > ${i} {\n    @.f2 + 1\n  }\n}`).join('\n')}],passages:Array.from({length:200},(_,i)=>({id:'p'+i,title:'B'+i,start:i===0,content:`Teks {k.m${i}.f0}`,choices:[0,1,2].map(j=>({id:'c'+i+j,text:'P'+j,to:'p'+((i+1)%200),syarat:`k.m${i}.f1 > ${j}`,efek:`k.m${i}.f2 + ${j}`}))}))};
 const tb=Date.now(),rb=per(besar),tm=Date.now()-tb;
 ok('Pemeriksa: cerita 10.000 nilai diperiksa cepat; 60 aturan tak terpicu diringkas jadi 12 + ringkasan',tm<4000&&rb.length<=14&&rb.some(x=>/Dan 48 temuan serupa/.test(x.teks)),tm+' ms, '+rb.length+' temuan: '+rb.map(x=>x.kode).join());
}
/* 21. Kerja bareng AI: salin sebagian + ringkasan, tempel teks dengan pemeriksaan */
{muat('editor/tukar-teks.js');
 const salin=g('ttSalin'),terap=g('ttTerapkan'),ring=g('ttRingkasan'),baca=g('ttBacaBlok'),lap=g('ttLaporanImpor');
 const demo=JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-kumpulan.js'),'utf8')+';DEMO_KUMPULAN'));
 let n=0;const uid=()=>'u'+(++n);
 const beku=JSON.stringify(demo);
 const R=ring(demo);
 ok('Tukar teks: ringkasan memuat judul, bagian, skrip, kumpulan, dan aturan peristiwa',/Contoh Kumpulan/.test(R)&&/Balai Desa \(awal\)/.test(R)&&/kamus-percakapan \(otomatis\)/.test(R)&&/warga: 3 anggota × 2 isian/.test(R)&&/saat sapa/.test(R),R);
 const tk=salin(demo,'kumpulan','warga');
 ok('Tukar teks: salin Kumpulan memuat petunjuk menempel kembali, ringkasan, blok nilai-awal, dan hubungan',/Cara menempel kembali/.test(tk)&&/Ringkasan seluruh cerita/.test(tk)&&/```nilai-awal\nwarga\.rani\.amarah = 6/.test(tk)&&/Diubah oleh:/.test(tk)&&/Bikin semua orang kesal/.test(tk));
 const same=terap(demo,'kumpulan','warga',tk,uid);
 ok('Tukar teks: teks tanpa perubahan diterapkan tanpa mengubah isi (bolak-balik utuh)',!same.galat&&JSON.stringify(g('kmRows')(same.s2).filter(r=>r.n.startsWith('warga.')))===JSON.stringify(g('kmRows')(demo).filter(r=>r.n.startsWith('warga.'))),same.galat);
 ok('Tukar teks: penerapan tidak mengubah cerita asli',JSON.stringify(demo)===beku);
 const ubah=terap(demo,'kumpulan','warga','Berikut hasilnya:\n\n```nilai-awal\n'+tk.split('```nilai-awal\n')[1].split('\n```')[0].replace('warga.rani.amarah = 6','warga.rani.amarah = 9')+'\n```\nSemoga membantu!',uid);
 ok('Tukar teks: teks percakapan di sekitar blok diabaikan; nilai berubah, urutan lain utuh',!ubah.galat&&/warga\.rani\.amarah = 9/.test(ubah.s2.awal)&&/warga\.dika\.sabar = 3\.5/.test(ubah.s2.awal)&&/reaksi\.bentak\.wa = 2/.test(ubah.s2.awal)&&/Kumpulan "warga": 6 → 6 baris/.test(ubah.ringkas),JSON.stringify(ubah));
 ok('Tukar teks: alamat di luar kumpulan ditolak',/bukan bagian dari kumpulan "warga"/.test(terap(demo,'kumpulan','warga','```nilai-awal\nwarga.a.x = 1\nreaksi.a.x = 2\n```',uid).galat||''));
 ok('Tukar teks: baris yang bukan "alamat = nilai" dan nilai tidak sah ditolak dengan pesan jelas',/bukan "alamat = nilai"/.test(terap(demo,'kumpulan','warga','```nilai-awal\nwarga.a.x\n```',uid).galat||'')&&/nilai yang tidak sah/.test(terap(demo,'kumpulan','warga','```nilai-awal\nwarga.a.x = acak(1)\n```',uid).galat||''));
 ok('Tukar teks: teks tanpa blok ditolak dengan pesan jelas',/tidak ditemukan/.test(terap(demo,'kumpulan','warga','Maaf saya tidak bisa',uid).galat||''));
 const f0=demo.files[0],ts=salin(demo,'skrip',f0.id);
 ok('Tukar teks: salin skrip memuat blok kode utuh',/```kode\n\/\/ KAMUS CONTOH/.test(ts)&&ts.includes('saat sapa {'));
 const s0=terap(demo,'skrip',f0.id,ts,uid);ok('Tukar teks: skrip bolak-balik utuh',!s0.galat&&s0.s2.files[0].code===f0.code,s0.galat);
 const s1=terap(demo,'skrip',f0.id,'```kode\n'+f0.code+'\nsaat baru {\n  waktu + 5\n}\n```',uid);
 ok('Tukar teks: skrip diubah sah diterapkan; aturan baru yang tak dipicu hanya jadi peringatan',!s1.galat&&/saat baru/.test(s1.s2.files[0].code)&&s1.baru.peringatan.some(x=>/tidak pernah dipicu/.test(x)),JSON.stringify(s1.galat||s1.baru));
 ok('Tukar teks: kode yang rusak (blok tak tertutup, perintah salah) ditolak dengan pesan jelas',/Kode tidak bisa dibaca: .*ditutup/.test(terap(demo,'skrip',f0.id,'```kode\nsaat sapa {\n  waktu + 1\n```',uid).galat||'')&&/Kode tidak bisa dibaca: .*acak/.test(terap(demo,'skrip',f0.id,'```kode\nsaat sapa {\n  waktu = acak(1)\n}\n```',uid).galat||''));
 const pb=demo.passages.find(x=>x.title==='Balai Desa'),tb=salin(demo,'bagian',pb.id);
 ok('Tukar teks: salin bagian memuat judul, isi, dan pilihan dengan tujuan berupa judul',/```bagian\njudul: Balai Desa/.test(tb)&&/isi:\nRani, Budi/.test(tb)&&/- Baca penjelasan => Penjelasan/.test(tb)&&/- Sapa Rani \(cepat marah\) => tetap di sini \| efek: subjek = "rani"; pancar sapa/.test(tb),tb.slice(tb.indexOf('```bagian'),tb.indexOf('```bagian')+700));
 const b0=terap(demo,'bagian',pb.id,tb,uid);
 const pn=b0.s2&&b0.s2.passages.find(x=>x.id===pb.id);
 ok('Tukar teks: bagian bolak-balik utuh (isi, pilihan, efek, tujuan, dan id pilihan dipertahankan)',!b0.galat&&pn.content===pb.content&&pn.choices.length===pb.choices.length&&pn.choices.every((c,i)=>c.id===pb.choices[i].id&&c.to===pb.choices[i].to&&c.efek===pb.choices[i].efek&&c.text===pb.choices[i].text),b0.galat);
 const b1=terap(demo,'bagian',pb.id,tb.replace('- Baca penjelasan => Penjelasan','- Baca penjelasan => Penjelasan\n- Pergi diam-diam => tetap di sini | efek: waktu + 1'),uid);
 ok('Tukar teks: pilihan baru ditambahkan dengan id baru',!b1.galat&&b1.s2.passages.find(x=>x.id===pb.id).choices.length===6&&/5 → 6 pilihan/.test(b1.ringkas),JSON.stringify(b1.galat||b1.ringkas));
 ok('Tukar teks: tujuan yang tidak ada, judul kembar, dan pilihan tanpa tujuan ditolak',/yang tidak ada/.test(terap(demo,'bagian',pb.id,tb.replace('=> Penjelasan','=> Bagian Hantu'),uid).galat||'')&&/Sudah ada bagian lain berjudul/.test(terap(demo,'bagian',pb.id,tb.replace('judul: Balai Desa','judul: Penjelasan'),uid).galat||'')&&/tidak punya/.test(terap(demo,'bagian',pb.id,tb.replace('- Baca penjelasan => Penjelasan','- Baca penjelasan'),uid).galat||''));
 ok('Tukar teks: efek yang rusak pada pilihan ditolak karena menambah galat',/tidak diterapkan/.test(terap(demo,'bagian',pb.id,tb.replace('efek: subjek = "rani"; pancar sapa','efek: ((('),uid).galat||'')||/Kode|belum bisa dibaca/.test(terap(demo,'bagian',pb.id,tb.replace('efek: subjek = "rani"; pancar sapa','efek: ((('),uid).galat||''));
 ok('Tukar teks: pengubahan judul bagian dilaporkan',/judul menjadi "Aula"/.test(terap(demo,'bagian',pb.id,tb.replace('judul: Balai Desa','judul: Aula'),uid).ringkas||''));
 ok('Tukar teks: ttBacaBlok mengenali blok tanpa nama bila hanya satu, dan menolak bila ambigu',baca('x\n```\nisi\n```','kode')==='isi'&&baca('```a\n1\n```\n```b\n2\n```','kode')===null);
 const lp=lap(JSON.parse(beku));ok('Tukar teks: laporan impor memuat ringkasan dan daftar temuan',lp.galat.length===0&&/2 bagian, 1 skrip, 3 kumpulan/.test(lp.ringkas));
 ok('Tukar teks: semua operasi tidak mengubah cerita asli',JSON.stringify(demo)===beku);
}
/* 22. Kenetralan: tampilan dan mesin tidak memuat contoh khusus game atau merek "AI" (isi game hanya ada di berkas contoh) */
{const daftar=[];const jelajah=(d)=>{for(const f of fs.readdirSync(path.join(akar,d),{withFileTypes:true})){const r=d+'/'+f.name;if(f.isDirectory())jelajah(r);else if(/\.js$/.test(f.name)&&!/^demo/.test(f.name))daftar.push(r)}};
 jelajah('player');jelajah('editor');
 const terlarang=/\b(rani|warga|amarah|bentak|pedang|perisai|toko|npc|tokoh|stok|harga)\b|untuk AI|dari AI|balasan AI|Salin untuk AI|Tempel dari AI/i;
 const temu=[];daftar.forEach(f=>fs.readFileSync(path.join(akar,f),'utf8').split('\n').forEach((l,i)=>{if(terlarang.test(l))temu.push(f+':'+(i+1)+' '+l.trim().slice(0,70))}));
 ok('Netral: kode player dan editor tidak memuat contoh khusus game atau merek AI',temu.length===0,temu.slice(0,4).join(' | '));
 ok('Netral: ada berkas yang diperiksa (bukan kosong)',daftar.length>40,String(daftar.length));
}
/* 23. Kartu berkriteria (gaya "pengecualian makin spesifik") TANPA potongan mesin baru: tiap kartu membawa daftar syarat sendiri
   (kunci, min, maks); kartu lolos bila semua syaratnya cocok dengan nilai saat ini; menang yang syaratnya paling banyak (paling spesifik). */
{const nilaiKunci={dari:[{dari:'@.kunci'}]};
 const cocokSatu={dan:[{kiri:nilaiKunci,op:'>=',kanan:{dari:'@.min'}},{kiri:nilaiKunci,op:'<=',kanan:{dari:'@.max'}}]};
 const jml={kumpul:{op:'hitung',pola:['@','k','*']}};
 const pilihKartu={pilih:{pola:'kartu.*',syarat:{kiri:{kumpul:{op:'hitung',pola:['@','k','*'],syarat:cocokSatu}},op:'==',kanan:jml},skor:jml,cara:'terbaik',hasil:'nama'}};
 const k=(...c)=>({k:Object.fromEntries(c.map((x,i)=>['s'+i,{kunci:x[0],min:x[1],max:x[2]}]))});
 const S=M.buatStatus({q:{a:0.7,b:1,c:0.2},kartu:{umum:k(['q.a',-1,2]),dua:k(['q.a',0.5,1],['q.b',1,1]),tiga:k(['q.a',0.5,1],['q.b',1,1],['q.c',0.5,1])}});
 ok('Kartu berkriteria: kartu paling spesifik yang lolos menang, yang syaratnya gagal disingkirkan',M.hitung(pilihKartu,S,()=>0.5)==='dua');
 S.tulis('q.c',0.9);ok('Kartu berkriteria: nilai berubah, pemenang ikut berubah',M.hitung(pilihKartu,S,()=>0.5)==='tiga');
 S.tulis('q.a',-0.5);ok('Kartu berkriteria: kartu umum jadi cadangan bila yang lain gagal',M.hitung(pilihKartu,S,()=>0.5)==='umum');
 const besar={};for(let i=0;i<4000;i++)besar['kartu.s'+i+'.k.a']={kunci:'q.a',min:0,max:1};
 const tetap={};for(let i=0;i<4000;i++){tetap['kartu.s'+i+'.k.a.kunci']='q.a';tetap['kartu.s'+i+'.k.a.min']=0;tetap['kartu.s'+i+'.k.a.max']=i<3999?0.1:1}
 const B=M.buatStatus({q:{a:0.7}},tetap);const t0=Date.now();const r=M.hitung(pilihKartu,B,()=>0.5);const ms=Date.now()-t0;
 ok('Kartu berkriteria: 4.000 kartu dicari dalam kurang dari 2 detik ('+ms+' md)',r==='s3999'&&ms<2000,String(r));
}
/* 24. Perakit teks bersarang (rakit): slot #x# memilih berskor dari kamus, boleh bersarang, dibatasi kedalaman; dipakai untuk DUA isi berbeda. */
{const kamus=(ak,slot,teks)=>teks.map((x,i)=>`${ak}.${slot}.k${i+1}.teks = "${x}"`).join('\n');
 const awal=['benih = 5','hasil = ""',
  kamus('kamus','sapa',['halo','hei']),kamus('kamus','inti',['#objek# itu #sifat#','#sifat|kapital# sekali #objek#']),
  kamus('kamus','objek',['rumah','sungai','jalan']),kamus('kamus','sifat',['sepi','ramai','indah']),
  kamus('nama','awal',['kilat','bara','embun']),kamus('nama','akhir',['pedang','cakar','napas'])].join('\n');
 const jalanKode=(kode,benih=5)=>{const e=main(buat(awal.replace('benih = 5','benih = '+benih),kode));return e};
 const e1=jalanKode('hasil = rakit("#sapa#, #inti#.", kamus)'),h1=stat(e1,'hasil');
 ok('Rakit: slot bersarang terisi semua (tak ada # tersisa) — '+h1,typeof h1==='string'&&h1.length>8&&!h1.includes('#'));
 ok('Rakit: benih sama = hasil sama',stat(jalanKode('hasil = rakit("#sapa#, #inti#.", kamus)'),'hasil')===h1);
 const set=new Set();for(let b=1;b<=40;b++)set.add(stat(jalanKode('hasil = rakit("#sapa#, #inti#.", kamus)',b),'hasil'));
 ok('Rakit: variasi banyak dari data sedikit (40 benih → '+set.size+' kalimat berbeda)',set.size>=12);
 ok('Rakit: pengubah kapital',/^[A-Z]/.test(stat(jalanKode('hasil = rakit("#sifat|kapital# saja", kamus)'),'hasil')));
 /* isi kedua dengan mesin SAMA: nama gabungan */
 ok('Rakit: isi lain (nama gabungan) memakai perintah yang sama',/^[a-z]+ [a-z]+$/.test(stat(jalanKode('hasil = rakit("#awal# #akhir#", nama)'),'hasil')));
 /* siklus dan kedalaman */
 const S=M.buatStatus({k:{x:{a:{teks:'#x#'}}}});
 ok('Rakit: siklus dihentikan dengan pesan jelas',/kedalaman/.test(jalan(()=>M.hitung({rakit:{teks:'#x#',akar:'k'}},S,()=>0.5)).galat||''));
 /* lubang tercatat di jejak */
 const J=M.buatStatus({k:{a:{b:{teks:'ok'}}}});J.jejak=J.jejak||null;
 const e2=jalanKode('hasil = rakit("a#tidakada#b", kamus)');
 ok('Rakit: slot tanpa kandidat jadi kosong, tidak galat',stat(e2,'hasil')==='ab');
 ok('Rakit: lubang tercatat di jejak',e2.inti.jejak.daftar().some(j=>j.jenis==='rakit'&&j.lubang===true&&j.slot==='tidakada'));
 /* skor dan syarat */
 const P=M.buatStatus({m:{s:{a:{teks:'kecil',bobot:1},b:{teks:'besar',bobot:9}}}});
 ok('Rakit: pilihan terbaik berdasarkan skor',M.hitung({rakit:{teks:'#s#',akar:'m',cara:'terbaik',skor:{dari:'@.bobot'}}},P,()=>0.5)==='besar');
 ok('Rakit: syarat menyaring kandidat',M.hitung({rakit:{teks:'#s#',akar:'m',cara:'terbaik',skor:{dari:'@.bobot'},syarat:{kiri:{dari:'@.bobot'},op:'<',kanan:5}}},P,()=>0.5)==='kecil');
 ok('Rakit: pemeriksa statis menolak bentuk salah',!!jalan(()=>{const g=[];M.periksaEfek([{kunci:'x',op:'set',nilai:{rakit:{teks:'a'}}}],m=>g.push(m));if(g.length)throw new Error(g[0])}).galat);
}
/* 25. Pencarian kartu cepat lewat indeks penunjuk (data biasa, tanpa mesin baru): kelompok 'indeks.<tanda>.<id>' berisi alamat kartu. */
{const nilaiKunci={dari:[{dari:'@.kunci'}]};
 const cocokSatu={dan:[{kiri:nilaiKunci,op:'>=',kanan:{dari:'@.min'}},{kiri:nilaiKunci,op:'<=',kanan:{dari:'@.max'}}]};
 const tetap={};for(let i=0;i<4000;i++){const a='kartu.s'+i;tetap[a+'.k.a.kunci']='q.a';tetap[a+'.k.a.min']=0;tetap[a+'.k.a.max']=1;if(i%200===0)tetap['indeks.api.s'+i]=a}
 const rujuk=(...b)=>[{dari:'@'},...b];
 const jml={kumpul:{op:'hitung',pola:rujuk('k','*')}};
 const pilih={pilih:{pola:'indeks.api.*',syarat:{kiri:{kumpul:{op:'hitung',pola:rujuk('k','*'),syarat:cocokSatu}},op:'==',kanan:jml},skor:jml,cara:'terbaik',hasil:'nama'}};
 const B=M.buatStatus({q:{a:0.7}},tetap);const t0=Date.now();const r=M.hitung(pilih,B,()=>0.5);const ms=Date.now()-t0;
 ok('Indeks penunjuk: hanya 20 kandidat berindeks yang diperiksa dari 4.000 kartu ('+ms+' md)',/^s\d+$/.test(String(r))&&parseInt(String(r).slice(1))%200===0&&ms<100,String(r));
}
/* 26. Pilihan dinamis ("tawarkan"): menu dibuat dari data, bukan ditulis tetap. Tampilan = affordance dari properti x state x konteks. */
{const aw=['sekarang = "a"','tempat.a.nama = "Alun"','tempat.a.dekat = 1','tempat.a.buka = 1','tempat.b.nama = "Pasar"','tempat.b.dekat = 3','tempat.b.buka = 1','tempat.c.nama = "Gudang"','tempat.c.dekat = 2','tempat.c.buka = 0','tempat.d.nama = "Dermaga"','tempat.d.dekat = 5','tempat.d.buka = 1','tempat.e.nama = "Bukit"','tempat.e.dekat = 4','tempat.e.buka = 1'].join('\n');
 const kode='tawarkan tempat.* jika @.buka == 1 utamakan @.dekat maks 2 "Ke {@.nama}" {\n sekarang = @nama\n}';
 const e=main(buat(aw,kode));const el=()=>e.inti.tampilan().elemen.filter(x=>x.jenis==='pilihan');
 const dyn=()=>el().filter(x=>typeof x.id==='string');
 ok('Tawarkan: hanya yang lolos syarat (Gudang tertutup tidak tampil), 4 dari 5',dyn().length===4&&!dyn().some(x=>/Gudang/.test(x.label)),dyn().map(x=>x.label).join('|'));
 ok('Tawarkan: urut skor tertinggi dulu (Dermaga, Bukit, Pasar, Alun)',dyn().map(x=>x.label).join('|')==='Ke Dermaga|Ke Bukit|Ke Pasar|Ke Alun');
 ok('Tawarkan: hanya "maks 2" tampil biasa, sisanya berlapis lainnya',dyn().filter(x=>x.lapis==='lainnya').length===2&&dyn().slice(0,2).every(x=>!x.lapis));
 ok('Tawarkan: pilihan tetap (Lanjut, Diam) tetap ada berdampingan',el().filter(x=>typeof x.id==='number').length===1);
 const dermaga=dyn().find(x=>/Dermaga/.test(x.label));
 ok('Tawarkan: klik menjalankan efek dengan @nama = anggota terpilih',e.inti.kirim({aksi:'pilih',id:dermaga.id})&&stat(e,'sekarang')==='d');
 e.inti.status.tulis('tempat.d.buka',0);
 ok('Tawarkan: data berubah, menu ikut berubah (Dermaga hilang)',!dyn().some(x=>/Dermaga/.test(x.label))&&dyn().length===3);
 ok('Tawarkan: id basi (anggota sudah tidak tersedia) ditolak',e.inti.kirim({aksi:'pilih',id:dermaga.id})===false);
 ok('Tawarkan: id dinamis palsu ditolak',e.inti.kirim({aksi:'pilih',id:'d0|tempat.zzz'})===false);
 const bad=main(buat(aw,'tawarkan tempat.* jika'));
 ok('Tawarkan: bentuk salah memberi pesan jelas',bad.err.some(m=>/tawarkan/.test(m)),JSON.stringify(bad.err));
 /* skala: 3000 anggota, menu tetap pendek */
 const besar=Array.from({length:3000},(_,i)=>`tempat.t${i}.nama = "T${i}"\ntempat.t${i}.dekat = ${i%97}\ntempat.t${i}.buka = ${i%3===0?1:0}`).join('\n');
 const t0=Date.now();const e2=main(buat(besar,'tawarkan tempat.* jika @.buka == 1 utamakan @.dekat maks 3 "Ke {@.nama}"'));const n2=e2.inti.tampilan().elemen.filter(x=>x.jenis==='pilihan'&&!x.lapis).length;
 ok('Tawarkan: 3.000 anggota, hanya pilihan teratas tampil biasa ('+(Date.now()-t0)+' md)',n2===4,String(n2)); /* 3 dinamis + 1 tetap */
}
/* 27. Cerita contoh Dunia kecil (editor/demo-dunia.js): irisan vertikal menu-dari-data + dialog-dari-potongan di mesin netral */
{const cerita=()=>JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-dunia.js'),'utf8')+';DEMO_DUNIA'));
 const mulai=(benih)=>{const c=cerita();if(benih)c.awal=c.awal.replace('benih = 7','benih = '+benih);return main(c)};
 const pil=(x)=>x.inti.tampilan().elemen.filter(q=>q.jenis==='pilihan');
 const kl=(x,sub)=>{const el=pil(x).find(q=>q.label.includes(sub));return !!el&&x.inti.kirim({aksi:'pilih',id:el.id})};
 const e=mulai();
 {const hub=g('hubungan'),per=g('periksa');const ind=hub(cerita());ok('Dunia kecil: penjelajah hubungan membacanya tanpa masalah ('+ind.masalah.join('|')+')',ind.masalah.length===0,ind.masalah.join('|'));
  const pr=per(cerita()).filter(x=>x.tingkat!=='info');ok('Dunia kecil: pemeriksa cerdas bersih ('+pr.map(x=>x.teks).join(' | ').slice(0,300)+')',pr.length===0,JSON.stringify(pr.map(x=>x.teks)));}
 ok('Dunia kecil: tersusun tanpa galat penyusunan',e.err.length===0,JSON.stringify(e.err));
 ok('Dunia kecil: tiga tingkat kesulitan tersedia di awal',pil(e).length===3);
 ok('Dunia kecil: memilih Medium membuka desa dengan menu tempat dan tokoh dari data',kl(e,'Medium')&&pil(e).some(q=>/^Pergi ke/.test(q.label))&&pil(e).some(q=>/^Bicara dengan/.test(q.label)));
 ok('Dunia kecil: menu tempat dibatasi maks 3 tampil biasa',pil(e).filter(q=>/^Pergi ke/.test(q.label)&&!q.lapis).length<=3);
 const ber=['Bicara dengan'];const adaBicara=kl(e,'Bicara dengan');
 ok('Dunia kecil: bicara membuka menu NIAT (bukan kalimat) dari data',adaBicara&&['Bertanya','Membujuk','Mengancam','Menyerang'].some(n=>pil(e).some(q=>q.label===n)));
 {const mb=pil(e).find(q=>q.label==='Membujuk');const per=stat(e,'tokoh.'+stat(e,'sasaran')+'.percaya');ok('Dunia kecil: Membujuk terkunci dengan alasan bila belum cukup percaya (syarat dari data)',!!mb&&(per>=2?!mb.nonaktif:mb.nonaktif===true&&/Butuh percaya 2/.test(mb.alasan)),JSON.stringify(mb));}
 kl(e,'Bertanya');const u1=stat(e,'ucapan');
 ok('Dunia kecil: jawaban dirakit dari potongan, tanpa # tersisa',typeof u1==='string'&&u1.length>6&&!u1.includes('#'),u1);
 /* dua benih = dua dunia berbeda */
 const w=(b)=>{const x=mulai(b);return ['berani','hangat','di'].map(k=>['rani','budi','dika'].map(i=>stat(x,'tokoh.'+i+'.'+k)).join(',')).join('|')+'|'+stat(x,'tempat.dermaga.buka')+stat(x,'tempat.bukit.buka')};
 ok('Dunia kecil: benih sama = dunia sama; benih beda = dunia beda',w(3)===w(3)&&new Set([1,2,3,4,5,6].map(w)).size>=4);
 /* tumbang 3 kali = mati permanen, lalu tak bisa diajak bicara lagi */
 const h=mulai(5);kl(h,'Hard');const d=h.inti.tampilan().elemen.find(q=>/Bicara dengan/.test(q.label)&&q.jenis==='pilihan');
 if(d){h.inti.kirim({aksi:'pilih',id:d.id});const s=stat(h,'sasaran');for(let i=0;i<30&&stat(h,'tokoh.'+s+'.hidup')===1;i++)kl(h,'Menyerang');
  ok('Dunia kecil: tumbang 3 kali lalu mati permanen',stat(h,'tokoh.'+s+'.tumbang')>=3&&stat(h,'tokoh.'+s+'.hidup')===0);
  ok('Dunia kecil: tokoh yang gugur tidak lagi menawarkan niat',!pil(h).some(q=>q.label==='Bertanya'));
  ok('Dunia kecil: permusuhan melewati ambang memunculkan sesuatu (hard)',stat(h,'muncul')===1&&stat(h,'musuhPersen')>=stat(h,'ambang'));
 } else ok('Dunia kecil: ada tokoh di balai pada benih 5',false);
}
/* 30. Aksi terkunci: tawarkan ... buka <syarat> "Label" terkunci "Alasan" */
{const awal='kepercayaan = 1\ndaftar.a.nama = "Satu"\ndaftar.a.min = 0\ndaftar.b.nama = "Dua"\ndaftar.b.min = 3\ndaftar.c.nama = "Tiga"\ndaftar.c.min = 3\ndaftar.c.ada = 0\ndaftar.a.ada = 1\ndaftar.b.ada = 1\nhasil = ""';
 const kode='tawarkan daftar.* jika @.ada == 1 buka @.min <= kepercayaan utamakan @.min "{@.nama}" terkunci "Butuh {@.min}" {\n  hasil = @nama\n}';
 const e=main(buat(awal,kode));ok('Terkunci: tersusun tanpa galat',e.err.length===0,JSON.stringify(e.err));
 const pl=()=>e.inti.tampilan().elemen.filter(q=>q.jenis==='pilihan'&&/^(Satu|Dua|Tiga)$/.test(q.label));
 let p=pl();
 ok('Terkunci: yang gagal "jika" tak tampil, yang gagal "buka" tampil nonaktif dengan alasan',p.length===2&&p[0].label==='Satu'&&!p[0].nonaktif&&p[1].label==='Dua'&&p[1].nonaktif===true&&p[1].alasan==='Butuh 3',JSON.stringify(p));
 ok('Terkunci: klik pada yang terkunci ditolak',e.inti.kirim({aksi:'pilih',id:p[1].id})===false&&stat(e,'hasil')==='');
 e.inti.status.tulis('kepercayaan',3);p=pl();
 ok('Terkunci: setelah syarat terpenuhi langsung aktif dan bisa diklik',p.every(q=>!q.nonaktif&&!q.alasan));
 e.inti.kirim({aksi:'pilih',id:p.find(q=>q.label==='Dua').id});ok('Terkunci: efek berjalan setelah dibuka ('+stat(e,'hasil')+')',stat(e,'hasil')==='b');
 const bad=main(buat(awal,'tawarkan daftar.* buka "Label"'));ok('Terkunci: sintaks salah memberi pesan',bad.err.length>0);
}
/* 31. Pembangun editor (ide-pembangun.js): kode yang disusun formulir harus benar dan bisa dijalankan */
{const pb=vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/ide/ide-pembangun.js'),'utf8')+';({pbSusunMenu,pbSusunKalimat,pbSlot})',{});
 const m=pb.pbSusunMenu({k:'daftar',label:'{@.nama}',jika:'@.ada == 1',buka:'@.min <= kepercayaan',alasan:'Butuh {@.min}',urut:'@.min',maks:'3',efek:'hasil = @nama\npancar x'});
 ok('Pembangun menu: bentuk kode',m==='tawarkan daftar.* jika @.ada == 1 buka @.min <= kepercayaan utamakan @.min maks 3 "{@.nama}" terkunci "Butuh {@.min}" {\n  hasil = @nama\n  pancar x\n}',m);
 ok('Pembangun menu: hanya label saja juga sah',pb.pbSusunMenu({k:'d',label:'{@.nama}'})==='tawarkan d.* "{@.nama}"');
 ok('Pembangun menu: tanda kutip di label tidak merusak',!/""/.test(pb.pbSusunMenu({k:'d',label:'a"b'}))&&pb.pbSusunMenu({k:'d',label:'a"b'}).includes("a'b"));
 const awal='kepercayaan = 3\nhasil = ""\nucapan = ""\nwaktu = 0\ndaftar.a.nama = "Satu"\ndaftar.a.min = 0\ndaftar.a.ada = 1\ndaftar.b.nama = "Dua"\ndaftar.b.min = 5\ndaftar.b.ada = 1\nk.s.k1.teks = "A"\nk.s.k1.terakhir = -99\nk.s.k2.teks = "B"\nk.s.k2.terakhir = -99';
 const kal=pb.pbSusunKalimat({hasil:'ucapan',teks:'#s#',akar:'k',skor:'',ulang:true,penanda:'terakhir',hitung:'waktu'});
 ok('Pembangun kalimat: bentuk kode',kal==='ucapan = rakit("#s#", k : jepit((waktu - @.terakhir - 1) / 3, 0.001, 1) tandai terakhir = waktu)',kal);
 ok('Pembangun kalimat: tanpa anti-ulang dan dengan skor',pb.pbSusunKalimat({hasil:'u',teks:'#a#',akar:'k',skor:'@.w',ulang:false})==='u = rakit("#a#", k : @.w)');
 ok('Pembangun: daftar slot',JSON.stringify(pb.pbSlot('#sapa# dan #isi|kapital#, #sapa#'))==='["sapa","isi"]');
 const e=main(buat(awal,m+'\nsaat langkah {\n  '+kal+'\n  waktu + 1\n}'));
 ok('Pembangun: kode hasil formulir tersusun dan dimainkan tanpa galat',e.err.length===0,JSON.stringify(e.err));
 if(e.inti){const pl=e.inti.tampilan().elemen.filter(q=>q.jenis==='pilihan');
  ok('Pembangun: menu hasil formulir berfungsi (Dua terkunci karena butuh 5, alasan tampil)',pl.some(q=>q.label==='Dua'&&q.nonaktif&&q.alasan==='Butuh 5')&&pl.some(q=>q.label==='Satu'&&!q.nonaktif),JSON.stringify(pl));
  e.inti.pancar('langkah');ok('Pembangun: kalimat hasil formulir terisi',['A','B'].includes(stat(e,'ucapan')))}
}
/* 32. Pola konsep game dari primitif umum (tanpa fitur khusus): sampel unik berbenih, pohon cabang, muatan fisik, waktu nyata */
{/* a. 3 dari 15 unik per benih */
 const awalB=(b)=>'benih = '+b+'\nn = 0\n'+Array.from({length:15},(_,i)=>`boss.b${i+1}.aktif = 0`).join('\n');
 const kB='saat mulai {\n  ulang 3 kali {\n    dipilih = pilihAcak(boss.* : 1 - @.aktif)\n    boss[dipilih].aktif = 1\n  }\n  n = jumlah(boss.* : @.aktif)\n}';
 const pola=(b)=>{const e=main(buat(awalB(b),kB));return Array.from({length:15},(_,i)=>stat(e,'boss.b'+(i+1)+'.aktif')).join('')+':'+stat(e,'n')};
 const r=[...Array(25)].map((_,i)=>pola(i+1));
 ok('Pola: 3 boss unik dari 15 per benih, selalu tepat 3',r.every(x=>x.endsWith(':3')),r.slice(0,3).join(' '));
 ok('Pola: benih sama = boss sama; benih beda = ragam',pola(9)===pola(9)&&new Set(r).size>=20);
 /* b. pohon role: tiap simpul punya induk dan tingkat; menu hanya menawarkan anak dari role sekarang, terkunci bila level kurang */
 let aw='lv = 2\nsekarang = "akar"\nhasil = ""\nrole.akar.induk = ""\nrole.akar.tingkat = 0\nrole.akar.nama = "Akar"\n';
 for(let t=1;t<=3;t++)for(let c=1;c<=3;c++){const id='r'+t+c;const ind=t===1?'akar':'r'+(t-1)+c;aw+=`role.${id}.induk = "${ind}"\nrole.${id}.tingkat = ${t}\nrole.${id}.nama = "Cabang ${id}"\n`}
 const kP='tawarkan role.* jika @.induk == sekarang buka @.tingkat * 2 <= lv utamakan @.tingkat "Jadi {@.nama}" terkunci "Butuh level {@.tingkat}" {\n  sekarang = @nama\n  hasil = @.nama\n}';
 const eP=main(buat(aw,kP));ok('Pohon role: tersusun',eP.err.length===0,JSON.stringify(eP.err));
 if(eP.inti){const pl=()=>eP.inti.tampilan().elemen.filter(q=>q.jenis==='pilihan'&&/^Jadi/.test(q.label));
  const pAkar=pl();ok('Pohon role: hanya satu anak akar? (cabang r11 saja, karena induk tingkat 1 = akar untuk r11,r12,r13)',pAkar.length===3&&pAkar.every(q=>!q.nonaktif),JSON.stringify(pAkar.map(q=>q.label)));
  eP.inti.kirim({aksi:'pilih',id:pAkar[0].id});const p2=pl();
  ok('Pohon role: setelah naik, hanya anak role itu tampil dan terkunci karena butuh level (tingkat 2 butuh 4 > 2)',p2.length===1&&p2[0].nonaktif===true&&/Butuh level 2/.test(p2[0].alasan),JSON.stringify(p2));
  eP.inti.status.tulis('lv',4);ok('Pohon role: level naik membuka cabang berikutnya',pl()[0].nonaktif!==true)}
 /* c. muatan fisik: ambil hanya bila total ukuran muat */
 const aI='kapasitas = 10\npesan = ""\nbarang.pedang.ukuran = 6\nbarang.pedang.dibawa = 0\nbarang.perisai.ukuran = 5\nbarang.perisai.dibawa = 0\nbarang.ramuan.ukuran = 1\nbarang.ramuan.dibawa = 0';
 const kI='tawarkan barang.* jika @.dibawa == 0 buka jumlah(barang.* : @.dibawa * @.ukuran) + @.ukuran <= kapasitas "Ambil {@nama}" terkunci "Tidak muat" {\n  @.dibawa = 1\n}';
 const eI=main(buat(aI,kI));ok('Muatan: tersusun',eI.err.length===0,JSON.stringify(eI.err));
 if(eI.inti){const pi=()=>eI.inti.tampilan().elemen.filter(q=>/^Ambil/.test(q.label));const kl=(n)=>{const q=pi().find(x=>x.label==='Ambil '+n);return !!q&&eI.inti.kirim({aksi:'pilih',id:q.id})};
  kl('pedang');const s1=pi();ok('Muatan: setelah pedang (6), perisai (5) tidak muat dan terkunci, ramuan (1) masih muat',s1.find(q=>/perisai/.test(q.label)).nonaktif===true&&!s1.find(q=>/ramuan/.test(q.label)).nonaktif,JSON.stringify(s1));
  ok('Muatan: klik yang tak muat ditolak',kl('perisai')===false&&stat(eI,'barang.perisai.dibawa')===0)}
 {const e0=main(buat('a.nama = "A"\nb.nama = "B"','saat mulai {\n  x = 1\n}'));const ks=e0.inti.status.cocok('*').map(m=>m.kunci||m);ok('Nilai bawaan mesin (_tick, _jam...) tidak ikut kumpulan akar (*): '+JSON.stringify(ks),e0.err.length===0&&ks.length===3&&!ks.some(k=>String(k)[0]==='_'),JSON.stringify(e0.err))}
 /* d. waktu nyata dari host: jadwal dan pemulihan saat ditinggal */
 const aW='buka = 0\nenergi = 2\n';
 const kW='saat sinkron {\n  buka = 0\n  if _jam >= 8 dan _jam < 17 {\n    buka = 1\n  }\n  energi = min(10, energi + _lalu / 60)\n}';
 const eW=main(buat(aW,kW));ok('Waktu nyata: tersusun',eW.err.length===0,JSON.stringify(eW.err));
 if(eW.inti){eW.inti.sinkronWaktu({epoch:1000000,jam:7.5,hari:1});ok('Waktu nyata: sebelum jam 8 tutup, sinkron pertama tidak menambah energi',stat(eW,'buka')===0&&stat(eW,'energi')===2&&stat(eW,'_lalu')===0);
  eW.inti.sinkronWaktu({epoch:1000000+300,jam:12,hari:1});ok('Waktu nyata: siang buka, ditinggal 300 detik memulihkan 5 energi',stat(eW,'buka')===1&&stat(eW,'energi')===7&&stat(eW,'_lalu')===300);
  eW.inti.sinkronWaktu({epoch:1000000+300+99999,jam:22,hari:2});ok('Waktu nyata: malam tutup, energi dibatasi 10',stat(eW,'buka')===0&&stat(eW,'energi')===10);
  const simpan=JSON.parse(JSON.stringify(eW.inti.simpanGame()));const e2=main(buat(aW,kW));e2.inti.muatGame(simpan);e2.inti.sinkronWaktu({epoch:1000000+300+99999+120,jam:22.1,hari:2});
  ok('Waktu nyata: dimuat dari simpanan lalu sinkron tahu lama ditinggal',stat(e2,'_lalu')===120);
  const ep=stat(eW,'_epoch');jalan(()=>eW.inti.sinkronWaktu({epoch:'x'}));ok('Waktu nyata: data tak sah tidak mengubah nilai',stat(eW,'_epoch')===ep)}
}
/* 33. Indeks status: hasil pencarian tetap benar saat tulis, timpa kelompok, hapus, simpan/pulihkan; dan cepat di skala besar */
{const S=M.buatStatus({});
 S.tulis('w.a.x',1);S.tulis('w.a.y',2);S.tulis('w.b.x',3);S.tulis('v.q',9);
 const k=(pola)=>S.cocok(pola).map(m=>m.kunci).join(',');
 ok('Indeks: pola dengan awalan literal',k('w.*.x')==='w.a.x,w.b.x'&&k('w.a.*')==='w.a.x,w.a.y'&&k('*.q')==='v.q'&&k('w.b.x')==='w.b.x');
 S.hapus('w.a');ok('Indeks: hapus kelompok membuang semua anggotanya',k('w.*.x')==='w.b.x'&&k('w.a.*')===''&&S.anak('w').join()==='b');
 S.tulis('w.b',5);ok('Indeks: menimpa kelompok dengan satu nilai membersihkan isinya',k('w.b.*')===''&&k('w.*')==='w.b'&&S.baca('w.b')===5);
 S.tulis('w.c.z',1);
 S.hapus('w.c.z');S.tulis('w.c.z',2);ok('Indeks: tulis ulang kunci yang sama tidak menggandakan anggota',k('w.c.*')==='w.c.z');
 const B=M.buatStatus({});for(let i=0;i<4000;i++){B.tulis('w.m'+i+'.a',i);B.tulis('w.m'+i+'.b',0)}
 const t0=Date.now();let tot=0;for(let i=0;i<2000;i++)tot+=B.cocok('w.m'+(i*7%4000)+'.*').length;
 ok('Indeks: 2000 pencarian satu anggota di 8000 nilai <200 ms ('+(Date.now()-t0)+' ms)',tot===4000&&Date.now()-t0<200);
 const t1=Date.now();for(let i=0;i<200;i++){B.tulis('z.k.a',1);B.hapus('z')}
 ok('Indeks: tulis+hapus kelompok di status besar <200 ms ('+(Date.now()-t1)+' ms)',Date.now()-t1<200);
}
/* 34. Undo bertahap (mulaiCatat/selesaiCatat/urungkan): tepat, tidak memicu aturan "berubah", murah di game besar */
{const e=main(buat('a = 1\nlog = 0\ng.x = 5','saat berubah a {\n  log + 1\n}\nsaat langkah {\n  a + 1\n  g.y = 7\n  hapus g.x\n}'));
 e.inti.mulaiCatat();e.inti.pancar('langkah');const u=e.inti.selesaiCatat();
 const sebelumLog=stat(e,'log');ok('Undo: aksi mengubah nilai, menambah dan menghapus',stat(e,'a')===2&&stat(e,'g.y')===7&&!e.inti.status.ada('g.x')&&sebelumLog===1);
 e.inti.urungkan(u);ok('Undo: semua kembali (a, g.x dipulihkan, g.y hilang)',stat(e,'a')===1&&stat(e,'g.x')===5&&!e.inti.status.ada('g.y'));
 ok('Undo: tidak memicu aturan "berubah" (log '+stat(e,'log')+', kembali ke 0 karena ikut dibatalkan)',stat(e,'log')===0);
 ok('Undo: catatan hanya berisi kunci yang berubah ('+u.ubah.size+')',u.ubah.size===4||u.ubah.size===3);
 let g1='';try{e.inti.urungkan({})}catch(x){g1=x.message}ok('Undo: catatan tak sah ditolak dengan pesan',/tidak sah/.test(g1));
 /* game besar: tiap aksi murah, tidak bergantung ukuran status */
 const aw=Array.from({length:3000},(_,i)=>`w.m${i}.a = ${i%7}\nw.m${i}.b = 0`).join('\n')+'\nx = 0';
 const B=main(buat(aw,'saat langkah {\n  x + 1\n}'));const t0=process.hrtime.bigint();let c=[];for(let i=0;i<300;i++){B.inti.mulaiCatat();B.inti.pancar('langkah');c.push(B.inti.selesaiCatat())}
 const ms=Number(process.hrtime.bigint()-t0)/1e6;ok('Undo: 300 aksi di status 6000 nilai <500 ms ('+ms.toFixed(0)+' ms) dan tiap catatan hanya 1 kunci',ms<500&&c.every(r=>r.ubah.size===1));
 for(let i=0;i<300;i++)B.inti.urungkan(c.pop());ok('Undo: 300 langkah mundur kembali ke awal',stat(B,'x')===0)}
/* 35. Indeks nilai lewat DSL: "untuk setiap A.* jika @.f == nilai" dan kumpulan berfilter cepat dan identik dengan penyaringan penuh */
{const N=3000;const aw=Array.from({length:N},(_,i)=>`w.m${i}.on = ${i%20===0?1:0}\nw.m${i}.m = 0\n`).join('')+'hitung = 0';
 const e=main(buat(aw,'saat tick {\n  untuk setiap w.* jika @.on == 1 dan @.m < 3 {\n    @.m + 1\n  }\n}'));
 const cnt=()=>M.hitung({kumpul:{op:'hitung',pola:'w.*',syarat:{kiri:{dari:'@.on'},op:'==',kanan:1}}},e.inti.status,Math.random);
 ok('Indeks nilai: tersusun',e.err.length===0,JSON.stringify(e.err));
 if(e.inti){const t0=process.hrtime.bigint();for(let i=0;i<5;i++)e.inti.tick(1);const ms=Number(process.hrtime.bigint()-t0)/1e6/5;
  ok('Indeks nilai: tiap anggota aktif naik 3 lalu berhenti, yang lain tak tersentuh',stat(e,'w.m0.m')===3&&stat(e,'w.m20.m')===3&&stat(e,'w.m1.m')===0&&stat(e,'w.m21.m')===0);
  ok('Indeks nilai: detak 3000 anggota (150 aktif) cepat <6 ms/detak ('+ms.toFixed(2)+' ms)',ms<6);
  ok('Indeks nilai: banyak(w.* dengan @.on == 1) = 150',cnt()===150);
  e.inti.status.tulis('w.m1.on',1);e.inti.status.hapus('w.m20');
  ok('Indeks nilai: ikut berubah saat nilai ditulis dan anggota dihapus (150+1-1)',cnt()===150);
  e.inti.mulaiCatat();e.inti.status.tulis('w.m2.on',1);const u=e.inti.selesaiCatat();const sesudah=cnt();e.inti.urungkan(u);
  ok('Indeks nilai: tetap benar setelah urungkan ('+sesudah+' lalu '+cnt()+')',sesudah===151&&cnt()===150)}
 /* anggota tanpa bidang: indeks mundur ke penyaringan penuh, hasil tetap benar */
 const e2=main(buat('w.a.on = 1\nw.b.m = 0','saat mulai {\n  x = 1\n}'));let r2=-1,pesan='';try{r2=M.hitung({kumpul:{op:'hitung',pola:'w.*',syarat:{kiri:{dari:'@.on'},op:'==',kanan:1}}},e2.inti.status,Math.random)}catch(x){pesan=x.message}
 ok('Indeks nilai: anggota tanpa bidang tidak merusak hasil ('+r2+' '+pesan.slice(0,40)+')',r2===1||pesan.length>0);
}
/* 28. rakit + tandai: anti-ulang (potongan yang baru dipakai turun skornya) */
{const awal='waktu = 0\nhasil = ""\n'+['k1:A','k2:B','k3:C','k4:D'].map(x=>{const[k,v]=x.split(':');return `kamus.s.${k}.teks = "${v}"\nkamus.s.${k}.terakhir = -99`}).join('\n');
 const kode='saat langkah {\n  hasil = rakit("#s#", kamus : jepit((waktu - @.terakhir - 1) / 3, 0.001, 1) tandai terakhir = waktu)\n  waktu + 1\n}';
 const e=main(buat(awal,'',{files:[{id:'f',name:'f',mode:'tiap',code:kode,folder:null}]}));
 ok('rakit tandai: tersusun tanpa galat',e.err.length===0,JSON.stringify(e.err));
 const o=[];for(let i=0;i<12;i++){e.inti.pancar('langkah');o.push(stat(e,'hasil'))}
 let dekat=0;for(let i=1;i<o.length;i++)if(o[i]===o[i-1])dekat++;
 ok('rakit tandai: potongan sama jarang muncul berturut-turut ('+o.join('')+')',dekat===0);
 ok('rakit tandai: keempat potongan ikut terpakai',new Set(o).size===4);
 ok('rakit tandai: bidang terakhir benar-benar ditulis',['k1','k2','k3','k4'].some(k=>stat(e,'kamus.s.'+k+'.terakhir')>=0));
 /* di tampilan (baca-saja) tandai harus ditolak dengan pesan jelas */
 const M=vm.runInContext('Mesin',ctx);const V=M.buatStatus({kamus:{s:{a:{teks:'A',t:0}}}});
 const ro={baca:k=>V.baca(k),ada:k=>V.ada(k),cocok:V.cocok};
 let pesan='';try{M.hitung({rakit:{teks:'#s#',akar:'kamus',tandai:{bidang:'t',nilai:1}}},ro,Math.random)}catch(x){pesan=String(x.message||x)}
 ok('rakit tandai: ditolak pada status baca-saja ('+pesan.slice(0,50)+')',/tandai/.test(pesan));
}
/* 29. Dunia kecil: ingatan (dendam) lewat slot kenang yang dibuka oleh skor, bukan kode khusus */
{const cerita=()=>JSON.parse(vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/demo-dunia.js'),'utf8')+';DEMO_DUNIA'));
 const pil=(x)=>x.inti.tampilan().elemen.filter(q=>q.jenis==='pilihan');
 const kl=(x,sub)=>{const el=pil(x).find(q=>q.label.includes(sub));return !!el&&x.inti.kirim({aksi:'pilih',id:el.id})};
 const e=main(cerita());kl(e,'Medium');
 const d=pil(e).find(q=>/Bicara dengan/.test(q.label));
 if(d){e.inti.kirim({aksi:'pilih',id:d.id});const s=stat(e,'sasaran');
  let adaAwal=false;for(let i=0;i<6;i++){kl(e,'Bertanya');if(/lupa|Ingat/.test(stat(e,'ucapan')))adaAwal=true}
  ok('Dunia kecil: tanpa dendam tak ada kenangan di ucapan',!adaAwal&&stat(e,'tokoh.'+s+'.dendam')===0);
  let kenang=false;for(let i=0;i<4&&stat(e,'tokoh.'+s+'.hidup')===1;i++){kl(e,'Mengancam');kl(e,'Mengancam')}
  for(let i=0;i<8;i++){kl(e,'Bertanya');if(/lupa|Ingat/.test(stat(e,'ucapan')))kenang=true}
  ok('Dunia kecil: setelah diancam berulang, tokoh menyebut kenangan ('+stat(e,'tokoh.'+s+'.dendam')+')',stat(e,'tokoh.'+s+'.dendam')>=2&&kenang,stat(e,'ucapan'));
  ok('Dunia kecil: ucapan tanpa # sisa',!String(stat(e,'ucapan')).includes('#'));
 } else ok('Dunia kecil: ada tokoh untuk diajak bicara',false);
}
/* 36. Pembangun bisa MENGUBAH: kode yang dibuat formulir dibaca kembali menjadi isian yang sama (bolak-balik), dan kursor menemukan pernyataannya */
{const pb=vm.runInNewContext(fs.readFileSync(path.join(akar,'editor/ide/ide-pembangun.js'),'utf8')+';({pbSusunMenu,pbSusunKalimat,pbUraiMenu,pbUraiKalimat,pbCariBlok})',{});
 let sd=11;const rn=()=>(sd=(sd*1103515245+12345)&0x7fffffff)/0x7fffffff,pk=a=>a[Math.floor(rn()*a.length)];
 const ex=['@.aktif == 1','@.nama == "Budi"','@.min <= tokoh[sasaran].percaya','jumlah(a.* : @.b) > 2 dan @.x != "a b"','@.x'];
 const nm=f=>JSON.stringify({k:f.k,label:String(f.label).replace(/"/g,"'").trim(),jika:(f.jika||'').trim(),buka:(f.buka||'').trim(),alasan:f.buka&&f.buka.trim()?(f.alasan||'').trim():'',urut:(f.urut||'').trim(),maks:+f.maks>0?String(Math.floor(+f.maks)):'',efek:String(f.efek||'').split('\n').map(x=>x.trim()).filter(Boolean).join('\n')});
 let salahM=0,salahK=0;
 for(let i=0;i<2000;i++){const f={k:pk(['tempat','tokoh','a.b']),label:pk(['{@.nama}','Pergi ke {@.nama}','Pilih "ini"','x']),jika:rn()<.5?pk(ex):'',buka:rn()<.5?pk(ex):'',alasan:rn()<.5?'Butuh {@.min}':'',urut:rn()<.4?'@.urut':'',maks:rn()<.4?String(1+Math.floor(rn()*5)):'',efek:rn()<.4?pk(['a = 1','a = 1\npancar x','teks = "hi"\nb = @nama']):''};
  const u=pb.pbUraiMenu(pb.pbSusunMenu(f));if(!u||nm(u)!==nm(f))salahM++}
 for(let i=0;i<2000;i++){const f={hasil:pk(['ucapan','a.b']),teks:pk(['#a# #b#.','#s#']),akar:pk(['k','kamus.a']),skor:rn()<.5?pk(['@.w','jepit(@.a, 0, 1) * 2']):'',ulang:rn()<.5,penanda:pk(['terakhir','tt']),hitung:pk(['waktu','t.n'])};
  const u=pb.pbUraiKalimat(pb.pbSusunKalimat(f));const e={hasil:f.hasil,teks:f.teks,akar:f.akar,skor:f.skor,ulang:f.ulang,penanda:f.ulang?f.penanda:'terakhir',hitung:f.ulang?f.hitung:'waktu'};
  if(!u||JSON.stringify(u)!==JSON.stringify(e))salahK++}
 ok('Pembangun ubah: 2000 menu acak dibuat lalu dibaca kembali menjadi isian yang sama',salahM===0,'salah '+salahM);
 ok('Pembangun ubah: 2000 kalimat acak dibuat lalu dibaca kembali menjadi isian yang sama',salahK===0,'salah '+salahK);
 ok('Pembangun ubah: bentuk yang tak dikenal ("lalu ke") ditolak, bukan dirusak',pb.pbUraiMenu('tawarkan a.* "X" lalu ke Rumah')===null&&pb.pbUraiKalimat('u = rakit("#a#", k : @.w tandai t = w)')===null);
 const teks='x = 1\n\ntawarkan tempat.* utamakan @.u maks 2 "Ke {@.nama}" {\n  a = 1\n  b = 2\n}\npancar z\nucapan = rakit("#a#", k)\n';
 const b1=pb.pbCariBlok(teks,teks.indexOf('b = 2')),b2=pb.pbCariBlok(teks,teks.indexOf('ucapan')+3),b3=pb.pbCariBlok(teks,2),b4=pb.pbCariBlok(teks,teks.indexOf('pancar')+2);
 ok('Pembangun ubah: kursor di dalam blok menu multi-baris menemukan seluruh menu (sampai "}")',b1&&b1.jenis==='menu'&&b1.isi.startsWith('tawarkan')&&b1.isi.endsWith('}')&&b1.isi.includes('b = 2'));
 ok('Pembangun ubah: kursor di baris kalimat menemukan rakit; di baris lain tidak menemukan apa-apa',b2&&b2.jenis==='kalimat'&&b2.isi==='ucapan = rakit("#a#", k)'&&b3===null&&b4===null);
 const baru=pb.pbSusunMenu({...pb.pbUraiMenu(b1.isi),maks:'5'});const hasil=teks.slice(0,b1.awal)+baru+teks.slice(b1.akhir);
 ok('Pembangun ubah: mengganti menu hanya mengubah menu itu (baris lain utuh)',hasil.startsWith('x = 1\n\ntawarkan')&&hasil.includes('maks 5')&&hasil.includes('pancar z')&&hasil.endsWith('rakit("#a#", k)\n')&&!hasil.includes('maks 2'));
}
/* 37. Layar sebagai data: skema, pemeriksaan, ikatan nilai (aman), aksi, halaman, penggambar, daftar dari Kumpulan */
{const LP=g('layarPeriksa'),LN=g('layarNilai'),LA=g('layarAksi'),LH=g('layarHalaman'),LHTML=g('layarHTML'),AWAL=g('LAYAR_AWAL'),UR=g('layarUraikan'),SEM=g('layarSemua');
 ok('Layar: templat awal lolos pemeriksaan skema',LP(AWAL).length===0,LP(AWAL).join(' | '));
 ok('Layar: tipe tak dikenal ditolak',LP({a:{akar:{tipe:'skrip'}}}).some(x=>/tipe "skrip"/.test(x)));
 ok('Layar: aksi tak dikenal ditolak, aksi templat ({param.x}) dibolehkan',LP({a:{akar:{tipe:'tombol',label:'x',aksi:{aksi:'hapusSemua'}}}}).length===1&&LP({a:{akar:{tipe:'tombol',label:'x',aksi:{aksi:'{param.aksi}'}}}}).length===0);
 ok('Layar: bukaLayar ke layar yang tidak ada ditolak',LP({a:{akar:{tipe:'tombol',label:'x',aksi:{aksi:'bukaLayar',id:'hilang'}}}}).some(x=>/tidak ada/.test(x)));
 ok('Layar: pakai ke layar yang tidak ada, dan akar kosong, ditolak',LP({a:{pakai:'z'},b:{}}).length===2);
 let dalam={tipe:'teks',teks:'x'};for(let i=0;i<12;i++)dalam={tipe:'kolom',isi:[dalam]};
 ok('Layar: pohon terlalu dalam ditolak',LP({a:{akar:dalam}}).some(x=>/terlalu dalam/.test(x)));
 ok('Layar: terlalu banyak komponen ditolak',LP({a:{akar:{tipe:'kolom',isi:Array.from({length:500},()=>({tipe:'teks',teks:'x'}))}}}).some(x=>/terlalu banyak/.test(x)));
 ok('Layar: daftar tanpa "dari", id layar buruk, perHalaman di luar batas ditolak',LP({a:{akar:{tipe:'daftar',isi:[]}}}).length===1&&LP({'a b':{akar:{tipe:'teks'}}}).length===1&&LP({a:{akar:{tipe:'daftar',dari:'slot',perHalaman:99,isi:[]}}}).length===1);
 ok('Layar: bukan objek / null ditangani tanpa melempar',LP(null).length===0&&LP([]).length===1&&LP({a:5}).length===1);
 const k={baca:p=>({'skor':42,'tokoh.a.nama':'Ani','objek':{x:1}}[p]),param:{judul:'Judul',aksi:'simpan'},halaman:2,jumlahHalaman:3};
 ok('Layar: ikatan nilai: param, halaman, nilai game, anggota daftar',LN('{param.judul} {halaman}/{jumlahHalaman} {skor} {@.a.b}',k,{a:{b:'Z'}})==='Judul 2/3 42 Z'&&LN('{tokoh.a.nama}',k)==='Ani');
 ok('Layar: satu token mengembalikan nilai ASLI (angka tetap angka); hilang menjadi kosong',LN('{skor}',k)===42&&LN('{hilang}',k)===''&&LN('a{hilang}b',k)==='ab');
 ok('Layar: ikatan tidak bisa menembus prototipe/objek',LN('{@.__proto__}',k,{})===''&&LN('{@.constructor}',k,{})===''&&LN('x{objek}y',k)==='xy');
 ok('Layar: aksi: argumen diikat dan angka tetap angka',JSON.stringify(LA({aksi:'simpan',slot:'{@.n}'},k,{n:3}))===JSON.stringify({jenis:'simpan',slot:3}));
 ok('Layar: aksi tak dikenal atau nama dari templat yang salah menjadi null',LA({aksi:'x'},k)===null&&LA({aksi:'{param.judul}'},k)===null&&LA(null,k)===null);
 const h1=LH(12,1,5),h3=LH(12,3,5),h9=LH(12,99,5),h0=LH(0,1,5);
 ok('Layar: halaman dihitung dari data (12 dibagi 5 = 3 halaman; halaman 3 memuat 11..12)',h1.jumlah===3&&h3.dari===11&&h3.sampai===12&&h9.halaman===3&&h0.jumlah===1&&h0.dari===0);
 ok('Layar: pakai + param (simpan dan muat memakai satu layar slot)',UR(AWAL,'simpan').param.aksi==='simpan'&&UR(AWAL,'muat').param.aksi==='muat'&&UR(AWAL,'muat').param.auto===true&&UR(AWAL,'muat').akar===AWAL.slot.akar&&UR({a:{pakai:'a'}},'a')===null);
 /* penggambar */
 const slots=Array.from({length:8},(_,i)=>({nomor:i+1,nama:i===0?'<script>x</script>':'Slot '+(i+1),status:i%2?'Kosong':'',keterangan:'ket',bisa:i%2===0}));
 const kt={baca:()=>undefined,anggota:()=>[],slot:()=>slots,aset:()=>''};
 const r1=LHTML(AWAL,{id:'simpan',param:{},halaman:1},kt),r2=LHTML(AWAL,{id:'simpan',param:{},halaman:2},kt);
 const hitung=(s,re)=>(s.match(re)||[]).length;
 ok('Layar: 8 slot dibagi 6 per halaman = 2 halaman; halaman 1 memuat 6 kartu, halaman 2 memuat 2',hitung(r1.html,/class="card"/g)===6&&hitung(r2.html,/class="card"/g)===2&&r1.halaman.jumlah===2&&/Halaman 2 dari 2/.test(r2.html));
 ok('Layar: teks dari data di-escape (tidak ada <script> mentah)',!/<script/i.test(r1.html)&&/&lt;script&gt;/.test(r1.html));
 ok('Layar: kartu yang tidak aktif tidak punya aksi; hanya komponen luar kartu yang bisa diklik; tidak ada data-a bersarang',hitung(r1.html,/data-a="ly"/g)===r1.meja.length&&!/class="card"[^>]*data-a="ly"[^>]*>(?:(?!<\/div>).)*data-a="ly"/s.test(r1.html)&&r1.meja.length===3+3);
 ok('Layar: permintaan di meja sudah terurai (jenis + slot angka)',r1.meja.some(m=>m.jenis==='simpan'&&m.slot===1)&&r1.meja.some(m=>m.jenis==='halamanSlot'&&m.arah===1)&&r1.meja.some(m=>m.jenis==='tutupLayar'));
 const rm=LHTML(AWAL,{id:'muat',param:{},halaman:1},{...kt,slot:()=>slots.slice(0,2)});
 ok('Layar: layar muat tidak membuat tombol untuk slot kosong (bisa=false)',hitung(rm.html,/class="card"[^>]*opacity:\.55/g)===1);
 ok('Layar: layar yang tidak ada menampilkan pesan, bukan galat',/tidak ditemukan/.test(LHTML(AWAL,{id:'nol',param:{},halaman:1},kt).html));
 /* daftar dari Kumpulan (alamat ber-*): menu apa pun dari data game */
 const e=main(buat('tokoh.a.nama = "Ani"\ntokoh.a.nilai = 3\ntokoh.b.nama = "Budi"\ntokoh.b.nilai = 5\nskor = 7',''));
 const ke={baca:p=>{try{return e.inti.status.baca(p)}catch(_){return undefined}},anggota:pola=>e.inti.status.cocok(pola).map(m=>{const v=e.inti.status.baca(m.kunci),o=v&&typeof v==='object'&&!Array.isArray(v)?v:{nilai:v};return{...o,nama:o.nama!==undefined?o.nama:m.nama,id:m.nama,kunci:m.kunci}}),slot:()=>[],aset:()=>''};
 const lay={t:{akar:{tipe:'jendela',judul:'Tokoh ({skor})',isi:[{tipe:'daftar',dari:'tokoh.*',perHalaman:5,isi:[{tipe:'kartu',aksi:{aksi:'ubahNilai',kunci:'dipilih',nilai:'{@.kunci}'},isi:[{tipe:'teks',teks:'{@.nama}: {@.nilai}'},{tipe:'bar',nilai:'{@.nilai}',maks:10}]}]}]}}};
 const rt=LHTML(lay,{id:'t',param:{},halaman:1},ke);
 ok('Layar: daftar dari Kumpulan game (tokoh.*) menggambar tiap anggota dengan isiannya + bar + judul berikatan nilai',LP(lay).length===0&&/Tokoh \(7\)/.test(rt.html)&&/Ani: 3/.test(rt.html)&&/Budi: 5/.test(rt.html)&&hitung(rt.html,/ly-bar/g)===2&&/width:50\.0%/.test(rt.html),rt.html.slice(0,300));
 ok('Layar: aksi kartu dari data game berisi kunci anggota',rt.meja.length===2&&rt.meja.every(m=>m.jenis==='ubahNilai'&&/^tokoh\./.test(String(m.nilai))));
 ok('Layar: cerita menimpa layar templat per id; layar lain tetap dari templat',SEM({layar:{menu:{akar:{tipe:'jendela',judul:'Milikku',isi:[]}}}}).menu.akar.judul==='Milikku'&&SEM({layar:{menu:{akar:{tipe:'jendela',judul:'Milikku',isi:[]}}}}).muat===AWAL.muat&&SEM({layar:[1]}).menu===AWAL.menu);
}
/* 38. Kontrak renderer: terdaftar, murni, tidak menulis state; mode/orientasi bagian diwarisi dari bab */
{const R=g('RENDERER'),MB=g('modeBagian'),OB=g('orientasiBagian'),RU=g('rendererUntuk'),TATA=g('layarUraikan'),PX=g('layarPeriksa');
 ok('Renderer: teks dan vn terdaftar dengan fungsi awal, gambar, peristiwa',['teks','vn'].every(n=>R[n]&&['awal','gambar','peristiwa'].every(f=>typeof R[n][f]==='function')));
 const s={chapters:[{id:'a',mode:'vn',orientasi:'miring'},{id:'b',parent:'a'},{id:'c',mode:'teks'}]};
 ok('Mode: bawaan teks dan bebas; diwarisi dari bab dan bab induk; bagian menimpa bab',MB(s,{})==='teks'&&OB(s,{})==='bebas'&&MB(s,{chapter:'b'})==='vn'&&OB(s,{chapter:'b'})==='miring'&&MB(s,{chapter:'b',mode:'teks'})==='teks'&&OB(s,{chapter:'a',orientasi:'bebas'})==='bebas'&&MB(s,{chapter:'c'})==='teks');
 ok('Mode: novel = teks; nilai tak dikenal = teks/bebas; komik punya renderer sendiri, rpg jatuh ke renderer teks',MB(s,{mode:'novel'})==='teks'&&MB(s,{mode:'xx'})==='teks'&&OB(s,{orientasi:'xx'})==='bebas'&&RU('komik')===R.komik&&R.komik!==R.teks&&RU('rpg')===R.teks&&RU('vn')===R.vn);
 const beku=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(beku);Object.freeze(o)}return o};
 const k=beku({bagian:{id:'p',awal:true},nomor:2,bisaKembali:true,elemen:[{jenis:'judul',isi:'J'},{jenis:'teks',isi:'Ani: Halo.\nDiam saja.\n\n<b>Akhir</b>'}],tambahan:[],pilihan:[{id:1,label:'Ya',nonaktif:false,alasan:'',lapis:''},{id:2,label:'<img>',nonaktif:true,alasan:'belum',lapis:''}],panggung:{kiri:'x',tengah:'',kanan:''},latar:'bg',latarLama:'',ui:{otomatis:false,lewati:false},gambarHTML:(id,c)=>`<img class="${c}" data-gambar="${id}">`});
 const V=R.vn;let L=beku(V.awal(k,{}));
 const h0=V.gambar(k,L);
 ok('VN: baris pertama punya papan nama, belum ada pilihan, data tidak diubah (masukan dibekukan)',/vn-nama">Ani</.test(h0.html)&&/>Halo\.</.test(h0.html)&&!/class="ch/.test(h0.html)&&h0.tampil.nama==='Ani'&&L.baris===0);
 const l1=V.peristiwa({nama:'ketuk'},k,L).lokal,l2=V.peristiwa({nama:'ketuk'},k,l1).lokal,l3=V.peristiwa({nama:'ketuk'},k,l2).lokal;
 ok('VN: ketuk memajukan baris dan berhenti di baris terakhir',l1.baris===1&&l2.baris===2&&l3.baris===2);
 const h2=V.gambar(k,l2);
 ok('VN: pilihan hanya di baris terakhir; yang terkunci nonaktif tanpa permintaan; label di-escape',/class="ch terkunci" disabled/.test(h2.html)&&h2.permintaan.filter(r=>r.jenis==='pilih').length===1&&!/<img>/.test(h2.html)&&/data-akhir="1"/.test(h2.html));
 ok('VN: lapisan urut latar, figur, efek, antarmuka, atas; figur dari panggung',/vn-l-latar[\s\S]*vn-l-figur[\s\S]*vn-l-efek[\s\S]*vn-l-ui[\s\S]*vn-l-atas/.test(h2.html)&&/vn-figur vn-kiri/.test(h2.html)&&!/vn-figur vn-tengah/.test(h2.html));
 ok('VN: mundur kembali satu baris; di baris pertama meminta undo (aksi bk)',V.peristiwa({nama:'mundur'},k,l2).lokal.baris===1&&JSON.stringify(V.peristiwa({nama:'mundur'},k,L).permintaan)==='[{"jenis":"aksi","aksi":"bk"}]');
 ok('VN: datang dari "mundur" mulai di baris terakhir',V.awal(k,{keAkhir:true}).baris===2);
 ok('VN: nomor meja cocok dengan permintaan di HTML',[...h2.html.matchAll(/data-a="rd" data-id="(\d+)"/g)].map(m=>+m[1]).sort((a,b)=>a-b).join()===h2.permintaan.map((_,i)=>i).join());
 const ht=R.teks.gambar(k,{});
 ok('Teks: judul, teks, pilihan, kembali; semua lewat permintaan (tanpa data-a lain)',/<h2[^>]*>J<\/h2>/.test(ht.html)&&!/data-a="(go|bk|rs)"/.test(ht.html)&&ht.permintaan.map(r=>r.jenis).join()==='aksi,pilih');
 ok('Tata layar: tata sah diterima, salah ditolak; pakai mewarisi tata; bawaan dialog',PX({a:{tata:'penuh',akar:{tipe:'teks'}}}).length===0&&PX({a:{tata:'x',akar:{tipe:'teks'}}}).some(x=>/tata "x"/.test(x))&&TATA({a:{tata:'berlapis',akar:{tipe:'teks'}},b:{pakai:'a'}},'b').tata==='berlapis'&&TATA({a:{tata:'berlapis',akar:{tipe:'teks'}},b:{pakai:'a',tata:'terbagi'}},'b').tata==='terbagi'&&TATA(g('LAYAR_AWAL'),'menu').tata==='dialog'&&TATA(g('LAYAR_AWAL'),'utama').tata==='penuh');
}
console.log(gagal?`\n${gagal} GAGAL`:'\nSemua lulus');process.exit(gagal?1:0);
