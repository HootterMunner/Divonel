/* ═══ editor/ide/ide-sidebar.js — Sidebar kiri: File Explorer (pohon bab/kode/aset) + tombol Baru + cari/Filter ═══
   Tugas: ideSbRender (kerangka sidebar), ideTreeRender (hanya pohon; dipanggil tiap perubahan data), filter (Tipe/Tag/
          Status sambungan lewat filterMenu), ikon ⚠ untuk berkas yang belum tersambung ke alur cerita.
   Larangan: tidak mengubah data (hanya membaca); aksi klik lewat data-a (aksi/aksi-ide.js).
   Dipanggil oleh: render() (tampilan.js), aksi-ide.js. Memakai: filter-menu.js (filterMenu, cocokFilter, filterBaca/Tulis),
          ide-data.js, esc. Tombol ⋯ di tiap baris berdiri sendiri (bukan di dalam elemen ber-data-a lain: Aturan Nomor 0). */

let ideFilter={_sid:null,cari:'',st:null};
let ideFm=null,ideDim=[];

function ideDimensi(s){
  const tag=ideSemuaTag(s);
  const d=[
    {id:'tipe',judul:'Tipe',jenis:'banyak',ingat:true,pilihan:[{v:'p',t:'📄 Cerita'},{v:'f',t:'</> Kode'},{v:'a',t:'🖼 Aset'}]},
    {id:'sambung',judul:'Status sambungan',jenis:'satu',ingat:true,pilihan:[{v:'',t:'Semua'},{v:'ya',t:'Tersambung'},{v:'tidak',t:'⚠ Belum tersambung'}]}
  ];
  if(tag.length)d.splice(1,0,{id:'tag',judul:'Tag',jenis:'banyak',ingat:false,pilihan:tag.map(t=>({v:t,t:'#'+t}))});
  return d;
}
const ideFilterAktif=()=>!!(ideFilter.cari.trim()||(ideFilter.st&&filterAktif(ideFilter.st,ideDim)));

/* Apakah berkas lolos cari + filter? (tanpa filter aktif: selalu true) */
function ideCocok(s,t,o,id){
  if(!ideFilterAktif())return true;
  const c=ideFilter.cari.trim().toLowerCase(),nama=t==='p'?o.title:t==='f'?o.name:id;
  if(c&&!String(nama).toLowerCase().includes(c))return false;
  return cocokFilter(ideFilter.st,ideDim,{tipe:t,tag:ideTagDari(o),sambung:ideTersambung(s,t,id)?'ya':'tidak'});
}

const ideIkonAset=tp=>String(tp||'').startsWith('audio/')?'🔊':String(tp||'').startsWith('video/')?'🎞':'🖼';

function ideBaris(o){
  const pad=`padding-left:${4+(o.lvl||0)*14}px`;
  const on=o.on?' on':'',fk=o.fokus?' fokus':'';
  const chev=o.fold?`<span class="tr-chev${o.buka?' buka':''}">▶</span>`:`<span class="tr-chev"></span>`;
  const dot=o.warna?`<span class="tr-dot" style="background:${o.warna}"></span>`:'';
  const warn=o.warn?`<span class="tr-w" title="${esc(o.warn)}">⚠️</span>`:'';
  const n=o.n!=null?`<span class="tr-n">${o.n}</span>`:'';
  const more=o.more?`<button type="button" class="tr-more" data-a="${o.more}" data-id="${esc(o.id)}" aria-label="Menu">⋯</button>`:'';
  return `<div class="tr-row${on}${fk}${o.kode?' tr-kode':''}" style="${pad}" data-a="${o.a}" data-id="${esc(o.id)}" data-k="${o.k}" title="${esc(o.title||o.label)}">${chev}<span class="tr-ic">${o.ic}</span><span class="tr-lb">${esc(o.label)}</span>${dot}${warn}${n}${more}</div>`;
}

