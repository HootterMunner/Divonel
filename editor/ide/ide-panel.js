/* ═══ editor/ide/ide-panel.js — Panel kanan (Info kontekstual + Play) dan perakit render() IDE ═══
   Tugas: kerangka IDE persisten (sidebar | main | panel) agar iframe Play tidak dimuat ulang tiap render, panel Info
          (tag, warna, skrip dipanggil, masuk/keluar), panel Play (iframe player.html), tampil/sembunyi, ideRender().
   Larangan: tidak mengubah data. Iframe dibuat sekali dan hanya dikirimi LOAD_STORY (jangan dipindah di DOM: itu memuat ulang).
   Dipanggil oleh: render() (tampilan.js), aksi-ide.js. Memakai: ide-data.js, ide-sidebar.js, ide-editor.js, vMap/drawMap (peta). */

function ideEsqueleto(app){
  if(app.dataset.ide==='1'&&document.getElementById('ide-main'))return false;
  app.innerHTML=`<aside class="ide-side" id="ide-side"></aside><div id="ide-scrim" data-a="laci-tutup"></div>`+
    `<section class="ide-main" id="ide-main"></section>`+
    `<aside class="ide-panel" id="ide-panel"><div class="pn-tabs"><button type="button" data-a="ide-ptab" data-id="info">ℹ Info</button><button type="button" data-a="ide-ptab" data-id="play">▶ Play</button><button type="button" data-a="ide-ptab" data-id="sim">🎲 Simulasi</button><button type="button" data-a="ide-ptab" data-id="periksa">🔎 Periksa</button><button type="button" class="pn-x" data-a="ide-panel-tutup" aria-label="Tutup panel">✕</button></div>`+
    `<div id="ide-pinfo"></div><div id="ide-psim"></div><div id="ide-pper"></div><div id="ide-pplay"></div></aside>`;
  app.dataset.ide='1';
  return true;
}

/* "Uji dari sini": salinan cerita yang mulai dari bagian itu (mulaiUji). id berbeda agar simpanan uji tidak menimpa simpanan cerita asli. */
let ideUji=null;
function ideUjiData(s,data){
  const p=ideUji&&P(s,ideUji);if(!p)return data;
  return Object.assign({},data,{id:s.id+'~uji',menuUtama:false,mulaiUji:p.id});
}
function ideUjiBar(){
  const b=document.getElementById('ide-uji'),s=S();if(!b)return;
  const p=s&&ideUji?P(s,ideUji):null;b.hidden=!p;
  b.innerHTML=p?`<span>Uji dari <b>${esc(p.title)}</b> · nilai memakai Nilai awal</span><button type="button" class="sm" data-a="ide-uji-awal">Dari awal</button>`:'';
}

/* ── Galat di panel Play: kartu bahasa sehari-hari di atas pratinjau, dengan "Lompat ke sana". ── */
let ideGalatStatik=[];
function ideGalatTampil(daftar,berhenti){
  const host=document.getElementById('ide-pplay');if(!host)return;
  let k=document.getElementById('ide-galat');
  if(!k){if(!daftar.length)return;k=document.createElement('div');k.id='ide-galat';host.insertBefore(k,document.getElementById('play-iframe'))}
  k.innerHTML=daftar.length?galatKartu(daftar,berhenti?'Cerita belum bisa dimainkan':'Ada yang perlu diperbaiki'):'';
  k.hidden=!daftar.length;
  host.classList.toggle('ada-galat',!!(berhenti&&daftar.length)); /* game tidak bisa jalan: pratinjau disembunyikan agar pesannya tidak dobel */
}
/* Sebelum cerita dikirim ke pratinjau. Galat JavaScript tidak menghentikan game sampai bagiannya dibuka. */
function ideGalatPlay(data){
  try{ideGalatStatik=galatSemua(data)}catch(e){ideGalatStatik=[]}
  ideGalatTampil(ideGalatStatik,ideGalatStatik.some(g=>g.di.jenis!=='js'));
}
/* Galat yang baru muncul saat dimainkan (dikirim player.html). */
function ideGalatDariPemain(d){
  const s=S();if(!s||ideGalatStatik.some(g=>g.di.jenis!=='js'))return;
  const baru=(Array.isArray(d.daftar)?d.daftar:[]).slice(0,8).map(m=>galatDariPemain(s,m,d)).filter(g=>!ideGalatStatik.some(x=>x.apa===g.apa));
  ideGalatTampil(ideGalatStatik.concat(baru),!!d.berhenti&&baru.length>0);
}
window.addEventListener('message',e=>{
  const d=e.data,f=document.getElementById('play-iframe');
  if(d&&d.tipe==='divonel-galat'&&f&&e.source===f.contentWindow)ideGalatDariPemain(d);
});

