/* ═══ editor/ide/ide-formulir.js — formulir syarat & efek (tombol 🧩) dan contoh sisip satu klik ═══
   Tugas: memecah isi kolom menjadi baris, mengubah hanya baris yang dikenali, menambah baris baru.
   Jaminan: baris yang tidak dikenali dan baris yang tidak diubah ditulis kembali persis seperti aslinya.
   Larangan: tidak mengubah DSL atau skema. Hanya editor. Memakai: dsl.js (parseSyarat/parseEfek), galat.js. */

const FM_SYARAT=[['punya','Punya barang'],['tanpa','Tidak punya barang'],['banding','Bandingkan nilai'],['peluang','Kebetulan (peluang %)']];
const FM_EFEK=[['tambah','Tambah nilai'],['kurang','Kurangi nilai'],['atur','Ubah isi nilai'],['ambil','Ambil barang'],['buang','Buang barang'],['kabari','Beri tahu pemain'],['pancar','Picu peristiwa'],['kali','Kalikan nilai'],['bagi','Bagi nilai']];
const FM_OP=[['>=','minimal (≥)'],['>','lebih dari'],['=','sama dengan'],['!=','tidak sama dengan'],['<=','paling banyak (≤)'],['<','kurang dari']];
const FM_ANGKA=/^-?\d+(\.\d+)?$/;
const FM_NAMA_BARU=/^[\p{L}_][\p{L}\p{N}_]*(\.[\p{L}\p{N}_]+)*$/u;

