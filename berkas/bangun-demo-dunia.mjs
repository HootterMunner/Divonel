/* Membangun editor/demo-dunia.js (cerita contoh "Dunia kecil") dari definisi di bawah. Jalankan: node berkas/bangun-demo-dunia.mjs
   Isi game HANYA ada di berkas contoh; mesin tetap netral. */
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const akar=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const L=[];const n=(k,v)=>L.push(`${k} = ${typeof v==='string'?JSON.stringify(v):v}`);
['benih:7','waktu:0','sekarang:"balai"','lokasiNama:"Balai desa"','sasaran:""','sasaranNama:""','niatDipilih:""','jawab:""','ucapan:"(belum ada)"','dampak:1','ambang:0.5','muncul:0','musuhPersen:0']
  .forEach(x=>{const i=x.indexOf(':');L.push(`${x.slice(0,i)} = ${x.slice(i+1)}`)});
[['balai','Balai desa',0,1],['pasar','Pasar',1,1],['hutan','Hutan',3,1],['dermaga','Dermaga',2,0],['bukit','Bukit',4,1]].forEach(([id,nama,dekat,buka])=>{n(`tempat.${id}.nama`,nama);n(`tempat.${id}.dekat`,dekat);n(`tempat.${id}.buka`,buka)});
[['rani','Rani'],['budi','Budi'],['dika','Dika']].forEach(([id,nama])=>{
  n(`tokoh.${id}.nama`,nama);n(`tokoh.${id}.di`,'balai');['hp:10','tumbang:0','hidup:1','percaya:3','marah:2','berani:5','hangat:5','musuh:0','dendam:0'].forEach(x=>{const[k,v]=x.split(':');n(`tokoh.${id}.${k}`,+v)})});
/* niat pemain: label, syarat kepercayaan minimal, urutan tampil, dampak ke kepercayaan (dp), marah (dm), kerusakan (dmg) */
[['tanya','Bertanya',0,3,0.5,0,0,0],['bujuk','Membujuk',2,2,1.5,-0.5,0,0],['ancam','Mengancam',0,1,-1,2.5,0,0.5],['serang','Menyerang',0,0,-2,3,4,1]].forEach(([id,label,min,urut,dp,dm,dmg,dd])=>{n(`niat.${id}.dd`,dd);
  n(`niat.${id}.label`,label);n(`niat.${id}.min`,min);n(`niat.${id}.urut`,urut);n(`niat.${id}.dp`,dp);n(`niat.${id}.dm`,dm);n(`niat.${id}.dmg`,dmg)});
/* reaksi: a=dasar, p=percaya, m=marah, b=berani, h=hangat, lalu bobot per niat (kolom bernama sama dengan niat) */
[['terbuka',0,0.3,-0.4,0,0.2,1.5,2,-6,-8],['waspada',1.5,-0.1,0.1,0,-0.1,1,1.5,1,0.5],['marah',0,-0.5,0.7,0.3,-0.2,-0.5,-1,3.5,4],['takut',0,-0.2,0.3,-0.6,0,0,0,1.5,2.5]].forEach(([id,a,p,m,b,h,tanya,bujuk,ancam,serang])=>{
  Object.entries({a,p,m,b,h,tanya,bujuk,ancam,serang}).forEach(([k,v])=>n(`reaksi.${id}.${k}`,v))});