function ideTreeHTML(s){
  const aktif=ideFilterAktif(),A=ideAktif;
  const adaP=(cid)=>{ // bab cid (atau turunannya) punya bagian yang cocok?
    const peta=s.chapters.map(c=>({id:c.id,nama:c.title,parent:c.parent||null})),t=turunanFolder(peta,cid);
    return s.passages.some(p=>t.has(p.chapter)&&ideCocok(s,'p',p,p.id));
  };
  const adaF=(fid)=>{
    const peta=(s.folders||[]).map(c=>({id:c.id,nama:c.name,parent:c.parent||null})),t=turunanFolder(peta,fid);
    return ideSkripUmum(s).some(f=>t.has(f.folder)&&ideCocok(s,'f',f,f.id));
  };
  const pRow=(p,lvl)=>ideBaris({a:'ide-buka',k:'p',id:p.id,ic:p.start?'★':'📄',label:p.title,lvl,on:A&&A.t==='p'&&A.id===p.id,warn:ideTersambungP(s,p)?'':'Belum tersambung ke alur cerita',warna:ideWarna(p),title:p.title});
  const fRow=(f,lvl)=>ideBaris({a:'ide-buka',k:'f',id:f.id,ic:'&lt;/&gt;',kode:1,label:f.name,lvl,on:A&&A.t==='f'&&A.id===f.id,warn:ideTersambungF(s,f)?'':'Skrip belum tersambung ke bagian mana pun',warna:ideWarna(f),title:f.name+(mode(f)==='tiap'?' (otomatis di semua bagian)':mode(f)==='bersama'?' (fungsi bersama)':'')});

  const bab=(cid,lvl)=>{
    const c=s.chapters.find(x=>x.id===cid);if(!c)return '';
    if(aktif&&!adaP(cid))return '';
    const buka=aktif||ideBuka.has(cid),peta=s.chapters.map(k=>({id:k.id,nama:k.title,parent:k.parent||null})),t=turunanFolder(peta,cid);
    const n=s.passages.filter(p=>t.has(p.chapter)&&ideCocok(s,'p',p,p.id)).length;
    let h=ideBaris({a:'ide-fold',k:'b',id:c.id,ic:buka?'📂':'📁',label:c.title,lvl,fold:1,buka,n,fokus:ideFokus===c.id,more:'ide-menu-bab'});
    if(buka){
      h+=ideBabAnak(s,cid).map(k=>bab(k.id,lvl+1)).join('');
      h+=s.passages.filter(p=>p.chapter===cid&&ideCocok(s,'p',p,p.id)).map(p=>pRow(p,lvl+1)).join('');
    }
    return h;
  };
  const folder=(fid,lvl)=>{
    const c=(s.folders||[]).find(x=>x.id===fid);if(!c)return '';
    if(aktif&&!adaF(fid))return '';
    const buka=aktif||ideBuka.has(fid),peta=(s.folders||[]).map(k=>({id:k.id,nama:k.name,parent:k.parent||null})),t=turunanFolder(peta,fid);
    const n=ideSkripUmum(s).filter(f=>t.has(f.folder)&&ideCocok(s,'f',f,f.id)).length;
    let h=ideBaris({a:'ide-fold',k:'k',id:c.id,ic:buka?'📂':'📁',label:c.name,lvl,fold:1,buka,n,fokus:ideFokus===c.id,more:'ide-menu-fk'});
    if(buka){
      h+=ideFolderAnak(s,fid).map(k=>folder(k.id,lvl+1)).join('');
      h+=ideSkripUmum(s).filter(f=>f.folder===fid&&ideCocok(s,'f',f,f.id)).map(f=>fRow(f,lvl+1)).join('');
    }
    return h;
  };

  let h='';
  /* 1) Bab + bagian cerita */
  h+=ideBabAnak(s,null).map(c=>bab(c.id,0)).join('');
  h+=s.passages.filter(p=>!p.chapter&&ideCocok(s,'p',p,p.id)).map(p=>pRow(p,0)).join('');
  /* 2) Sistem (Kode) */
  const kodeRoot=ideSkripUmum(s).filter(f=>!f.folder&&ideCocok(s,'f',f,f.id));
  const kodeFol=ideFolderAnak(s,null).filter(f=>!aktif||adaF(f.id));
  const kodeAda=ideSkripUmum(s).some(f=>ideCocok(s,'f',f,f.id));
  if(!aktif||kodeAda){
    const buka=aktif||ideBuka.has(IDE_ROOT_KODE);
    h+=`<div class="tr-sec">`+ideBaris({a:'ide-fold',k:'kr',id:IDE_ROOT_KODE,ic:buka?'📂':'📁',label:'Sistem (Kode)',lvl:0,fold:1,buka,n:ideSkripUmum(s).filter(f=>ideCocok(s,'f',f,f.id)).length,fokus:ideFokus===IDE_ROOT_KODE,more:'ide-menu-fk'});
    if(buka)h+=kodeFol.map(f=>folder(f.id,1)).join('')+kodeRoot.map(f=>fRow(f,1)).join('');
    h+=`</div>`;
  }
  /* 2b) Kumpulan (grup di Nilai awal, mis. daftar.*; diedit sebagai tabel) */
  if(!aktif){
    const rk=kmRows(s),tk=kmAnak(rk,'').filter(g=>g.grup),buka=ideBuka.has(IDE_ROOT_KM);
    h+=`<div class="tr-sec">`+ideBaris({a:'ide-fold',k:'km',id:IDE_ROOT_KM,ic:buka?'📂':'📁',label:'Kumpulan',lvl:0,fold:1,buka,n:tk.length,fokus:ideFokus===IDE_ROOT_KM});
    /* kelompok bersarang ikut tampil di sepanjang jalur yang sedang dibuka */
    const jalur=A&&A.t==='k'?A.id:'',dilalui=q=>jalur===q||jalur.startsWith(q+'.');
    const cabang=(q,lvl)=>{if(!dilalui(q))return '';const semua=kmAnak(rk,q).filter(g=>g.grup),tampil=semua.slice(0,50);
      semua.slice(50).forEach(g=>{if(dilalui(g.path))tampil.push(g)});
      return tampil.map(g=>ideBaris({a:'ide-buka',k:'k',id:g.path,ic:'🗂',label:g.nama,lvl,n:kmAnak(rk,g.path).length,on:jalur===g.path,title:g.path})+cabang(g.path,lvl+1)).join('')+(semua.length>tampil.length?`<div class="tr-kosong" style="padding:2px 14px 2px ${14+lvl*14}px;text-align:left">… ${semua.length-tampil.length} lagi (buka lewat tabel)</div>`:'')};
    if(buka)h+=tk.length?tk.map(g=>ideBaris({a:'ide-buka',k:'k',id:g.nama,ic:kmTetap(s,g.nama)?'🔒':'🗂',label:g.nama,lvl:1,n:kmAnak(rk,g.path).length,on:jalur===g.nama,title:g.nama+(kmTetap(s,g.nama)?' (data tetap)':'')})+cabang(g.path,2)).join(''):`<div class="tr-kosong" style="padding:4px 14px;text-align:left">Belum ada. Tekan + Baru lalu Kumpulan.</div>`;
    h+=`</div>`;
  }
  /* 3) Aset */
  const ids=Object.keys(daftarAset(s)).filter(id=>ideCocok(s,'a',entriCerita(s,id)||{},id));
  if(!aktif||ids.length){
    const buka=aktif||ideBuka.has(IDE_ROOT_ASET);
    h+=`<div class="tr-sec">`+ideBaris({a:'ide-fold',k:'ar',id:IDE_ROOT_ASET,ic:buka?'📂':'📁',label:'Aset',lvl:0,fold:1,buka,n:ids.length,fokus:ideFokus===IDE_ROOT_ASET});
    if(buka)h+=ids.map(id=>{const e=entriCerita(s,id)||{};return ideBaris({a:'ide-buka',k:'a',id,ic:ideIkonAset(e.tipe),label:id,lvl:1,on:A&&A.t==='a'&&A.id===id,warn:ideTersambungA(s,id)?'':'Aset belum dipakai di bagian mana pun'})}).join('');
    h+=`</div>`;
  }
  if(!h)h=`<div class="tr-kosong">${aktif?'Tidak ada berkas yang cocok.':'Belum ada berkas. Tekan + Baru.'}</div>`;
  return h;
}

