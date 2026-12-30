/* ═══ editor/ide/ide-kumpulan.js — Tampilan "Kumpulan": isi Nilai awal sebagai tabel yang bisa diedit ═══
   Tugas: ideKumpulanHTML (tabel anggota x isian, daftar isian, breadcrumb, tombol), kmAksi (aksi klik ide-km-*),
          penyunting sel (event change). Hasil selalu ditulis kembali ke s.awal lewat ide-kumpulan-data.js.
   Larangan: tidak menyimpan data di tempat lain (s.awal satu-satunya sumber); tidak mengubah mesin; isi game tidak dikenal.
   Dipanggil oleh: ide-editor.js (isi), aksi-ide.js (aksi), ide-sidebar.js (pohon). Memakai: ide-kumpulan-data.js, dlg/btns/ask/warn/toast, parseAwal. */

const kmEsc=esc;
function kmCrumb(p){
  const r=kmRuas(p);
  return `<div class="km-crumb"><span class="km-ik">🗂</span>`+r.map((x,i)=>{
    const pt=r.slice(0,i+1).join('.');
    return (i?'<span class="km-sp">›</span>':'')+`<button type="button" class="${i===r.length-1?'on':''}" data-a="ide-km-buka" data-id="${kmEsc(pt)}">${kmEsc(x)}</button>`;
  }).join('')+`</div>`;
}
const kmMore=(path)=>`<button type="button" class="tr-more km-more" data-a="ide-km-menu" data-id="${kmEsc(path)}" aria-label="Menu ${kmEsc(path)}">⋯</button>`;
/* Nilai yang berubah di Play (alamat -> nilai sekarang): sel berkedip dan memberi petunjuk saat tabel ditampilkan. */
let kmKedip=new Map(),_kmKedipT=null;
function kmKedipTambah(daftar){
  daftar.forEach(x=>kmKedip.set(x.k,x.ke));
  document.querySelectorAll('input[data-km]').forEach(el=>{
    if(!kmKedip.has(el.dataset.km))return;
    el.title='Di Play sekarang: '+kmKedip.get(el.dataset.km);el.classList.remove('km-kedip');void el.offsetWidth;el.classList.add('km-kedip');
  });
  clearTimeout(_kmKedipT);_kmKedipT=setTimeout(()=>{kmKedip=new Map()},4000);
}
window.addEventListener('message',e=>{
  const d=e.data;if(!d||typeof d!=='object')return;
  if(d.tipe==='divonel-ubah'&&Array.isArray(d.daftar))kmKedipTambah(d.daftar);
  else if(d.tipe==='divonel-coba')toast(d.pesan||(d.ok?'Selesai':'Gagal'));
});
const kmSel=(path,v)=>`<input class="km-in${kmKedip.has(path)?' km-kedip':''}"${kmKedip.has(path)?` title="Di Play sekarang: ${kmEsc(String(kmKedip.get(path)))}"`:''} data-km="${kmEsc(path)}" data-tanpa-live autocomplete="off" spellcheck="false" value="${kmEsc(kmTampil(v))}" aria-label="${kmEsc(path)}">`;

/* Tabel besar: baris dimuat bertahap (jumlah sel per halaman dibatasi supaya tetap ringan di HP). */
const KM_SEL_HALAMAN=2500;
let kmTampilBaris={};
const kmPerHalaman=(kol,sub)=>Math.max(25,Math.floor(KM_SEL_HALAMAN/Math.max(1,kol+sub)));