/* kamus kecil: potongan pendek bertanda reaksi (0 = tak pernah dipakai pada reaksi itu) */
const kam=(slot,daftar)=>daftar.forEach(([teks,t,w,m,k],i)=>{const a=`kamus.${slot}.k${i+1}`;n(a+'.teks',teks);n(a+'.terbuka',t);n(a+'.waspada',w);n(a+'.marah',m);n(a+'.takut',k);n(a+'.terakhir',-99);n(a+'.ambang',0)});
/* kenangan: baru boleh dipakai bila dendam tokoh itu mencapai ambang potongan (ambang dibaca skor, bukan kode khusus) */
[['Aku belum lupa kau pernah menyerangku.',0,1,1,1,2],['Ingat, kau pernah menyakitiku.',0,1,1,1,3]].forEach(([teks,t,w,m,k,amb],i)=>{const a=`kamus.kenang.k${i+1}`;n(a+'.teks',' '+teks);n(a+'.terbuka',t);n(a+'.waspada',w);n(a+'.marah',m);n(a+'.takut',k);n(a+'.terakhir',-99);n(a+'.ambang',amb)});
kam('sapa',[['Hmm,',0,1,0,0],['Oh,',1,0,0,0],['Hei,',1,0,0,0],['Cukup!',0,0,1,0],['Eh... ',0,0,0,1],['Dengar,',0,1,1,0],['Ya,',1,1,0,0]]);
kam('inti',[['aku senang kamu bertanya',1,0,0,0],['silakan, aku jawab semampuku',1,0,0,0],['kenapa kamu ingin tahu soal itu',0,1,0,0],['aku belum yakin bisa percaya padamu',0,1,0,0],['jangan ganggu aku lagi',0,0,1,0],['kamu sudah keterlaluan',0,0,1,0],['tolong, jangan lukai aku',0,0,0,1],['aku tidak tahu apa-apa, sungguh',0,1,0,1],['kita bisa bicara baik-baik',1,0,0,0]]);
const kode=`// DUNIA KECIL (contoh). Mesin tidak mengenal "tokoh", "niat", atau "reaksi": semuanya hanya nama di Nilai awal dan skrip ini.
saat mulai {
  // dunia berbeda per benih: tempat tertentu terbuka atau tidak, tokoh punya sifat dan tempat acak
  tempat.dermaga.buka = acak(0, 1)
  tempat.bukit.buka = acak(0, 1)
  untuk setiap tokoh.* {
    @.berani = acak(1, 9)
    @.hangat = acak(1, 9)
    @.di = pilihAcak(tempat.* : @.buka)
  }
}
// Pemain memilih NIAT (bukan kalimat). Reaksi tokoh dipilih berskor dari sifat, perasaan, dan niat; kalimat dirakit dari potongan kecil.
saat bicara {
  jawab = pilihAcak(reaksi.* : maks(0.05, @.a + @.p * tokoh[sasaran].percaya + @.m * tokoh[sasaran].marah + @.b * tokoh[sasaran].berani + @.h * tokoh[sasaran].hangat + @[niatDipilih]))
  ucapan = rakit("#sapa# #inti#.#kenang#", kamus : @[jawab] * jepit((waktu - @.terakhir) / 4, 0.1, 1) * jepit(tokoh[sasaran].dendam - @.ambang + 1, 0, 1) tandai terakhir = waktu)
  waktu + 1
  tokoh[sasaran].percaya = jepit(tokoh[sasaran].percaya + niat[niatDipilih].dp * dampak, 0, 10)
  tokoh[sasaran].marah = jepit(tokoh[sasaran].marah + niat[niatDipilih].dm * dampak, 0, 10)
  tokoh[sasaran].hp = tokoh[sasaran].hp - niat[niatDipilih].dmg * dampak
  tokoh[sasaran].dendam = tokoh[sasaran].dendam + niat[niatDipilih].dd * dampak
  if tokoh[sasaran].hp <= 0 {
    pancar tumbang
  }
}
// Tumbang maksimal 3 kali; yang ketiga mati permanen.
saat tumbang {
  tokoh[sasaran].tumbang + 1
  tokoh[sasaran].hp = 10
  ucapan = "(tumbang)"
  if tokoh[sasaran].tumbang >= 3 {
    tokoh[sasaran].hidup = 0
    ucapan = "(gugur untuk selamanya)"
  }
}
// Permusuhan dihitung ulang tiap detak; bila persentase tokoh yang memusuhi melewati ambang, sesuatu menampakkan diri.
saat tick {
  untuk setiap tokoh.* {
    @.marah = maks(0, @.marah - 0.5)
    if @.percaya < 1.5 {
      @.musuh = 1
    } else {
      @.musuh = 0
    }
  }
  musuhPersen = jumlah(tokoh.* : @.musuh) / banyak(tokoh.*)
}
saat tick jika musuhPersen >= ambang dan muncul == 0 {
  pancar tampak
}
saat tampak {
  muncul = 1
}
`;
const menuKode=`// Menu dibuat dari data (bukan ditulis satu per satu):
teks "Sesuatu yang dingin dan tak berwajah kini menampakkan diri di antara warga. Para tokoh menjauh darimu." if muncul == 1
tawarkan tempat.* jika @.buka == 1 utamakan 10 - @.dekat maks 3 "Pergi ke {@.nama}" {
  sekarang = @nama
  lokasiNama = @.nama
}
tawarkan tokoh.* jika @.hidup == 1 dan @.di == sekarang "Bicara dengan {@.nama}" lalu ke Bicara {
  sasaran = @nama
  sasaranNama = @.nama
  ucapan = "(belum ada)"
}`;
const bicaraKode=`tawarkan niat.* jika tokoh[sasaran].hidup == 1 buka @.min <= tokoh[sasaran].percaya utamakan @.urut maks 4 "{@.label}" terkunci "Butuh percaya {@.min}" {
  niatDipilih = @nama
  pancar bicara
}`;
const S={version:'1.2',title:'Contoh Dunia kecil: menu dari data, dialog dari potongan',author:'Contoh',
 description:'Irisan vertikal: dunia berbeda per benih, tokoh dengan sifat, menu NIAT yang dibuat dari data, jawaban dari reaksi berskor + kalimat dirakit, tumbang 3 kali, dan ambang permusuhan. Mesin tetap netral.',
 awal:L.join('\n'),chapters:[{id:'c1',title:'Dunia kecil'}],folders:[{id:'fk',name:'Aturan',parent:null}],
 files:[{id:'f_dunia',name:'dunia-kecil',folder:'fk',mode:'tiap',lib:false,code:kode},{id:'f_menu',name:'menu-desa',folder:'fk',mode:'biasa',lib:false,code:menuKode},{id:'f_niat',name:'menu-niat',folder:'fk',mode:'biasa',lib:false,code:bicaraKode}],
 passages:[
  {id:'awal',title:'Awal',chapter:'c1',x:40,y:40,start:true,content:'Pilih seberapa kuat tiap tindakanmu merambat ke dunia. Mudah dan medium terasa terkendali; hard kacau dan setiap tindakan berdampak nyata.',
   choices:[{id:'m1',text:'Mudah (terkendali)',to:'desa',syarat:'',efek:'dampak = 0.6; ambang = 0.7'},{id:'m2',text:'Medium',to:'desa',syarat:'',efek:'dampak = 1; ambang = 0.5'},{id:'m3',text:'Hard (kacau, berdampak nyata)',to:'desa',syarat:'',efek:'dampak = 1.6; ambang = 0.3'}]},
  {id:'desa',title:'Desa',chapter:'c1',x:380,y:40,refs:['f_menu'],content:'Kamu berada di {lokasiNama}.\n\nUcapan terakhir: {ucapan}',choices:[{id:'d1',text:'Baca penjelasan',to:'info',syarat:'',efek:''}]},
  {id:'bicara',title:'Bicara',chapter:'c1',x:720,y:40,content:'Kamu berbicara dengan {sasaranNama}.\n\n{ucapan}',choices:[{id:'k1',text:'Kembali',to:'desa',syarat:'',efek:''}],refs:['f_niat']},
  {id:'info',title:'Penjelasan',chapter:'c1',x:380,y:260,content:'Contoh ini adalah irisan vertikal dari potongan umum mesin: dunia dari benih (acak berbenih + kumpulan), menu dibuat dari data ("tawarkan"), reaksi dipilih berskor dari sifat dan perasaan, kalimat dirakit dari potongan kecil ("rakit"), dan ambang permusuhan dihitung dari seluruh kumpulan. Ganti angka di Nilai awal atau tambah potongan di kamus, lalu coba lagi. Buka panel "Alasan di balik pilihan" untuk melihat kenapa suatu reaksi dipilih.',choices:[{id:'i1',text:'Kembali',to:'desa',syarat:'',efek:''}]}]};
fs.writeFileSync(path.join(akar,'editor/demo-dunia.js'),`/* ═══ editor/demo-dunia.js — cerita contoh "Dunia kecil" (dihasilkan oleh berkas/bangun-demo-dunia.mjs; jangan sunting tangan) ═══ */\nconst DEMO_DUNIA=${JSON.stringify(JSON.stringify(S,null,1))};\n`);
console.log('ok',L.length,'baris nilai awal');
