/* ═══ editor/galat.js — pesan galat bahasa sehari-hari: di mana, apa, cara memperbaiki, "Lompat ke sana" ═══
   Tugas: galatSemua(s) mengubah galat dari bangun() (dsl.js) menjadi {di, tempat, apa, cara}; galatLompat(di) membuka tempatnya.
   Bagian atas murni (tanpa DOM); lompat dan sorot ada di bawah. Hanya editor; tidak mengubah cerita.
   Dipakai oleh: ide-teks.js, ide-kode.js, pemeriksa.js, ide-periksa.js, ide-panel.js, aksi-ide.js, aksi-skrip.js, ide-simulasi.js, ekspor-pilih.js. */

/* Cara memperbaiki, dicocokkan berurutan (yang khusus lebih dulu). Isi: teks atau fungsi(cocokan, cerita). */
const GALAT_CARA=[
  [/terlihat seperti efek, bukan syarat/,'Pindahkan baris itu ke kolom Efek. Di kolom Syarat tulis perbandingan, mis. emas >= 10.'],
  [/terlihat seperti syarat, bukan efek/,'Pindahkan baris itu ke kolom Syarat. Di kolom Efek tulis perubahan, mis. emas + 5.'],
  [/^Syarat (tidak dimengerti|kosong)/,'Tulis seperti punya kunci, emas >= 10, atau peluang 30%. Bisa juga disusun lewat tombol 🧩.'],
  [/^Perubahan tidak dimengerti/,'Tulis seperti emas + 5, ambil kunci, atau nama = "teks". Bisa juga disusun lewat tombol 🧩.'],
  [/^Bagian "(.*)" tidak ditemukan$|bagian "(.*)" tidak ditemukan$/,(m,s)=>galatSaranBagian(s,m[1]||m[2])],
  [/^"(.*)" bukan nama nilai yang dikenal$|^ulang: "(.*)" bukan/,(m,s)=>galatSaranNilai(s,m[1]||m[2])],
  [/tanda kutip|Kutip tidak seimbang/i,'Setiap tanda " pembuka harus punya " penutup di baris yang sama.'],
  [/^Ada \{ yang belum ditutup|^Ada \} tanpa pasangan|^Tanda \{ hanya boleh|harus ada \{$/,'Periksa kurung kurawal: setiap { harus punya pasangan }.'],
  [/^Operator ganda/,'Pakai satu tanda saja, mis. emas + 5. Untuk "minimal" tulis emas >= 10 (bukan =>).'],
  [/^(Nilai|Nama item) "[\s\S]*" berisi < > =/,'Kalau itu teks biasa, apit dengan tanda kutip " ".'],
  [/^Nama variabel/,'Sisi kiri hanya berisi nama nilainya, mis. emas + 5.'],
  [/^Angka tidak valid/,'Tulis angka saja; desimal memakai titik, mis. 1.5'],
  [/^Nama item kosong/,'Tulis nama barang setelah ambil, buang, atau punya, mis. ambil kunci.'],
  [/^Nilai kosong/,'Isi bagian setelah tanda, mis. emas + 5.'],
  [/^Fungsi ".*" tidak dikenal|^Karakter ".*" tidak dimengerti|^Hitungan/,'Periksa hitungannya: nama nilai, angka, + - * /, kurung, dan fungsi yang disebut di Bantuan (tombol ?).'],
  [/butuh \d+ isian/,'Samakan jumlah isian di dalam kurung dengan yang diminta.'],
  [/^ulang maksimal|^Fungsi terlalu bersarang/,'Kecilkan jumlah ulang, atau jangan biarkan fungsi memanggil dirinya sendiri.'],
  [/hanya boleh di luar if/,'Pindahkan baris itu ke luar kurung { } (di luar if, ulang, dan selama).'],
  [/^tawarkan/,'Susun lewat tombol "Buat menu dari data" supaya bentuknya benar.'],
  [/^untuk setiap butuh|^saat butuh|^pancar butuh/,'Tulis namanya setelah kata itu, mis. saat tick { … } atau pancar pesta.'],
  [/^teks tidak bisa dipakai di kolom efek/,'Tulis teks bersyarat di tab Kode: teks "..." if syarat.'],
  [/^Nilai awal tidak dimengerti/,'Tiap baris di Nilai awal berbentuk nama = isi, mis. emas = 0.'],
  [/^Setelah else|tidak dimengerti\. Contoh: else/,'Tulis else { … } atau else if syarat { … }.'],
  [/^Alamat ".*" tidak dimengerti/,'Contoh alamat yang benar: daftar[nama].nilai'],
  [/^acak|acakBerbobot/i,'Contoh yang benar: acak(1, 6) atau acakBerbobot([["emas", 1], ["nyawa", 2]]).'],
  [/Dibagi nol/,'Pastikan pembaginya tidak pernah 0.'],
  [/^Bukan angka/,'Nilai yang ikut dihitung harus angka. Periksa isinya di Nilai awal dan di efek.'],
  [/Kunci status|terlalu bersarang|Nilai status/,'Pakai nama sederhana (huruf, angka, titik), paling banyak 8 tingkat.'],
  [/putaran|iterasi/,'Perulangannya tidak berhenti. Pastikan syarat "selama" suatu saat menjadi salah.'],
  [/bagian awal/,'Buka sebuah bagian, tab Properti, lalu jadikan bagian itu awal cerita.'],
  [/^JavaScript|JavaScript terpotong|SyntaxError/,'Periksa kurung, koma, dan tanda kutip di bawah baris js (tab Kode).'],
];
const GALAT_CARA_UMUM='Periksa ejaan dan tanda baca di tempat itu. Tombol ? di atas berisi contoh.';

function galatJs(m){
  if(/Unexpected end of input/i.test(m))return 'JavaScript terpotong: ada kurung yang belum ditutup.';
  if(/is not defined/i.test(m))return 'JavaScript memakai nama yang tidak ada: '+m.replace(/\s+is not defined.*/i,'');
  return 'JavaScript tidak bisa dijalankan ('+m+').';
}
function galatApa(pesan){
  let t=String(pesan||'');
  const js=t.match(/^JavaScript: ([\s\S]*)$/);if(js)return galatJs(js[1]);
  return t.replace(/\bKunci status\b/g,'Nama nilai').replace(/\bNilai status\b/g,'Isi nilai').replace(/\bvariabel\b/g,'nilai').replace(/\bscene\b/gi,'bagian');
}
function galatMirip(a,daftar){
  if(typeof pmJarak!=='function')return undefined;
  const n=String(a).toLowerCase();
  return daftar.filter(x=>x!==a).map(x=>({x,j:pmJarak(String(x).toLowerCase(),n)})).filter(o=>o.j<=2).sort((p,q)=>p.j-q.j).map(o=>o.x)[0];
}
function galatSaranBagian(s,nama){
  const m=s&&galatMirip(nama,(s.passages||[]).map(p=>p.title));
  return (m?`Maksudmu "${m}"? `:'')+`Samakan dengan judul bagian yang ada, atau buat bagian "${nama}".`;
}
function galatSaranNilai(s,nama){
  let m;try{m=s&&galatMirip(nama,[...collectKnown(s)].filter(k=>!k.startsWith('_')))}catch(e){}
  return (m?`Maksudmu "${m}"? `:'')+'Periksa ejaannya, atau buat dulu di Nilai awal (menu Edit).';
}
function galatCara(s,pesan){
  const t=String(pesan||'');
  for(const [r,c] of GALAT_CARA){const m=t.match(r);if(m)return typeof c==='function'?c(m,s):c}
  return GALAT_CARA_UMUM;
}
/* Satu baris untuk ditampilkan di bawah kolom isian. */
const galatSingkat=(s,pesan)=>`${galatApa(pesan)}\n→ Cara memperbaiki: ${galatCara(s,pesan)}`;

function galatTempat(s,di){
  const p=di&&di.p?P(s,di.p):null,bag=p?`Bagian "${p.title}"`:'Bagian';
  const f=di&&di.f?(s.files||[]).find(x=>x.id===di.f):null;
  switch(di&&di.jenis){
    case 'syarat':case 'efek':case 'pilihan':{const c=p&&p.choices[di.i],nama=c&&String(c.text||'').trim();
      return `${bag}, pilihan ${nama?`"${nama}"`:'ke-'+(di.i+1)}${di.jenis==='pilihan'?'':` (${di.jenis==='syarat'?'Syarat':'Efek'})`}`}
    case 'masuk':return `${bag}, kolom "Saat bagian ini dibuka"`;
    case 'kode':return f&&!f.milik?`Skrip "${f.name}"`:`${bag}, tab Kode`;
    case 'js':return f&&!f.milik?`Skrip "${f.name}", JavaScript`:`${bag}, JavaScript`;
    case 'bersama':return f?`Skrip bersama "${f.name}"`:'Skrip bersama';
    case 'awal':return 'Nilai awal cerita';
    case 'bagian':return bag;
    default:return 'Cerita';
  }
}
/* Kode satu bagian digabung dari beberapa skrip; cari skrip yang benar-benar rusak. */
function galatBerkasKode(s,pid){
  const p=P(s,pid);if(!p)return null;
  let known,ids,fn;try{known=collectKnown(s);ids=titleIds(s);fn=pustaka(s).fn}catch(e){return null}
  const L=(s.files||[]).filter(f=>{const m=mode(f);return m!=='bersama'&&(m!=='biasa'||terhubung(f,p))});
  const rusak=L.find(f=>{try{parseKode(pisah(f.code).kode,known,ids,fn);return false}catch(e){return true}});
  const f=rusak||L.find(x=>x.milik===pid);
  return f?f.id:null;
}
function galatBerkasBersama(s){
  const f=(s.files||[]).filter(x=>mode(x)==='bersama').find(x=>{try{ekspansi(tokKode(pisah(x.code).kode),{},0);return false}catch(e){return true}});
  return f?f.id:null;
}

/* Semua masalah yang membuat cerita tidak bisa dimainkan, dalam bahasa sehari-hari. Tidak melempar. */
function galatSemua(s){
  const hasil=[],bersama=new Map();
  const tambah=(di,pesan)=>{
    if(di.jenis==='kode')di={...di,f:galatBerkasKode(s,di.p)};
    if(di.jenis==='bersama')di={...di,f:galatBerkasBersama(s)};
    const f=di.f&&(s.files||[]).find(x=>x.id===di.f);
    /* skrip yang dipakai banyak bagian cukup dilaporkan sekali */
    const kunci=f&&!f.milik?di.f+'|'+pesan:null;
    if(kunci&&bersama.has(kunci)){bersama.get(kunci).lain++;return}
    const g={di:{...di,pesan},pesan,tempat:galatTempat(s,di),apa:galatApa(pesan),cara:galatCara(s,pesan),lain:0};
    if(kunci)bersama.set(kunci,g);
    hasil.push(g);
  };
  let b;try{b=bangun(s)}catch(e){tambah({jenis:'lain'},e.message);return hasil}
  (b.galat||[]).forEach(g=>tambah(g.di,g.pesan));
  (s.files||[]).forEach(f=>{const js=pisah(f.code).js;if(!js.trim())return;
    try{new Function('g',js)}catch(e){if(!(e instanceof EvalError))tambah({jenis:'js',f:f.id,p:f.milik},'JavaScript: '+e.message)}});
  /* cerita sudah terbaca: periksa juga seperti yang dilakukan mesin sebelum mulai */
  if(!(b.galat||[]).length&&(s.passages||[]).length){
    if(!s.passages.some(p=>p.start)&&!s.mulaiUji)tambah({jenis:'lain'},'Belum ada bagian awal');
    else try{
      const v=Mesin.buatInti({cerita:b.cerita,status:Mesin.buatStatus(b.awal,b.tetap)}).pasang(Mesin.teksDasar).validasi();
      v.galat.forEach(m=>{const k=m.match(/^Scene "([^"]+)": ([\s\S]*)$/);tambah(k?{jenis:'bagian',p:k[1]}:{jenis:'lain'},k?k[2]:m)});
    }catch(e){tambah({jenis:/status|Benih/i.test(e.message)?'awal':'lain'},e.message)}
  }
  return hasil;
}

/* Skrip yang paling mungkin memuat JavaScript bagian itu (galat saat bermain tidak menyebut berkasnya). */
function galatBerkasJs(s,pid){
  const p=P(s,pid);if(!p)return null;
  const L=(s.files||[]).filter(f=>(mode(f)!=='biasa'||terhubung(f,p))&&pisah(f.code).js.trim());
  const f=L.find(x=>x.milik===pid)||L.find(x=>mode(x)!=='bersama')||L[0];
  return f?f.id:null;
}
/* Galat yang dilaporkan pemain di pratinjau (game sedang jalan), disamakan bentuknya dengan galatSemua.
   k = {bagian: bagian yang sedang tampil, sebelum: 'Setelah “label”' bila terjadi sesudah memilih}. */
function galatDariPemain(s,pesan,k){
  k=k||{};let t=String(pesan||''),di={jenis:'lain'},cara='',m;
  const bagian=k.bagian&&P(s,k.bagian)?k.bagian:null;
  const idJudul=n=>{try{return titleIds(s).get(String(n).trim().toLowerCase())}catch(e){return undefined}};
  if((m=t.match(/^Bagian "([\s\S]*)" \(JavaScript\): ([\s\S]*)$/))){
    const id=idJudul(m[1])||bagian;t='JavaScript: '+m[2];if(id)di={jenis:'js',p:id,f:galatBerkasJs(s,id)};
  }else if((m=t.match(/^g\.pergi: bagian "([\s\S]*)" tidak ditemukan$/))){
    t=`Bagian "${m[1]}" tidak ditemukan`;if(bagian)di={jenis:'js',p:bagian,f:galatBerkasJs(s,bagian)};
  }else if(bagian){
    di={jenis:'bagian',p:bagian};
    const l=String(k.sebelum||'').match(/^Setelah “([\s\S]*)”$/),i=l?P(s,bagian).choices.findIndex(c=>c.text===l[1]):-1;
    if(i>=0){di={jenis:'pilihan',p:bagian,i};cara='Periksa Efek pilihan itu, "Saat bagian ini dibuka" di bagian tujuannya, dan aturan di Kode.'}
  }
  const c=galatCara(s,t);
  return{di:{...di,pesan:t},pesan:t,tempat:galatTempat(s,di),apa:galatApa(t),cara:c===GALAT_CARA_UMUM&&cara?cara:c,lain:0};
}

/* Galat masuk/simpan cloud (pesan server berbahasa Inggris) menjadi bahasa sehari-hari. */
const GALAT_AWAN=[
  [/invalid login credentials/i,'Email atau password salah.'],
  [/already (been )?registered|user already exists/i,'Email itu sudah terdaftar. Coba masuk dengan email tersebut.'],
  [/password should be at least/i,'Password terlalu pendek (minimal 6 karakter).'],
  [/email not confirmed/i,'Email belum diverifikasi. Buka tautan di kotak masuk emailmu, lalu coba lagi.'],
  [/failed to fetch|networkerror|load failed/i,'Tidak bisa terhubung. Periksa internet, lalu coba lagi.'],
  [/rate limit|too many requests/i,'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.']];
function galatAwan(m){
  const t=String((m&&m.message)||m||''),x=GALAT_AWAN.find(([r])=>r.test(t));
  return x?(t.match(/^Gagal [a-z]+: /)||[''])[0]+x[1]:t;
}

/* ── Lompat ke tempatnya (memakai DOM) ── */

/* Baris yang paling mungkin salah dalam teks banyak baris (-1 bila tidak bisa ditebak). */
function galatBaris(teks,pesan){
  const L=String(teks||'').split('\n'),m=String(pesan||'');
  if(/^tawarkan/.test(m))return L.findIndex(b=>/^\s*tawarkan\b/i.test(b));
  if(/tanpa pasangan/.test(m)){let d=0;for(let i=0;i<L.length;i++)for(const c of L[i]){if(c==='{')d++;else if(c==='}'&&--d<0)return i}}
  if(/belum ditutup dengan \}|harus ada \{/.test(m)){for(let i=L.length-1;i>=0;i--)if(L[i].includes('{'))return i}
  if(/tanda kutip|Kutip tidak/i.test(m)){const i=L.findIndex(b=>(b.match(/"/g)||[]).length%2===1);if(i>=0)return i}
  const nd=m.match(/([\p{L}_$][\p{L}\p{N}_$]*) is not defined/u);if(nd){const i=L.findIndex(b=>b.includes(nd[1]));if(i>=0)return i}
  for(const q of [...m.matchAll(/"([^"\n]{1,80})"/g)].map(x=>x[1])){const i=L.findIndex(b=>b.includes(q));if(i>=0)return i}
  return -1;
}
function galatPilihBaris(t,i){
  t.focus();
  if(i<0)return;
  const L=t.value.split('\n');let a=0;for(let k=0;k<i;k++)a+=L[k].length+1;
  try{t.setSelectionRange(a,a+(L[i]||'').length)}catch(e){}
  const h=parseFloat(getComputedStyle(t).lineHeight)||18;t.scrollTop=Math.max(0,(i-2)*h);t.dispatchEvent(new Event('scroll'));
}
function galatSorot(el){
  if(!el)return;
  el.scrollIntoView({block:'center'});el.focus({preventScroll:true});
  el.classList.add('gl-sorot');setTimeout(()=>el.classList.remove('gl-sorot'),2600);
}
function galatNilaiAwal(pesan){
  const t=document.getElementById('f1');if(!t)return;
  galatPilihBaris(t,galatBaris(t.value,pesan));
}
function galatLompat(di){
  const s=S();if(!s||!di)return;
  if(D.open)D.close();
  /* di HP panel kanan menutupi editor: tutup dulu supaya tujuannya terlihat */
  if(idePanel&&window.matchMedia('(max-width:767.98px)').matches){idePanel=false;simpanUI()}
  if(di.jenis==='awal'){render();aksiSkrip('awal',null,null,s);galatNilaiAwal(di.pesan);return}
  if(di.jenis==='kode'||di.jenis==='bersama'||di.jenis==='js'){
    const f=di.f&&ideAdaSkrip(s,di.f),p=(f&&f.milik)||di.p;
    if(f&&!f.milik)ideBukaBerkas('f',f.id,'kode');else if(p&&P(s,p))ideBukaBerkas('p',p,'kode');else return;
    render();
    const t=document.querySelector('#ide-ke textarea.ke-t');if(!t)return;
    t.scrollIntoView({block:'center'});galatPilihBaris(t,galatBaris(t.value,di.pesan));
    t.closest('.ke').classList.add('gl-sorot');setTimeout(()=>{const k=t.closest('.ke');if(k)k.classList.remove('gl-sorot')},2600);
    return;
  }
  if(!di.p||!P(s,di.p)){render();return}
  ideBukaBerkas('p',di.p,'teks');render();
  if(di.jenis==='masuk'){const d=document.querySelector('details.masuk');if(d)d.open=true;galatSorot(document.getElementById('ide-masuk'));return}
  if(di.jenis==='syarat'||di.jenis==='efek'||di.jenis==='pilihan'){
    const k=document.querySelector(`#ide-pils .pil[data-i="${di.i}"]`);if(!k)return;
    if(di.jenis==='pilihan'){galatSorot(k.querySelector('.pil-t'));return}
    const d=k.querySelector('details');if(d)d.open=true;
    galatSorot(k.querySelector(di.jenis==='syarat'?'.pil-s':'.pil-e'));
  }
}
/* Tombol "Lompat ke sana" membawa tujuannya sendiri. */
const galatTombol=(di,kelas)=>`<button type="button" class="${kelas||'sm'}" data-a="ide-lompat" data-di="${esc(JSON.stringify(di))}">Lompat ke sana</button>`;
/* Kartu daftar masalah (dipakai panel Play dan Simulasi). */
const galatKartu=(daftar,judul)=>`<div class="gl-kartu" role="alert"><b>${esc(judul)}</b>`+daftar.slice(0,8).map(g=>
  `<div class="gl-item"><div class="gl-tempat">${esc(g.tempat)}${g.lain?` <span class="mt">(juga terasa di ${g.lain} bagian lain)</span>`:''}</div><div>${esc(g.apa)}</div><div class="gl-cara">Cara memperbaiki: ${esc(g.cara)}</div>${g.di&&g.di.jenis!=='lain'?galatTombol(g.di):''}</div>`).join('')+
  (daftar.length>8?`<p class="ide-hint">… dan ${daftar.length-8} lagi. Perbaiki yang di atas dulu.</p>`:'')+`</div>`;
