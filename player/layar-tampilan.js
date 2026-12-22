/* ═══ player/layar-tampilan.js — penggambar layar: data layar + konteks → HTML + daftar permintaan aksi ═══
   Hanya MENGHASILKAN tampilan. Tidak menulis state, tidak membaca DOM. Tiap komponen berpengaruh (tombol, kartu) tidak memuat aksi di HTML:
   ia memuat nomor ke `meja` (daftar permintaan hasil layarAksi) lewat data-a="ly" data-id="<nomor>". Yang menjalankan adalah player-aksi.js.
   Memakai: esc (player-data.js), layar-data.js. k = konteks { baca, anggota(pola), slot(param), aset(id) }. Ikut ke HTML ekspor. */

function layarHTML(semua,atas,k,mejaBersama){
  const u=layarUraikan(semua,atas.id,atas.param);
  if(!u)return{html:`<h2>Layar tidak ditemukan</h2><p class="sub">Layar "${esc(atas.id)}" tidak ada atau salah tulis.</p><div class="row" style="justify-content:flex-end"><button data-a="ly-tutup">Tutup</button></div>`,meja:[],tata:'dialog'};
  const meja=mejaBersama||[],cache=new Map();
  const sumber=dari=>{if(!cache.has(dari)){let a=[];try{a=(dari==='slot'?k.slot&&k.slot(u.param):dari==='riwayat'?k.riwayat&&k.riwayat():k.anggota&&k.anggota(dari))||[]}catch(e){a=[]}cache.set(dari,a)}return cache.get(dari)};
  /* halaman: dihitung dari daftar pertama di layar (angka halaman berasal dari data halaman aktif, bukan angka tetap) */
  let per=5,dariDaftar=null;
  (function cari(c){if(dariDaftar||!c||typeof c!=='object')return;if(c.tipe==='daftar'){dariDaftar=c.dari;per=c.perHalaman||5;return}(c.isi||[]).forEach(cari)})(u.akar);
  const hal=dariDaftar?layarHalaman(sumber(dariDaftar).length,atas.halaman,per):{halaman:1,jumlah:1,dari:0,sampai:0};
  atas.halaman=hal.halaman;
  const kk={...k,param:u.param,halaman:hal.halaman,jumlahHalaman:hal.jumlah};
  const T=(t,ini)=>esc(layarTeks(t,kk,ini));
  const minta=(a,ini)=>{const r=layarAksi(a,kk,ini);if(!r)return '';meja.push(r);return ` data-a="ly" data-id="${meja.length-1}"`};
  const hidup=(c,ini)=>c.aktif===undefined||!!layarNilai(c.aktif,kk,ini);
  const anak=(c,ini,tanpaAksi)=>(c.isi||[]).map(x=>nod(x,ini,tanpaAksi)).join('');
  function nod(c,ini,tanpaAksi){
    switch(c.tipe){
      case 'jendela':return `<section class="ly ly-jendela">${c.judul!==undefined?`<h2>${T(c.judul,ini)}</h2>`:''}${anak(c,ini,tanpaAksi)}</section>`;
      case 'kolom':return `<div class="ly-kolom">${anak(c,ini,tanpaAksi)}</div>`;
      case 'baris':return `<div class="row sp ly-baris">${anak(c,ini,tanpaAksi)}</div>`;
      case 'teks':{if(c.gaya==='judul')return `<h1 class="ly-judul">${T(c.teks,ini)}</h1>`;const gaya=c.gaya==='sub'||c.gaya==='mt'?c.gaya:'';return `<p${gaya?` class="${gaya}"`:''}>${T(c.teks,ini)}</p>`}
      case 'tombol':{const on=hidup(c,ini)&&!tanpaAksi;const lb=(c.ikon?esc(c.ikon)+' ':'')+T(c.label,ini);
        return on?`<button type="button" class="ly-tombol"${minta(c.aksi,ini)}>${lb}</button>`:`<button type="button" class="ly-tombol" disabled>${lb}</button>`}
      case 'gambar':{const src=k.aset?k.aset(c.aset):'';const nama=T(c.aset,ini);return src?`<img class="ly-gambar" alt="" data-aset="${nama}" src="${esc(src)}">`:(typeof window!=='undefined'&&(window.PRATINJAU||(typeof kaitScene!=='undefined'&&kaitScene))?`<span class="ly-gambar rd-kosong">${nama}</span>`:'')}
      case 'bar':{const v=+layarNilai(c.nilai,kk,ini),m=c.maks===undefined?100:+layarNilai(c.maks,kk,ini);const p=m>0&&Number.isFinite(v)?Math.max(0,Math.min(100,v/m*100)):0;
        return `<div class="ly-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${Number.isFinite(m)?m:100}" aria-valuenow="${Number.isFinite(v)?v:0}"><i style="width:${p.toFixed(1)}%"></i></div>`}
      case 'kartu':{const on=hidup(c,ini)&&!tanpaAksi&&c.aksi!==undefined;const tn=c.tanda!==undefined?` data-tanda="${T(c.tanda,ini)}"`:'';
        return `<div class="card"${tn}${on?`${minta(c.aksi,ini)} style="cursor:pointer"`:' style="opacity:.55"'}>${anak(c,ini,true)}</div>`}
      case 'daftar':{const sem=sumber(c.dari);const per2=c.perHalaman||5;const h=layarHalaman(sem.length,c.dari===dariDaftar?hal.halaman:1,per2);
        const irisan=sem.slice(Math.max(0,h.dari-1),h.sampai);
        return `<div class="ly-daftar">${irisan.map(m=>anak(c,m,tanpaAksi)).join('')||(c.kosong?`<p class="sub">${T(c.kosong,ini)}</p>`:'')}</div>`}
    }
    return '';
  }
  return{html:nod(u.akar,null,false),meja,halaman:hal,tata:u.tata};
}
