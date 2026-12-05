/* ═══ editor/tampilan/editor-sidebar.js — sidebar Editor (pohon bab) ═══
   Mandiri. Memakai global: esc, edPath (tampilan.js).
   Aksi terkait: edpath, nc (aksi-nav.js / aksi-peta.js). CSS: editor/css/editor-sidebar.css.
   Bila bar Editor aktif (cari + Status): bab tanpa bagian cocok (termasuk subbab) disembunyikan, kecuali bab yang
   sedang dibuka (edPath) dan leluhurnya; jumlah = jumlah yang cocok (edPs, editor-isi.js).
   Dipakai oleh: editor-utama.js (vEd, edSegarkan). */

function sidebarHTML(s) {
  const aktif = edAktif();
  const peta = s.chapters.map(c => ({ id: c.id, nama: c.title, parent: c.parent || null }));
  const tampilBab = cid => !aktif || edAdaIsi(s, cid) || (edPath !== null && turunanFolder(peta, cid).has(edPath));
  const node = (cid, level) => {
    if (level > 20) return '';
    const c = s.chapters.find(x => x.id === cid);
    if (!c) return '';
    if (!tampilBab(cid)) return '';
    const kids = s.chapters.filter(x => (x.parent || null) === cid);
    const active = edPath === cid;
    const n = aktif ? edPs(s, cid).length : s.passages.filter(p => p.chapter === cid).length;
    return `<div class="sb-item${active?' on':''}" data-a="edpath" data-id="${c.id}" style="padding-left:${8+level*12}px">` +
      `<span class="sb-dot"></span><span class="sb-label">${esc(c.title)}</span>${n?`<span class="cnt">${n}</span>`:''}` +
      `</div>` +
      kids.map(k => node(k.id, level + 1)).join('');
  };
  
  const roots = s.chapters.filter(c => (c.parent || null) === null);
  
  return `
  <div class="sb-title" style="padding: 10px 12px; border-bottom: 1px solid var(--line); background: var(--card);">
    <span style="display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:700; font-size:13px;" title="${esc(s.title)}">${esc(s.title)}</span>
  </div>
`+
  `<div class="sb-head">Navigasi</div>`+
  `<div class="sb-item${edPath===null?' on':''}" data-a="edpath" data-id="">`+
    `<span class="sb-dot"></span><span class="sb-label">Semua bab</span>`+
  `</div>`+
  roots.map(c=>node(c.id,0)).join('')+
  `<div class="sb-foot"><button class="sm pr" data-a="nc">+ Bab</button></div>`;
}
