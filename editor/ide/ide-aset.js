/* ═══ editor/ide/ide-aset.js — Mode Aset: unggah (seret & lepas) + pratinjau visual ═══
   Tugas: halaman Aset di Main Editor. A.id === null → tambah aset baru (area seret & lepas, validasi codec lewat validasiAset,
          pratinjau, isi ID, Tambah). A.id terisi → pratinjau aset, info, daftar bagian pemakai, tombol Hapus.
   Larangan: tidak mengubah format penyimpanan aset (tambahAset/hapusAset di aset.js). Aset TIDAK muncul di Peta.
   Dipanggil oleh: ide-editor.js (ideAsetHTML/ideAsetPasang), aksi-ide.js. Memakai: validasiAset, tambahAset, hapusAset, asetGet,
          entriCerita, daftarAset, ukuranTeks, idDari, jenisDari (aset.js, aset-ui.js, penyimpanan.js). */

let ideAsetBaru=null,ideAsetTok=0,ideAsetUrl=null;
const ideAsetCabut=()=>{if(ideAsetUrl){URL.revokeObjectURL(ideAsetUrl);ideAsetUrl=null}};
function ideAsetMedia(jenis,u){
  return jenis==='audio'?`<audio controls src="${u}"></audio>`:jenis==='video'?`<video controls playsinline preload="metadata" src="${u}"></video>`:`<img alt="Pratinjau aset" src="${u}">`;
}

function ideAsetHTML(s,A){
  if(A.id===null){
    return `<div class="ide-sec"><span>Tambah aset</span></div>`+
      (idb?'':`<p class="ide-err">IndexedDB tidak tersedia (mode terbatas). Aset belum bisa ditambahkan.</p>`)+
      `<div class="drop" id="ide-drop" tabindex="0" role="button" aria-label="Pilih berkas aset"><b>Ketuk untuk memilih berkas</b>Gambar, audio, atau video; boleh beberapa sekaligus (di komputer juga bisa diseret ke sini)</div>`+
      `<input type="file" id="ide-af" accept="image/*,audio/*,video/*" multiple hidden ${idb?'':'disabled'}>`+
      `<div id="ide-anew"></div>`;
  }
  return `<div class="ide-sec"><span>Pratinjau</span></div><div class="aset-pv" id="ide-apv">Memuat…</div>`+
    `<div class="ide-sec"><span>Info</span></div><div class="aset-meta" id="ide-ameta"></div>`+
    ideAsetMetaHTML(s,A.id)+
    `<div class="ide-sec"><span>Dipakai oleh</span></div><div id="ide-apakai"></div>`+
    `<div class="ide-sec"><span>Zona bahaya</span></div><button type="button" class="del" data-a="ide-hapus" style="border:1px solid var(--err)">🗑 Hapus aset ini</button>`;
}

/* Keterangan aset (skema): disimpan tiap kali kolom diubah. */
function ideAsetMetaHTML(s,id){
  const m=metaAset(s,id);if(!m)return '';
  const isi=(k,label,v)=>`<label for="ide-am-${k}">${label}</label><input id="ide-am-${k}" data-am="${k}" data-tanpa-live value="${esc(v)}">`;
  return `<div class="ide-sec"><span>Keterangan</span></div><label for="ide-am-jenis">Jenis</label><select id="ide-am-jenis" data-am="jenis" data-tanpa-live>${ASET_JENIS.map(j=>`<option value="${j}"${j===m.jenis?' selected':''}>${j}</option>`).join('')}</select>`+
    isi('tag','Tag (pisahkan dengan koma)',m.tag.join(', '))+isi('gaya','Nama gaya',m.gaya)+
    (String(m.tipe).startsWith('image/')&&m.jenis==='latar'?`<label for="ide-am-fokusX">Titik fokus (0–100): mendatar, lalu tegak. Atau ketuk gambar di atas.</label><div class="row"><input id="ide-am-fokusX" data-am="fokusX" data-tanpa-live type="number" inputmode="numeric" min="0" max="100" value="${m.fokus.x}" aria-label="Fokus mendatar" style="width:90px"><input id="ide-am-fokusY" data-am="fokusY" data-tanpa-live type="number" inputmode="numeric" min="0" max="100" value="${m.fokus.y}" aria-label="Fokus tegak" style="width:90px"></div><label class="row" style="gap:8px"><input type="checkbox" id="ide-am-bingkai" data-am="bingkai" data-tanpa-live${m.bingkai?' checked':''} style="width:auto"> Bingkai hitam (gambar utuh, tidak dipotong)</label>`:'')+
    `<label for="ide-am-prompt">Prompt asal</label><textarea id="ide-am-prompt" data-am="prompt" data-tanpa-live rows="3">${esc(m.prompt)}</textarea>`+isi('lisensi','Lisensi',m.lisensi);
}
try{document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.am;if(!k)return;const s=S(),A=ideAktif;if(!s||!A||A.t!=='a'||!A.id)return;if(ubahMetaAset(s,A.id,{[k]:e.target.type==='checkbox'?e.target.checked:e.target.value})){save();if(k==='jenis')ideEditorRender()}})}catch(e){}

