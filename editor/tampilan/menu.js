/* ═══ editor/tampilan/menu.js — Menu topbar: File / Editor / Format / Setting ═══
   Isi: MENU_DAFTAR (urutan & nama menu), loginInfo/loginBtnHTML (tombol login),
   menuItems (isi tiap menu), menuDlg (dialog menu; dipanggil aksi-nav.js case 'menu').
   Dimuat SEBELUM topbar.js. Hanya untuk editor — TIDAK masuk BERKAS_PLAYER.
   Aturan login: DESKTOP = tombol di ribbon utama (topbar.js, lewat loginBtnHTML),
   tidak ada di menu. MOBILE = item pertama di menu Setting. */

const MENU_DAFTAR = [['file','File'],['editor','Editor'],['format','Format'],['setting','Setting']];

/* Keadaan login → teks tombol. Aman bila Supabase gagal dimuat (sb undefined). */
function loginInfo(){
  if(typeof sb !== 'undefined' && sb && typeof sbUser !== 'undefined' && sbUser){
    return sbUser.is_anonymous
      ? { label:'👤 Tamu', title:'Tamu', masuk:false }
      : { label:'👤 ' + esc((sbUser.email||'User').split('@')[0]), masuk:true };
  }
  return { label:'Login', masuk:false };
}

/* Tombol login untuk ribbon desktop (markup & kelas sama seperti sebelumnya). */
function loginBtnHTML(){
  const u = loginInfo();
  return `<button type="button" class="btn-user rb-user" data-a="login"` +
    (u.title ? ` title="${u.title}"` : '') +
    (u.masuk ? ` style="color:var(--p)"` : '') + `>${u.label}</button>`;
}

/* Isi tiap menu. Setiap item = {label, a (data-a), id (data-id, opsional)}.
   Hanya memakai aksi yang sudah ada di modul aksi-*.js. */
function menuItems(id, mobile){
  const s = S();
  switch(id){
    case 'file': return [
      { label:'📚 Pustaka',  a:'pustaka' },
      { label:'⬇ Ekspor…',  a:'exp', id: s ? s.id : '' },
      { label:'☁ Cloud',    a:'cloud' }
    ];
    case 'editor': return [
      { label:'✎ Mode edit teks', a:'edtoggle' },
      { label:'☰ Daftar bab',     a:'laci' }
    ];
    case 'format': return [];   // belum ada isi nyata
    case 'setting': return [
      ...(mobile ? [{ label: loginInfo().label, a:'login' }] : []),
      { label:'📖 Panduan', a:'guide' }
    ];
  }
  return [];
}

/* Dialog menu: daftar tombol, tiap tombol memicu aksi lewat data-a (pola sama dengan 'viewmenu'). */
function menuDlg(id){
  const mobile = window.innerWidth < 768;
  const nama = (MENU_DAFTAR.find(m => m[0] === id) || [id, id])[1];
  const items = menuItems(id, mobile);
  const isi = items.length
    ? items.map(i =>
        `<button type="button" data-a="${i.a}"` +
        (i.id !== undefined ? ` data-id="${esc(String(i.id))}"` : '') +
        ` style="width:100%;justify-content:flex-start">${i.label}</button>`).join('')
    : `<p class="sub">Menu ini belum punya isi.</p>`;
  const pref = id === 'setting'
    ? `<button type="button" id="mpref" style="width:100%;justify-content:flex-start">⚙ Preferensi</button>` : '';
  dlg(`<h2>${nama}</h2><div class="row" style="flex-direction:column;gap:8px">${isi}${pref}</div>` +
      `<div class="row" style="justify-content:flex-end;margin-top:8px"><button data-a="dx">Tutup</button></div>`, null);
  const mp = document.getElementById('mpref');
  if(mp) mp.onclick = () => { if(typeof prefDlg === 'function') prefDlg(); };
}