function ideSiapPlay(){
  const host=document.getElementById('ide-pplay');if(!host)return;
  if(!document.getElementById('ide-uji')){const b=document.createElement('div');b.id='ide-uji';b.className='uji-bar';b.hidden=true;host.prepend(b)}
  ideUjiBar();
  if(host.querySelector('iframe')){ideLive();return}
  const f=document.createElement('iframe');
  f.id='play-iframe';f.src='player/player.html';f.title='Pratinjau cerita';
  f.onload=()=>ideKirimPlay();
  host.appendChild(f);
}
function idePanelTerapkan(){
  const app=document.getElementById('app'),pn=document.getElementById('ide-panel');if(!app||!pn)return;
  app.classList.toggle('panel-on',!!idePanel);
  pn.classList.toggle('p-play',idePanelTab==='play');
  pn.classList.toggle('p-sim',idePanelTab==='sim');
  pn.classList.toggle('p-periksa',idePanelTab==='periksa');
  pn.querySelectorAll('.pn-tabs [data-a="ide-ptab"]').forEach(b=>b.classList.toggle('on',b.dataset.id===idePanelTab));
  if(idePanel&&idePanelTab==='play')ideSiapPlay();
  if(idePanel&&idePanelTab==='info')idePanelInfoRender();
  if(idePanel&&idePanelTab==='sim')ideSimulasiRender();
  if(idePanel&&idePanelTab==='periksa')idePeriksaRender();
}
function ideTopbarSegar(){const n=document.getElementById('nav');if(n)n.innerHTML=ideTopbarHTML()}