/* ── Pecah menjadi potongan: awal + tiap (teks + sisip) + akhir = teks asli ── */
function fmPecah(jenis,teks){
  const s=String(teks||''),re=jenis==='syarat'?/\s+dan\s+/iy:/\s*[;\n][\s;]*/y;
  const awal=s.match(jenis==='syarat'?/^\s*/:/^[\s;]*/)[0];
  let sisa=s.slice(awal.length);const akhir=sisa.match(jenis==='syarat'?/\s*$/:/[\s;]*$/)[0];sisa=sisa.slice(0,sisa.length-akhir.length);
  if(!sisa)return{awal,potong:[],akhir};
  if(/[{}]|\/\//.test(sisa.replace(/"[^"]*"/g,'""')))return{awal,potong:[{teks:sisa,sisip:''}],akhir,blok:true};
  const potong=[];let q=false,mulai=0;
  for(let i=0;i<sisa.length;i++){
    if(sisa[i]==='"'){q=!q;continue}
    if(q)continue;
    re.lastIndex=i;const m=re.exec(sisa);
    if(m){potong.push({teks:sisa.slice(mulai,i),sisip:m[0]});i+=m[0].length-1;mulai=i+1}
  }
  potong.push({teks:sisa.slice(mulai),sisip:''});
  return{awal,potong,akhir};
}

function fmKonteks(s){
  let nama=new Set(),ids=new Map();try{nama=collectKnown(s);ids=titleIds(s)}catch(e){}
  const barang=new Set(),tambah=x=>{x=String(x||'').trim().replace(/^"(.*)"$/,'$1');if(x&&!/[<>=";{}]/.test(x))barang.add(x)};
  const lihat=t=>String(t||'').split(/[;\n]+|\s+dan\s+/i).forEach(x=>{const m=x.trim().match(/^(?:bukan\s+)?(?:ambil|buang|punya)\s+(.+?)(?:\s+di\s+\S+)?$/i);if(m)tambah(m[1])});
  (s.passages||[]).forEach(p=>{lihat(p.masuk);(p.choices||[]).forEach(c=>{lihat(c.syarat);lihat(c.efek)})});
  (s.files||[]).forEach(f=>lihat(f.code));
  String(s.awal||'').split('\n').forEach(b=>{const m=b.match(/=\s*daftar\s+(.+)$/i);if(m)m[1].split(',').forEach(tambah)});
  return{nama,ids,barang};
}
/* Nama yang bisa dipilih: yang pendek dulu, tanpa nilai bawaan mesin. */
const fmNamaPilihan=k=>[...k.nama].filter(x=>!x.startsWith('_')&&!x.startsWith('panggung.')&&FM_NAMA_BARU.test(x)).sort((a,b)=>a.split('.').length-b.split('.').length).slice(0,200);

const fmNamaLama=x=>{x=x.trim();return !!x&&!/[+\-*\/=<>!"'();{}\[\]@,:]/.test(x)};
const fmNilaiLama=x=>{x=x.trim();return FM_ANGKA.test(x)||/^"[^"]*"$/.test(x)||(!!x&&!/[+\-*\/%()\[\]{}@<>=!"]/.test(x))};
const fmLepas=x=>String(x).trim().replace(/^"([^"]*)"$/,'$1');

function fmSusun(jenis,r,k){
  const v=x=>{x=String(x??'').trim();if(FM_ANGKA.test(x)||/^(ya|tidak)$/i.test(x)||/^"[^"]*"$/.test(x)||k.nama.has(x))return x;return `"${x}"`};
  const b=x=>{x=String(x??'').trim();return /[<>=]|\sdi\s/i.test(x)?`"${x}"`:x};
  const n=String(r.a??'').trim(),w=String(r.v??'').trim();
  switch(r.t){
    case 'punya':return `punya ${b(n)}`;
    case 'tanpa':return `bukan punya ${b(n)}`;
    case 'banding':return `${n} ${r.op||'>='} ${v(w)}`;
    case 'peluang':return `peluang ${w}%`;
    case 'tambah':return `${n} + ${w}`;
    case 'kurang':return `${n} - ${w}`;
    case 'kali':return `${n} * ${w}`;
    case 'bagi':return `${n} / ${w}`;
    case 'atur':return `${n} = ${v(w)}`;
    case 'ambil':case 'buang':return `${r.t} ${b(n)}`;
    case 'pancar':return `pancar ${n}`;
    case 'kabari':return w?`kabari "${w}", "${n}"`:`kabari "${n}"`;
  }
  return '';
}
/* Dua teks berarti sama persis menurut DSL? (bukti sebelum sebuah baris boleh diubah lewat formulir) */
function fmArti(jenis,teks,k){return JSON.stringify(jenis==='syarat'?parseSyarat(teks,k.nama):parseEfek(teks,k.nama,k.ids))}
function fmKenali(jenis,teks,k){
  const x=String(teks).trim();let m,r=null;
  if(jenis==='syarat'){
    if((m=x.match(/^(bukan\s+)?punya\s+(.+)$/i))&&!/\sdi\s+\S+$/i.test(m[2]))r={t:m[1]?'tanpa':'punya',a:fmLepas(m[2])};
    else if(m=x.match(/^peluang\s+(\d+(?:\.\d+)?)\s*%?$/i))r={t:'peluang',v:m[1]};
    else if(m=x.match(/^([^<>=!]+?)\s*(>=|<=|==|!=|=|>|<)\s*(.+)$/)){if(fmNamaLama(m[1])&&fmNilaiLama(m[3]))r={t:'banding',a:m[1].trim(),op:m[2]==='=='?'=':m[2],v:m[3].trim()}}
  }else{
    if((m=x.match(/^(ambil|buang)\s+(.+)$/i))&&!/\sdi\s+\S+$/i.test(m[2]))r={t:m[1].toLowerCase(),a:fmLepas(m[2])};
    else if(m=x.match(/^pancar\s+(.+)$/i))r={t:'pancar',a:fmLepas(m[1])};
    else if(m=x.match(/^kabari\s+(?![=+\-*\/])(.+)$/i)){try{const e=parseKabar(m[1].trim());r={t:'kabari',a:e.kabar,v:e.judul||''}}catch(err){}}
    else if(!/^(tunggu|hapus|salin|pergi ke)\s/i.test(x)&&(m=x.match(/^([^+\-*\/=]+?)\s*(\+|-|\*|\/|=)\s*(.+)$/))){if(fmNamaLama(m[1])&&fmNilaiLama(m[3]))r={t:{'+':'tambah','-':'kurang','*':'kali','/':'bagi','=':'atur'}[m[2]],a:m[1].trim(),v:m[3].trim()}}
  }
  if(!r)return null;
  /* teks biasa ditampilkan tanpa kutip; kutipnya dipasang lagi saat disusun */
  if(r.t==='banding'||r.t==='atur'){const m2=r.v.match(/^"([^"]*)"$/);if(m2&&m2[1].trim()===m2[1]&&m2[1]&&!FM_ANGKA.test(m2[1])&&!/^(ya|tidak)$/i.test(m2[1])&&!k.nama.has(m2[1]))r.v=m2[1]}
  try{return fmArti(jenis,x,k)===fmArti(jenis,fmSusun(jenis,r,k),k)?r:null}catch(e){return null}
}
/* Baris baru yang belum diisi apa pun diabaikan saat disimpan. */
function fmKosong(b){
  if(b.asli!==null||!b.r)return false;const r=b.r,n=String(r.a??'').trim(),w=String(r.v??'').trim();
  if(r.t==='peluang')return !w;
  return !n&&(['tambah','kurang','kali','bagi'].includes(r.t)?w===''||w==='1':!w);
}

/* Kesalahan isian sebuah baris formulir ('' = boleh). */
function fmPeriksaBaris(jenis,r,k){
  const n=String(r.a??'').trim(),w=String(r.v??'').trim();
  const nama=()=>!n?'Isi nama nilainya.':!FM_NAMA_BARU.test(n)?'Nama nilai tanpa spasi dan tanda baca (boleh _ dan titik).':'';
  const isi=x=>/["\n;{}]|\/\//.test(x)?'Tidak boleh berisi tanda " ; { } atau //.':jenis==='syarat'&&/\sdan\s/i.test(x)?'Kata "dan" dipakai untuk memisahkan syarat; pakai kata lain.':'';
  switch(r.t){
    case 'punya':case 'tanpa':case 'ambil':case 'buang':return !n?'Isi nama barangnya.':isi(n);
    case 'pancar':return !n?'Isi nama peristiwanya.':isi(n);
    case 'kabari':return !n?'Isi pesannya.':/["\n;]/.test(n+w)?'Tidak boleh berisi tanda " atau ;.':'';
    case 'peluang':return w!==''&&Number(w)>=0&&Number(w)<=100?'':'Isi angka 0 sampai 100.';
    case 'banding':case 'atur':return nama()||(!w?'Isi angka atau teksnya.':isi(fmLepas(w)));
    case 'tambah':case 'kurang':case 'kali':case 'bagi':
      if(nama())return nama();
      if(!(FM_ANGKA.test(w)||k.nama.has(w)))return 'Isi angka (atau nama nilai yang sudah ada).';
      return r.t==='bagi'&&Number(w)===0?'Tidak bisa dibagi 0.':'';
  }
  return '';
}

/* Teks hasil formulir. Baris yang tidak diubah memakai teks aslinya. */
function fmGabung(st){
  const L=st.baris.filter(b=>!b.hapus&&!fmKosong(b)),bawaan=st.jenis==='syarat'?' dan ':'; ';
  let out='';
  L.forEach((b,i)=>{
    const teks=b.asli!==null&&!b.diubah?b.asli:fmSusun(st.jenis,b.r,st.k);
    out+=teks;
    if(i<L.length-1)out+=teks.includes('//')?'\n':(b.sisip||bawaan);
  });
  return out?st.awal+out+st.akhir:'';
}
function fmBaca(jenis,teks,k){
  const p=fmPecah(jenis,teks);
  return{jenis,teks:String(teks||''),k,awal:p.awal,akhir:p.akhir,baris:p.potong.map(x=>({asli:x.teks,sisip:x.sisip,r:p.blok?null:fmKenali(jenis,x.teks,k),diubah:false}))};
}

/* ── Dialog ── */
function fmBarisBaru(jenis,r){return{asli:null,sisip:'',r:r||(jenis==='syarat'?{t:'punya',a:''}:{t:'tambah',a:'',v:'1'}),diubah:true}}
function fmContohBaris(jenis,k){
  const angka=fmNamaPilihan(k).find(x=>!x.includes('.'))||'emas',barang=[...k.barang][0]||'kunci';
  return jenis==='syarat'
    ?[[`punya ${barang}`,{t:'punya',a:barang}],[`tidak punya ${barang}`,{t:'tanpa',a:barang}],[`${angka} ≥ 10`,{t:'banding',a:angka,op:'>=',v:'10'}],['peluang 30%',{t:'peluang',v:'30'}]]
    :[[`${angka} + 5`,{t:'tambah',a:angka,v:'5'}],[`${angka} − 1`,{t:'kurang',a:angka,v:'1'}],[`ambil ${barang}`,{t:'ambil',a:barang}],['pesan = "halo"',{t:'atur',a:'pesan',v:'halo'}],['Beri tahu pemain',{t:'kabari',a:'Skill baru diperoleh',v:''}]];
}
function fmPesan(st,b){
  if(!b.r)return '';
  if(b.diubah){const g=fmPeriksaBaris(st.jenis,b.r,st.k);if(g)return `<span class="${fmKosong(b)?'fm-info':'fm-galat'}">${esc(g)}</span>`}
  const r=b.r,n=String(r.a??'').trim();
  if(['banding','tambah','kurang','kali','bagi','atur'].includes(r.t)&&n&&FM_NAMA_BARU.test(n)&&!st.k.nama.has(n)){
    const m=galatMirip(n,fmNamaPilihan(st.k));
    return `<span class="fm-info">"${esc(n)}" belum ada di cerita.</span>`+(m?` <button type="button" class="sm" data-fm="ganti" data-v="${esc(m)}">Maksudmu ${esc(m)}?</button>`:'')+
      (b.buatAwal?' <span class="fm-info">Akan ditambahkan ke Nilai awal (0).</span>':` <button type="button" class="sm" data-fm="awal">+ Buat di Nilai awal</button>`);
  }
  if((r.t==='punya'||r.t==='tanpa'||r.t==='buang')&&n&&!st.k.barang.has(n)){
    const m=galatMirip(n,[...st.k.barang]);
    return `<span class="fm-info">"${esc(n)}" belum pernah diambil di cerita.</span>`+(m?` <button type="button" class="sm" data-fm="ganti" data-v="${esc(m)}">Maksudmu ${esc(m)}?</button>`:'');
  }
  return '';
}
function fmBarisHTML(st,b,i){
  if(!b.r)return `<div class="fm-lain" data-i="${i}"><code>${esc(b.asli)}</code><small>Baris lanjutan: tetap dipakai apa adanya. Ubah lewat kotak teks bila perlu.</small></div>`;
  const r=b.r,opsi=(st.jenis==='syarat'?FM_SYARAT:FM_EFEK).map(([k,l])=>`<option value="${k}"${r.t===k?' selected':''}>${l}</option>`).join('');
  const inp=(k,ph,list,mode)=>`<input data-k="${k}" data-tanpa-live value="${esc(r[k]??'')}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off" autocapitalize="off" spellcheck="false"${list?` list="${list}"`:''}${mode?` inputmode="${mode}"`:''}>`;
  let isi;
  if(r.t==='punya'||r.t==='tanpa'||r.t==='ambil'||r.t==='buang')isi=inp('a','Nama barang','fm-barang');
  else if(r.t==='pancar')isi=inp('a','Nama peristiwa');
  else if(r.t==='kabari')isi=inp('a','Pesan untuk pemain')+inp('v','Judul (boleh kosong)');
  else if(r.t==='peluang')isi=inp('v','0 sampai 100',null,'decimal')+'<span class="fm-sat">%</span>';
  else if(r.t==='banding')isi=inp('a','Nama nilai','fm-nama')+`<select data-k="op" aria-label="Perbandingan">${FM_OP.map(([o,l])=>`<option value="${o}"${(r.op||'>=')===o?' selected':''}>${l}</option>`).join('')}</select>`+inp('v','Angka atau teks');
  else isi=inp('a','Nama nilai','fm-nama')+inp('v',r.t==='atur'?'Angka atau teks':'Angka');
  return `<div class="fm-row" data-i="${i}"><div class="fm-atas"><select class="fm-t" aria-label="Jenis baris">${opsi}</select><button type="button" class="sm del" data-fm="hapus" aria-label="Hapus baris">✕</button></div><div class="fm-isian">${isi}</div><div class="fm-pesan">${fmPesan(st,b)}</div></div>`;
}
function fmBuka(s,p,kunci){
  const [j,i]=String(kunci).split(':'),jenis=j==='s'?'syarat':'efek',c=j==='m'?null:p.choices[+i];
  if(j!=='m'&&!c)return;
  const k=fmKonteks(s),st=fmBaca(jenis,j==='m'?p.masuk:j==='s'?c.syarat:c.efek,k);
  let fokus=null;
  const nama=c&&String(c.text||'').trim();
  const judul=j==='m'?'Efek saat bagian ini dibuka':`${jenis==='syarat'?'Syarat':'Efek'} pilihan ${nama?'"'+nama+'"':+i+1}`;
  const bantu=jenis==='syarat'?'Pilihan hanya tampil kalau SEMUA baris di bawah benar. Tanpa baris = selalu tampil.':j==='m'?'Dijalankan berurutan setiap kali bagian ini dibuka.':'Dijalankan berurutan saat pilihan ini diketuk.';
  const contoh=fmContohBaris(jenis,k);
  dlg(`<div id="fm"><h2>${esc(judul)}</h2><p class="ide-hint">${bantu}</p><div id="fm-isi"></div>`+
    `<div class="fm-tambah"><button type="button" data-fm="tambah">+ Baris</button></div>`+
    `<div class="fm-contoh"><span class="ide-hint">Contoh (ketuk untuk menambah):</span>${contoh.map(([l],n)=>`<button type="button" class="sm" data-fm="contoh" data-n="${n}">${esc(l)}</button>`).join('')}</div>`+
    `<div id="fm-ada"></div>`+
    `<div class="fm-hasil"><span>Hasilnya:</span> <code id="fm-out"></code></div>`+
    `<datalist id="fm-nama">${fmNamaPilihan(k).map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="fm-barang">${[...k.barang].slice(0,100).map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>`+btns('Pakai'),
    ()=>{
      const rusak=st.baris.find(b=>!b.hapus&&!fmKosong(b)&&b.r&&b.diubah&&fmPeriksaBaris(jenis,b.r,st.k));
      if(rusak){warn('Masih ada baris yang belum lengkap (lihat tulisan merah).');gambar();return false}
      const hasil=fmGabung(st);
      if(hasil!==st.teks){
        /* jaring pengaman: formulir tidak boleh membuat teks yang tadinya terbaca menjadi galat */
        const coba=t=>{try{fmArti(jenis,t,st.k);return ''}catch(e){return e.message}};
        const g=coba(hasil);if(g&&!coba(st.teks)){warn('Belum bisa disimpan: '+galatApa(g));return false}
        if(j==='m')p.masuk=hasil;else if(j==='s')c.syarat=hasil;else c.efek=hasil;
      }
      const baru=[...new Set(st.baris.filter(b=>!b.hapus&&b.buatAwal&&b.r).map(b=>String(b.r.a||'').trim()).filter(x=>FM_NAMA_BARU.test(x)&&!st.k.nama.has(x)))];
      if(baru.length)s.awal=(String(s.awal||'').replace(/\n+$/,'')+'\n'+baru.map(x=>x+' = 0').join('\n')).replace(/^\n/,'');
    });
  const isi=document.getElementById('fm-isi');
  const hasilSegar=()=>{const o=document.getElementById('fm-out');if(o){const t=fmGabung(st);o.textContent=t||'(kosong)'}};
  const adaSegar=()=>{
    const h=document.getElementById('fm-ada');if(!h)return;
    const b=fokus&&st.baris[fokus.i],r=b&&!b.hapus&&b.r;
    const barang=r&&['punya','tanpa','ambil','buang'].includes(r.t),angka=r&&['banding','tambah','kurang','kali','bagi','atur'].includes(r.t);
    const L=(barang?[...st.k.barang]:angka?fmNamaPilihan(st.k):[]).slice(0,12);
    h.innerHTML=L.length?`<span class="ide-hint">Pakai yang sudah ada:</span>${L.map(x=>`<button type="button" class="sm" data-fm="pakai" data-v="${esc(x)}">${esc(x)}</button>`).join('')}`:'';
  };
  function gambar(){
    const L=st.baris.map((b,n)=>b.hapus?'':fmBarisHTML(st,b,n)).join('');
    isi.innerHTML=L||'<p class="ide-hint">Belum ada baris. Ketuk + Baris atau salah satu contoh.</p>';
    hasilSegar();adaSegar();
  }
  const barisDari=el=>{const w=el.closest('.fm-row');return w?+w.dataset.i:-1};
  const pesanSegar=n=>{const w=isi.querySelector(`.fm-row[data-i="${n}"] .fm-pesan`);if(w)w.innerHTML=fmPesan(st,st.baris[n])};
  const akar=document.getElementById('fm');
  akar.addEventListener('input',e=>{
    const t=e.target,n=barisDari(t),b=st.baris[n];if(!b||!t.dataset.k)return;
    b.r[t.dataset.k]=t.value;b.diubah=true;b.buatAwal=false;if(t.dataset.k==='v')b.vDiisi=true;pesanSegar(n);hasilSegar();
  });
  akar.addEventListener('change',e=>{
    const t=e.target,n=barisDari(t),b=st.baris[n];if(!b)return;
    if(t.classList.contains('fm-t')){
      const lama=b.r,barang=x=>['punya','tanpa','ambil','buang'].includes(x),angka=x=>['banding','tambah','kurang','kali','bagi','atur'].includes(x);
      /* isian bawaan (1) baris baru tidak terbawa ke jenis lain; nilai yang diisi atau sudah ada tetap dipakai */
      const bawa=angka(t.value)&&angka(lama.t)&&(b.asli!==null||b.vDiisi);
      b.r={t:t.value,a:(barang(lama.t)&&barang(t.value))||(angka(lama.t)&&angka(t.value))?lama.a:'',v:bawa?lama.v:['tambah','kurang','kali','bagi'].includes(t.value)?'1':'',op:'>='};
      b.diubah=true;b.buatAwal=false;gambar();const x=isi.querySelector(`.fm-row[data-i="${n}"] input`);if(x)x.focus();
    }else if(t.dataset.k==='op'){b.r.op=t.value;b.diubah=true;hasilSegar()}
  });
  akar.addEventListener('focusin',e=>{const t=e.target;if(t.tagName==='INPUT'&&t.dataset.k==='a'){fokus={i:barisDari(t)};adaSegar()}});
  akar.addEventListener('click',e=>{
    const el=e.target.closest('[data-fm]');if(!el)return;
    const a=el.dataset.fm,n=barisDari(el),b=st.baris[n];
    if(a==='tambah'){st.baris.push(fmBarisBaru(jenis));gambar();const x=isi.querySelectorAll('.fm-row');const y=x[x.length-1];if(y){const inp=y.querySelector('input');if(inp)inp.focus();y.scrollIntoView({block:'nearest'})}}
    else if(a==='contoh'){st.baris.push({...fmBarisBaru(jenis,{...contoh[+el.dataset.n][1]}),vDiisi:true});gambar()}
    else if(a==='hapus'&&b){b.hapus=true;gambar()}
    else if(a==='ganti'&&b){b.r.a=el.dataset.v;b.diubah=true;gambar()}
    else if(a==='awal'&&b){b.buatAwal=true;pesanSegar(n)}
    else if(a==='pakai'){const t=fokus&&st.baris[fokus.i];if(t&&t.r){t.r.a=el.dataset.v;t.diubah=true;gambar()}}
  });
  gambar();
}
const fmTombol=(kunci,label)=>`<button type="button" class="sm fm-tbl" data-a="ide-fm" data-id="${kunci}" aria-label="${esc(label)}">🧩 Formulir</button>`;

/* ── Contoh sisip satu klik di tab Kode (penjelasan ikut sebagai komentar //) ── */
const FM_CONTOH_KODE=[
  ['teks','Teks bersyarat','// Kalimat ini muncul hanya kalau syaratnya benar\nteks "Kamu membawa kunci." if punya kunci'],
  ['cabang','Jika / kalau tidak','// Dijalankan saat bagian ini dibuka\nif emas >= 10 {\n  emas - 10\n} else {\n  emas + 1\n}'],
  ['nilai','Tampilkan nilai','teks "Emasmu sekarang: {emas}"'],
  ['waktu','Tiap waktu maju','// Berjalan tiap kali pembaca memilih\nsaat tick {\n  energi - 1\n}'],
  ['peristiwa','Saat peristiwa','// Jalan bila sebuah efek menulis: pancar pesta\nsaat pesta {\n  emas + 5\n}'],
];
const fmContohKodeHTML=()=>`<div class="fm-sisip"><span class="ide-hint">Sisip contoh:</span>${FM_CONTOH_KODE.map(([k,l])=>`<button type="button" class="sm" data-a="ide-fm-sisip" data-id="${k}">${esc(l)}</button>`).join('')}</div>`;
function fmSisipContoh(k){
  const c=FM_CONTOH_KODE.find(x=>x[0]===k),t=document.querySelector('#ide-ke textarea.ke-t');if(!c||!t)return;
  if(kmFokus!==t)try{t.setSelectionRange(t.value.length,t.value.length)}catch(e){}
  kmSisip(t,pbBarisSendiri(t,c[2]));
}