function ideKumpulanHTML(s,A){
  const rows=kmRows(s),p=A.id,t=kmTabel(rows,p),idx=kmIndeks(rows),ind=typeof hbIndeks==='function'?hbIndeks(s):null,nG=hbJumlah(ind,p);
  const per=kmPerHalaman(t.kol.length,t.sub.length),tampil=Math.min(t.anggota.length,kmTampilBaris[p]||per);
  const top=kmTop(p),tetap=kmTetap(s,top);
  let h=kmCrumb(p)+(p.includes('.')?(tetap?`<p class="ide-hint">🔒 Bagian dari data tetap <b>${kmEsc(top)}</b>.</p>`:''):
    `<div class="km-tetap"><button type="button" class="${tetap?'pr':''}" data-a="ide-km-tetap" data-id="${kmEsc(p)}">${tetap?'🔒 Data tetap: ya':'🔓 Data tetap: tidak'}</button><span class="ide-hint">${tetap?'Tidak berubah saat bermain, tidak ikut disimpan di tiap save (ringan untuk katalog besar). Nilainya tetap bisa ditimpa lewat aturan dan dikembalikan; kelompoknya tidak bisa dihapus saat bermain.':'Nyalakan untuk katalog yang tidak berubah saat bermain (mis. daftar role dan skill). Jauh lebih ringan untuk data yang besar.'}</span></div>`)+
    `<p class="ide-hint">Satu baris = satu anggota, satu kolom = satu isian. Ketik langsung di tabel; hasilnya tersimpan di Nilai awal cerita. Angka ditulis apa adanya, teks otomatis diberi kutip. Tabel bisa digeser ke samping dan ke bawah.</p>`+
    `<div class="km-hb">${nG?`<button type="button" data-a="ide-hb-buka" data-id="${kmEsc(p)}">🔗 Dipakai di ${nG} tempat · lihat hubungannya</button>`:`<span class="ide-hint km-redup">Belum dipanggil oleh pilihan, teks, atau aturan mana pun${ind&&ind.takTerlacak.length?' (ada JavaScript bebas yang tidak bisa dilacak)':''}.</span>`}</div>`+
    (t.anggota.length?`<p class="ide-hint"><b>${t.anggota.length}</b> anggota × <b>${t.kol.length+t.sub.length}</b> isian</p>`:'');
  if(t.isian.length){
    h+=`<div class="km-scroll"><table class="km-t"><thead><tr><th>Isian</th><th>Nilai</th><th></th></tr></thead><tbody>`+
      t.isian.map(a=>`<tr><td class="km-nm">${kmEsc(a.nama)}${hbBadge(hbJumlah(ind,a.path),a.path)}</td><td>${kmSel(a.path,a.daun&&a.daun.v)}</td><td>${kmMore(a.path)}</td></tr>`).join('')+`</tbody></table></div>`;
  }
  if(t.anggota.length){
    h+=`<div class="km-scroll km-besar"><table class="km-t"><thead><tr><th>${kmEsc(kmRuas(p).slice(-1)[0])}</th>`+
      t.kol.map(c=>`<th>${kmEsc(c)} <button type="button" class="km-x" data-a="ide-km-kol-hapus" data-id="${kmEsc(c)}" aria-label="Hapus isian ${kmEsc(c)} dari semua anggota" title="Hapus isian ini dari semua anggota">×</button></th>`).join('')+
      t.sub.map(c=>`<th>› ${kmEsc(c)}</th>`).join('')+`<th></th></tr></thead><tbody>`+
      t.anggota.slice(0,tampil).map(a=>`<tr><td><button type="button" class="km-nm bt" data-a="ide-km-buka" data-id="${kmEsc(a.path)}" title="Buka ${kmEsc(a.nama)}">${kmEsc(a.nama)}</button>${hbBadge(hbJumlah(ind,a.path),a.path)}</td>`+
        t.kol.map(c=>`<td>${idx.has(a.path+'.'+c)?kmSel(a.path+'.'+c,idx.get(a.path+'.'+c)):`<span class="km-kosong" title="Belum ada isian ini">—</span>`}</td>`).join('')+
        t.sub.map(c=>{const n=a.cucu.has(c)?kmAnak(rows,a.path+'.'+c).length:0;return `<td>${n?`<button type="button" class="km-ln" data-a="ide-km-buka" data-id="${kmEsc(a.path+'.'+c)}">${n} isi ›</button>`:'<span class="km-kosong">—</span>'}</td>`}).join('')+
        `<td>${kmMore(a.path)}</td></tr>`).join('')+`</tbody></table></div>`+
      (tampil<t.anggota.length?`<div class="ide-row" style="margin-top:8px"><span class="ide-hint">Menampilkan ${tampil} dari ${t.anggota.length} anggota.</span><button type="button" data-a="ide-km-lagi">Tampilkan ${Math.min(per,t.anggota.length-tampil)} berikutnya</button></div>`:'');
  }
  h+=`<div class="ide-row" style="margin-top:12px;flex-wrap:wrap">`+(t.anggota.length?`<button type="button" class="pr" data-a="ide-km-tambah">+ Anggota</button><button type="button" data-a="ide-km-isian">+ Isian (semua anggota)</button><button type="button" data-a="ide-km-isian-sini">+ Isian di sini</button>`:`<button type="button" data-a="ide-km-isian">+ Isian</button>`)+
    (kmRuas(p).length<KM_TINGKAT-1?`<button type="button" data-a="ide-km-dalam">+ Kelompok di dalam</button>`:'')+
    `<button type="button" data-a="ide-km-tempel">📋 Salin / tempel tabel</button></div>`;
  return h;
}

