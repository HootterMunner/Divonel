/* ═══ editor/aksi/aksi-ide.js — aksi: shell IDE (sidebar, tab, pilihan, properti, panel, baru/hapus) ═══
   Dipanggil dari aksi.js (modul PERTAMA). Nilai kembali: undefined = bukan aksi modul ini; true = save()+render();
   false = selesai tanpa render; 'stop' = selesai (render ditangani sendiri); 'render' = render saja.
   Larangan: jangan memanggil render() penuh untuk aksi kecil (ketik/ubah properti) — pakai ideSegar()/segar parsial. */

function ideFokusJenis(s){
  if(!ideFokus)return null;
  if(s.chapters.some(c=>c.id===ideFokus))return 'bab';
  if(ideFokus===IDE_ROOT_KODE||(s.folders||[]).some(f=>f.id===ideFokus))return 'kode';
  return null;
}
function ideBaru(s,jenis,di){
  if(di!==undefined&&di!==null)ideFokus=di||null;
  const fj=ideFokusJenis(s);
  if(jenis==='bab'){
    const par=fj==='bab'?ideFokus:null;
    one('Bab baru','',v=>{const c={id:uid(),title:v,parent:par};s.chapters.push(c);if(par)ideBuka.add(par);ideBuka.add(c.id);ideFokus=c.id;ideBukaSimpan()});
  }else if(jenis==='cerita'){
    const ch=fj==='bab'?ideFokus:null;
    one('Passage cerita baru','',v=>{const p=ideBagianBaru(s,v,ch);ideBukaBerkas('p',p.id,'teks')});
  }else if(jenis==='kode'){
    const fo=(fj==='kode'&&ideFokus!==IDE_ROOT_KODE)?ideFokus:null;
    one('Passage kode baru','',v=>{const f=ideSkripBaru(s,v,fo);ideBukaBerkas('f',f.id,'kode')});
  }else if(jenis==='kumpulan'){kmBaru(s)
  }else if(jenis==='aset'){ideBukaBerkas('a',null);render()}
}

