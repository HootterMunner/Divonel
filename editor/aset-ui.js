/* ═══ editor/aset-ui.js — pembantu UI aset (dipakai ide/ide-aset.js) ═══
   Tugas: jenisDari, medEl (elemen pratinjau gambar/audio/video), idDari (nama berkas → id aset), pasangGambar (latar di Play editor).
   Larangan: tidak ada dialog di sini; halaman Aset ada di editor/ide/ide-aset.js (sub-tab Aset di Main Editor).
   Dimuat setelah aset.js (memakai applyAset, revokeAset, daftarAset). */
const jenisDari=t=>String(t||'').startsWith('audio/')?'audio':String(t||'').startsWith('video/')?'video':'gambar';
/* cuplikan video: lompat sedikit agar ada gambar. Pendengar, bukan atribut on…, supaya aplikasi desktop boleh melarang skrip sebaris. */
document.addEventListener('loadedmetadata',e=>{const v=e.target;if(v&&v.tagName==='VIDEO'&&v.hasAttribute('data-cuplik'))v.currentTime=0.1},true);
const medEl=(jenis,u)=>jenis==='audio'?`<audio controls preload="none" src="${u}" style="width:100%"></audio>`:jenis==='video'?`<video muted playsinline preload="metadata" src="${u}" data-cuplik style="max-width:100%;max-height:120px;border-radius:8px"></video>`:`<img alt="" src="${u}" style="max-width:100%;max-height:120px;border-radius:8px">`;
const idDari=n=>String(n||'').replace(/\.[^.]*$/,'').replace(/[^A-Za-z0-9_.-]+/g,'-').replace(/^[^A-Za-z0-9]+/,'').slice(0,60)||'aset';
/* Suara latar di Play editor: URL blob milik pemutar sendiri (tidak ikut dicabut saat scene berganti). */
kaitSuara=async(idc,id)=>{const r=idb?await asetGet(idc,id).catch(()=>null):null;return r&&r.blob instanceof Blob&&String(r.tipe).startsWith('audio/')?URL.createObjectURL(r.blob):null};
function pasangGambar(){ // Play di editor: isi <img class="bgi"> lewat resolveAset (online → cache → IndexedDB → placeholder)
  const s=S(),els=document.querySelectorAll('#app .stage img[data-gambar]');if(!s||!els.length)return;
  revokeAset(); // DOM sudah diganti: URL render sebelumnya (scene yang sama) tidak dipakai lagi
  els.forEach(el=>applyAset(el,s.id,el.dataset.gambar,'img').catch(e=>console.warn('[gambar]',e)));
}
