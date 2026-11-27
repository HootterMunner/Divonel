/* ═══ editor/tampilan/editor-isi.js — isi utama Editor: root & dalam bab ═══
   Memakai: pCard, folderCard (kartu.js); esc, empty (tampilan.js/player.js); edPath (tampilan.js).
   Dipakai oleh: editor-utama.js (vEd). */

function edRoot(s){
  const noChap=s.passages.filter(p=>(p.chapter||null)===null);
  const roots=s.chapters.filter(c=>(c.parent||null)===null);
  let h=`<div class="row" style="margin:0 0 12px"><button class="sm" data-a="awal">Nilai awal cerita</button></div>`;
  if(!s.passages.length&&!s.chapters.length){
    return h+empty('Belum ada bab atau bagian','Mulai dengan satu bab atau langsung tulis bagian pertama.',
      `<button class="pr" data-a="nc">Buat bab</button><button data-a="np" data-id="">Buat bagian tanpa bab</button>`);
  }
  if(noChap.length){
    h+=`<div class="sec"><div class="row"><b>Tanpa bab</b><span class="cnt">${noChap.length}</span></div>`+
       `<div class="row"><button class="sm" data-a="np" data-id="">Tambah bagian</button></div></div>`+
       noChap.map(pCard).join('');
  }
  if(roots.length){
    h+=`<div class="sec"><div class="row"><b>Bab</b><span class="cnt">${roots.length}</span></div><div class="row"></div></div>`+
       roots.map(c=>folderCard(s,c)).join('');
  }
  h+=`<div style="margin-top:16px"><button class="pr" data-a="nc">Tambah bab</button></div>`;
  return h;
}

function edInside(s,cid){
  const c=s.chapters.find(x=>x.id===cid);
  if(!c){edPath=null;return edRoot(s)}
  const ps=s.passages.filter(p=>p.chapter===cid);
  const kids=s.chapters.filter(x=>(x.parent||null)===cid);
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
    h+=`<div style="margin-bottom:8px">`+kids.map(k=>folderCard(s,k)).join('')+`</div>`;
  }
  if(ps.length) h+=ps.map(pCard).join('');
  else h+=`<p class="sub">Belum ada bagian di bab ini. Tekan "Tambah bagian".</p>`;
  return h;
}
