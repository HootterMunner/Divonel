/* ═══ editor/aksi/aksi-bagian.js — aksi: tombol Simpan dialog (ds), sambung otomatis bab, mulai, favorit, debug ═══
   Dipanggil dari aksi.js. Nilai kembali: undefined = bukan aksi modul ini; true = save()+render();
   false = selesai tanpa render; 'stop' = selesai (render ditangani sendiri); 'render' = render saja.
   Edit bagian (judul, teks, pilihan, properti) kini inline di Main Editor: lihat aksi-ide.js & ide/*. */
function aksiBagian(a,id,el,s){
  let go=true;
  switch(a){
    case 'st':D.close();s.passages.forEach(p=>p.start=p.id===id);break;
    case 'chn':chain(s,id);break;
    case 'ds':if(onSave&&onSave()===false){go=false;break}D.close();save();render();return 'stop';
    case 'cpg':{try{navigator.clipboard.writeText($(id).textContent)}catch(_){}go=false;break}
    case 'fav':{const p=P(s,id);if(p){if(p.fav)delete p.fav;else p.fav=true}break}
    case 'sel':sel=sel===id?null:id;break;
    case 'dbg':if(eng)eng.dbg=!eng.dbg;go=false;break;
    default: return undefined;
  }
  return go;
}
