/* ═══ editor/tampilan/menu.js — Menu global: File / Edit / Format / Pengaturan (dropdown) ═══
   Tugas: MENU_DAFTAR, loginInfo/loginBtnHTML, menuItems (isi tiap menu), menuDlg (membuka dropdown dari tombol topbar;
          di HP menu "opsi" memuat semuanya). Dipanggil aksi-nav.js case 'menu'.
   Larangan: hanya memakai aksi yang ada di aksi/*.js; tidak mengubah data langsung. Dimuat SEBELUM ide/ide-topbar.js.
   Hanya editor (tidak masuk BERKAS_PLAYER). Login: desktop = tombol di topbar, HP = menu opsi (⋮). */

const MENU_DAFTAR = [['file','File'],['edit','Edit'],['format','Format'],['pengaturan','Pengaturan']];

/* Keadaan login → teks tombol. Aman bila Supabase gagal dimuat (sb undefined). */
function loginInfo(){
  if(typeof sb !== 'undefined' && sb && typeof sbUser !== 'undefined' && sbUser){
    return sbUser.is_anonymous
      ? { label:'👤 Tamu', title:'Tamu', masuk:false }
      : { label:'👤 ' + esc((sbUser.email||'User').split('@')[0]), masuk:true };
  }
  return { label:'Login', masuk:false };
}

function loginBtnHTML(){
  if(desktop) return '';   // aplikasi Windows: tanpa akun cloud (penggantinya folder + GitHub)
  const u = loginInfo();
  return `<button type="button" class="btn-user rb-user" data-a="login"` +
    (u.title ? ` title="${u.title}"` : '') +
    (u.masuk ? ` style="color:var(--p)"` : '') + `>${u.label}</button>`;
}

/* Isi tiap menu. Item = {label, a (data-a), id (data-id), dis, k (pintasan)} atau {h:'judul'} atau {sep:1}. */
function menuItems(id){
  const s = S(), A = (typeof ideValidasi==='function' && s) ? ideValidasi(s) : null;
  const teks = !!(A && A.t==='p' && ideTab==='teks' && docView==='main');
  const fm = (a,label,k)=>({ label, a:'fmt', id:a, dis:!teks, k });
  switch(id){
    case 'file': return [
      { h:'Baru' },
      { label:'📁 Bab baru',        a:'ide-baru', id:'bab' },
      { label:'📄 Passage cerita',  a:'ide-baru', id:'cerita' },
      { label:'&lt;/&gt; Passage kode',   a:'ide-baru', id:'kode' },
      { label:'🖼 Aset',            a:'ide-baru', id:'aset' },
      { sep:1 },
      { label:'📚 Pustaka',         a:'pustaka' },
      { label:'⬇ Ekspor…',         a:'exp', id: s ? s.id : '' },
      ...dkMenu(s ? s.id : ''),
      { sep:1 },
      { h:'Tukar teks' },
      { label:'📋 Salin bagian ini sebagai teks', a:'ide-tt-salin', dis: !(A && (A.t==='p'||A.t==='f'||A.t==='k')) },
      { label:'📥 Tempel bagian dari teks…',      a:'ide-tt-tempel', dis: !(A && (A.t==='p'||A.t==='f'||A.t==='k')) },
      { label:'📋 Ringkasan cerita sebagai teks', a:'ide-tt-ringkas', dis: !s },
      ...(desktop ? [] : [{ sep:1 }, { label:'☁ Cloud', a:'cloud' }])
    ];
    case 'edit': return [
      { label:'↶ Urungkan',   a:'undo', k:'Ctrl+Z' },
      { label:'↷ Ulangi',     a:'redo', k:'Ctrl+Y' },
      { sep:1 },
      { label:'🔍 Cari bagian…',       a:'cari' },
      { label:'⚙ Nilai awal cerita…',  a:'awal' },
      { sep:1 },
      { label:'🗑 Hapus berkas aktif', a:'ide-hapus', dis: !(A && (A.t==='p'||A.t==='f'||(A.t==='a'&&A.id))) }
    ];
    case 'format': return [
      fm('bold','𝐁 Tebal','Ctrl+B'), fm('italic','𝑰 Miring','Ctrl+I'), fm('underline','U̲ Garis bawah','Ctrl+U'),
      { sep:1 },
      fm('h2','Judul'), fm('h3','Sub-judul'), fm('quote','❝ Kutipan'),
      fm('ul','• Daftar poin'), fm('ol','1. Daftar angka'),
      { sep:1 },
      fm('img','🖼 Sisipkan gambar (URL)…'), fm('link','🔗 Tautan…'), fm('clear','⌫ Bersihkan format')
    ];
    case 'pengaturan': return [
      { label:'🚀 Cara membuat game',  a:'ide-mulai' },
      { label:'? Bantuan',           a:'bantuan' },
      { label:'📖 Panduan menulis skrip', a:'ide-panduan' },
      { label:'⚙ Preferensi',       a:'pref' },
      { sep:1 },
      { label:'▤ Sidebar tampil/sembunyi', a:'laci' },
      { label:'▣ Panel kanan tampil/sembunyi', a:'ide-panel', id:'info' }
    ];
    case 'opsi': { /* HP: semuanya dalam satu menu */
      const v = (k,l)=>({ label:(docView===k?'✓ ':'')+l, a:'view', id:k });
      return [
        { h:'Tampilan' }, v('main','Main / Editor'), v('map','Peta / Map'),
        { label:'▶ Play (pratinjau)', a:'ide-panel', id:'play' },
        { label:'ℹ Info bagian',      a:'ide-panel', id:'info' },
        ...(desktop ? [] : [{ sep:1 }, { h:'Akun' }, { label: loginInfo().label, a:'login' }]),
        { sep:1 }, { h:'File' },       ...menuItems('file').slice(1),
        { sep:1 }, { h:'Edit' },       ...menuItems('edit'),
        { sep:1 }, { h:'Pengaturan' }, ...menuItems('pengaturan')
      ];
    }
  }
  return [];
}

function menuHTML(id){
  return menuItems(id).map(i=>{
    if(i.sep) return '<hr>';
    if(i.h)   return `<div class="dd-h">${i.h}</div>`;
    return `<button type="button" data-a="${i.a}"${i.id!==undefined?` data-id="${esc(String(i.id))}"`:''}${i.dis?' disabled':''}>${i.label}${i.k?`<span class="dd-k">${i.k}</span>`:''}</button>`;
  }).join('');
}

/* Dropdown dari tombol topbar (el). Klik tombol yang sama sekali lagi = tutup. */
function menuDlg(id, el){
  if(typeof ideDdBuka !== 'function') return;
  ideDdBuka('menu:'+id, menuHTML(id), el, { kanan: id==='opsi' || id==='pengaturan' && window.innerWidth<768 });
}
