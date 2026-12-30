/* ═══ editor/ide/ide-periksa.js — Panel "Periksa": daftar temuan pemeriksa (galat, peringatan, info) dengan tombol Buka dan Salin ═══
   Tugas: render tab 🔎 Periksa di panel kanan, jalankan periksa(s) (pemeriksa.js), buka lokasi temuan, salin teks temuan (untuk dibagikan atau dicatat).
   Larangan: tidak mengubah cerita. Penyegaran otomatis ditunda (debounce) saat tab terbuka dan cerita berubah.
   Dipanggil oleh: ide-panel.js (idePanelTerapkan), ide-editor.js (ideSegar), aksi-ide.js (prAksi). Memakai: pemeriksa.js. */

let prHasil=[],_prT=null;
const prIkon={galat:'⛔',peringatan:'⚠️',info:'ℹ️'};
const prNama={galat:'Galat',peringatan:'Peringatan',info:'Catatan'};

function prHitung(s){try{prHasil=periksa(s)}catch(e){prHasil=[{tingkat:'galat',kode:'pemeriksa',teks:'Pemeriksa gagal berjalan: '+e.message,tujuan:null,salin:'[galat] Pemeriksa gagal berjalan: '+e.message}]}return prHasil}
const prJumlah=()=>prHasil.filter(x=>x.tingkat!=='info').length;

function idePeriksaRender(){
  const h=document.getElementById('ide-pper'),s=S();if(!h||!s)return;
  prHitung(s);
  const grup=['galat','peringatan','info'].map(t=>({t,l:prHasil.map((x,i)=>({x,i})).filter(o=>o.x.tingkat===t)})).filter(g=>g.l.length);
  const tab=document.querySelector('[data-a="ide-ptab"][data-id="periksa"]');if(tab)tab.textContent='🔎 Periksa'+(prJumlah()?` (${prJumlah()})`:'');
  h.innerHTML=`<p class="ide-hint">Memeriksa hubungan antar nilai di ceritamu: nilai yang salah ketik, tak pernah dipakai, anggota yang kurang isian, dan aturan yang tidak pernah jalan. Tidak mengubah apa pun.</p>`+
    `<div class="ide-row" style="margin:8px 0"><button type="button" data-a="ide-pr-segar">Periksa ulang</button>${prHasil.length?`<button type="button" data-a="ide-pr-salin-semua">Salin semua</button>`:''}</div>`+
    (grup.length?grup.map(g=>`<div class="pn-h">${prNama[g.t]} (${g.l.length})</div>`+g.l.map(({x,i})=>
      `<div class="pr-item pr-${x.tingkat}"><span class="pr-ik">${prIkon[x.tingkat]}</span><div class="pr-teks">${esc(x.teks)}${x.cara?`<div class="gl-cara">Cara memperbaiki: ${esc(x.cara)}</div>`:''}</div><div class="pr-aksi">${x.tujuan?`<button type="button" class="sm" data-a="ide-pr-buka" data-id="${i}">Lompat ke sana</button>`:''}<button type="button" class="sm" data-a="ide-pr-salin" data-id="${i}">Salin</button></div></div>`).join('')).join(''):
      `<p class="pr-ok">✅ Tidak ada temuan. Ceritamu terlihat rapi.</p>`);
}
/* Penyegaran otomatis saat tab terbuka dan cerita berubah. */
function idePeriksaTunda(){if(typeof idePanelTab==='undefined'||idePanelTab!=='periksa'||!idePanel)return;clearTimeout(_prT);_prT=setTimeout(idePeriksaRender,700)}

function prSalin(teks){
  try{navigator.clipboard.writeText(teks);toast('Disalin')}catch(_){
    const t=document.createElement('textarea');t.value=teks;document.body.appendChild(t);t.select();try{document.execCommand('copy');toast('Disalin')}catch(e){toast('Tidak bisa menyalin')}t.remove();
  }
}
function prAksi(a,id,el,s){
  if(a==='ide-pr-segar'){idePeriksaRender();return false}
  if(a==='ide-pr-salin-semua'){prSalin(prHasil.map(x=>x.salin).join('\n'));return false}
  const x=prHasil[+id];
  if(a==='ide-pr-salin'&&x){prSalin(x.salin);return false}
  if(a==='ide-pr-buka'&&x&&x.tujuan){
    const t=x.tujuan;
    if(t.jenis==='galat'){galatLompat(t.di);return false}
    /* di HP panel menutupi editor: tutup dulu supaya tujuannya terlihat */
    if(idePanel&&window.matchMedia('(max-width:767.98px)').matches){idePanel=false;simpanUI()}
    if(t.jenis==='k')ideBukaBerkas('k',t.id,'isi');else if(t.jenis==='p')ideBukaBerkas('p',t.id,'teks');else ideBukaBerkas('f',t.id,'kode');
    render();return false;
  }
  return undefined;
}
