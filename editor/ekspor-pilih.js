/* ═══ editor/ekspor-pilih.js — ekspor sebagian: pilih bab, tingkat kesulitan, skrip global, Nilai awal, dan layar yang ikut ke hasil; anggaran ukuran total ═══
   Hasil ekspor tidak boleh memuat isi yang tidak dipilih: bagian, pilihan yang menuju ke sana, skrip milik bagian itu, dan aset yang hanya dipakai di sana.
   Nilai awal dan layar ikut secara bawaan dan bisa dicabut; baris di dalamnya yang menyebut isi bab yang tidak ikut diperingatkan.
   Tingkat kesulitan = kelompok di dalam Kumpulan "tingkat" (tingkat.<nama>.<parameter>). Tingkat yang tidak dicentang dibuang dari Nilai awal, begitu juga
   pilihan yang memilihnya (menyebut tingkat.<nama>, atau mengisi <nama> ke nilai yang dipakai sebagai tingkat[...]). Rujukan lain yang tersisa diperingatkan.
   Berlaku untuk Game (.html) dan Paket (.zip), bukan cadangan .json. Hanya editor. */
const ekKosong=id=>({id,bab:new Set(),skrip:new Set(),tingkat:new Set(),tanpaAwal:false,tanpaLayar:false});
let ekPilih=ekKosong(null);
const ekMulai=id=>{if(ekPilih.id!==id)ekPilih=ekKosong(id)};
const ekAktif=s=>ekPilih.id===s.id&&!!(ekPilih.bab.size||ekPilih.skrip.size||ekPilih.tingkat.size||ekPilih.tanpaAwal||ekPilih.tanpaLayar);
const ekTingkat=s=>kmAnak(kmRows(s),'tingkat').filter(x=>x.grup).map(x=>x.nama);
const ekAman=t=>String(t).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const ekJalurTingkat=L=>new RegExp(`(?<![\\p{L}\\p{N}_.])tingkat\\.${ekAman(L)}(?![\\p{L}\\p{N}_])`,'u');
/* Semua teks cerita yang bisa merujuk nilai (dipakai untuk mencari nama nilai pemilih tingkat). */
const ekSemuaTeks=x=>[x.awal,...(x.passages||[]).flatMap(p=>[p.content,p.masuk,p.kode,p.js,...(p.choices||[]).flatMap(c=>[c.text,c.syarat,c.efek])]),...(x.files||[]).map(f=>f.code),x.layar?JSON.stringify(x.layar):''].filter(Boolean).join('\n');
/* Nama nilai yang memilih tingkat: dipakai sebagai tingkat[nama]. */
const ekPemilih=x=>[...new Set([...ekSemuaTeks(x).matchAll(/(?<![\p{L}\p{N}_.])tingkat\[\s*([\p{L}_][\p{L}\p{N}_.]*)\s*\]/gu)].map(m=>m[1]))];
/* Pilihan yang memilih tingkat yang tidak ikut: [{p, c}]. */
function ekPilihanTingkat(passages,buang,pemilih){
  if(!buang.size)return[];
  const jalur=[...buang].map(ekJalurTingkat),isi=pemilih.flatMap(v=>[...buang].map(L=>new RegExp(`^\\s*${ekAman(v)}\\s*=\\s*"?${ekAman(L)}"?\\s*$`,'u')));
  const kena=c=>jalur.some(r=>r.test((c.syarat||'')+'\n'+(c.efek||'')))||String(c.efek||'').split(/[\n;{}]/).some(b=>isi.some(r=>r.test(b)));
  return passages.flatMap(p=>(p.choices||[]).filter(kena).map(c=>({p,c})));
}
const ekKunciBab=s=>{const ada=new Set((s.chapters||[]).map(c=>c.id));return p=>ada.has(p.chapter)?p.chapter:''};
const ekSkripGlobal=s=>(s.files||[]).filter(f=>mode(f)!=='biasa');
function potongCerita(x,buangBab,buangSkrip,opsi={}){
  const kunci=ekKunciBab(x),s=JSON.parse(JSON.stringify(x));
  const tinggal=s.passages.filter(p=>!buangBab.has(kunci(p)));
  if(!tinggal.length)throw new Error('Pilih minimal satu bab yang berisi bagian.');
  const ids=new Set(tinggal.map(p=>p.id)),semua=new Set(s.passages.map(p=>p.id));
  tinggal.forEach(p=>{p.choices=(p.choices||[]).filter(c=>!c.to||ids.has(c.to)||!semua.has(c.to))});
  if(!tinggal.some(p=>p.start))tinggal[0].start=true;
  const buangTingkat=opsi.tingkat&&opsi.tingkat.size?opsi.tingkat:null;
  if(buangTingkat){
    const ada=ekTingkat(x);if(ada.length&&ada.every(L=>buangTingkat.has(L)))throw new Error('Pilih minimal satu tingkat kesulitan.');
    const pil=new Set(ekPilihanTingkat(tinggal,buangTingkat,ekPemilih(x)).map(v=>v.c));
    tinggal.forEach(p=>{p.choices=p.choices.filter(c=>!pil.has(c))});
    kmSimpan(s,kmRows(s).filter(r=>!(r.n&&[...buangTingkat].some(L=>kmDi(r,'tingkat.'+L)))));
  }
  const files=(s.files||[]).filter(f=>!buangSkrip.has(f.id)&&(mode(f)!=='biasa'||tinggal.some(p=>terhubung(f,p))));
  const fid=new Set(files.map(f=>f.id));
  tinggal.forEach(p=>{if(p.refs)p.refs=p.refs.filter(r=>fid.has(r))});
  const folderPakai=new Set();files.forEach(f=>{let k=f.folder,n=0;while(k&&n++<40){folderPakai.add(k);k=((s.folders||[]).find(v=>v.id===k)||{}).parent}});
  const bab=(s.chapters||[]).filter(c=>!buangBab.has(c.id));
  bab.forEach(c=>{if(c.parent&&buangBab.has(c.parent))c.parent=null});
  /* hanya bidang yang dipakai game: bidang editor lain tidak ikut */
  const o={};for(const k of ['version','id','title','awal','layar','tema','paket','menuUtama','tetapKelompok','aset'])if(s[k]!==undefined)o[k]=s[k];
  if(opsi.tanpaAwal){o.awal='';delete o.tetapKelompok}
  if(opsi.tanpaLayar){delete o.layar;delete o.tema} /* tema ikut layar */
  Object.assign(o,{chapters:bab,folders:(s.folders||[]).filter(v=>folderPakai.has(v.id)),files,passages:tinggal});
  const pakai=new Set(asetDipakai(o));
  if(o.aset)o.aset=Object.fromEntries(Object.entries(o.aset).filter(([k])=>pakai.has(k)));
  return o;
}
/* Cerita yang benar-benar diekspor (utuh bila tidak ada yang dikecualikan). */
const ceritaEkspor=x=>ekAktif(x)?potongCerita(x,ekPilih.bab,ekPilih.skrip,ekPilih):x;
/* Yang masih menyebut hal yang tidak ikut: di Nilai awal dan layar (bagian, bab, aset), dan di seluruh hasil (tingkat). */
function ekRujukan(x,buangBab){
  const buangTingkat=ekPilih.id===x.id?ekPilih.tingkat:new Set();
  if(!buangBab.size&&!buangTingkat.size)return[];
  const kunci=ekKunciBab(x),buang=x.passages.filter(p=>buangBab.has(kunci(p))),tinggal=x.passages.filter(p=>!buangBab.has(kunci(p)));
  const kecil=t=>String(t||'').trim().toLowerCase(),dipakaiTetap=new Set(tinggal.flatMap(p=>[kecil(p.id),kecil(p.title)]));
  const cari=new Map(),tambah=(t,sebab)=>{const k=kecil(t);if(k&&!dipakaiTetap.has(k)&&!cari.has(k))cari.set(k,sebab)};
  buang.forEach(p=>{tambah(p.id,`bagian "${p.title}"`);tambah(p.title,`bagian "${p.title}"`)});
  (x.chapters||[]).filter(c=>buangBab.has(c.id)).forEach(c=>tambah(c.title,`bab "${c.title}"`));
  const asetTetap=new Set(asetDipakai({...x,awal:'',layar:undefined,passages:tinggal,files:(x.files||[]).filter(f=>mode(f)!=='biasa'||tinggal.some(p=>terhubung(f,p)))}));
  asetDipakai({...x,awal:'',layar:undefined,files:(x.files||[]).filter(f=>mode(f)==='biasa'&&buang.some(p=>terhubung(f,p))),passages:buang}).forEach(a=>{if(!asetTetap.has(a))tambah(a,`aset "${a}"`)});
  /* istilah pendek hanya dihitung bila ditulis dalam tanda kutip, supaya kata biasa tidak ikut terjaring */
  const polaBab=[...cari].map(([k,sebab])=>[new RegExp(k.length>=4?`(?<![\\p{L}\\p{N}_])${ekAman(k)}(?![\\p{L}\\p{N}_])`:`["']${ekAman(k)}["']`,'iu'),sebab]);
  const jalur=[...buangTingkat].map(L=>[ekJalurTingkat(L),`tingkat "${L}"`]),kutip=[...buangTingkat].map(L=>[new RegExp(`["']${ekAman(L)}["']`,'u'),`tingkat "${L}"`]);
  const out=[],periksaTeks=(sumber,teks,pola,lewati,satuIsian)=>String(teks||'').split('\n').forEach((b,i)=>{if(lewati&&lewati(b))return;const kena=pola.find(([r])=>r.test(b));if(kena)out.push({sumber,baris:satuIsian?0:i+1,teks:b.trim().slice(0,120),sebab:kena[1]})});
  const barisTingkat=b=>[...buangTingkat].some(L=>new RegExp(`^\\s*tingkat\\.${ekAman(L)}(\\.|\\s*=)`,'u').test(b));
  if(!ekPilih.tanpaAwal)periksaTeks('Nilai awal',x.awal,[...polaBab,...jalur,...kutip],barisTingkat);
  if(!ekPilih.tanpaLayar)Object.entries(x.layar||{}).forEach(([id,l])=>periksaTeks(`Layar "${id}"`,JSON.stringify(l,null,1),[...polaBab,...jalur,...kutip]));
  if(buangTingkat.size){
    let y=null;try{y=potongCerita(x,buangBab,ekPilih.skrip,ekPilih)}catch(e){}
    (y?y.passages:[]).forEach(p=>{const n=`Bagian "${p.title}"`;
      periksaTeks(n+' (teks)',p.content,jalur);periksaTeks(n+' (saat dibuka)',p.masuk,[...jalur,...kutip]);periksaTeks(n+' (kode)',p.kode,[...jalur,...kutip]);
      (p.choices||[]).forEach(c=>[['teks',c.text,jalur],['syarat',c.syarat,[...jalur,...kutip]],['efek',c.efek,[...jalur,...kutip]]].forEach(([f,v,pl])=>periksaTeks(`${n}, pilihan "${c.text}" (${f})`,v,pl,null,true)))});
    (y?y.files:[]).forEach(f=>periksaTeks(`Skrip "${f.name}"`,f.code,[...jalur,...kutip]));
  }
  return out;
}
const ekBatasTotal=s=>(Number(s.anggaranTotal)>0?Number(s.anggaranTotal):40)*1048576;
const ekTeksRujuk=r=>`${r.sumber}${r.baris?' baris '+r.baris:''} menyebut ${r.sebab} yang tidak ikut diekspor: ${r.teks}`;
/* Bagian dialog yang berubah mengikuti pilihan: ukuran total, peringatan, dan isi yang ikut. */
let ekTok=0;
async function ekSegar(){
  const tok=++ekTok,x=db.stories.find(v=>v.id===ekPilih.id),total=document.getElementById('ek-total'),info=document.getElementById('ek-info');if(!x||!total||!info)return;
  let y;try{y=ceritaEkspor(x)}catch(e){total.innerHTML=`<p class="sub" role="alert">⚠️ ${esc(e.message)}</p>`;info.innerHTML='';return}
  const blok=(judul,isi)=>`<p class="sub" style="margin-bottom:2px">${esc(judul)}</p><pre style="max-height:160px;overflow:auto;white-space:pre-wrap;margin:0;font-size:12px">${esc(isi||'(kosong)')}</pre>`;
  const rujuk=ekRujukan(x,ekPilih.bab),galat=ekAktif(x)?galatSemua(JSON.parse(JSON.stringify(y))):[];
  const hilang=ekPilih.tingkat.size?ekPilihanTingkat(x.passages.filter(p=>!ekPilih.bab.has(ekKunciBab(x)(p))),ekPilih.tingkat,ekPemilih(x)):[];
  info.innerHTML=(hilang.length?`<p class="sub" id="ek-hilang">Pilihan yang ikut dibuang karena memilih tingkat itu: ${hilang.slice(0,8).map(v=>esc(`"${v.c.text}" di "${v.p.title}"`)).join(', ')}.</p>`:'')+(rujuk.length?`<div role="alert" class="sub" id="ek-rujuk">⚠️ ${rujuk.slice(0,20).map(r=>esc(ekTeksRujuk(r))).join('<br>')}${rujuk.length>20?`<br>… ${rujuk.length-20} lagi`:''}</div>`:'')+
    (galat.length?`<div role="alert" class="sub" id="ek-galat">⚠️ Game hasil ekspor akan menampilkan galat:${galat.slice(0,3).map(g=>`<br>• <b>${esc(g.tempat)}</b>: ${esc(g.apa)}<br>Cara memperbaiki: ${esc(g.cara)}`).join('')}${galat.length>3?`<br>… ${galat.length-3} lagi`:''}</div>`:'')+
    (ekPilih.tanpaAwal?`<p class="sub">Tanpa Nilai awal, nilai yang dipakai bagian bisa hilang. Coba mainkan hasilnya.</p>`:blok('Isi Nilai awal yang ikut:',y.awal))+
    (ekPilih.tanpaLayar?`<p class="sub">Layar dan tema buatan sendiri tidak ikut; game memakai tampilan bawaan.</p>`:blok('Isi layar yang ikut:',Object.entries(y.layar||{}).map(([id,l])=>id+': '+JSON.stringify(l)).join('\n')));
  let n=0;for(const r of Object.values(await kumpulBlob(y)))n+=r.blob.size;
  if(tok!==ekTok)return;
  const batas=ekBatasTotal(x);
  total.innerHTML=n>batas?`<p class="sub" role="alert" id="ek-lebih">⚠️ Aset ${esc(ukuranTeks(n))}, melebihi anggaran total ${esc(ukuranTeks(batas))}.</p>`:`<p class="sub">Ukuran aset: ${esc(ukuranTeks(n))} dari anggaran ${esc(ukuranTeks(batas))}.</p>`;
}
function ekPilihHTML(s){
  if(!s)return '';const kunci=ekKunciBab(s),jml=k=>s.passages.filter(p=>kunci(p)===k).length;
  const daftar=[];const jalan=(induk,d)=>{(s.chapters||[]).filter(c=>(c.parent||null)===induk).forEach(c=>{daftar.push([c.id,c.title||c.name||'Bab',d]);if(d<20)jalan(c.id,d+1)})};jalan(null,0);
  if(jml(''))daftar.push(['','Tanpa bab',0]);
  const g=ekSkripGlobal(s),tk=ekTingkat(s),ck=(jenis,id,label,pakai,d)=>`<label style="display:flex;gap:8px;align-items:center;min-height:44px;margin:0 0 0 ${d*16}px"><input type="checkbox" data-ep="${jenis}" data-id="${esc(id)}"${pakai?' checked':''} style="width:auto;margin:0">${esc(label)}</label>`;
  setTimeout(ekSegar,0);
  return `<details id="ek-pilih"><summary style="min-height:44px;cursor:pointer">Ekspor sebagian (pilih isi)</summary>`+
    daftar.map(([id,n,d])=>ck('bab',id,`${n} (${jml(id)} bagian)`,!ekPilih.bab.has(id),d)).join('')+
    (tk.length>1?`<p class="sub">Tingkat kesulitan (Kumpulan "tingkat"):</p>`+tk.map(n=>ck('tingkat',n,n,!ekPilih.tingkat.has(n),0)).join(''):'')+
    (g.length?`<p class="sub">Skrip untuk seluruh cerita:</p>`+g.map(f=>ck('skrip',f.id,f.name,!ekPilih.skrip.has(f.id),0)).join(''):'')+
    ck('awal','','Nilai awal',!ekPilih.tanpaAwal,0)+ck('layar','','Layar dan tema buatan sendiri',!ekPilih.tanpaLayar,0)+
    `<p class="sub">Pilihan yang menuju bab yang tidak ikut akan dihilangkan${tk.length>1?', begitu juga pilihan yang memilih tingkat yang tidak ikut':''}.</p><div id="ek-info"></div></details><div id="ek-total"></div>`;
}
try{document.addEventListener('change',e=>{const t=e.target,j=t&&t.dataset&&t.dataset.ep;if(!j)return;if(j==='awal')ekPilih.tanpaAwal=!t.checked;else if(j==='layar')ekPilih.tanpaLayar=!t.checked;else{const set=j==='bab'?ekPilih.bab:j==='tingkat'?ekPilih.tingkat:ekPilih.skrip;if(t.checked)set.delete(t.dataset.id);else set.add(t.dataset.id)}
  ekSegar();if(typeof idePeriksaTunda==='function')idePeriksaTunda()})}catch(e){}
