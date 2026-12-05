/* ═══ editor/tampilan/editor-utama.js — vEd: perakit tampilan Editor + bar cari/Filter Editor ═══
   Merakit: sidebar + breadcrumb + bar (cari + Filter + chip) + isi. Hanya boleh ada SATU vEd di seluruh proyek.
   Bar ini menyaring DUA hal sekaligus: kartu bagian di panel utama (editor-isi.js) dan pohon bab di sidebar
   (editor-sidebar.js). Dimensi: Status (Semua / ★ Favorit / Terakhir dibuka). Tidak ada dimensi Folder
   (pohon bab di sidebar sudah menjadi navigasi folder). Filter hanya memengaruhi TAMPILAN, tidak mengubah data.
   Ingatan: kunci 'sidebar' (filter-menu.js); teks pencarian tidak diingat.
   Memakai: sidebarHTML, edBreadcrumb, edRoot/edInside, filterMenu/cocokFilter; state edPath, laci (tampilan.js).
   Dipanggil oleh: render() di tampilan.js (vEd, lalu edBarPasang setelah innerHTML terpasang). */

/* State bar Editor (global lintas berkas: editor-isi.js, editor-sidebar.js, kartu aksi 'fav'). */
let edFilter={_sid:null,cari:'',st:null};
let edFm=null;
const ED_DIMENSI=[{id:'status',judul:'Status',jenis:'satu',ingat:true,pilihan:[{v:'',t:'Semua'},{v:'fav',t:'★ Favorit'},{v:'rec',t:'Terakhir dibuka'}]}];

function edFilterMuat(s){
  if(edFilter._sid===s.id&&edFilter.st)return;
  edFilter={_sid:s.id,cari:'',st:filterBaca(s.id,'sidebar',ED_DIMENSI)};
}
function edAktif(){
  return !!(edFilter.st&&(edFilter.cari.trim()||filterAktif(edFilter.st,ED_DIMENSI)));
}
/* Himpunan id "terakhir dibuka" (urut terbaru dulu) untuk cerita s. */
function edRecent(s){recentLoad(s.id);return recentClean(s,recentCache.interacted)}
/* Apakah bagian p lolos cari + Status? (tanpa filter aktif: selalu true) */
function edCocok(s,p,rec){
  if(!edAktif())return true;
  const c=edFilter.cari.trim().toLowerCase();
  if(c&&!String(p.title).toLowerCase().includes(c))return false;
  const stt=new Set();if(p.fav)stt.add('fav');
  if(filterAda(ED_DIMENSI[0],edFilter.st.status)&&edFilter.st.status==='rec'&&(rec||edRecent(s)).includes(p.id))stt.add('rec');
  return cocokFilter(edFilter.st,ED_DIMENSI,{status:stt});
}
/* Saring daftar bagian; urut "terakhir dibuka" bila status itu dipilih. */
function edDaftar(s,ps){
  if(!edAktif())return ps;
  const rec=edRecent(s),r=ps.filter(p=>edCocok(s,p,rec));
  if(edFilter.st.status==='rec')r.sort((a,b)=>rec.indexOf(a.id)-rec.indexOf(b.id));
  return r;
}
function edHitungTotal(s){
  const rec=edRecent(s);return s.passages.filter(p=>edCocok(s,p,rec)).length;
}

/* Gambar ulang isi panel utama + sidebar di tempat (tanpa render() penuh: kolom cari tidak kehilangan fokus,
   iframe Play tidak dimuat ulang). */
function edSegarkan(){
  const s=S();if(!s||diPustaka||docView!=='main')return;
  const b=document.getElementById('edbody'),sd=document.getElementById('edside');
  if(!b)return;
  if(edPath!==null&&!s.chapters.find(x=>x.id===edPath))edPath=null;
  b.innerHTML=edPath===null?edRoot(s):edInside(s,edPath);
  if(sd)sd.innerHTML=sidebarHTML(s);
  if(edFm)edFm.hitungan(edHitungTotal(s),s.passages.length);
}

/* Pasang kolom cari + tombol Filter ke #edfbar (dipanggil render() setelah vEd masuk ke DOM). */
function edBarPasang(){
  const h=document.getElementById('edfbar'),s=S();
  edFm=null;
  if(!h||!s)return;
  edFilterMuat(s);
  h.innerHTML=`<input type="search" class="edq" data-tanpa-live placeholder="Cari bagian…" autocomplete="off"><div class="edfm"></div>`;
  const q=h.querySelector('.edq');q.value=edFilter.cari;
  edFm=filterMenu(h.querySelector('.edfm'),{dimensi:ED_DIMENSI,awal:edFilter.st,
    onUbah:st=>{edFilter.st=st;filterTulis(s.id,'sidebar',ED_DIMENSI,st);edSegarkan()},
    ringkasan:(n,m)=>edAktif()?n+' dari '+m:null});
  edFilter.st=edFm.get();
  q.oninput=()=>{edFilter.cari=q.value;edSegarkan()};
  edFm.hitungan(edHitungTotal(s),s.passages.length);
}

function vEd(s){
  if(edPath!==null&&!s.chapters.find(x=>x.id===edPath))edPath=null;
  edFilterMuat(s);
  const body = edPath===null ? edRoot(s) : edInside(s, edPath);
  return `<div class="ed-wrap">`+
  `<aside class="ed-side${laci?' open':''}" id="edside">${sidebarHTML(s)}</aside>`+
  `${laci?'<div class="ed-scrim" data-a="laci"></div>':''}`+
  `<div class="ed-main">`+
         `<div class="ed-bar">` +
    `<div class="crumb">${edBreadcrumb(s)}</div>` +
    `</div>` +
    `<div class="ed-fbar" id="edfbar"></div>` +
    `<div id="edbody">${body}</div>` +
    `</div>` +
  `</div>`;
}
