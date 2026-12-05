/* ═══ editor/dialog/filter-menu.js — sistem filter terpadu (mesin + tampilan) ═══
   Satu tombol "Filter" tepat di bawah kolom cari; filter aktif tampil sebagai chip. Popover DUA tingkat saja:
   tingkat 1 = daftar dimensi (+ nilai sekarang), tingkat 2 = nilai dimensi itu.
   Jenis dimensi:  satu (radio) | banyak (kotak centang, ATAU) | pohon (folder/bab, bisa dibuka di tempat).
   Antar-dimensi = DAN. Dimensi baru (Warna, Tag, Status node) cukup menambah definisi dimensi.
   Penyaringan data dilakukan tuan rumah lewat onUbah(state) + cocokFilter. CSS: editor/css/filter.css (kelas fm-*).
   Ingatan: localStorage 'editor.filter.<idCerita>.<idTuanRumah>' (hanya dimensi ingat:true), dapat dimatikan lewat
   preferensi 'ingatFilter' (dialog-luar.js, prefBaca). Semua baca/tulis dibungkus try/catch.
   Tanpa state global; klik ditangani listener di host (tanpa data-a). Tanpa stopPropagation. */

/* Himpunan id folder/bab: id itu sendiri + semua keturunannya. folders = [{id,nama,parent}]. */
function turunanFolder(folders,id){
  const r=new Set([id]);let b=true;
  while(b){b=false;folders.forEach(f=>{if(f.parent&&r.has(f.parent)&&!r.has(f.id)){r.add(f.id);b=true}})}
  return r;
}

/* ── Mesin: state ── satu → '' | pohon → null | '__root' | id | banyak → [] ── */
function filterKosong(dimensi){
  const st={};(dimensi||[]).forEach(d=>{st[d.id]=d.jenis==='banyak'?[]:d.jenis==='pohon'?null:''});
  return st;
}
function filterAda(d,v){
  if(d.jenis==='banyak')return Array.isArray(v)&&v.length>0;
  return v!=null&&v!=='';
}
function filterAktif(st,dimensi){return (dimensi||[]).some(d=>filterAda(d,st&&st[d.id]))}
/* Buang nilai tak valid (dimensi tidak dikenal, nilai tidak ada di pilihan, folder sudah dihapus). */
function filterBersih(st,dimensi){
  const r=filterKosong(dimensi);
  if(!st||typeof st!=='object')return r;
  (dimensi||[]).forEach(d=>{
    const v=st[d.id];
    if(d.jenis==='satu'){
      if(typeof v==='string'&&(v===''||(d.pilihan||[]).some(x=>x.v===v)))r[d.id]=v;
    }else if(d.jenis==='banyak'){
      if(Array.isArray(v)){const ok=new Set((d.pilihan||[]).map(x=>x.v));r[d.id]=[...new Set(v.filter(x=>ok.has(x)))]}
    }else if(d.jenis==='pohon'){
      const fo=(d.pohon&&d.pohon.folders)||[];
      if(v==='__root'){if(d.pohon&&d.pohon.tanpa)r[d.id]=v}
      else if(typeof v==='string'&&fo.some(f=>f.id===v))r[d.id]=v;
    }
  });
  return r;
}

/* Fungsi murni. item[idDimensi] boleh string, array, atau Set (mis. item.status=new Set(['fav','rec'])).
   Dimensi pohon membaca item[idDimensi] atau, bila tidak ada, item.folder. */
function cocokFilter(state,dimensi,item){
  state=state||{};item=item||{};
  for(const d of dimensi||[]){
    const v=state[d.id];
    if(!filterAda(d,v))continue;
    if(d.jenis==='pohon'){
      const fo=(d.pohon&&d.pohon.folders)||[],x=item[d.id]!==undefined?item[d.id]:item.folder;
      if(v==='__root'){if(x&&fo.some(f=>f.id===x))return false}
      else if(!(x&&turunanFolder(fo,v).has(x)))return false;
      continue;
    }
    const x=item[d.id],ada=y=>x instanceof Set?x.has(y):Array.isArray(x)?x.includes(y):x===y;
    if(d.jenis==='satu'){if(!ada(v))return false}
    else if(d.jenis==='banyak'){if(!v.some(ada))return false}
  }
  return true;
}

