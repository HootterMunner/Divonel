/* ═══ editor/aksi/aksi-nav.js — aksi: navigasi: pindah view (Main/Peta), Pustaka, menu global, undo/redo, buka cerita ═══
   Dipanggil dari aksi.js. Nilai kembali: undefined = bukan aksi modul ini; true = save()+render();
   false = selesai tanpa render; 'stop' = selesai (render ditangani sendiri); 'render' = render saja.
   Aksi sidebar/laci/panel/tab ada di aksi-ide.js (modul pertama). */
function aksiNav(a,id,el,s){
  let go=true;
  switch(a){
    case 'view': diPustaka=false; docView=(id==='map')?'map':'main'; laci=false; simpanUI(); if(docView==='map') save(); break;
    case 'pustaka': diPustaka=true; laci=false; docView='main'; ideSid=null; simpanUI(); break;
    case 'menu': menuDlg(id, el); go=false; break;
    case 'guide': diPustaka=false; docView='main'; ideAktif={t:'g',id:null}; simpanUI(); break; /* tombol Panduan di Pustaka */
    case 'undo': document.execCommand('undo'); go=false; break;
    case 'redo': document.execCommand('redo'); go=false; break;
    case 'open':eng=null;db.active=id;diPustaka=false;docView='main';hist=[];sel=null;laci=false;ideSid=null;ideAktif=null;break;
    default: return undefined;
  }
  return go;
}
