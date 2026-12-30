/* ═══ editor/hubungan-jelajah.js — Penyusur: mengumpulkan alamat nilai yang DIBACA dan DITULIS oleh ekspresi/syarat/efek/teks ═══
   Tugas: menyusuri bentuk data mesin (hasil parseEfek/parseSyarat/parseKode, yaitu JSON biasa) dan memanggil
          catat(aksi, jalur, opsi) untuk tiap alamat yang tersentuh. aksi = 'baca' | 'tulis'. jalur = teks alamat, boleh memuat "*"
          (pola, atau bagian yang dirakit dari nilai lain). opsi = {perkiraan, kelompok}.
   Larangan: murni (tanpa DOM, tidak mengubah apa pun, tidak memanggil mesin). Tidak boleh mengubah perilaku mesin.
   Dipanggil oleh: hubungan.js. Bentuk yang dikenali SAMA dengan pemeriksa statis di player/mesin.js (periksaEkspresi/Syarat/Efek);
   bila mesin menambah bentuk baru, tambahkan di sini dan di tes uji-mesin.mjs. */

/* ctx = {catat, ini, iniPerkiraan}. "ini" = pola anggota yang sedang diproses (untuk "@"). */
function hjJalur(v,aksi,ctx,opsi){
  let teks,perkiraan=false;
  if(typeof v==='string')teks=v;
  else if(Array.isArray(v)){
    teks=v.map(b=>{
      if(typeof b==='string')return b;
      perkiraan=true;                       /* bagian dirakit dari nilai lain: tidak diketahui persis */
      hjEkspresi(b,ctx);                    /* nilai pembentuknya sendiri DIBACA */
      return '*';
    }).join('.');
  }else return null;
  if(teks==='@'||teks.startsWith('@.')){
    if(ctx.ini===undefined)perkiraan=true;
    else{teks=ctx.ini+teks.slice(1);if(ctx.iniPerkiraan)perkiraan=true}
  }
  ctx.catat(aksi,teks,{perkiraan,...opsi});
  return{teks,perkiraan};
}

function hjEkspresi(x,ctx){
  if(x===null||typeof x!=='object'||Array.isArray(x))return;
  const n=Object.keys(x)[0],v=x[n];
  if(n==='dari'||n==='panjang')hjJalur(v,'baca',ctx);
  else if(n==='kumpul'||n==='pilih'){
    if(!v||typeof v!=='object')return;
    const p=hjJalur(v.pola,'baca',ctx,{kelompok:true});
    const c2=p?{...ctx,ini:p.teks,iniPerkiraan:p.perkiraan}:ctx;
    if(v.skor!==undefined)hjEkspresi(v.skor,c2);
    if(v.syarat!==undefined)hjSyarat(v.syarat,c2);
    if(v.tandai&&typeof v.tandai.bidang==='string'){hjEkspresi(v.tandai.nilai,c2);ctx.catat('tulis',v.akar+'.*.*.'+v.tandai.bidang,{perkiraan:true})}
  }
  else if(n==='rakit'&&v&&typeof v==='object'&&typeof v.akar==='string'){
    hjEkspresi(v.teks,ctx);
    const c2={...ctx,iniPerkiraan:true};hjJalur(v.akar+'.*','baca',c2,{kelompok:true});
    if(v.skor!==undefined)hjEkspresi(v.skor,c2);
    if(v.syarat!==undefined)hjSyarat(v.syarat,c2);
  }
  else if(n==='jepit'&&Array.isArray(v))v.forEach(y=>hjEkspresi(y,ctx));
  else if((n==='terbaik'||n==='acakSkor'||n==='acakBerbobot')&&Array.isArray(v))v.forEach(o=>{if(Array.isArray(o))o.forEach(y=>hjEkspresi(y,ctx))});
  else if(n==='hitung'&&Array.isArray(v))v.slice(1).forEach(y=>hjEkspresi(y,ctx));
}

