/* ═══ editor/ide/ide-properti.js — sub-tab Properti (bagian cerita & skrip) ═══
   Tugas: form pengaturan: Bab/Folder, Awal, Favorit, Jenis skrip, Gambar latar, Tag (tambah/hapus), Warna kustom node
          (dipakai Peta), Hapus. Semua perubahan langsung disimpan (tanpa tombol Simpan).
   Larangan: tidak membuka dialog untuk edit biasa; field baru opsional saja (tags, warna, fav).
   Dipanggil oleh: ide-editor.js. Aksi klik: aksi-ide.js (ide-tag-*, ide-warna, ide-gbr, ide-hapus). Memakai: cOpts, fOpts. */

function ideTagWarnaHTML(o){
  const tg=ideTagDari(o),w=ideWarna(o);
  const dl=ideSemuaTag(S()).filter(x=>!tg.some(y=>y.toLowerCase()===x.toLowerCase()));
  return `<div class="ide-sec"><span>Tag</span></div>`+
    `<div id="ide-tags">${ideTagChipsHTML(tg)}</div>`+
    `<div class="ide-row"><input id="ide-tag-in" class="grow" style="margin:0" list="ide-tag-dl" placeholder="Tambah tag lalu Enter" maxlength="32" autocomplete="off" data-tanpa-live><button type="button" class="sm" data-a="ide-tag-add">Tambah</button></div>`+
    `<datalist id="ide-tag-dl">${dl.map(t=>`<option value="${esc(t)}">`).join('')}</datalist>`+
    `<div class="ide-sec"><span>Warna node di Peta</span></div>`+
    `<div class="warna-row"><button type="button" class="warna-sw none${w?'':' on'}" data-a="ide-warna" data-id="" title="Warna bawaan" aria-label="Warna bawaan"></button>`+
    IDE_WARNA.map(c=>`<button type="button" class="warna-sw${w===c?' on':''}" style="background:${c}" data-a="ide-warna" data-id="${c}" aria-label="Warna ${c}"></button>`).join('')+
    `<input type="color" id="ide-warna-c" value="${w||'#3b82f6'}" aria-label="Warna kustom"></div>`;
}
function ideTagChipsHTML(tg){
  return tg.length?tg.map(t=>`<span class="tag-chip">#${esc(t)}<button type="button" data-a="ide-tag-del" data-id="${esc(t)}" aria-label="Hapus tag ${esc(t)}">×</button></span>`).join(''):'<span class="ide-hint">Belum ada tag.</span>';
}

function idePropHTML(s,t,o){
  if(!o)return '';
  const cek=(id,l,v)=>`<label class="ck" style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="${id}" ${v?'checked':''} style="width:auto;margin:0">${l}</label>`;
  let h='';
  if(t==='p'){
    h+=`<div class="ide-sec"><span>Umum</span></div><label for="ide-p-bab">Bab</label><select id="ide-p-bab">${cOpts(s,o.chapter)}</select>`+
      cek('ide-p-start','★ Bagian awal cerita',o.start)+cek('ide-p-fav','☆ Favorit',o.fav)+
      `<div class="ide-sec"><span>Gambar latar</span></div><div id="ide-gbr"></div>`;
  }else{
    const md=mode(o);
    h+=`<div class="ide-sec"><span>Umum</span></div><label for="ide-f-fol">Folder</label><select id="ide-f-fol">${fOpts(s,o.folder)}</select>`+
      `<label for="ide-f-md">Jenis</label><select id="ide-f-md"><option value="biasa" ${md==='biasa'?'selected':''}>Biasa: jalan di bagian yang disambungkan</option><option value="tiap" ${md==='tiap'?'selected':''}>Otomatis: jalan di setiap bagian</option><option value="bersama" ${md==='bersama'?'selected':''}>Bersama: fungsi untuk skrip lain</option></select>`+
      cek('ide-f-fav','☆ Favorit',o.fav);
  }
  h+=ideTagWarnaHTML(o);
  h+=`<div class="ide-sec"><span>Zona bahaya</span></div><button type="button" class="del" data-a="ide-hapus" style="border:1px solid var(--err)">🗑 Hapus ${t==='p'?'bagian':'skrip'} ini</button>`;
  return h;
}

