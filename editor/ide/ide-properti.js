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

/* Mode (renderer) dan orientasi bagian. Kosong = ikut bawaan bab (lalu bab induk), lalu bawaan cerita: teks dan bebas. */
const IDE_MODE=[['teks','Teks'],['vn','Visual novel'],['komik','Komik'],['rpg','RPG (belum ada: tampil sebagai teks)']];
const IDE_ORIENTASI=[['bebas','Bebas'],['miring','Miring (landscape)'],['tegak','Tegak (portrait)']];
function ideModeHTML(s,p){
  const bab=(s.chapters||[]).find(c=>c.id===p.chapter);
  const pilih=(id,daftar,nilai,kosong)=>`<select id="${id}"><option value="">${esc(kosong)}</option>`+daftar.map(([v,l])=>`<option value="${v}"${nilai===v?' selected':''}>${esc(l)}</option>`).join('')+`</select>`;
  const warisMode=modeBagian(s,{chapter:p.chapter}),warisOr=orientasiBagian(s,{chapter:p.chapter}),nama=(d,v)=>(d.find(x=>x[0]===v)||d[0])[1];
  let h=`<div class="ide-sec"><span>Tampilan bagian</span></div><label for="ide-p-mode">Mode</label>`+pilih('ide-p-mode',IDE_MODE,p.mode,'Ikut bawaan: '+nama(IDE_MODE,warisMode))+
    `<label for="ide-p-ori">Orientasi</label>`+pilih('ide-p-ori',IDE_ORIENTASI,p.orientasi,'Ikut bawaan: '+nama(IDE_ORIENTASI,warisOr));
  if(bab)h+=`<label for="ide-b-mode">Bawaan bab "${esc(bab.title)}": mode</label>`+pilih('ide-b-mode',IDE_MODE,bab.mode,'Tidak diatur')+
    `<label for="ide-b-ori">Bawaan bab "${esc(bab.title)}": orientasi</label>`+pilih('ide-b-ori',IDE_ORIENTASI,bab.orientasi,'Tidak diatur');
  if(modeBagian(s,p)==='vn')h+=`<p class="ide-hint">Visual novel: tiap baris teks jadi satu kotak dialog; "Nama: ucapan" memberi papan nama. Latar dan gambar orang: pilih di Properti adegan di bawah.</p>`;
  if(modeBagian(s,p)==='komik')h+=`<p class="ide-hint">Komik: buka tab Teks/Cerita lalu ketuk "+ Panel komik".</p>`;
  return h;
}
function ideSimpanMode(o,kunci,v){if(v)o[kunci]=v;else delete o[kunci]}

function ideModeSegar(s,p){const h=document.getElementById('ide-mode');if(h)h.innerHTML=ideModeHTML(s,p);save();ideSegar()}

function idePropHTML(s,t,o){
  if(!o)return '';
  const cek=(id,l,v)=>`<label class="ck" style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="${id}" ${v?'checked':''} style="width:auto;margin:0">${l}</label>`;
  let h='';
  if(t==='p'){
    h+=`<div class="ide-sec"><span>Umum</span></div><label for="ide-p-bab">Bab</label><select id="ide-p-bab">${cOpts(s,o.chapter)}</select>`+
      cek('ide-p-start','★ Bagian awal cerita',o.start)+(o.start?cek('ide-p-menu','Menu utama saat game dibuka',s.menuUtama!==false)+`<label for="ide-p-anggaran">Anggaran aset per bagian (KB)</label><input id="ide-p-anggaran" type="number" min="100" step="100" inputmode="numeric" data-tanpa-live value="${Number(s.anggaranAdegan)>0?Number(s.anggaranAdegan):2048}"><label for="ide-p-total">Anggaran aset total (MB)</label><input id="ide-p-total" type="number" min="1" inputmode="numeric" data-tanpa-live value="${Number(s.anggaranTotal)>0?Number(s.anggaranTotal):40}">`:'')+cek('ide-p-fav','☆ Favorit',o.fav)+
      `<div id="ide-mode">${ideModeHTML(s,o)}</div>`+
      `<div class="ide-sec"><span>Properti adegan</span></div><label>Latar</label><div id="ide-gbr"></div><div id="ide-adg"></div>`+
      `<div class="ide-sec"><span>Suara latar (musik)</span></div><div id="ide-sua"></div>`+
      `<div class="ide-sec"><span>Efek suara (sekali)</span></div><div id="ide-bny"></div>`+
      `<div class="ide-sec"><span>Suara ucapan (sekali)</span></div><div id="ide-ucp"></div>`;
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

/* Suara latar: pilih satu aset audio (berulang terus selama bagian ini tampil; berpindah ke bagian tanpa suara = berhenti). */
const IDE_SUARA=[['ide-sua','suara'],['ide-bny','bunyi'],['ide-ucp','ucapan']];
function ideSuaraPasang(s,p){
  if(!p)return;
  const ids=Object.keys(daftarAset(s)).filter(id=>String((entriCerita(s,id)||{}).tipe||'').startsWith('audio/'));
  for(const[el,k]of IDE_SUARA){
    const h=document.getElementById(el);if(!h)continue;
    if(!ids.length){h.innerHTML=`<p class="ide-hint">Belum ada aset audio. Tambahkan lewat + Baru → Aset.</p>`;continue}
    h.innerHTML=`<div class="ide-chips"><button type="button" class="skr-chip${p[k]?'':' on'}" data-a="${el}" data-id="">Tanpa suara</button>`+
      ids.map(id=>`<button type="button" class="skr-chip${p[k]===id?' on':''}" data-a="${el}" data-id="${esc(id)}">🔊 ${esc(id)}</button>`).join('')+`</div>`;
  }
}

/* ── Pendengar (delegasi) ── */
document.addEventListener('change',e=>{
  const t=e.target,s=S(),A=ideAktif;if(!s||!A||!t||!t.id)return;
  if(A.t==='p'){
    const p=P(s,A.id);if(!p)return;
    if(t.id==='ide-p-bab'){const nc=t.value||null,moved=nc!==(p.chapter||null);p.chapter=nc;if(moved&&nc)joinChain(s,p);if(nc)ideBuka.add(nc);ideBukaSimpan();const h=document.getElementById('ide-mode');if(h)h.innerHTML=ideModeHTML(s,p)}
    else if(t.id==='ide-p-start'){if(t.checked)s.passages.forEach(x=>x.start=x.id===p.id);else{p.start=false;if(!s.passages.some(x=>x.start))p.start=true,t.checked=true}}
    else if(t.id==='ide-p-fav'){if(t.checked)p.fav=true;else delete p.fav}
    else if(t.id==='ide-p-anggaran'){const n=Math.round(+t.value);if(n>0&&n!==2048)s.anggaranAdegan=n;else delete s.anggaranAdegan}
    else if(t.id==='ide-p-total'){const n=Math.round(+t.value);if(n>0&&n!==40)s.anggaranTotal=n;else delete s.anggaranTotal}
    else if(t.id==='ide-p-menu'){if(t.checked)delete s.menuUtama;else s.menuUtama=false}
    else if(t.id==='ide-p-mode'||t.id==='ide-p-ori'){ideSimpanMode(p,t.id==='ide-p-mode'?'mode':'orientasi',t.value);ideModeSegar(s,p);return}
    else if(t.id==='ide-b-mode'||t.id==='ide-b-ori'){const b=(s.chapters||[]).find(c=>c.id===p.chapter);if(b)ideSimpanMode(b,t.id==='ide-b-mode'?'mode':'orientasi',t.value);ideModeSegar(s,p);return}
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
