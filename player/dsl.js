/* ═══ player/dsl.js — penerjemah DSL ═══
   Status permainan aktif (eng, kaitScene), parser nilai/syarat/efek/kode, bangun(), mulaiMain().
   Ikut ke HTML ekspor. Jangan ubah tanpa alasan kuat. */
let eng=null,kaitScene=null; /* kait perpindahan scene: diisi editor (lihat blok Aset), kosong di ekspor */
/* Ekspresi dan nilai: lihat dsl-ekspresi.js. */
function titleIds(s){const m=new Map();s.passages.forEach(p=>{const k=p.title.trim().toLowerCase();if(!m.has(k))m.set(k,p.id)});return m}
function collectKnown(s){
  const k=new Set(),add=t=>pre(String(t||'')).split(/[\n;]+/).forEach(x=>{x=x.trim();if(/^(ambil|buang|pergi ke|if|else|teks|selama|ulang|saat|pancar|tunggu|hapus|untuk|salin|tawarkan|kabari(?=\s+[^=+\-*\/\s]))\s/i.test(x)||/^(\}|\/\/)/.test(x))return;const m=x.match(/^([^+\-*\/=]+?)\s*(\+|-|\*|\/|=)/);if(m)k.add(m[1].trim())});
  ['_tick','_epoch','_jam','_hari','_lalu'].forEach(n=>k.add(n)); // nilai bawaan mesin (detak dan waktu nyata)
  add(s.awal);(s.files||[]).forEach(f=>add(pisah(f.code).kode));s.passages.forEach(p=>{add(p.masuk);add(p.kode);p.choices.forEach(c=>add(c.efek))});return k;
}
function parseSyarat(str,known){
  str=pre((str||'').trim());if(!str)return undefined;
  const items=str.split(/\s+dan\s+/i).map(x=>x.trim()).filter(Boolean).map(x=>{
    let neg=false,m,r;if(/^bukan\s+/i.test(x)){neg=true;x=x.replace(/^bukan\s+/i,'')}
    const salah=`Baris ini terlihat seperti efek, bukan syarat. Efek hanya untuk kolom Efek. ("${x}")`;
    if((m=x.match(/^punya\s+(.+?)\s+di\s+(\S+)$/i))&&known.has(m[2]))r={punya:parseItem(m[1]),di:m[2]};
    else if(m=x.match(/^punya\s+(.+)$/i))r={punya:parseItem(m[1])};
    else if(m=x.match(/^peluang\s+(.+?)\s*%?$/i))r={peluang:parseNilai(m[1],known)};
    else if(m=x.match(/^([^<>=!]+?)\s*(>=|<=|==|!=|=|>|<)\s*(.+)$/)){const kiri=m[1].trim(),o=m[2]==='='?'==':m[2];
      if(/[+\-*\/%(]/.test(LUAR(kiri))||/[\[@]/.test(kiri)){const e=parseEkspresi(kiri,known,/[\[@]/.test(kiri));if(!e||typeof e!=='object')throw new Error(salah);r={kiri:e,op:o,kanan:parseNilai(m[3],known)}}
      else r={kunci:kiri,op:o,nilai:parseNilai(m[3],known)}}
    else if(/^(ambil|buang|pergi ke)\s/i.test(x)||/^[^+\-*\/=]+?\s*[+\-*\/]\s*.+$/.test(x.replace(/"[^"]*"/g,'""')))throw new Error(salah);
    else throw new Error(`Syarat tidak dimengerti: "${x}". Contoh: punya kunci, emas >= 10`);
    return neg?{bukan:r}:r;
  });
  return items.length===1?items[0]:{dan:items};
}
/* kabari teks biasa · kabari "teks" · kabari "judul", "teks" → {kabar, judul?} */
function parseKabar(sisa){
  let judul='',teks=sisa;
  if(sisa.includes('"')){const a=sisa.match(/^"([^"]*)"(?:\s*,\s*"([^"]*)")?$/);
    if(!a)throw new Error('kabari tidak dimengerti. Tulis: kabari "pesan" atau kabari "judul", "pesan" (pesan tidak boleh berisi ; atau tanda kutip)');
    if(a[2]!==undefined){judul=a[1];teks=a[2]}else teks=a[1]}
  if(!teks.trim())throw new Error('kabari butuh pesan, mis. kabari "Skill baru diperoleh"');
  return judul.trim()?{kabar:teks,judul}:{kabar:teks};
}
function parseEfek(str,known,ids,dalam){str=pre(str);
  if(!dalam&&/(^|[\n;])\s*(selama\s|ulang\s*\(|untuk\s+setiap\s)[^\n;]*\{/i.test(str)){const r=parseKode(str,known,ids,{});if(r.teks.length)throw new Error('teks tidak bisa dipakai di kolom efek. Pakai tab Kode');return r.efek.length?r.efek:undefined}
  const out=[];
  (str||'').split(/[\n;]+/).map(x=>x.trim()).filter(Boolean).forEach(x=>{
    let m;const luar=x.replace(/"[^"]*"/g,'""');
    if((m=x.match(/^ambil\s+(.+?)\s+di\s+(\S+)$/i))&&known.has(m[2]))out.push({item:parseItem(m[1]),di:m[2]});
    else if((m=x.match(/^buang\s+(.+?)\s+di\s+(\S+)$/i))&&known.has(m[2]))out.push({buang:parseItem(m[1]),di:m[2]});
    else if(m=x.match(/^ambil\s+(.+)$/i))out.push({item:parseItem(m[1])});
    else if(m=x.match(/^buang\s+(.+)$/i))out.push({buang:parseItem(m[1])});
    else if(m=x.match(/^pancar\s+(.+)$/i)){const n=m[1].trim().replace(/^"(.*)"$/,'$1').trim().replace(/\s+/g,' ');if(!n)throw new Error('pancar butuh nama peristiwa, mis. pancar pesta');out.push({pancar:n.toLowerCase()})}
    else if(m=x.match(/^tunggu\s+(.+)$/i))out.push({tunggu:parseNilai(m[1],known)});
    else if(m=x.match(/^kabari\s+(?![=+\-*\/])(.+)$/i))out.push(parseKabar(m[1].trim()));
    else if(m=x.match(/^hapus\s+(.+)$/i))out.push({hapus:parseJalur(m[1],known)});
    else if(m=x.match(/^salin\s+(.+?)\s+ke\s+(.+)$/i))out.push({salin:{dari:parseJalur(m[1],known),ke:parseJalur(m[2],known)}});
    else if(m=x.match(/^pergi ke\s+(.+)$/i)){const id=ids.get(m[1].trim().toLowerCase());if(!id)throw new Error(`Bagian "${m[1].trim()}" tidak ditemukan`);out.push({pergi:id})}
    else if(!luar.includes('"')&&/>=|<=|==|!=|>|</.test(luar))throw new Error(`Baris ini terlihat seperti syarat, bukan efek. Syarat hanya untuk kolom Syarat. ("${x}")`);
    else if(m=x.match(/^([^+\-*\/=]+?)\s*(\+|-|\*|\/|=)\s*(.+)$/)){
      const nama=m[1].trim();
      if(/[<>!]/.test(nama))throw new Error(`Nama variabel "${nama}" tidak boleh berisi < > ! atau =. Tulis nama saja, mis. emas + 5`);
      if(/^[=+*\/]/.test(m[3]))throw new Error(`Operator ganda di "${x}". Tulis satu operator saja, mis. emas + 5`);
      out.push({kunci:parseJalur(nama,known),op:{'+':'tambah','-':'kurang','*':'kali','/':'bagi','=':'set'}[m[2]],nilai:parseNilai(m[3],known)})}
    else throw new Error(`Perubahan tidak dimengerti: "${x}". Contoh: emas + 5, ambil kunci`);
  });
  return out.length?out:undefined;
}
/* Nama bertitik (grup.a.nilai) kini status bersarang sungguhan di mesin; tidak lagi diratakan menjadi grup_a_nilai. */
const pre=t=>String(t??'');
const preT=t=>String(t||'');
function ambilBlok(T,i){if(T[i]!=='{')throw new Error(`Setelah "${T[i-1]}" harus ada {`);let d=0;for(let j=i;j<T.length;j++){if(T[j]==='{')d++;else if(T[j]==='}'&&--d===0)return[T.slice(i+1,j),j]}throw new Error('Ada { yang belum ditutup dengan }')}
function pisahArg(s){const a=[];let b='',q=false;for(const c of s){if(c==='"')q=!q;if(c===','&&!q){a.push(b.trim());b=''}else b+=c}if(b.trim()||a.length)a.push(b.trim());return a}
function ekspansi(T,fn,d){
  if(d>8)throw new Error('Fungsi terlalu bersarang (mungkin memanggil dirinya sendiri)');
  const out=[];
  for(let i=0;i<T.length;i++){const t=T[i];let m;
    if(m=t.match(/^function\s+(\w+)\s*\(([^)]*)\)$/i)){const [b,e]=ambilBlok(T,i+1);fn[m[1]]={p:m[2].split(',').map(x=>x.trim()).filter(Boolean),b};i=e}
    else if(m=t.match(/^ulang\s+(\d+)\s+kali$/i)||t.match(/^ulang\s*\(\s*(\d+)\s*\)\s*kali$/i)){if(+m[1]>100)throw new Error('ulang maksimal 100');const [b,e]=ambilBlok(T,i+1),x=ekspansi(b,fn,d+1);for(let k=0;k<+m[1];k++)out.push(...x);i=e}
    else if(/^ulang\s*\(.+\)\s*kali$/i.test(t)||/^selama\s+.+$/i.test(t)||/^saat\s+.+$/i.test(t)||/^untuk\s+setiap\s+.+$/i.test(t)){const [b,e]=ambilBlok(T,i+1);out.push(t,'{',...ekspansi(b,fn,d+1),'}');i=e}
    else if((m=t.match(/^(\w+)\((.*)\)$/))&&fn[m[1]]){const f=fn[m[1]],a=pisahArg(m[2]);if(a.length!==f.p.length)throw new Error(`${m[1]} butuh ${f.p.length} isian, tapi diberi ${a.length}`);
      out.push(...ekspansi(f.b.map(x=>f.p.reduce((s,p,k)=>/^\w+$/.test(p)?s.replace(new RegExp('\\b'+p+'\\b','g'),a[k]):s,x)),fn,d+1))}
    else out.push(t)}
  return out;
}
function tokKode(src){
  const T=[],s=String(src||'');let b='',q=false;
  const p=()=>{const x=b.trim();if(x)T.push(x);b=''};
  for(let i=0;i<s.length;i++){const c=s[i];
    if(q){b+=c;if(c==='"')q=false;continue}
    if(c==='"'){q=true;b+=c}
    else if(c==='/'&&s[i+1]==='/'){while(i<s.length&&s[i]!=='\n')i++;p()}
    else if(c==='{'){p();T.push('{')}
    else if(c==='}'){p();T.push('}')}
    else if(c==='\n'||c===';')p();
    else b+=c}
  if(q)throw new Error('Ada tanda kutip " yang belum ditutup');
  p();return T;
}
function parseKode(src,known,ids,fn0){
  const T=ekspansi(tokKode(src),Object.assign({},fn0),0).map(pre),teks=[],aturan=[],tawar=[];let i=0;
  const kond=c=>{const o=c.split(/\s+atau\s+|\s*\|\|\s*/i).map(x=>parseSyarat(x.replace(/\s*&&\s*/g,' dan '),known));if(o.some(x=>!x))throw new Error('Syarat kosong setelah if');return o.length===1?o[0]:{atau:o}};
  const blok=top=>{const out=[];
    while(i<T.length){const t=T[i];
      if(t==='}'){if(top)throw new Error('Ada } tanpa pasangan {');return out}
      if(t==='{')throw new Error('Tanda { hanya boleh setelah if atau else');
      i++;let m;
      if(m=t.match(/^saat\s+(.+)$/i)){
        if(!top)throw new Error('"saat" (aturan peristiwa) hanya boleh di luar if, ulang, dan selama');
        const mj=m[1].match(/^(.+?)(?:\s+jika\s+(.+))?$/i);let nama=mj[1].trim().replace(/\s+/g,' ');
        if(!nama)throw new Error('saat butuh nama peristiwa, mis. saat tick { ... }');
        nama=/^berubah\s+\S/i.test(nama)?'berubah '+nama.replace(/^berubah\s+/i,''):nama.toLowerCase();
        if(T[i]!=='{')throw new Error(`Setelah "saat ${m[1]}" harus ada {`);i++;const mk=blok(false);i++;
        aturan.push({saat:nama,jika:mj[2]?kond(mj[2]):undefined,efek:mk})}
      else if(m=t.match(/^untuk\s+setiap\s+(.+)$/i)){
        const mj=m[1].match(/^(\S+?)(?:\s+jika\s+(.+))?$/i);
        if(!mj)throw new Error('untuk setiap butuh pola kumpulan, mis. untuk setiap daftar.* { ... }');
        if(T[i]!=='{')throw new Error(`Setelah "untuk setiap ${m[1]}" harus ada {`);i++;const mk=blok(false);i++;
        out.push({untukSetiap:{pola:parseJalur(mj[1],known),...(mj[2]?{syarat:kond(mj[2])}:{}),maka:mk}})}
      else if(m=t.match(/^selama\s+(.+)$/i)){if(T[i]!=='{')throw new Error(`Setelah "selama ${m[1]}" harus ada {`);i++;const mk=blok(false);i++;out.push({jenis:'selama',syarat:kond(m[1]),maka:mk})}
      else if(m=t.match(/^ulang\s*\((.+)\)\s*kali$/i)){if(T[i]!=='{')throw new Error(`Setelah "ulang (${m[1]}) kali" harus ada {`);const kl=parseNilai(m[1],known);if(typeof kl!=='number'&&(kl===null||typeof kl!=='object'))throw new Error(`ulang: "${m[1]}" bukan angka atau nama nilai yang dikenal`);i++;const mk=blok(false);i++;out.push({jenis:'ulang',kali:kl,maka:mk})}
      else if(m=t.match(/^tawarkan\s+(.+)$/i)){
        if(!top)throw new Error('tawarkan hanya boleh di luar if, ulang, dan selama');
        const mj=m[1].match(/^(\S+?)(?:\s+jika\s+(.+?))?(?:\s+buka\s+(.+?))?(?:\s+utamakan\s+(.+?))?(?:\s+maks\s+(\d+))?\s+"([^"]*)"(?:\s+terkunci\s+"([^"]*)")?(?:\s+lalu\s+(?:ke|pergi ke)\s+(.+))?$/i);
        if(!mj)throw new Error('tawarkan tidak dimengerti. Bentuk: tawarkan daftar.* [jika syarat] [buka syarat] [utamakan hitungan] [maks 4] "Label {@.isian}" [terkunci "Alasan"] lalu { efek } — contoh: tawarkan tempat.* jika @.buka == 1 utamakan @.dekat maks 4 "Ke {@.nama}"');
        const g={pola:parseJalur(mj[1],known),label:mj[6]};
        if(mj[2])g.syarat=kond(mj[2]);if(mj[3])g.buka=kond(mj[3]);if(mj[4])g.utamakan=parseNilai(mj[4],known);if(mj[5])g.maks=+mj[5];if(mj[7]!==undefined)g.alasan=mj[7];
        if(mj[8]){const id=ids.get(mj[8].trim().toLowerCase());if(!id)throw new Error(`Bagian "${mj[8].trim()}" tidak ditemukan`);g.ke=id}
        if(T[i]==='{'){i++;const mk=blok(false);i++;if(mk.length)g.efek=mk}
        tawar.push(g)}
      else if(m=t.match(/^if\s+(.+)$/i))out.push(cab(m[1]));
      else if(m=t.match(/^teks\s+"(.*)"(?:\s+if\s+(.+))?$/i)){if(!top)throw new Error('teks "..." hanya boleh di luar if, ulang, dan selama. Pakai: teks "..." if syarat');teks.push({isi:m[1],jika:m[2]?kond(m[2]):undefined})}
      else out.push(...(parseEfek(/^kabari\s+"/i.test(t)?t:t.replace(/^([^+\-*\/=]+?)\s*([+\-*\/])=\s*/,'$1 $2 '),known,ids,true)||[]));
    }
    if(!top)throw new Error('Ada { yang belum ditutup dengan }');return out};
  const cab=c=>{if(T[i]!=='{')throw new Error(`Setelah "if ${c}" harus ada {`);i++;
    const mk=blok(false);i++;const e={jika:kond(c),maka:mk.length?mk:undefined},n=T[i];
    if(n&&/^else(\s|$)/i.test(n)){i++;const mm=n.match(/^else\s+if\s+(.+)$/i);
      if(mm)e.lain=[cab(mm[1])];
      else if(/^else$/i.test(n)){if(T[i]!=='{')throw new Error('Setelah else harus ada {');i++;const l=blok(false);i++;if(l.length)e.lain=l}
      else throw new Error(`"${n}" tidak dimengerti. Contoh: else, atau else if syarat`)}
    return e};
  const out=blok(true);return{efek:out,teks,aturan,tawar};
}
function parseAwal(str){str=pre(str);
  const o={};
  (str||'').split(/[\n;]+/).map(x=>x.trim()).filter(Boolean).forEach(x=>{
    const m=x.match(/^([^=]+?)\s*=\s*(.+)$/);if(!m)throw new Error(`Nilai awal tidak dimengerti: "${x}". Contoh: emas = 0`);
    const v=m[2].trim(),n=m[1].trim();if(/^daftar(\s|$)/i.test(v)){const r=v.replace(/^daftar\s*/i,'');o[n]=r?r.split(',').map(parseItem):[]}else{const nv=parseNilai(v,new Set());o[n]=nv!==null&&typeof nv==='object'?Mesin.hitung(nv,Mesin.buatStatus({})):nv}
  });
  return o;
}
function bangun(s){
  const known=collectKnown(s),ids=titleIds(s),masalah=[],galat=[];
  /* galat = masalah yang sama, tetapi terstruktur (di = tempatnya) untuk tombol "Lompat ke sana" di editor. */
  const ex=(fn,l,di)=>{try{return fn()}catch(e){masalah.push(l+': '+e.message);galat.push({di,pesan:e.message})}};
  const scene={};
  s.passages.forEach(p=>{
    const l=`Bagian "${p.title}"`;
    scene[p.id]={jenis:'teks',judul:p.title,isi:preT(p.content||'').split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean),
      saatMasuk:ex(()=>parseEfek(p.masuk,known,ids),l+' (saat dibuka)',{jenis:'masuk',p:p.id}),
      pilihan:p.choices.map((c,i)=>{const ke=c.to&&s.passages.some(x=>x.id===c.to)?c.to:undefined,lb=`${l}, pilihan "${c.text}"`;
        return{label:c.text,ke,syarat:ex(()=>parseSyarat(c.syarat,known),lb,{jenis:'syarat',p:p.id,i}),efek:ex(()=>parseEfek(c.efek,known,ids),lb,{jenis:'efek',p:p.id,i})}}).filter(c=>c.ke||c.efek)};
  });
  const aturan=[],aturanAda=new Set();
  const LIB=ex(()=>pustaka(s),'Skrip bersama',{jenis:'bersama'})||{fn:{},js:''};s.passages.forEach(p=>{const kd=ex(()=>parseKode(komposisi(s,p).kode,known,ids,LIB.fn),`Bagian "${p.title}" (kode)`,{jenis:'kode',p:p.id});if(!kd)return;const sc=scene[p.id];
    kd.aturan.forEach(r=>{const k=JSON.stringify(r);if(!aturanAda.has(k)){aturanAda.add(k);aturan.push(r)}});
    if(kd.tawar&&kd.tawar.length)sc.pilihanDari=kd.tawar;
    if(kd.teks.length)sc.isi=[...sc.isi,...kd.teks.map(t=>t.jika?t:t.isi)];
    if(kd.efek.length)sc.saatMasuk=[...(sc.saatMasuk||[]),...kd.efek]});
  /* s.mulaiUji hanya ada di salinan pratinjau editor ("Uji dari sini"): main dari bagian itu tanpa memindahkan tanda awal. */
  const st=s.passages.find(p=>p.id===s.mulaiUji)||s.passages.find(p=>p.start);let awal={};
  ex(()=>{awal=parseAwal(s.awal)},'Nilai awal',{jenis:'awal'});
  const cerita={mulai:st?st.id:'',scene};
  if(aturan.length)cerita.aturan=aturan;
  if(typeof awal.benih==='number'||typeof awal.benih==='string')cerita.benih=awal.benih; /* "benih = 42" di Nilai awal: acak bisa diulang persis */
  /* Data tetap: kelompok tingkat atas yang ditandai s.tetapKelompok dipisah dari nilai yang berubah (hanya-baca, tidak ikut simpanan). */
  let tetap=null;
  if(Array.isArray(s.tetapKelompok)&&s.tetapKelompok.length){
    const pilih=new Set(s.tetapKelompok);tetap={};const sisa={};
    for(const k of Object.keys(awal)){if(pilih.has(k.split('.')[0]))tetap[k]=awal[k];else sisa[k]=awal[k]}
    awal=sisa;
  }
  return{cerita,awal,tetap,masalah,galat};
}
function mulaiMain(s){
  const b=bangun(s);eng={hist:[],err:b.masalah};
  if(b.masalah.length)return;
  try{const inti=Mesin.buatInti({cerita:b.cerita,status:Mesin.buatStatus(b.awal,b.tetap)}).pasang(Mesin.teksDasar);const v=inti.validasi();if(v.galat.length){eng.err=v.galat;return}inti.mulai();eng.inti=inti;if(typeof pantauPerubahan==='function')pantauPerubahan(inti)}catch(e){eng.err=[e.message]}
}