function aksiIde(a,id,el,s){
  if(!a||!(a.startsWith('ide-')||a==='fmt'||a==='bantuan'||a==='laci'||a==='laci-tutup'||a==='pref'||a==='ep'||a==='es'||a==='np'||a==='mnp'))return undefined;
  if(a.startsWith('ide-lv-')){lvAksi(a.slice(7),id);return false}
  const A=ideAktif,k=el&&el.dataset?el.dataset.k:null;
  const P1=()=>(s&&A&&A.t==='p')?P(s,A.id):null;
  switch(a){
    /* ── pohon ── */
    case 'ide-fold':{
      if(ideFilterAktif()){ideFokus=id;ideTreeRender();return false}
      if(ideBuka.has(id))ideBuka.delete(id);else ideBuka.add(id);
      ideFokus=id;ideBukaSimpan();ideTreeRender();return false;
    }
    case 'ide-buka':ideBukaBerkas(k||'p',id);return 'render';
    case 'ep':ideBukaBerkas('p',id);return 'render';
    case 'es':ideBukaBerkas('f',id);return 'render';
    case 'ide-tab':if(ideTabsUntuk(A&&A.t).includes(id)){ideTab=id;simpanUI();ideEditorRender();ideTopbarSegar()}return false;
    case 'bantuan':bantuanDlg();return false;
    case 'ide-judul':one('Nama proyek',s.title,v=>{s.title=v});return false;
    case 'ide-panduan':diPustaka=false;docView='main';ideAktif={t:'g',id:null};ideTab='';laci=false;simpanUI();return 'render';

    /* ── baru ── */
    case 'ide-baru-menu':
      ideDdBuka('baru',`<button data-a="ide-baru" data-id="bab">📁 Bab baru</button><button data-a="ide-baru" data-id="cerita">📄 Passage cerita</button><button data-a="ide-baru" data-id="kode">&lt;/&gt; Passage kode</button><button data-a="ide-baru" data-id="kumpulan">🗂 Kumpulan</button><button data-a="ide-baru" data-id="aset">🖼 Aset</button><hr><button data-a="ide-layar">🖥 Layar (menu, simpan…)</button>`,el);
      return false;
    case 'ide-layar':lvBuka(s);return false;
    case 'ide-layar-salin':ideLayarSalin();return false;
    case 'ide-layar-baris':{const t=document.getElementById('ly-ed-teks');if(t)galatPilihBaris(t,+id-1);return false}
    case 'ide-baru':ideBaru(s,id);return false;
    case 'np':ideBaru(s,'cerita',id||'');return false;
    case 'mnp':{ /* dari Peta: bagian baru di tengah kanvas */
      const r=$('msv')&&$('msv').getBoundingClientRect();let pos=null;
      if(r){const sp=findFreeSpot(s,mapPath,Math.round((r.width/2-view.x)/view.k-70),Math.round((r.height/2-view.y)/view.k-35));pos={x:sp.x,y:sp.y}}
      one('Bagian baru','',v=>{ideBagianBaru(s,v,mapPath||null,pos);ideFokus=mapPath||null});
      return false;
    }
    case 'ide-baru-di':{const [j,di]=String(id).split('|');ideBaru(s,j,di||'');return false}
    case 'ide-menu-bab':
      ideDdBuka('mb'+id,`<button data-a="ide-baru-di" data-id="cerita|${id}">+ Passage cerita di sini</button><button data-a="ncs" data-id="${id}">+ Sub-bab</button><button data-a="rc" data-id="${id}">✎ Ubah bab</button><button data-a="chn" data-id="${id}">🔗 Sambungkan semua bagian</button><hr><button data-a="dc" data-id="${id}">🗑 Hapus bab</button>`,el,{kanan:true});
      return false;
    case 'ide-menu-fk':{
      const root=id===IDE_ROOT_KODE;
      ideDdBuka('mf'+id,`<button data-a="ide-baru-di" data-id="kode|${id}">+ Passage kode di sini</button><button data-a="nf" data-id="${root?'':id}">+ Sub-folder</button>`+(root?'':`<button data-a="rf" data-id="${id}">✎ Ganti nama folder</button><hr><button data-a="df" data-id="${id}">🗑 Hapus folder</button>`),el,{kanan:true});
      return false;
    }

    case 'ide-tautkan':ideTautSemua();return false;
    case 'ide-akhir':{const p=P(s,id);if(!p)return false;ideTagTambah(p,'akhir');toast('“'+p.title+'” ditandai akhir cerita');return true}
    case 'ide-peta-sambung':{
      const a=P(s,id);if(!a)return false;
      one('Bagian baru dari “'+esc(a.title)+'”','',v=>{const h=alurTautkan(s,a,{teks:v,judul:v});if((h.q.chapter||null)===mapPath)sel=h.q.id;toast(alurPesanTaut([h]));requestAnimationFrame(()=>petaTampakkan(h.q))});
      return false;
    }
    case 'ide-uji':{if(!P(s,id))return false;ideUji=id;idePanel=true;idePanelTab='play';idePanelTerapkan();ideTopbarSegar();simpanUI();return false}
    case 'ide-uji-awal':ideUji=null;ideUjiBar();ideKirimPlay();return false;

    /* ── pilihan ── */
    case 'ide-fm':{const p=P1();if(!p)return false;fmBuka(s,p,id);return false}
    case 'ide-fm-sisip':fmSisipContoh(id);return false;
    case 'ide-lompat':{let di=null;try{di=JSON.parse(el.dataset.di)}catch(e){}if(di)galatLompat(di);return false}
    case 'ide-galat-baris':{const t=document.querySelector('#ide-ke textarea.ke-t');if(t)galatPilihBaris(t,galatBaris(t.value,el.dataset.pesan||''));return false}
    case 'ide-pil-tambah':{const p=P1();if(!p)return false;p.choices.push({id:uid(),text:'',to:null});save();idePilSegar();ideSegar();const t=document.querySelectorAll('.pil-t');if(t.length)t[t.length-1].focus();return false}
    case 'ide-pil-hapus':{const p=P1();if(!p)return false;p.choices.splice(+id,1);save();idePilSegar();ideSegar();return false}
    case 'ide-pil-tujuan':{
      const p=P1(),c=p&&p.choices[+id],card=el.closest('.pil');if(!c||!card)return false;
      const host=card.querySelector('.tjp');
      if(!host.hidden){host.hidden=true;host.innerHTML='';return false}
      host.hidden=false;
      pemilihBagian(host,{s,tampil:x=>x.id!==p.id,terpilih:()=>c.to||null,tanpa:true,onPilih:t=>{
        c.to=t||null;if(c.to&&!String(c.text||'').trim())c.text=P(s,c.to).title;
        save();idePilSegar();ideSegar();
      }});
      return false;
    }
    case 'ide-pil-baru':{
      const p=P1(),c=p&&p.choices[+id];if(!c)return false;
      const q=ideBagianBaru(s,String(c.text||'').trim()||'Bagian baru',p.chapter||null,null,{tanpaSambung:true});
      c.to=q.id;if(!String(c.text||'').trim())c.text=q.title;
      save();idePilSegar();ideSegar();toast('Bagian "'+q.title+'" dibuat');return false;
    }

    /* ── format teks ── */
    case 'fmt':if(id==='img'||id==='link')ideFmtDialog(id);else ideFmt(id);return false;

    /* ── properti ── */
    case 'ide-tag-add':ideTagTambahDariInput();return false;
    case 'ide-tag-del':{const o=ideObjAktif();if(!o)return false;ideTagHapus(o,id);save();ideTagWarnaPasang();ideSegar({sidebar:true});return false}
    case 'ide-warna':{const o=ideObjAktif();if(!o)return false;if(id)o.warna=id;else delete o.warna;save();ideTagWarnaPasang();ideSegar();return false}
    case 'ide-sua':case 'ide-bny':case 'ide-ucp':{const p=P1();if(!p)return false;const k=IDE_SUARA.find(x=>x[0]===a)[1];if(id)p[k]=id;else delete p[k];save();ideSuaraPasang(s,p);ideSegar();return false}
    case 'ide-komik-panel':ideKomikPanelPilih(s);return false;
    case 'ide-komik-pilih':ideKomikPanelTambah(s,P1(),id);return false;
    case 'ide-gbr':{const p=P1();if(!p)return false;if(id)p.gambar=id;else delete p.gambar;save();ideGambarPasang(s,p);ideSegar();return false}
    case 'ide-hapus':{
      if(!A)return false;
      if(A.t==='p')ask('Hapus bagian ini?',()=>{ideHapusBagian(s,A.id);hist=[]});
      else if(A.t==='f')ask('Hapus skrip ini? Sambungannya ke bagian cerita ikut dilepas.',()=>{ideHapusSkrip(s,A.id)});
      else if(A.t==='a'&&A.id){const idc=s.id,aid=A.id;ask('Hapus aset "'+aid+'"?',async()=>{try{await hapusAset(idc,aid)}catch(e){toast('Gagal menghapus aset: '+((e&&e.message)||e))}ideAktif=null;render()})}
      return false;
    }
    case 'ide-aset-tambah':ideAsetTambah();return false;

    /* ── kode ── */
    case 'ide-skr-lepas':{const p=P1();if(p&&ideLepasSkrip(s,id,p.id)){save();ideSkripPSegar(s,p);ideSegar()}return false}
    case 'ide-pakai-tambah':{const f=A&&A.t==='f'?ideAdaSkrip(s,A.id):null;if(f)idePakaiPemilih(s,f);return false}
    case 'ide-pakai-lepas':{const f=A&&A.t==='f'?ideAdaSkrip(s,A.id):null;if(f&&ideLepasSkrip(s,f.id,id)){save();idePakaiSegar(s,f);ideSegar()}return false}

    /* ── panel kanan, sidebar ── */
    case 'ide-panel':
      if(id==='play')ideUji=null; /* tombol Play biasa selalu memainkan dari awal */
      if(idePanel&&idePanelTab===id)idePanel=false;else{idePanel=true;idePanelTab=id}
      idePanelTerapkan();ideTopbarSegar();simpanUI();return false;
    case 'ide-ptab':idePanelTab=id;idePanelTerapkan();ideTopbarSegar();simpanUI();return false;
    case 'ide-panel-tutup':idePanel=false;idePanelTerapkan();ideTopbarSegar();simpanUI();return false;
    case 'laci':case 'laci-tutup':{
      const ap=document.getElementById('app');
      if(window.innerWidth>=768&&a==='laci'){sidebarBuka=!sidebarBuka;if(ap)ap.classList.toggle('side-off',!sidebarBuka)}
      else{laci=a==='laci'?!laci:false;const sd=document.getElementById('ide-side'),sc=document.getElementById('ide-scrim');if(sd)sd.classList.toggle('open',laci);if(sc)sc.classList.toggle('open',laci)}
      return false;
    }
    case 'pref':if(typeof prefDlg==='function')prefDlg();return false;
  }
  if(a==='ide-pb-menu'&&typeof pbMenu==='function'){pbMenu(s);return false}
  if(a==='ide-pb-kalimat'&&typeof pbKalimat==='function'){pbKalimat(s);return false}
  if(a.startsWith('ide-km-')&&typeof kmAksi==='function')return kmAksi(a,id,el,s);
  if(a.startsWith('ide-sim-')&&typeof simAksi==='function')return simAksi(a,id,el,s);
  if(a.startsWith('ide-hb-')&&typeof hbAksi==='function')return hbAksi(a,id,el,s);
  if(a.startsWith('ide-pr-')&&typeof prAksi==='function')return prAksi(a,id,el,s);
  if(a.startsWith('ide-tt-')&&typeof ttAksi==='function')return ttAksi(a,id,el,s);
  if(a==='ide-mulai'){mulaiDlg();return false}
  if(a==='ide-mulai-buat'){D.close();mulaiBuatCerita();return false}
  return undefined;
}

/* Pilih skrip dari dropdown "Panggil Passage Kode". */
document.addEventListener('change',e=>{
  if(e.target.id!=='ide-skr-pil'||!e.target.value)return;
  const s=S(),A=ideAktif,p=s&&A&&A.t==='p'?P(s,A.id):null;if(!p)return;
  if(ideSambungSkrip(s,e.target.value,p.id)){save();ideSkripPSegar(s,p);ideSegar()}
});
/* Judul berkas (header) diedit langsung. */
document.addEventListener('input',e=>{
  if(e.target.id!=='ide-ti')return;
  const s=S(),A=ideAktif;if(!s||!A)return;
  const v=e.target.value;if(!v.trim())return;
  if(A.t==='p'){const p=P(s,A.id);if(p){p.title=v;ideSinkronMilik(s,p)}}
  else if(A.t==='f'){const f=ideAdaSkrip(s,A.id);if(f)f.name=v}
  clearTimeout(_ideSimT);_ideSimT=setTimeout(()=>{save();ideSegar()},300);
});