async function ideAsetPasang(s,A){
  ideAsetCabut();ideAsetTok++;ideAsetBaru=null;
  if(A.id===null)return;
  const tok=ideAsetTok,id=A.id,e=entriCerita(s,id)||{};
  let r=null;try{r=idb?await asetGet(s.id,id):null}catch(_){}
  if(tok!==ideAsetTok||!document.getElementById('ide-apv'))return;
  const tp=(r&&r.tipe)||e.tipe||'';
  const pv=document.getElementById('ide-apv');
  if(r&&r.blob instanceof Blob){ideAsetUrl=URL.createObjectURL(r.blob);pv.innerHTML=ideAsetMedia(jenisDari(tp),ideAsetUrl)}
  else pv.innerHTML=`<p class="ide-err">Aset belum tersedia di perangkat ini. Pemain akan melihat placeholder.</p>`;
  document.getElementById('ide-ameta').innerHTML=`<b>ID</b><span>${esc(id)}</span><b>Jenis</b><span>${esc(tp||'—')}</span><b>Ukuran</b><span>${r?ukuranTeks(r.ukuran||0):'—'}</span><b>Path</b><span>${esc(e.path||'—')}</span>`;
  const pk=ideAsetDipakai(s,id);
  document.getElementById('ide-apakai').innerHTML=pk.length?pk.map(p=>`<span class="skr-chip"><b data-a="ide-buka" data-k="p" data-id="${p.id}">${esc(p.title)}</b></span>`).join(''):`<span class="ide-hint">${ideTersambungA(s,id)?'Dipakai lewat Nilai awal, skrip bersama, atau layar.':'Belum dipakai (⚠). Pasang sebagai gambar latar lewat Properti bagian cerita.'}</span>`;
}

/* Ketuk pratinjau latar = pindahkan titik fokus ke situ. */
document.addEventListener('click',e=>{
  const g=e.target.closest&&e.target.closest('#ide-apv img'),ix=document.getElementById('ide-am-fokusX'),s=S(),A=ideAktif;if(!g||!ix||!s||!A||A.t!=='a'||!A.id)return;
  const r=g.getBoundingClientRect();if(!r.width||!r.height)return;
  if(ubahMetaAset(s,A.id,{fokusX:(e.clientX-r.left)/r.width*100,fokusY:(e.clientY-r.top)/r.height*100})){const f=metaAset(s,A.id).fokus;ix.value=f.x;document.getElementById('ide-am-fokusY').value=f.y;save()}
});

/* ── Berkas dipilih / dilepas di area unggah ── */
async function ideAsetPilih(f){
  const s=S(),A=ideAktif;if(!s||!A||A.t!=='a'||A.id!==null||!f)return;
  const host=document.getElementById('ide-anew');if(!host)return;
  const tok=++ideAsetTok;ideAsetBaru=null;ideAsetCabut();
  host.innerHTML=`<p class="ide-hint">Memeriksa…</p>`;
  const h=await validasiAset(f);
  if(tok!==ideAsetTok||!document.getElementById('ide-anew'))return;
  if(!h.ok){host.innerHTML=`<p class="ide-err">${esc(h.galat)}</p>`;return}
  const blob=new Blob([f],{type:h.mime});
  ideAsetBaru={blob,h};
  ideAsetUrl=URL.createObjectURL(blob);
  host.innerHTML=`<div class="aset-pv">${ideAsetMedia(h.jenis,ideAsetUrl)}</div>`+
    `<p class="ide-ok">✓ ${esc(h.format)} · ${ukuranTeks(f.size)}</p>`+
    h.peringatan.map(m=>`<p class="ide-err">⚠ ${esc(m)}</p>`).join('')+
    (f.size>INFO_BESAR?`<p class="ide-hint">Berkas cukup besar (${ukuranTeks(f.size)}). Pertimbangkan format lebih kecil.</p>`:'')+
    `<label for="ide-aid">ID aset</label><input id="ide-aid" maxlength="64" autocapitalize="off" spellcheck="false" data-tanpa-live value="${esc(idDari(f.name))}"><div id="ide-aidn" class="ide-hint"></div>`+
    `<button type="button" class="pr" id="ide-aadd" data-a="ide-aset-tambah">Tambahkan aset</button>`;
  ideAsetCek();
}
function ideAsetCek(){
  const s=S(),b=ideAsetBaru,bt=document.getElementById('ide-aadd'),n=document.getElementById('ide-aidn'),i=document.getElementById('ide-aid');
  if(!s||!b||!bt||!n||!i)return;
  const id=i.value.trim();let g='',salah=false;
  if(!ID_ASET.test(id)){g='ID: huruf, angka, _ - . saja; awali huruf atau angka; maksimal 64 karakter.';salah=true}
  else{const ada=entriCerita(s,id);if(ada&&ada.tipe!==b.blob.type){g='ID sudah dipakai untuk jenis lain. Ganti ID atau hapus aset lama.';salah=true}else if(ada)g='ID sudah ada: aset lama akan diganti.'}
  n.className=salah?'ide-err':'ide-hint';n.textContent=g;bt.disabled=salah;
}
async function ideAsetTambah(){
  const s=S(),b=ideAsetBaru,bt=document.getElementById('ide-aadd'),i=document.getElementById('ide-aid');
  if(!s||!b||!bt||!i||bt.disabled)return;
  if(b.blob.size>KONFIRM_BESAR&&!b.sudahYa){b.sudahYa=true;bt.textContent='Berkas besar. Ya, lanjutkan';return}
  const id=i.value.trim();bt.disabled=true;bt.textContent='Menambahkan…';
  try{
    await tambahAset(s.id,id,b.blob);
    toast('Aset "'+id+'" ditambahkan');
    ideBukaBerkas('a',id);
    ideSbRender();ideEditorRender();ideTopbarSegar();
  }catch(e){bt.textContent='Tambahkan aset';bt.disabled=false;toast('Gagal menambah aset: '+((e&&e.message)||e))}
}

