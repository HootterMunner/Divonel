/* ═══ editor/aset-ui.js — pembantu UI aset (dipakai ide/ide-aset.js) ═══
   Tugas: jenisDari, medEl (elemen pratinjau gambar/audio/video), idDari (nama berkas → id aset), pasangGambar (latar di Play editor).
   Larangan: tidak ada dialog di sini; halaman Aset ada di editor/ide/ide-aset.js (sub-tab Aset di Main Editor).
   Dimuat setelah aset.js (memakai applyAset, revokeAset, daftarAset). */
const jenisDari=t=>String(t||'').startsWith('audio/')?'audio':String(t||'').startsWith('video/')?'video':'gambar';
const medEl=(jenis,u)=>jenis==='audio'?`<audio controls preload="none" src="${u}" style="width:100%"></audio>`:jenis==='video'?`<video muted playsinline preload="metadata" src="${u}" onloadedmetadata="this.currentTime=0.1" style="max-width:100%;max-height:120px;border-radius:8px"></video>`:`<img alt="" src="${u}" style="max-width:100%;max-height:120px;border-radius:8px">`;
const idDari=n=>String(n||'').replace(/\.[^.]*$/,'').replace(/[^A-Za-z0-9_.-]+/g,'-').replace(/^[^A-Za-z0-9]+/,'').slice(0,60)||'aset';
function pasangGambar(){ // Play di editor: isi <img class="bgi"> lewat resolveAset (online → cache → IndexedDB → placeholder)
  const s=S(),el=document.querySelector('#app .stage .bgi');if(!s||!el)return;
  revokeAset(); // DOM sudah diganti: URL render sebelumnya (scene yang sama) tidak dipakai lagi
  applyAset(el,s.id,el.dataset.gambar,'img').catch(e=>console.warn('[gambar]',e));
}
