/* ═══ editor/ide/ide-hubungan.js — Lencana angka + lembar "Hubungan" (siapa mengubah, siapa membaca) ═══
   Tugas: cache indeks hubungan (hubungan.js), lencana di tabel Kumpulan, lembar bawah dengan tiga bagian (Diubah oleh, Dibaca oleh, Coba ubah),
          tautan ke sumber (bagian/skrip) dengan tombol kembali, dan chip "nilai yang disentuh" di editor teks dan kode.
   Larangan: tidak mengubah cerita; hubungan selalu DIHITUNG (tidak ada daftar tulisan tangan); jangan menyimpulkan "tidak dipakai" bila ada JavaScript tak terlacak.
   Dipanggil oleh: ide-kumpulan.js (lencana), ide-editor.js (chip), aksi-ide.js (hbAksi). Memakai: hubungan.js, lembarBuka/lembarTutup (peta-sambung.js), ideBukaBerkas. */

let hbCache=null,hbAsal=null,hbBuka=null;

/* Tanda tangan isi yang memengaruhi hubungan (Nilai awal sengaja tidak ikut). Hash cepat, bukan salinan isi. */
function hbKunci(s){
  let h=2166136261;
  const t=(x)=>{x=String(x==null?'':x);for(let i=0;i<x.length;i++){h^=x.charCodeAt(i);h=Math.imul(h,16777619)}h^=124;h=Math.imul(h,16777619)};
  s.passages.forEach(p=>{t(p.id);t(p.title);t(p.content);t(p.masuk);t(p.js);(p.refs||[]).forEach(t);p.choices.forEach(c=>{t(c.text);t(c.syarat);t(c.efek);t(c.to)})});
  (s.files||[]).forEach(f=>{t(f.id);t(f.name);t(f.mode);t(f.code)});
  t(JSON.stringify(s.layar||{}));
  return s.id+':'+(h>>>0);
}
function hbIndeks(s){
  const k=hbKunci(s);
  if(!hbCache||hbCache.k!==k){try{hbCache={k,ind:hubungan(s)}}catch(e){hbCache={k,ind:null}}}
  return hbCache.ind;
}
/* Jumlah sumber berbeda yang menyentuh alamat/kelompok (diubah atau dibaca). */
function hbJumlah(ind,path){
  if(!ind)return 0;
  const r=hubunganDi(ind,path),m=new Set();r.diubah.forEach(x=>m.add(x.sumber.id));r.dibaca.forEach(x=>m.add(x.sumber.id));return m.size;
}
const hbBadge=(n,path)=>n?`<button type="button" class="km-lc" data-a="ide-hb-buka" data-id="${esc(path)}" title="Lihat siapa yang memakai ${esc(path)}" aria-label="${n} tempat memakai ${esc(path)}">${n}</button>`:'';

/* ── Lembar bawah ── */
function hbBaris(x){
  const ket=[];
  if(x.kepastian==='perkiraan')ket.push('Perkiraan: alamatnya dirakit saat game berjalan, jadi bisa jadi bukan nilai ini.');
  if(x.luas)ket.push('Menyentuh seluruh kelompok, bukan hanya nilai ini.');
  return `<button type="button" class="lembar-baris" data-sumber="${x.sumber.id}"><span>${esc(x.sumber.label)}</span>${ket.length?`<small>${esc(ket.join(' '))}</small>`:''}<small class="hb-ke">Buka ›</small></button>`;
}
function hbLembarHTML(s,path,ind){
  const r=hubunganDi(ind,path),kosong=!r.diubah.length&&!r.dibaca.length;
  const bagian=(judul,daftar,k)=>`<div class="hb-judul">${judul} <b>${daftar.length}</b></div>`+(daftar.length?daftar.map(hbBaris).join(''):`<p class="sub" style="padding:4px 12px">${k}</p>`);
  let h=`<h3>${esc(path)}</h3>`+bagian('Diubah oleh',r.diubah,'Belum ada pilihan atau aturan yang mengubahnya.')+bagian('Dibaca oleh',r.dibaca,'Belum ada teks, syarat, atau aturan yang membacanya.');
  if(kosong&&!r.takTerlacak.length)h+=`<p class="sub" style="padding:6px 12px">Belum dipanggil oleh siapa pun. Nilai ini hanya ada di Nilai awal.</p>`;
  if(r.takTerlacak.length)h+=`<p class="sub" style="padding:6px 12px">Ada ${r.takTerlacak.length} bagian JavaScript bebas (${esc(r.takTerlacak.map(x=>x.label).join(', '))}) yang tidak bisa dilacak, jadi daftar di atas bisa kurang lengkap.</p>`;
  h+=hbCobaHTML(s,path);
  return h;
}
function hbLembar(path){
  const s=S(),ind=s&&hbIndeks(s);if(!ind){toast('Hubungan belum bisa dihitung. Periksa dulu masalah di cerita.');return}
  hbBuka=path;
  const e=lembarBuka(hbLembarHTML(s,path,ind));e.classList.add('hb');
  e.onclick=ev=>{
    if(lembarBaru(e))return;
    const b=ev.target.closest('[data-l],[data-sumber],[data-coba]');if(!b)return;
    if(b.dataset.l==='tutup'){hbBuka=null;return lembarTutup()}
    if(b.dataset.sumber!==undefined)return hbKe(+b.dataset.sumber,path);
    if(b.dataset.coba!==undefined)return hbCoba(path,e);
  };
}
function hbKe(id,path){
  const s=S(),ind=hbIndeks(s),x=ind&&ind.sumber[id];if(!x)return;
  hbAsal={k:ideAktif&&ideAktif.t==='k'?ideAktif.id:null,alamat:path};
  lembarTutup();hbBuka=null;
  if(x.layar){lvBuka(s,x.layar);return}
  if(x.berkas)ideBukaBerkas('f',x.berkas,'kode');else if(x.bagian)ideBukaBerkas('p',x.bagian,x.jenis==='js'?'kode':'teks');
  render();hbKembaliTampil();
  setTimeout(()=>{const el=x.pilihan!==undefined&&document.querySelector(`.pil[data-i="${x.pilihan}"]`);if(el){el.scrollIntoView({block:'center'});el.classList.add('hb-sorot');setTimeout(()=>el.classList.remove('hb-sorot'),2500)}},120);
}
/* Chip "← Kembali" mengambang setelah melompat ke sumber. */
function hbKembaliTampil(){
  let c=document.getElementById('hb-kembali');if(c)c.remove();
  if(!hbAsal)return;
  c=document.createElement('div');c.id='hb-kembali';c.className='hb-kembali';
  c.innerHTML=`<button type="button" data-a="ide-hb-kembali">← Kembali ke ${esc(hbAsal.alamat)}</button><button type="button" data-a="ide-hb-tutup" aria-label="Tutup">×</button>`;
  document.body.appendChild(c);
}
function hbKembali(){
  const a=hbAsal;hbAsal=null;hbKembaliTampil();if(!a)return;
  if(a.k)ideBukaBerkas('k',a.k,'isi');
  render();hbLembar(a.alamat);
}

