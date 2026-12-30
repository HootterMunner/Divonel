/* ═══ editor/aksi-skrip.js — aksi: folder kode, nilai awal cerita ═══
   Dipanggil dari aksi.js. Nilai kembali: undefined = bukan aksi modul ini; true = save()+render();
   false = selesai tanpa render; 'stop' = selesai (render ditangani sendiri); 'render' = render saja. */
function aksiSkrip(a,id,el,s){
  let go=true;
  switch(a){
    case 'nf':one('Folder baru','',v=>{(s.folders=s.folders||[]).push({id:uid(),name:v,parent:id||null})});go=false;break;
    case 'rf':{const f=s.folders.find(x=>x.id===id);one('Ganti nama folder',f.name,v=>f.name=v);go=false;break}
    case 'df':ask('Hapus folder ini? Isinya dipindah ke folder di atasnya.',()=>{const f=s.folders.find(x=>x.id===id);s.folders.forEach(x=>{if(x.parent===id)x.parent=f.parent||null});(s.files||[]).forEach(x=>{if(x.folder===id)x.folder=f.parent||null});s.folders=s.folders.filter(x=>x.id!==id)});go=false;break;
    case 'awal':dlg(`<h2>Nilai awal cerita</h2><p class="sub">Satu per baris. Contoh: emas = 0, nyawa = 3, nama = Pemain, tas = daftar roti, peta</p><textarea id="f1">${esc(s.awal||'')}</textarea>${btns()}`,()=>{try{parseAwal($('f1').value)}catch(e){warn(galatSingkat(s,e.message));galatNilaiAwal(e.message);return false}s.awal=$('f1').value});go=false;break;
    default: return undefined;
  }
  return go;
}