/* Beberapa berkas sekaligus: langsung ditambahkan dengan ID dari nama berkas. Aset lama tidak pernah ditimpa (ID diberi -2, -3 …). */
async function ideAsetBanyak(files){
  const s=S(),A=ideAktif,host=document.getElementById('ide-anew');if(!s||!A||A.t!=='a'||A.id!==null||!host)return;
  ideAsetTok++;ideAsetBaru=null;ideAsetCabut();
  const jadi=[],gagal=[];
  for(const f of files){
    host.innerHTML=`<p class="ide-hint">Menambahkan ${jadi.length+gagal.length+1} dari ${files.length}…</p>`;
    try{
      const h=await validasiAset(f);if(!h.ok){gagal.push(f.name+': '+h.galat);continue}
      const dasar=idDari(f.name);let id=dasar,i=2;while(entriCerita(s,id))id=dasar.slice(0,60)+'-'+i++;
      if(!ID_ASET.test(id)){gagal.push(f.name+': nama berkas tidak bisa dijadikan ID');continue}
      await tambahAset(s.id,id,new Blob([f],{type:h.mime}));jadi.push(id+(f.size>KONFIRM_BESAR?' (berkas besar)':''));
    }catch(e){gagal.push(f.name+': '+((e&&e.message)||e))}
  }
  ideSbRender();ideTopbarSegar();
  const h=document.getElementById('ide-anew');if(!h)return;
  h.innerHTML=(jadi.length?`<p class="ide-ok">✓ ${jadi.length} aset ditambahkan: ${jadi.map(esc).join(', ')}</p>`:'')+gagal.map(g=>`<p class="ide-err">⚠ ${esc(g)}</p>`).join('');
}
const ideAsetTerima=l=>{const a=[...(l||[])];if(a.length>1)ideAsetBanyak(a);else if(a[0])ideAsetPilih(a[0])};

/* ── Pendengar: pilih berkas, seret & lepas, ketik ID ── */
document.addEventListener('click',e=>{
  const d=e.target.closest&&e.target.closest('#ide-drop');if(!d)return;
  const f=document.getElementById('ide-af');if(f)f.click();
});
document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.id==='ide-drop'){e.preventDefault();const f=document.getElementById('ide-af');if(f)f.click()}
});
document.addEventListener('change',e=>{
  if(e.target.id!=='ide-af')return;
  ideAsetTerima(e.target.files);e.target.value='';
});
document.addEventListener('input',e=>{if(e.target.id==='ide-aid')ideAsetCek()});
['dragenter','dragover'].forEach(ev=>document.addEventListener(ev,e=>{
  const d=e.target.closest&&e.target.closest('#ide-drop');if(!d)return;
  e.preventDefault();d.classList.add('over');
}));
document.addEventListener('dragleave',e=>{const d=e.target.closest&&e.target.closest('#ide-drop');if(d)d.classList.remove('over')});
document.addEventListener('drop',e=>{
  const d=e.target.closest&&e.target.closest('#ide-drop');if(!d)return;
  e.preventDefault();d.classList.remove('over');
  ideAsetTerima(e.dataTransfer&&e.dataTransfer.files);
});
