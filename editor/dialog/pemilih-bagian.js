/* ═══ editor/dialog/pemilih-bagian.js — pemilih bagian ═══
   Dipakai rc (tujuan pilihan, pilih satu) dan sDlg (sambung skrip ke bagian, pilih banyak).
   Susunan: kolom cari → tombol Filter + chip (filterMenu, filter-menu.js) → daftar.
   Dimensi: Status (Semua / ★ Favorit / Terakhir dibuka) + Folder = bab (pohon, "(tanpa folder)").
   Cari + filter digabung (dan). Filter diingat per cerita (kunci 'pilih-bagian', dibagi Pilihan cerita & Ubah skrip).
   Tanpa state global; klik ditangani listener sendiri (tanpa data-a).
   Butuh: esc, P, save (player.js/penyimpanan.js), recentLoad/recentCache/recentClean (tampilan.js).
   Data opsional yang ditulis: p.fav=true (bagian favorit). */

/* host: elemen kosong tempat pemilih digambar.
   o = { s, tampil(p)->bool (saring), terpilih: id | ()=>id, tanpa: bool (baris "ujung buntu"), onPilih(id|null) }
   Mengembalikan { render }. "Terakhir dibuka" = riwayat 12 bagian (recentCache.interacted), urut terbaru dulu.
   Ketuk ☆/★ pada baris = tandai favorit (langsung save()). */
function pemilihBagian(host,o){
  const s=o.s,tampil=o.tampil||(()=>true),dipilih=()=>typeof o.terpilih==='function'?o.terpilih():(o.terpilih||null);
  host.innerHTML=`<input type="search" class="pbq" data-tanpa-live placeholder="Cari bagian…" autocomplete="off" style="margin-bottom:4px"><div class="pbf" style="margin-bottom:4px"></div><div class="cres pbl" style="margin-top:6px;max-height:240px;overflow:auto"></div>`;
  const eL=host.querySelector('.pbl'),eQ=host.querySelector('.pbq');
  const folders=s.chapters.map(c=>({id:c.id,nama:c.title,parent:c.parent||null}));
  const dasar=()=>s.passages.filter(tampil);
  const dimensi=[
    {id:'status',judul:'Status',jenis:'satu',ingat:true,pilihan:[{v:'',t:'Semua bagian'},{v:'fav',t:'★ Favorit'},{v:'rec',t:'Terakhir dibuka'}]},
    {id:'folder',judul:'Bab',jenis:'pohon',ingat:true,pohon:{folders,tanpa:true,hitung:id=>{const t=turunanFolder(folders,id);return dasar().filter(p=>t.has(p.chapter)).length}}}
  ];
  let fm=null;
  const draw=()=>{
    recentLoad(s.id);
    const st=fm?fm.get():filterKosong(dimensi),cari=eQ.value.trim().toLowerCase(),sel=dipilih();
    const rc=recentClean(s,recentCache.interacted),ri=new Map(rc.map((id,i)=>[id,i]));
    const dsr=dasar();
    let ps=dsr.filter(p=>{
      const stt=new Set();if(p.fav)stt.add('fav');if(ri.has(p.id))stt.add('rec');
      return cocokFilter(st,dimensi,{status:stt,folder:p.chapter||null});
    });
    if(st.status==='rec')ps.sort((a,b)=>ri.get(a.id)-ri.get(b.id));
    if(cari)ps=ps.filter(p=>String(p.title).toLowerCase().includes(cari));
    const baris=p=>{const b=s.chapters.find(c=>c.id===p.chapter);return `<div class="cres-item" data-p="${p.id}" style="display:flex;align-items:center;gap:8px"><span style="flex:1;min-width:0"><b>${sel===p.id?'✓ ':''}${esc(p.title)}</b>${b?` <span class="sub">${esc(b.title)}</span>`:''}</span><button type="button" class="ln" data-f="${p.id}" aria-label="Favorit">${p.fav?'★':'☆'}</button></div>`};
    const saring=!!cari||filterAktif(st,dimensi);
    eL.innerHTML=(o.tanpa?`<div class="cres-item" data-p=""><b>${sel?'':'✓ '}— ujung buntu (tanpa tujuan) —</b></div>`:'')+(ps.map(baris).join('')||`<div class="cres-item"><span class="sub">${saring?'Tidak ada bagian yang cocok.':'Tidak ada bagian.'}</span></div>`);
    if(fm)fm.hitungan(ps.length,dsr.length);
  };
  fm=filterMenu(host.querySelector('.pbf'),{dimensi,kunci:{cerita:s.id,tuan:'pilih-bagian'},onUbah:draw,
    ringkasan:(n,m)=>(eQ.value.trim()||filterAktif(fm.get(),dimensi))?n+' dari '+m:null});
  eL.onclick=e=>{
    const f=e.target.closest('[data-f]');
    if(f){const p=P(s,f.dataset.f);if(p){if(p.fav)delete p.fav;else p.fav=true;save();draw()}return}
    const r=e.target.closest('[data-p]');if(r)o.onPilih(r.dataset.p||null);
  };
  eQ.oninput=draw;
  draw();
  return {render:draw};
}