/* Daftar gambar latar: hanya aset bergambar; thumbnail dimuat lewat applyAset (aset.js). */
function ideGambarPasang(s,p){
  const h=document.getElementById('ide-gbr');if(!h||!p)return;
  const ids=Object.keys(daftarAset(s)).filter(id=>String((entriCerita(s,id)||{}).tipe||'').startsWith('image/'));
  if(!ids.length){h.innerHTML=`<p class="ide-hint">Belum ada aset gambar. Tambahkan lewat + Baru → Aset.</p>`;return}
  h.innerHTML=`<div class="gbr-grid"><button type="button" class="gbr-it${p.gambar?'':' on'}" data-a="ide-gbr" data-id="" style="display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--t2)">Tanpa gambar</button>`+
    ids.map(id=>`<button type="button" class="gbr-it${p.gambar===id?' on':''}" data-a="ide-gbr" data-id="${esc(id)}" title="${esc(id)}"><img alt="" data-aset="${esc(id)}"><span>${esc(id)}</span></button>`).join('')+`</div>`;
  h.querySelectorAll('img[data-aset]').forEach(el=>{try{applyAset(el,s.id,el.dataset.aset,'img')}catch(_){}});
}

/* ── Pendengar (delegasi) ── */
document.addEventListener('change',e=>{
  const t=e.target,s=S(),A=ideAktif;if(!s||!A||!t||!t.id)return;
  if(A.t==='p'){
    const p=P(s,A.id);if(!p)return;
    if(t.id==='ide-p-bab'){const nc=t.value||null,moved=nc!==(p.chapter||null);p.chapter=nc;if(moved&&nc)joinChain(s,p);if(nc)ideBuka.add(nc);ideBukaSimpan()}
    else if(t.id==='ide-p-start'){if(t.checked)s.passages.forEach(x=>x.start=x.id===p.id);else{p.start=false;if(!s.passages.some(x=>x.start))p.start=true,t.checked=true}}
    else if(t.id==='ide-p-fav'){if(t.checked)p.fav=true;else delete p.fav}
    else return;
    save();ideSegar();
  }else if(A.t==='f'){
    const f=ideAdaSkrip(s,A.id);if(!f)return;
    if(t.id==='ide-f-fol'){f.folder=t.value||null;if(f.folder)ideBuka.add(f.folder);ideBukaSimpan()}
    else if(t.id==='ide-f-md'){f.mode=t.value;f.lib=t.value==='bersama'}
    else if(t.id==='ide-f-fav'){if(t.checked)f.fav=true;else delete f.fav}
    else if(t.id==='ide-warna-c'){}
    else return;
    save();ideSegar();
  }
  if(t.id==='ide-warna-c'){
    const o=A.t==='p'?P(s,A.id):ideAdaSkrip(s,A.id);if(!o)return;
    if(ideWarnaOk(t.value)){o.warna=t.value;save();ideTagWarnaPasang();ideSegar()}
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target&&e.target.id==='ide-tag-in'){e.preventDefault();ideTagTambahDariInput()}
});
function ideObjAktif(){const s=S(),A=ideAktif;if(!s||!A)return null;return A.t==='p'?P(s,A.id):A.t==='f'?ideAdaSkrip(s,A.id):null}
function ideTagTambahDariInput(){
  const i=document.getElementById('ide-tag-in'),o=ideObjAktif();if(!i||!o)return;
  if(ideTagTambah(o,i.value)){save();ideTagWarnaPasang();ideSegar({sidebar:true})}
  i.value='';
}
/* Gambar ulang bagian Tag+Warna saja. */
function ideTagWarnaPasang(){
  const o=ideObjAktif(),b=document.getElementById('ide-body');if(!o||!b)return;
  const tg=document.getElementById('ide-tags');if(tg)tg.innerHTML=ideTagChipsHTML(ideTagDari(o));
  const w=ideWarna(o);
  b.querySelectorAll('.warna-sw').forEach(x=>x.classList.toggle('on',(x.dataset.id||null)===w));
  const c=document.getElementById('ide-warna-c');if(c&&w)c.value=w;
}