function idePanelInfoRender(){
  const h=document.getElementById('ide-pinfo'),s=S();if(!h||!s||!idePanel)return;
  const A=ideAktif;
  const li=(t,id,k,sub)=>`<button type="button" class="pn-li" data-a="ide-buka" data-k="${k}" data-id="${id}">${esc(t)}${sub?`<small>${esc(sub)}</small>`:''}</button>`;
  const tagH=o=>{const t=ideTagDari(o);return t.length?t.map(x=>`<span class="tag-chip" style="padding-right:10px">#${esc(x)}</span>`).join(''):'<span class="ide-hint">—</span>'};
  const warnaH=o=>{const w=ideWarna(o);return w?`<span class="tr-dot" style="background:${w};display:inline-block;vertical-align:middle"></span> ${w}`:'<span class="ide-hint">bawaan</span>'};
  let x='';
  if(A&&A.t==='p'){
    const p=P(s,A.id);
    if(p){
      const b=s.chapters.find(c=>c.id===p.chapter),msk=ideBagianMasuk(s,p.id),dp=ideSkripDipanggil(s,p);
      x+=`<div class="pn-h">Bagian</div><div class="pn-kv"><span>Judul</span><span>${esc(p.title)}</span><span>Bab</span><span>${b?esc(b.title):'—'}</span><span>Awal</span><span>${p.start?'Ya ★':'Tidak'}</span><span>Status</span><span>${ideTersambungP(s,p)?'Tersambung':'⚠️ Belum tersambung'}</span></div>`+
        `<div class="pn-h">Tag</div>${tagH(p)}<div class="pn-h">Warna node</div>${warnaH(p)}`+
        `<div class="pn-h">Skrip yang dipanggil (${dp.length})</div>${dp.length?dp.map(d=>li(d.f.name,d.f.id,'f',d.cara==='tiap'?'otomatis':d.cara==='nama'?'nama sama':'')).join(''):'<span class="ide-hint">—</span>'}`+
        `<div class="pn-h">Masuk dari (${msk.length})</div>${msk.length?msk.map(m=>li(m.title,m.id,'p')).join(''):'<span class="ide-hint">'+(p.start?'Bagian awal.':'Belum ada.')+'</span>'}`+
        `<div class="pn-h">Keluar ke (${(p.choices||[]).filter(c=>c.to).length})</div>${(p.choices||[]).filter(c=>c.to&&P(s,c.to)).map(c=>li(P(s,c.to).title,c.to,'p',c.text)).join('')||'<span class="ide-hint">Akhir cerita.</span>'}`;
    }
  }else if(A&&A.t==='f'){
    const f=ideAdaSkrip(s,A.id);
    if(f){
      const md=mode(f),ps=s.passages.filter(p=>terhubung(f,p));
      x+=`<div class="pn-h">Skrip</div><div class="pn-kv"><span>Nama</span><span>${esc(f.name)}</span><span>Jenis</span><span>${md==='tiap'?'Otomatis':md==='bersama'?'Bersama':'Biasa'}</span><span>Folder</span><span>${esc(jalur(s,f.folder)||'—')}</span><span>Status</span><span>${ideTersambungF(s,f)?'Tersambung':'⚠️ Belum tersambung'}</span></div>`+
        `<div class="pn-h">Tag</div>${tagH(f)}<div class="pn-h">Warna node</div>${warnaH(f)}`+
        `<div class="pn-h">Dipakai oleh (${ps.length})</div>${md==='biasa'?(ps.map(p=>li(p.title,p.id,'p')).join('')||'<span class="ide-hint">Belum ada.</span>'):'<span class="ide-hint">Berlaku otomatis / sebagai pustaka.</span>'}`;
    }
  }else if(A&&A.t==='a'&&A.id){
    const pk=ideAsetDipakai(s,A.id);
    x+=`<div class="pn-h">Aset</div><div class="pn-kv"><span>ID</span><span>${esc(A.id)}</span></div><div class="pn-h">Dipakai oleh (${pk.length})</div>${pk.map(p=>li(p.title,p.id,'p')).join('')||`<span class="ide-hint">${ideTersambungA(s,A.id)?'Dipakai lewat Nilai awal, skrip bersama, atau layar.':'Belum dipakai (⚠️).'}</span>`}`;
  }else{
    x+=`<div class="pn-h">Proyek</div><div class="pn-kv"><span>Judul</span><span>${esc(s.title)}</span><span>Bagian</span><span>${s.passages.length}</span><span>Skrip</span><span>${ideSkripUmum(s).length}</span><span>Aset</span><span>${Object.keys(daftarAset(s)).length}</span></div>`+
      `<p class="ide-hint" style="margin-top:12px">Pilih berkas di sidebar untuk melihat detailnya di sini.</p>`;
  }
  h.innerHTML=x;
}

/* ═══ render() IDE: dipanggil tampilan.js bila ada cerita aktif ═══ */
function ideRender(s){
  const app=document.getElementById('app');
  ideSinkron(s);ideValidasi(s);
  ideEsqueleto(app);
  app.className='ide'+(idePanel?' panel-on':'')+(!sidebarBuka?' side-off':'')+(docView==='map'?' ide-map-on':'');
  ideSbRender();
  document.getElementById('ide-side').classList.toggle('open',!!laci);
  document.getElementById('ide-scrim').classList.toggle('open',!!laci);
  if(docView==='map'){document.getElementById('ide-main').innerHTML=vMap(s);drawMap()}
  else ideEditorRender();
  idePanelTerapkan();
  if(document.getElementById('play-iframe'))ideLive();
}