/* Dialog sederhana satu isian. fn(teks) mengembalikan false untuk menahan dialog. */
function kmTanya(judul,label,nilai,fn){
  dlg(`<h2>${kmEsc(judul)}</h2><label>${kmEsc(label)}</label><input id="f1" value="${kmEsc(nilai)}" autocomplete="off" spellcheck="false">${btns()}`,()=>{
    const x=$('f1').value.trim();if(!x)return false;return fn(x);
  });
}
/* Tulis rows ke s.awal; bila hasilnya tidak sah, kembalikan ke semula dan kembalikan pesan galat. */
function kmCommit(s,rows,cek){
  /* cek: daftar baris "alamat = nilai" yang diperiksa (cepat untuk Nilai awal besar); false = tanpa periksa (operasi struktur: nama sudah divalidasi, nilai disalin dari baris yang sah) */
  const lama=s.awal;kmSimpan(s,rows);
  if(cek===false)return null;
  try{parseAwal(Array.isArray(cek)?cek.join('\n'):s.awal)}catch(e){s.awal=lama;return typeof galatSingkat==='function'?galatSingkat(s,e.message):e.message}
  return null;
}
const kmTetap=(s,top)=>Array.isArray(s.tetapKelompok)&&s.tetapKelompok.includes(top);
function kmAturTetap(s,top,nyala){
  const a=Array.isArray(s.tetapKelompok)?s.tetapKelompok.filter(x=>x!==top):[];
  if(nyala)a.push(top);
  if(a.length)s.tetapKelompok=a;else delete s.tetapKelompok;
}
/* Nama kelompok tingkat atas berubah / dihapus: penanda data tetap ikut. */
function kmUbahTetap(s,dari,ke){if(kmTetap(s,dari)){kmAturTetap(s,dari,false);if(ke)kmAturTetap(s,ke,true)}}
const kmInduk=p=>{const k=p.lastIndexOf('.');return k<0?'':p.slice(0,k)};
function kmNamaBaru(v){if(kmNamaOk(v))return null;return 'Nama hanya boleh huruf, angka, dan garis bawah (maksimal 40), tanpa spasi atau titik.'}
function kmGagal(m){warn(m);return false}

