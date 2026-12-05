/* ═══ editor/dialog/pemilih-bagian.js — pemilih bagian ═══
   Dipakai rc (tujuan pilihan, pilih satu) dan sDlg (sambung skrip ke bagian, pilih banyak).
   Susunan: kolom cari → tombol Filter (filterMenu, filter-menu.js) → daftar.
   Filter: status (Semua / ★ Favorit / Terakhir dibuka) + folder (bab, bertingkat). Cari + filter digabung (dan).
   Tanpa state global; klik ditangani listener sendiri (tanpa data-a).
   Butuh: esc, P, save (player.js/penyimpanan.js), recentLoad/recentCache/recentClean (tampilan.js).
   Data opsional yang ditulis: p.fav=true (bagian favorit). */

/* host: elemen kosong tempat pemilih digambar.
   o = { s, tampil(p)->bool (saring), terpilih: id | ()=>id, tanpa: bool (baris "ujung buntu"), onPilih(id|null) }
   Mengembalikan { render }. "Terakhir dibuka" = riwayat 12 bagian (recentCache.interacted), urut terbaru dulu.
   Ketuk ☆/★ pada baris = tandai favorit (langsung save()). */
function pemilihBagian(host,o){
  const s=o.s,tampil=o.tampil||(()=>true),dipilih=()=>typeof o.terpilih==='function'?o.terpilih():(o.terpilih||null);
  host.innerHTML=`<input type="search" class="pbq" placeholder="Cari bagian…" autocomplete="off" style="margin-bottom:4px"><div class="pbf" style="margin-bottom:4px"></div><div class="cres pbl" style="margin-top:6px;max-height:240px;overflow:auto"></div>`;
  const eL=host.querySelector('.pbl'),eQ=host.querySelector('.pbq');
  const folders=s.chapters.map(c=>({id:c.id,nama:c.title,parent:c.parent||null})),ada=new Set(folders.map(f=>f.id));
  let fm=null;
  const draw=()=>{
    recentLoad(s.id);
    const st=fm?fm.get():{status:'',folder:null},cari=eQ.value.trim().toLowerCase(),sel=dipilih();
    let ps;
    if(st.status==='rec'){const m=new Map(s.passages.map(p=>[p.id,p]));ps=recentClean(s,recentCache.interacted).map(i=>m.get(i)).filter(p=>p&&tampil(p))}
    else ps=s.passages.filter(tampil);
    if(st.status==='fav')ps=ps.filter(p=>p.fav);
    if(st.folder){const t=st.folder==='__root'?null:turunanFolder(folders,st.folder);ps=ps.filter(p=>t?t.has(p.chapter):(!p.chapter||!ada.has(p.chapter)))}
    if(cari)ps=ps.filter(p=>String(p.title).toLowerCase().includes(cari));
    const baris=p=>{const b=s.chapters.find(c=>c.id===p.chapter);return `<div class="cres-item" data-p="${p.id}" style="display:flex;align-items:center;gap:8px"><span style="flex:1;min-width:0"><b>${sel===p.id?'✓ ':''}${esc(p.title)}</b>${b?` <span class="sub">${esc(b.title)}</span>`:''}</span><button type="button" class="ln" data-f="${p.id}" aria-label="Favorit">${p.fav?'★':'☆'}</button></div>`};
    const saring=cari||st.status||st.folder;
    eL.innerHTML=(o.tanpa?`<div class="cres-item" data-p=""><b>${sel?'':'✓ '}— ujung buntu (tanpa tujuan) —</b></div>`:'')+(ps.map(baris).join('')||`<div class="cres-item"><span class="sub">${saring?'Tidak ada bagian yang cocok.':'Tidak ada bagian.'}</span></div>`);
  };
  fm=filterMenu(host.querySelector('.pbf'),{
    status:[{v:'',t:'Semua bagian'},{v:'fav',t:'★ Favorit'},{v:'rec',t:'Terakhir dibuka'}],
    folders,tanpa:true,
    hitung:id=>{const t=turunanFolder(folders,id);return s.passages.filter(p=>tampil(p)&&t.has(p.chapter)).length},
    onUbah:draw});
  eL.onclick=e=>{
    const f=e.target.closest('[data-f]');
    if(f){const p=P(s,f.dataset.f);if(p){if(p.fav)delete p.fav;else p.fav=true;save();draw()}return}
    const r=e.target.closest('[data-p]');if(r)o.onPilih(r.dataset.p||null);
  };
  eQ.oninput=draw;
  draw();
  return {render:draw};
}
