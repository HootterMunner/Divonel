/* ═══ editor/ide/ide-topbar.js — Topbar (desktop & HP) + dropdown ═══
   Tugas: ideTopbarHTML (menggantikan ribbonHTML): kiri logo + nama proyek, tengah menu global File/Edit/Format/Pengaturan,
          kanan sakelar view Main/Peta + Play + Panel + login. HP: ☰ | judul | ⋮. Juga ideDdBuka/ideDdTutup (dropdown).
   Larangan: tombol "Kode" TIDAK ada (sudah dilebur ke Passage). Tidak ada tombol Fit/pusatkan peta.
   Memakai: MENU_DAFTAR, loginBtnHTML (menu.js), LOGO_SRC. Dipanggil oleh render() (tampilan.js). CSS: css/ide.css. */

const LOGO_SRC = 'editor/aset/logo-divonel.png';

function ideTopbarHTML(){
  const s = S();
  if(diPustaka || !s) return '';
  const A = (typeof ideValidasi==='function') ? ideValidasi(s) : null;
  const logo = `<span class="rb-logo" role="img" aria-label="Pustaka" style="-webkit-mask-image:url('${LOGO_SRC}');mask-image:url('${LOGO_SRC}')"></span>`;
  /* Menu Format hanya ada saat bekerja di tab Teks/Cerita (tidak muncul di Peta, Kode, Properti, Aset). */
  const teksAktif = !!(A && A.t==='p' && ideTab==='teks' && docView==='main');
  const menus = MENU_DAFTAR.filter(([id])=>id!=='format'||teksAktif).map(([id,l])=>`<button type="button" data-a="menu" data-id="${id}" aria-haspopup="menu">${l}</button>`).join('');
  const on = k => docView===k ? ' on' : '';
  const judulAktif = A ? ideNamaBerkas(s, A) : s.title;
  return `
  <div class="tb tb-d">
    <div class="tb-l">
      <button type="button" class="tb-home" data-a="pustaka" title="Kembali ke Pustaka" aria-label="Pustaka">${logo}</button>
      <button type="button" class="tb-proj" data-a="ide-judul" title="Ubah nama proyek">${esc(s.title)}</button>
    </div>
    <div class="tb-c">${menus}</div>
    <div class="tb-r">
      <div class="seg" role="tablist">
        <button type="button" role="tab" data-a="view" data-id="main" class="${on('main')}" title="Main / Editor">Main</button>
        <button type="button" role="tab" data-a="view" data-id="map" class="${on('map')}" title="Peta / Map">Peta</button>
      </div>
      <button type="button" data-a="ide-panel" data-id="play" class="${idePanel&&idePanelTab==='play'?'on':''}" title="Pratinjau Play">▶ Play</button>
      <button type="button" data-a="ide-panel" data-id="info" class="${idePanel&&idePanelTab==='info'?'on':''}" title="Panel info kanan" aria-label="Panel info">▣</button>
      <button type="button" data-a="ide-panel" data-id="sim" class="${idePanel&&idePanelTab==='sim'?'on':''}" title="Simulasi: jalankan banyak kejadian sekaligus" aria-label="Simulasi">🎲</button>
      <button type="button" data-a="ide-panel" data-id="periksa" class="${idePanel&&idePanelTab==='periksa'?'on':''}" title="Periksa: temukan masalah di cerita" aria-label="Periksa">🔎</button>
      <button type="button" class="tb-help" data-a="bantuan" title="Bantuan" aria-label="Bantuan">?</button>
      ${loginBtnHTML()}
    </div>
  </div>
  <div class="tb tb-m">
    <button type="button" data-a="laci" aria-label="Menu berkas">☰</button>
    <div class="tb-jdl">${esc(judulAktif)}</div>
    <button type="button" data-a="menu" data-id="opsi" aria-label="Opsi" aria-haspopup="menu">⋮</button>
  </div>`;
}

function ideNamaBerkas(s, A){
  if(A.t==='p'){ const p=P(s,A.id); return p?p.title:s.title; }
  if(A.t==='f'){ const f=ideAdaSkrip(s,A.id); return f?f.name:s.title; }
  if(A.t==='a') return A.id || 'Aset baru';
  if(A.t==='g') return 'Panduan';
  if(A.t==='k') return A.id;
  return s.title;
}

/* ── Dropdown (menu topbar, menu Baru, menu ⋯ pohon) ── */
let ideDdKey = null;
function ideDdTutup(){
  const d = document.getElementById('ide-dd');
  if(d) d.remove();
  ideDdKey = null;
}
/* kunci: identitas menu (klik kedua kali = tutup). anchor: elemen pemicu. o.kanan: ratakan ke tepi kanan pemicu. */
function ideDdBuka(kunci, html, anchor, o){
  o = o || {};
  const sama = ideDdKey === kunci;
  ideDdTutup();
  if(sama || !anchor) return;
  const d = document.createElement('div');
  d.id = 'ide-dd'; d.className = 'ide-dd'; d.innerHTML = html;
  document.body.appendChild(d);
  const r = anchor.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
  let left = o.kanan ? r.right - w : r.left;
  left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
  let top = r.bottom + 4;
  if(top + h > window.innerHeight - 8) top = Math.max(8, Math.min(top, window.innerHeight - h - 8));
  d.style.left = left + 'px'; d.style.top = top + 'px';
  ideDdKey = kunci;
}
/* Klik di dalam dropdown (setelah aksi dijalankan) atau di luar menutupnya. */
document.addEventListener('click', e => {
  if(!ideDdKey) return;
  if(e.target.closest('.ide-dd')){ setTimeout(ideDdTutup, 0); return; }
  if(e.target.closest('[data-a="menu"],[data-a="ide-baru-menu"],[data-a="ide-menu-bab"],[data-a="ide-menu-fk"]')) return;
  ideDdTutup();
});
document.addEventListener('keydown', e => { if(e.key === 'Escape' && ideDdKey) ideDdTutup(); });
window.addEventListener('resize', ideDdTutup);
/* Menu & toolbar format tidak boleh mencuri fokus dari editor (seleksi teks tetap hidup). */
document.addEventListener('mousedown', e => { if(e.target.closest('.ide-dd,.wys-tb')) e.preventDefault(); }, true);