/* ── Chip nilai yang disentuh (arah sebaliknya: dari cerita/skrip ke nilai) ── */
const PB_CHIPS=`<button type="button" class="hb-chip hb-pakai" data-a="ide-pb-menu" title="Susun menu dari sebuah kumpulan tanpa menulis kode">📋 Buat menu dari data</button><button type="button" class="hb-chip hb-pakai" data-a="ide-pb-kalimat" title="Susun kalimat dari potongan kecil tanpa menulis kode">💬 Buat kalimat dari potongan</button>`;
function hbChipsHTML(s,A){
  const ind=hbIndeks(s);if(!ind)return `<div class="hb-chips"><button type="button" class="hb-chip hb-pakai" data-a="ide-km-pakai">🗂 Pakai kumpulan</button>${PB_CHIPS}</div>`;
  const cocok=x=>A.t==='p'?x.bagian===A.id:x.berkas===A.id,src=new Set(ind.sumber.filter(cocok).map(x=>x.id)),nilai=new Map();
  ind.rujukan.forEach(r=>{if(src.has(r.sumber)&&!nilai.has(r.alamat)&&nilai.size<16)nilai.set(r.alamat,1)});
  const pakai=`<button type="button" class="hb-chip hb-pakai" data-a="ide-km-pakai" title="Pilih kumpulan lalu sisipkan alamat yang benar ke kolom yang terakhir kamu ketuk">🗂 Pakai kumpulan</button>`+PB_CHIPS;
  if(!nilai.size)return `<div class="hb-chips">${pakai}</div>`;
  return `<div class="hb-chips">${pakai}<span class="ide-hint">Nilai yang disentuh di sini:</span> ${[...nilai.keys()].map(a=>`<button type="button" class="hb-chip" data-a="ide-hb-buka" data-id="${esc(a)}">${esc(a)}</button>`).join('')}</div>`;
}
/* Coba ubah: kirim satu nilai ke game yang sedang jalan di Play (tidak mengubah cerita dan Nilai awal). */
function hbCobaHTML(s,path){
  const v=kmNilai(kmRows(s),path);
  if(v===undefined)return '';
  return `<div class="hb-judul">Coba ubah</div><div class="hb-coba"><input id="hb-coba-v" data-tanpa-live value="${esc(kmTampil(v))}" aria-label="Nilai baru untuk ${esc(path)}" autocomplete="off" spellcheck="false"><button type="button" class="pr" data-coba="1">Coba di Play</button></div><p class="sub" style="padding:0 12px 8px">Mengubah nilai ini di game yang sedang berjalan di Play, tanpa mengubah ceritamu. Lihat dampaknya lewat panel "Perubahan terakhir".</p>`;
}
function hbCoba(path,sheet){
  const raw=kmNormal((document.getElementById('hb-coba-v')||{}).value||'');
  if(raw===null){toast('Tanda kurung belum lengkap.');return}
  try{parseAwal(path+' = '+raw)}catch(e){toast('Nilai tidak sah: '+galatSingkat(S(),e.message));return}
  const baru=!document.getElementById('play-iframe');
  if(!idePanel||idePanelTab!=='play'){idePanel=true;idePanelTab='play';idePanelTerapkan()}
  lembarTutup();hbBuka=null;
  const kirim=()=>{const f=document.getElementById('play-iframe');if(f&&f.contentWindow)f.contentWindow.postMessage({type:'DIVONEL_SET',k:path,raw},'*');else toast('Play belum siap')};
  setTimeout(kirim,baru?1800:60);
}

function hbAksi(a,id,el,s){
  if(a==='ide-hb-buka'){hbLembar(id);return false}
  if(a==='ide-hb-kembali'){hbKembali();return false}
  if(a==='ide-hb-tutup'){hbAsal=null;hbKembaliTampil();return false}
  return undefined;
}
