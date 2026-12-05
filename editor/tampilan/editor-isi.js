/* ═══ editor/tampilan/editor-isi.js — isi utama Editor: root & dalam bab ═══
   Memakai: pCard, folderCard (kartu.js); esc, empty (tampilan.js/player.js); edPath (tampilan.js);
   edAktif/edCocok/edDaftar (editor-utama.js: bar cari + Filter Editor); turunanFolder (filter-menu.js).
   Bila bar Editor aktif: hanya bagian yang cocok jadi kartu; bab kosong disembunyikan.
   Dipakai oleh: editor-utama.js (vEd). */

/* Bagian cocok langsung di bab cid (cid null = tanpa bab). */
function edPs(s,cid){return edDaftar(s,s.passages.filter(p=>(p.chapter||null)===(cid||null)))}
/* Ada bagian cocok di bab cid atau subbabnya? */
function edAdaIsi(s,cid){
  const t=turunanFolder(s.chapters.map(c=>({id:c.id,nama:c.title,parent:c.parent||null})),cid);
  return s.passages.some(p=>t.has(p.chapter)&&edCocok(s,p));
}

function edRoot(s){
  const aktif=edAktif();
  const noChap=edPs(s,null);
  const roots0=s.chapters.filter(c=>(c.parent||null)===null);
  const roots=aktif?roots0.filter(c=>edAdaIsi(s,c.id)):roots0;
  let h=`<div class="row" style="margin:0 0 12px"><button class="sm" data-a="awal">Nilai awal cerita</button></div>`;
  if(!s.passages.length&&!s.chapters.length){
    return h+empty('Belum ada bab atau bagian','Mulai dengan satu bab atau langsung tulis bagian pertama.',
      `<button class="pr" data-a="nc">Buat bab</button><button data-a="np" data-id="">Buat bagian tanpa bab</button>`);
  }
  if(aktif&&!noChap.length&&!roots.length)h+=`<p class="ed-kosong">Tidak ada bagian yang cocok.</p>`;
  if(noChap.length||(!aktif)){
    h+=`<div class="sec"><div class="row"><b>Tanpa bab</b><span class="cnt">${noChap.length}</span></div>`+
       `<div class="row"><button class="sm" data-a="np" data-id="">Tambah bagian</button></div></div>`+
       noChap.map(p=>pCard(p)).join('');
  }
  if(roots.length){
    h+=`<div class="sec"><div class="row"><b>Bab</b><span class="cnt">${roots.length}</span></div><div class="row"></div></div>`+
       roots.map(c=>folderCard(s,c,aktif?edPs(s,c.id).length:null)).join('');
  }
  h+=`<div style="margin-top:16px"><button class="pr" data-a="nc">Tambah bab</button></div>`;
  return h;
}

function edInside(s,cid){
  const c=s.chapters.find(x=>x.id===cid);
  if(!c){edPath=null;return edRoot(s)}
  const aktif=edAktif();
  const ps=edPs(s,cid);
  const kids0=s.chapters.filter(x=>(x.parent||null)===cid);
  const kids=aktif?kids0.filter(k=>edAdaIsi(s,k.id)):kids0;
  let h=`<div class="sec" style="margin-top:0"><div class="row">`+
    `<b style="font-size:16px;text-transform:none;letter-spacing:0;color:var(--t)">${esc(c.title)}</b>`+
    `<span class="cnt">${ps.length} bagian</span></div>`+
    `<div class="row">`+
      `<button class="sm" data-a="ncs" data-id="${c.id}">+ Sub-bab</button>`+
      `<button class="sm" data-a="np" data-id="${c.id}">Tambah bagian</button>`+
      `<button class="sm" data-a="chn" data-id="${c.id}">Sambung semua</button>`+
      `<button class="sm" data-a="rc" data-id="${c.id}">Ubah</button>`+
      `<button class="sm del" data-a="dc" data-id="${c.id}">Hapus</button>`+
    `</div></div>`;
  if(kids.length){
    h+=`<div style="margin-bottom:8px">`+kids.map(k=>folderCard(s,k,aktif?edPs(s,k.id).length:null)).join('')+`</div>`;
  }
  if(ps.length) h+=ps.map(p=>pCard(p)).join('');
  else if(aktif){if(!kids.length)h+=`<p class="ed-kosong">Tidak ada bagian yang cocok.</p>`}
  else h+=`<p class="sub">Belum ada bagian di bab ini. Tekan "Tambah bagian".</p>`;
  return h;
}