/* ── Ingatan ── */
function filterIngatAktif(){
  try{return typeof prefBaca==='function'?prefBaca('ingatFilter','ya')!=='tidak':true}catch(_){return true}
}
const _fmIngat=(d,v)=>d.ingat===true||(typeof d.ingat==='function'&&!!d.ingat(v));
const _fmKunci=(cerita,tuan)=>'editor.filter.'+cerita+'.'+tuan;
function filterBaca(cerita,tuan,dimensi){
  if(!cerita||!tuan||!filterIngatAktif())return filterKosong(dimensi);
  try{
    const raw=localStorage.getItem(_fmKunci(cerita,tuan));
    if(!raw)return filterKosong(dimensi);
    const j=JSON.parse(raw),pilih={};
    (dimensi||[]).forEach(d=>{if(d.ingat&&j&&typeof j==='object'&&d.id in j)pilih[d.id]=j[d.id]});
    const r=filterBersih(pilih,dimensi);
    (dimensi||[]).forEach(d=>{if(filterAda(d,r[d.id])&&!_fmIngat(d,r[d.id]))r[d.id]=filterKosong([d])[d.id]});
    return r;
  }catch(_){return filterKosong(dimensi)}
}
function filterTulis(cerita,tuan,dimensi,st){
  if(!cerita||!tuan||!filterIngatAktif())return;
  try{
    const o={};
    (dimensi||[]).forEach(d=>{const v=st&&st[d.id];if(filterAda(d,v)&&_fmIngat(d,v))o[d.id]=v});
    const k=_fmKunci(cerita,tuan);
    if(Object.keys(o).length)localStorage.setItem(k,JSON.stringify(o));else localStorage.removeItem(k);
  }catch(_){}
}

/* ── Tampilan ──
   host: elemen kosong.
   o = { dimensi:[...], awal:{...}, kunci:{cerita,tuan}?, onUbah(state), ringkasan:(n,m)=>string|null }
   Mengembalikan { get, set, tutup, hitungan(n,m), cocok(item) }. onUbah dipanggil hanya karena aksi pengguna. */