function ideRingkasInfo(s){
  const w=s.passages.filter(p=>!ideTersambungP(s,p)).length+ideSkripUmum(s).filter(f=>!ideTersambungF(s,f)).length+Object.keys(daftarAset(s)).filter(id=>!ideTersambungA(s,id)).length;
  return `${s.passages.length} bagian · ${ideSkripUmum(s).length} skrip · ${Object.keys(daftarAset(s)).length} aset`+(w?` · ⚠️ ${w}`:'');
}

/* Gambar ulang hanya pohon (cepat; kolom cari tidak kehilangan fokus). */
function ideTreeRender(){
  const s=S(),t=document.getElementById('ide-tree');if(!s||!t)return;
  t.innerHTML=ideTreeHTML(s);
  const i=document.getElementById('ide-sbinfo');if(i)i.textContent=ideRingkasInfo(s);
  if(ideFm)ideFm.hitungan(ideHitungCocok(s),ideHitungTotal(s));
}
function ideHitungTotal(s){return s.passages.length+ideSkripUmum(s).length+Object.keys(daftarAset(s)).length}
function ideHitungCocok(s){
  return s.passages.filter(p=>ideCocok(s,'p',p,p.id)).length+ideSkripUmum(s).filter(f=>ideCocok(s,'f',f,f.id)).length+Object.keys(daftarAset(s)).filter(id=>ideCocok(s,'a',entriCerita(s,id)||{},id)).length;
}

/* Kerangka sidebar penuh (tombol Baru + cari + Filter + pohon). Dipanggil render() dan saat tag berubah. */
function ideSbRender(){
  const s=S(),h=document.getElementById('ide-side');if(!s||!h)return;
  ideDim=ideDimensi(s);
  if(ideFilter._sid!==s.id)ideFilter={_sid:s.id,cari:'',st:filterBaca(s.id,'ide',ideDim)};
  else ideFilter.st=filterBersih(ideFilter.st,ideDim);
  h.innerHTML=`<div class="sb-top"><div class="sb-new"><button type="button" class="pr" data-a="ide-baru-menu" aria-haspopup="menu">+ Baru ▾</button></div>`+
    `<input type="search" id="ide-q" class="edq" data-tanpa-live placeholder="Cari berkas…" autocomplete="off"><div id="ide-fm"></div></div>`+
    `<div class="sb-tree" id="ide-tree"></div><div class="sb-info" id="ide-sbinfo"></div>`;
  const q=document.getElementById('ide-q');q.value=ideFilter.cari;
  ideFm=filterMenu(document.getElementById('ide-fm'),{dimensi:ideDim,awal:ideFilter.st,
    onUbah:st=>{ideFilter.st=st;filterTulis(s.id,'ide',ideDim,st);ideTreeRender()},
    ringkasan:(n,m)=>ideFilterAktif()?n+' dari '+m:null});
  ideFilter.st=ideFm.get();
  q.oninput=()=>{ideFilter.cari=q.value;ideTreeRender()};
  ideTreeRender();
}