function kmAksi(a,id,el,s){
  const A=ideAktif,p=A&&A.t==='k'?A.id:'';
  const segar=(render)=>{save();ideSegar();if(render)ideEditorRender()};
  switch(a){
    case 'ide-km-pakai':kmPakai(s);return false;
    case 'ide-km-peta':ideBukaBerkas('k',id,'isi');render();return false;
    case 'ide-km-buka':ideAktif={t:'k',id};ideTab='isi';simpanUI();ideEditorRender();ideTreeRender();ideTopbarSegar();return false;
    case 'ide-km-tetap':{
      kmAturTetap(s,id,!kmTetap(s,id));save();ideSegar();ideEditorRender();ideTreeRender();return false;
    }
    case 'ide-km-lagi':{
      const t=kmTabel(kmRows(s),p),per=kmPerHalaman(t.kol.length,t.sub.length);
      kmTampilBaris[p]=Math.min(t.anggota.length,(kmTampilBaris[p]||per)+per);ideEditorRender();return false;
    }
    case 'ide-km-menu':
      ideDdBuka('km'+id,`<button data-a="ide-km-ganti" data-id="${kmEsc(id)}">✎ Ganti nama</button><button data-a="ide-km-salin" data-id="${kmEsc(id)}">⧉ Salin sebagai baru</button><hr><button data-a="ide-km-hapus" data-id="${kmEsc(id)}">🗑 Hapus</button>`,el,{kanan:true});
      return false;
    case 'ide-km-tambah':{
      const rows=kmRows(s),t=kmTabel(rows,p);if(!t.anggota.length)return false;const asal=t.anggota[t.anggota.length-1];
      kmTanya('Anggota baru','Nama anggota (isiannya disalin dari "'+asal.nama+'", lalu ubah angkanya)','',v=>{
        const e=kmNamaBaru(v);if(e)return kmGagal(e);
        const r=kmRows(s);if(!kmSalin(r,asal.path,p+'.'+v))return kmGagal('Nama "'+v+'" sudah ada.');
        const g=kmCommit(s,r,false);if(g)return kmGagal(g);
      });
      return false;
    }
    case 'ide-km-isian':{
      if(!p)return false;
      kmTanya('Isian baru','Nama isian (nilai awalnya 0 untuk semua anggota; ubah di tabel)','',v=>{
        const e=kmNamaBaru(v);if(e)return kmGagal(e);
        const r=kmRows(s);if(!kmTambahIsian(r,p,v,'0'))return kmGagal('Isian "'+v+'" sudah ada di semua anggota.');
        const g=kmCommit(s,r,false);if(g)return kmGagal(g);
      });
      return false;
    }
    case 'ide-km-isian-sini':{
      kmTanya('Isian di sini','Nama isian untuk "'+p+'" sendiri (nilai awal 0)','',v=>{
        const e=kmNamaBaru(v);if(e)return kmGagal(e);
        const r=kmRows(s);if(kmAda(r,p+'.'+v))return kmGagal('Nama "'+v+'" sudah ada.');
        kmSet(r,p+'.'+v,'0');const g=kmCommit(s,r,false);if(g)return kmGagal(g);
        save();ideSegar();ideEditorRender();
      });
      return false;
    }
    case 'ide-km-dalam':{
      kmTanya('Kelompok di dalam "'+p+'"','Nama kelompok (dibuat dengan satu isian "nilai")','',v=>{
        const e=kmNamaBaru(v);if(e)return kmGagal(e);
        const r=kmRows(s);if(kmAda(r,p+'.'+v))return kmGagal('Nama "'+v+'" sudah ada.');
        kmSet(r,p+'.'+v+'.nilai','0');const g=kmCommit(s,r,false);if(g)return kmGagal(g);
        ideAktif={t:'k',id:p+'.'+v};simpanUI();save();ideSegar();ideEditorRender();ideTreeRender();ideTopbarSegar();
      });
      return false;
    }
    case 'ide-km-tempel':{
      const isiLama=kmKeTabel(kmRows(s),p);
      dlg(`<h2>Salin / tempel: ${kmEsc(p)}</h2><p class="ide-hint">Isi sekarang ada di kotak: salin untuk diolah di spreadsheet, atau tempel tabelmu lalu tekan Terapkan. Baris pertama = nama isian, kolom pertama = nama anggota. Titik masuk lebih dalam (mis. tas.roti). Nama yang sama ditimpa; yang lain tetap.</p><textarea id="f1" rows="10" spellcheck="false" autocomplete="off" wrap="off" style="width:100%;font-family:monospace;font-size:16px">${kmEsc(isiLama)}</textarea>${btns('Terapkan')}`,()=>{
        const u=kmUraiTempel($('f1').value,p);if(u.galat)return kmGagal(u.galat);
        const h=kmTerapkanTempel(kmRows(s),p,u.isi);if(h.galat)return kmGagal(h.galat);
        const g=kmCommit(s,h.rows,u.isi.map(([n,v])=>n+' = '+v));if(g)return kmGagal(g);
        save();ideSegar();ideEditorRender();ideTreeRender();toast(`${h.baru} isian baru, ${h.ubah} diubah`);
      });
      return false;
    }
    case 'ide-km-ganti':{
      kmTanya('Ganti nama','Nama baru',kmRuas(id).slice(-1)[0],v=>{
        const e=kmNamaBaru(v);if(e)return kmGagal(e);
        const baru=(kmInduk(id)?kmInduk(id)+'.':'')+v,r=kmRows(s);
        if(baru!==id&&!kmGanti(r,id,baru))return kmGagal('Nama "'+v+'" sudah ada.');
        const g=kmCommit(s,r,false);if(g)return kmGagal(g);
        if(!id.includes('.')){kmUbahTetap(s,id,baru);if(s.kmPos&&s.kmPos[id]){s.kmPos[baru]=s.kmPos[id];delete s.kmPos[id]}}
        if(A&&A.t==='k'&&(A.id===id||A.id.startsWith(id+'.')))ideAktif={t:'k',id:baru+A.id.slice(id.length)};
      });
      return false;
    }
    case 'ide-km-salin':{
      kmTanya('Salin sebagai baru','Nama salinan',kmRuas(id).slice(-1)[0]+'2',v=>{
        const e=kmNamaBaru(v);if(e)return kmGagal(e);
        const r=kmRows(s);if(!kmSalin(r,id,(kmInduk(id)?kmInduk(id)+'.':'')+v))return kmGagal('Nama "'+v+'" sudah ada.');
        const g=kmCommit(s,r,false);if(g)return kmGagal(g);
        if(!id.includes('.')&&kmTetap(s,id))kmAturTetap(s,(kmInduk(id)?kmInduk(id)+'.':'')+v,true);
      });
      return false;
    }
    case 'ide-km-hapus':
      ask('Hapus "'+id+'" beserta semua isinya dari Nilai awal?',()=>{
        const r=kmHapus(kmRows(s),id);kmCommit(s,r,false);
        if(!id.includes('.')){kmUbahTetap(s,id,null);if(s.kmPos)delete s.kmPos[id]}
        if(A&&A.t==='k'&&(A.id===id||A.id.startsWith(id+'.'))){const i=kmInduk(id);ideAktif=i&&kmAda(r,i)?{t:'k',id:i}:null}
      });
      return false;
    case 'ide-km-kol-hapus':
      ask('Hapus isian "'+id+'" dari semua anggota '+p+'?',()=>{kmCommit(s,kmHapusIsian(kmRows(s),p,id),false)});
      return false;
  }
  return undefined;
}

/* Edit sel di tabel: diterapkan saat selesai mengetik (change), tanpa menggambar ulang tabel. */
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.matches||!t.matches('input[data-km]'))return;
  const s=S();if(!s)return;
  const path=t.dataset.km,rows=kmRows(s),lama=kmNilai(rows,path);
  const nv=kmNormal(t.value);
  if(nv===null){t.value=kmTampil(lama);toast('Tanda kurung belum lengkap. Contoh yang benar: acak(1, 6). Untuk teks biasa, jangan awali dengan nama lalu kurung.');return}
  kmSet(rows,path,nv);
  const g=kmCommit(s,rows,[path+' = '+nv]);
  if(g){t.value=kmTampil(lama);toast(g);return}
  t.value=kmTampil(kmNilai(rows,path));
  save();ideSegar();
});