function hjSyarat(s,ctx){
  if(s===undefined||s===null||typeof s!=='object')return;
  if(s.dan!==undefined||s.atau!==undefined){(s.dan||s.atau||[]).forEach(x=>hjSyarat(x,ctx));return}
  if(s.bukan!==undefined)return hjSyarat(s.bukan,ctx);
  if(s.punya!==undefined){ctx.catat('baca',typeof s.di==='string'&&s.di?s.di:'inventaris',{perkiraan:false,daftar:true});return}
  if(s.benar!==undefined)return hjEkspresi(s.benar,ctx);
  if(s.peluang!==undefined)return hjEkspresi(s.peluang,ctx);
  if(s.kunci!==undefined)hjJalur(s.kunci,'baca',ctx);
  if(s.kiri!==undefined)hjEkspresi(s.kiri,ctx);
  hjEkspresi(s.kanan!==undefined?s.kanan:s.nilai,ctx);
}

/* Daftar efek. Mengembalikan peristiwa yang dipancarkan lewat opsi ctx.pancar bila ada. */
function hjEfek(daftar,ctx){
  if(!Array.isArray(daftar))return;
  daftar.forEach(e=>{
    if(!e||typeof e!=='object')return;
    if(e.jenis==='selama'){hjSyarat(e.syarat,ctx);hjEfek(e.maka,ctx)}
    else if(e.jenis==='ulang'){hjEkspresi(e.kali,ctx);hjEfek(e.maka,ctx)}
    else if(e.jika!==undefined){hjSyarat(e.jika,ctx);hjEfek(e.maka,ctx);hjEfek(e.lain,ctx)}
    else if(e.pergi!==undefined){/* pindah bagian: tidak menyentuh nilai */}
    else if(e.item!==undefined||e.buang!==undefined){
      hjEkspresi(e.item!==undefined?e.item:e.buang,ctx);
      const di=typeof e.di==='string'&&e.di?e.di:'inventaris';
      ctx.catat('baca',di,{perkiraan:false,daftar:true});ctx.catat('tulis',di,{perkiraan:false,daftar:true});
    }
    else if(e.kabar!==undefined){/* pemberitahuan: hanya tampilan */}
    else if(e.pancar!==undefined){if(ctx.pancar)ctx.pancar(String(e.pancar))}
    else if(e.tunggu!==undefined)hjEkspresi(e.tunggu,ctx);
    else if(e.untukSetiap!==undefined){
      const u=e.untukSetiap,p=u&&hjJalur(u.pola,'baca',ctx,{kelompok:true});
      if(!p)return;
      const c2={...ctx,ini:p.teks,iniPerkiraan:p.perkiraan};
      if(u.syarat!==undefined)hjSyarat(u.syarat,c2);
      hjEfek(u.maka,c2);
    }
    else if(e.salin!==undefined){
      hjJalur(e.salin.dari,'baca',ctx,{kelompok:true});
      hjJalur(e.salin.ke,'tulis',ctx,{kelompok:true});
    }
    else if(e.hapus!==undefined)hjJalur(e.hapus,'tulis',ctx,{kelompok:true});
    else if(e.kunci!==undefined){
      const op=e.op||'set';
      if(op!=='set')hjJalur(e.kunci,'baca',ctx,{sendiri:true});    /* tambah/kurang/kali/bagi membaca nilai lamanya (bukan pembaca sungguhan) */
      hjJalur(e.kunci,'tulis',ctx);
      hjEkspresi(e.nilai,ctx);
    }
  });
}

/* Teks yang memakai {alamat}: sama dengan isiTemplat di mesin (hanya alamat polos, bukan ekspresi). */
function hjTeks(t,ctx){
  if(typeof t!=='string')return;
  t.replace(/\{([^{}\n]{1,64})\}/g,(_,k)=>{
    k=k.trim();
    if(k==='@nama'||k==='@kunci')return '';
    if(k==='@'||k.startsWith('@.')){if(ctx.ini===undefined)return '';ctx.catat('baca',ctx.ini+k.slice(1),{perkiraan:!!ctx.iniPerkiraan,kelompok:false});return ''}
    ctx.catat('baca',k,{perkiraan:false});return ''});
}
