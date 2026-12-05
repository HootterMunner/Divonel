/* ═══ editor/dialog/filter-menu.js — tombol Filter + popover bertingkat ═══
   Satu tombol "Filter" (ditaruh tepat di bawah kolom cari). Diketuk → popover kecil berisi:
   pilihan status (radio), lalu "Folder ›" yang membuka daftar folder; folder yang punya subfolder
   membuka tingkat berikutnya (menu bertingkat, tampil menggantikan isi popover dengan "‹ Kembali").
   Folder bisa bernama apa saja dan berjumlah berapa saja: daftar dibangun dari data pengguna.
   Dipakai pemilihBagian (pemilih-bagian.js, folder = bab) dan pDlg (dialog-bagian.js, folder = folder skrip).
   Tanpa state global; klik ditangani listener di host (tanpa data-a). */

/* Himpunan id folder/bab: id itu sendiri + semua keturunannya. folders = [{id,nama,parent}]. */
function turunanFolder(folders,id){
  const r=new Set([id]);let b=true;
  while(b){b=false;folders.forEach(f=>{if(f.parent&&r.has(f.parent)&&!r.has(f.id)){r.add(f.id);b=true}})}
  return r;
}
/* host: elemen kosong. o = { status:[{v,t}] (v '' = tanpa filter), folders:[{id,nama,parent}], hitung(id)->n|null,
   tanpa: sediakan "(tanpa folder)", onUbah(st) }.
   st = { status:'', folder:null | '__root' | id }. Mengembalikan { get, tutup }. */
function filterMenu(host,o){
  const fo=o.folders||[],per=new Map(fo.map(f=>[f.id,f])),st={status:'',folder:null};
  let lv=null,buka=false; /* lv: null = menu utama | 'F' = akar folder | id folder = isi folder itu */
  host.style.position='relative';
  host.innerHTML=`<button type="button" class="sm fm-b" style="width:100%;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></button><div class="cres fm-p" style="display:none;position:absolute;left:0;top:100%;z-index:20;width:min(300px,100%);max-height:280px;overflow:auto;margin-top:4px;padding:4px"></div>`;
  const eB=host.querySelector('.fm-b'),eP=host.querySelector('.fm-p');
  const nama=id=>{const n=[];let x=per.get(id),g=0;while(x&&g++<20){n.unshift(x.nama);x=per.get(x.parent)}return n.join('/')};
  const namaFolder=()=>st.folder==='__root'?'(tanpa folder)':nama(st.folder);
  const aktif=()=>!!(st.status||st.folder);
  const ringkas=()=>{const a=[];if(st.status)a.push((o.status.find(x=>x.v===st.status)||{}).t);if(st.folder)a.push(namaFolder());return a.join(' · ')};
  const ck=b=>`<span style="display:inline-block;width:1.2em">${b?'✓':''}</span>`;
  const row=(a,isi,kanan)=>`<div class="cres-item" data-fm="${a}" style="display:flex;align-items:center;gap:6px;cursor:pointer"><span style="flex:1;min-width:0">${isi}</span>${kanan||''}</div>`;
  const hr='<div style="border-top:1px solid currentColor;opacity:.2;margin:4px 0"></div>';
  const label=()=>{eB.textContent=(aktif()?'Filter: '+ringkas():'Filter')+' ▾';eB.classList.toggle('pr',aktif())};
  const gambar=()=>{
    let h='';
    if(lv===null){
      h=o.status.map(x=>row('s:'+x.v,ck(st.status===x.v)+esc(x.t))).join('');
      if(fo.length||o.tanpa)h+=hr+row('o:F','Folder',`<span class="sub">${esc(st.folder?namaFolder():'Semua')} ›</span>`);
      if(aktif())h+=hr+row('x','Hapus filter');
    }else{
      h=row('b','‹ Kembali')+`<div class="sub" style="padding:2px 8px 4px">${esc(lv==='F'?'Folder':'Folder / '+nama(lv).replace(/\//g,' / '))}</div>`;
      h+=lv==='F'?row('f:',ck(st.folder===null)+'Semua folder'):row('f:'+lv,ck(st.folder===lv)+'Semua di “'+esc(nama(lv))+'”');
      fo.filter(f=>(f.parent||null)===(lv==='F'?null:lv)).forEach(f=>{
        const n=o.hitung?o.hitung(f.id):null,punya=fo.some(x=>x.parent===f.id);
        h+=row((punya?'o:':'f:')+f.id,ck(st.folder===f.id)+esc(f.nama)+(n==null?'':' ('+n+')'),punya?'<span class="sub">›</span>':'');
      });
      if(lv==='F'&&o.tanpa)h+=row('f:__root',ck(st.folder==='__root')+'(tanpa folder)');
    }
    eP.innerHTML=h;
  };
  const luar=e=>{if(!host.contains(e.target))tutup()};
  const tutup=()=>{buka=false;eP.style.display='none';document.removeEventListener('pointerdown',luar,true);label()};
  const bukaPanel=()=>{buka=true;lv=null;gambar();eP.style.display='';document.addEventListener('pointerdown',luar,true)};
  const pilih=()=>{tutup();if(o.onUbah)o.onUbah(st)};
  host.onclick=e=>{
    if(e.target.closest('.fm-b')){buka?tutup():bukaPanel();return}
    const r=e.target.closest('[data-fm]');if(!r)return;
    const i=r.dataset.fm.indexOf(':'),a=i<0?r.dataset.fm:r.dataset.fm.slice(0,i),v=i<0?'':r.dataset.fm.slice(i+1);
    if(a==='s'){st.status=v;pilih()}
    else if(a==='f'){st.folder=v||null;pilih()}
    else if(a==='o'){lv=v;gambar()}
    else if(a==='b'){lv=lv==='F'?null:((per.get(lv)||{}).parent||'F');gambar()}
    else if(a==='x'){st.status='';st.folder=null;pilih()}
  };
  label();
  return {get:()=>st,tutup};
}