function filterMenu(host,o){
  const dim=o.dimensi||[],byId=new Map(dim.map(d=>[d.id,d])),kc=o.kunci||null;
  let st=kc?filterBaca(kc.cerita,kc.tuan,dim):filterKosong(dim);
  if(o.awal){const aw=filterBersih(o.awal,dim);dim.forEach(d=>{if(filterAda(d,aw[d.id]))st[d.id]=aw[d.id]})}
  let lv=null,buka=false,qp='',hn=null;const terbuka=new Set();

  host.classList.add('fm');
  host.innerHTML=`<div class="fm-row"><button type="button" class="sm fm-b" aria-haspopup="menu" aria-expanded="false">Filter ▾</button><span class="fm-chips"></span><button type="button" class="ln fm-reset" hidden>Reset</button><span class="fm-n" hidden></span></div><div class="fm-p" role="menu" tabindex="-1" hidden></div>`;
  const eB=host.querySelector('.fm-b'),eP=host.querySelector('.fm-p'),eC=host.querySelector('.fm-chips'),eR=host.querySelector('.fm-reset'),eN=host.querySelector('.fm-n');

  const mapF=d=>new Map(((d.pohon&&d.pohon.folders)||[]).map(f=>[f.id,f]));
  const jalurF=(d,id)=>{const m=mapF(d),n=[];let x=m.get(id),g=0;while(x&&g++<20){n.unshift(x.nama);x=m.get(x.parent)}return n};
  const bersihBintang=t=>String(t==null?'':t).replace(/^★\s*/,'');
  const teks=d=>{
    const v=st[d.id];if(!filterAda(d,v))return '';
    if(d.jenis==='satu')return bersihBintang(((d.pilihan||[]).find(x=>x.v===v)||{}).t);
    if(d.jenis==='banyak')return v.map(y=>bersihBintang(((d.pilihan||[]).find(x=>x.v===y)||{}).t)).join(', ');
    return v==='__root'?'(tanpa folder)':jalurF(d,v).join('/');
  };

  const chips=()=>{
    const a=dim.filter(d=>filterAda(d,st[d.id]));
    eC.innerHTML=a.map(d=>`<span class="fm-chip"><button type="button" class="fm-cb" data-fm="c:${esc(d.id)}">${esc(d.judul)}: ${esc(teks(d))}</button><button type="button" class="fm-x" data-fm="x:${esc(d.id)}" aria-label="Cabut filter ${esc(d.judul)}">×</button></span>`).join('');
    eR.hidden=a.length<2;
    eB.classList.toggle('pr',a.length>0);
  };
  const gambarN=()=>{
    const t=hn?(o.ringkasan?o.ringkasan(hn[0],hn[1]):hn[0]+' dari '+hn[1]):null;
    eN.textContent=t||'';eN.hidden=!t;
  };

  /* ── popover ── */
  const ck=b=>`<span class="fm-ck" aria-hidden="true">${b?'✓':''}</span>`;
  const rb=(a,isi,role,chk,kanan)=>`<button type="button" class="fm-r" role="${role}"${chk==null?'':` aria-checked="${chk?'true':'false'}"`} data-fm="${a}">${isi}${kanan||''}</button>`;
  const head=d=>`<div class="fm-h"><button type="button" class="fm-r fm-back" role="menuitem" data-fm="b">‹ Kembali</button><span class="fm-ht">${esc(d.judul)}</span></div>`;
  const bukaAtasPohon=d=>{
    terbuka.clear();const m=mapF(d);let x=st[d.id],g=0;
    while(x&&x!=='__root'&&m.has(x)&&g++<20){x=(m.get(x)||{}).parent;if(x)terbuka.add(x)}
  };

  const barisPohon=d=>{
    const fo=(d.pohon&&d.pohon.folders)||[],ids=new Set(fo.map(f=>f.id)),anak=new Map(),hit=d.pohon&&d.pohon.hitung;
    fo.forEach(f=>{const k=f.parent&&ids.has(f.parent)?f.parent:null;if(!anak.has(k))anak.set(k,[]);anak.get(k).push(f)});
    const sel=st[d.id],cn=id=>{const n=hit?hit(id):null;return n==null?'':`<span class="fm-c">${n}</span>`};
    let h='';
    const q=qp.trim().toLowerCase();
    if(q){
      fo.forEach(f=>{const j=jalurF(d,f.id);if(j.join(' / ').toLowerCase().includes(q))h+=`<div class="fm-tr" role="treeitem" aria-selected="${sel===f.id}"><span class="fm-tg fm-kosong"></span>${rb('f:'+esc(f.id),ck(sel===f.id)+`<span class="fm-l">${esc(j.join(' / '))}</span>`+cn(f.id),'menuitem')}</div>`});
      return h||'<div class="fm-info">Tidak ada folder yang cocok.</div>';
    }
    h+=`<div class="fm-tr" role="treeitem" aria-selected="${sel==null}"><span class="fm-tg fm-kosong"></span>${rb('fa:',ck(sel==null)+'<span class="fm-l">Semua folder</span>','menuitem')}</div>`;
    if(d.pohon&&d.pohon.tanpa)h+=`<div class="fm-tr" role="treeitem" aria-selected="${sel==='__root'}"><span class="fm-tg fm-kosong"></span>${rb('fr:',ck(sel==='__root')+'<span class="fm-l">(tanpa folder)</span>','menuitem')}</div>`;
    const seen=new Set();
    const node=(f,l)=>{
      if(l>20||seen.has(f.id))return '';seen.add(f.id);
      const kids=anak.get(f.id)||[],op=terbuka.has(f.id);
      let r=`<div class="fm-tr" role="treeitem" aria-level="${l+1}" aria-selected="${sel===f.id}"${kids.length?` aria-expanded="${op}"`:''} style="--lv:${l}">`+
        (kids.length?`<button type="button" class="fm-tg" data-fm="t:${esc(f.id)}" aria-label="${op?'Tutup':'Buka'} subfolder ${esc(f.nama)}">${op?'▾':'▸'}</button>`:'<span class="fm-tg fm-kosong"></span>')+
        rb('f:'+esc(f.id),ck(sel===f.id)+`<span class="fm-l">${esc(f.nama)}</span>`+cn(f.id),'menuitem')+`</div>`;
      if(kids.length&&op)r+=`<div role="group">${kids.map(k=>node(k,l+1)).join('')}</div>`;
      return r;
    };
    (anak.get(null)||[]).forEach(f=>{h+=node(f,0)});
    return h;
  };

  const gambar=jaga=>{
    let fk=null;const sc=eP.scrollTop;
    if(jaga&&eP.contains(document.activeElement))fk=document.activeElement.dataset.fm;
    let h='';
    if(lv===null){
      eP.setAttribute('role','menu');eP.removeAttribute('aria-label');
      h=dim.map(d=>rb('d:'+esc(d.id),`<span class="fm-l">${esc(d.judul)}</span><span class="fm-v">${esc(teks(d)||'Semua')}</span>`,'menuitem',null,'<span class="fm-g" aria-hidden="true">›</span>')).join('');
      if(filterAktif(st,dim))h+=`<div class="fm-sep"></div>`+rb('hx:','<span class="fm-l">Hapus filter</span>','menuitem');
    }else{
      const d=byId.get(lv);
      if(!d){lv=null;gambar();return}
      if(d.jenis==='satu'){
        eP.setAttribute('role','menu');eP.removeAttribute('aria-label');
        h=head(d)+(d.pilihan||[]).map(x=>rb('s:'+esc(x.v),ck(st[d.id]===x.v)+`<span class="fm-l">${esc(x.t)}</span>`,'menuitemradio',st[d.id]===x.v)).join('');
      }else if(d.jenis==='banyak'){
        eP.setAttribute('role','menu');eP.removeAttribute('aria-label');
        h=head(d)+(d.pilihan||[]).map(x=>{const c=(st[d.id]||[]).includes(x.v);return rb('k:'+esc(x.v),`<span class="fm-box" aria-hidden="true">${c?'☑':'☐'}</span><span class="fm-l">${esc(x.t)}</span>`,'menuitemcheckbox',c)}).join('');
      }else{
        eP.setAttribute('role','dialog');eP.setAttribute('aria-label','Filter '+d.judul);
        const n=((d.pohon&&d.pohon.folders)||[]).length;
        h=head(d)+(n>8?`<input type="search" class="fm-q" data-tanpa-live placeholder="Cari folder…" autocomplete="off" value="${esc(qp)}">`:'')+`<div class="fm-tl" role="tree" aria-label="${esc(d.judul)}">${barisPohon(d)}</div>`;
      }
    }
    eP.innerHTML=h;
    eP.scrollTop=sc;
    if(fk!=null){const t=[...eP.querySelectorAll('[data-fm]')].find(x=>x.dataset.fm===fk);if(t)t.focus({preventScroll:true})}
  };
  const gambarPohon=()=>{const d=byId.get(lv),l=eP.querySelector('.fm-tl');if(d&&l)l.innerHTML=barisPohon(d)};

  const fokusAwal=()=>{
    const t=eP.querySelector('[aria-checked="true"]')||eP.querySelector('.fm-r')||eP;
    try{t.focus({preventScroll:true})}catch(_){}
  };
  const posisi=()=>{
    const r=eB.getBoundingClientRect(),bawah=window.innerHeight-r.bottom,atas=r.top,naik=bawah<240&&atas>bawah;
    eP.dataset.arah=naik?'atas':'bawah';
    if(naik){eP.style.top='auto';eP.style.bottom=(host.offsetHeight-eB.offsetTop+4)+'px'}
    else{eP.style.bottom='auto';eP.style.top=(eB.offsetTop+eB.offsetHeight+4)+'px'}
  };

  const luar=e=>{if(!host.isConnected){tutup(false);return}if(!host.contains(e.target))tutup(false)};
  const kunci=e=>{
    if(!host.isConnected){tutup(false);return}
    if(e.key==='Escape'){e.preventDefault();tutup(true);return}
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&eP.contains(document.activeElement)&&document.activeElement.classList.contains('fm-r')){
      const a=[...eP.querySelectorAll('.fm-r')],i=a.indexOf(document.activeElement),j=e.key==='ArrowDown'?Math.min(a.length-1,i+1):Math.max(0,i-1);
      e.preventDefault();if(a[j])a[j].focus();
    }
  };
  function tutup(fokus){
    const was=buka;
    buka=false;eP.hidden=true;lv=null;
    eB.setAttribute('aria-expanded','false');
    document.removeEventListener('pointerdown',luar,true);
    document.removeEventListener('keydown',kunci,true);
    if(was&&fokus&&host.isConnected){try{eB.focus({preventScroll:true})}catch(_){}}
  }
  const bukaPanel=id=>{
    lv=id||null;qp='';
    const d=id&&byId.get(id);
    if(d&&d.jenis==='pohon')bukaAtasPohon(d);
    gambar();
    if(!buka){buka=true;eP.hidden=false;eB.setAttribute('aria-expanded','true');
      document.addEventListener('pointerdown',luar,true);document.addEventListener('keydown',kunci,true)}
    posisi();
    fokusAwal();
    try{eP.scrollIntoView({block:'nearest'})}catch(_){}
  };
  const ubah=()=>{
    chips();
    if(kc)filterTulis(kc.cerita,kc.tuan,dim,st);
    if(o.onUbah)o.onUbah(st);
  };
  const kosongkan=id=>{const d=byId.get(id);if(d)st[id]=filterKosong([d])[id]};

  host.onclick=e=>{
    if(e.target.closest('.fm-b')){buka?tutup(true):bukaPanel(null);return}
    if(e.target.closest('.fm-reset')){dim.forEach(d=>kosongkan(d.id));if(buka)tutup(false);ubah();return}
    const r=e.target.closest('[data-fm]');if(!r||!host.contains(r))return;
    const raw=r.dataset.fm,i=raw.indexOf(':'),a=i<0?raw:raw.slice(0,i),v=i<0?'':raw.slice(i+1);
    if(a==='c'){bukaPanel(v);return}
    if(a==='x'){kosongkan(v);ubah();if(buka)gambar(true);return}
    if(a==='d'){lv=v;qp='';const d=byId.get(v);if(d&&d.jenis==='pohon')bukaAtasPohon(d);gambar();fokusAwal();return}
    if(a==='b'){lv=null;gambar();fokusAwal();return}
    if(a==='hx'){dim.forEach(d=>kosongkan(d.id));tutup(true);ubah();return}
    if(a==='t'){
      if(terbuka.has(v))terbuka.delete(v);else terbuka.add(v);
      const sc=eP.scrollTop;gambarPohon();eP.scrollTop=sc;
      const t=[...eP.querySelectorAll('.fm-tg')].find(x=>x.dataset.fm==='t:'+v);if(t)t.focus({preventScroll:true});
      return;
    }
    const d=byId.get(lv);if(!d)return;
    if(a==='s'){st[d.id]=v;tutup(true);ubah();return}
    if(a==='k'){const c=st[d.id]||[],j=c.indexOf(v);if(j<0)c.push(v);else c.splice(j,1);st[d.id]=c;gambar(true);ubah();return}
    if(a==='fa'){st[d.id]=null;tutup(true);ubah();return}
    if(a==='fr'){st[d.id]='__root';tutup(true);ubah();return}
    if(a==='f'){st[d.id]=v;tutup(true);ubah();return}
  };
  host.oninput=e=>{if(e.target.classList&&e.target.classList.contains('fm-q')){qp=e.target.value;gambarPohon()}};

  chips();
  return {
    get:()=>st,
    set:s=>{st=filterBersih(s,dim);chips();if(buka)gambar(true)},
    tutup:()=>tutup(false),
    hitungan:(n,m)=>{hn=[n,m];gambarN()},
    cocok:item=>cocokFilter(st,dim,item)
  };
}
