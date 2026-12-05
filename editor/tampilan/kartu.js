/* ═══ editor/tampilan/kartu.js — komponen kartu: pCard (bagian) & folderCard (bab) ═══
   Mandiri: hanya fungsi murni penghasil HTML.
   Memakai global: esc, sanitizeHTML (player.js), s.passages/s.chapters.
   Dipakai oleh: editor-isi.js (edRoot, edInside).
   ★ di pCard = tombol data-a="fav" (case 'fav' di aksi-bagian.js); bukan di dalam elemen ber-data-a lain. */

function pCard(p){
  return `<div class="card"><div class="row sp"><h3>${esc(p.title)}</h3>${p.start?'<span class="badge">★ Mulai</span>':''}${(p.refs||[]).length?`<span class="cnt">${p.refs.length} skrip</span>`:''}<button type="button" class="ed-fav${p.fav?' on':''}" data-a="fav" data-id="${p.id}" aria-pressed="${p.fav?'true':'false'}" aria-label="${p.fav?'Cabut favorit':'Jadikan favorit'}">${p.fav?'★':'☆'}</button></div><p style="white-space:pre-wrap;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden">${p.content?sanitizeHTML(p.content.slice(0,140)):'<i>Bagian kosong</i>'}</p><div class="row" style="margin-top:8px"><button class="sm" data-a="ch" data-id="${p.id}">Pilihan (${p.choices.length})</button><button class="sm" data-a="ep" data-id="${p.id}">Ubah</button></div></div>`;
}

/* n (opsional): jumlah bagian yang ditampilkan bila Editor sedang disaring (editor-utama.js). */
function folderCard(s,c,n){
  if(n==null)n=s.passages.filter(p=>p.chapter===c.id).length;
  const kids=s.chapters.filter(x=>(x.parent||null)===c.id).length;
  return `<div class="folder-card" data-a="edpath" data-id="${c.id}">`+
    `<div class="fc-icon">📁</div>`+
    `<div class="fc-body"><b>${esc(c.title)}</b><p>${n} bagian${kids?` · ${kids} sub-bab`:''}</p></div>`+
    `<span class="fc-arrow">›</span>`+
  `</div>`;
}
