/* ═══ editor/pemeriksa.js — Pemeriksa cerdas: temukan masalah dari hubungan antar nilai (murni, tanpa DOM) ═══
   Tugas: periksa(s) → daftar temuan {tingkat:'galat'|'peringatan'|'info', kode, teks, tujuan, salin} dalam bahasa biasa:
          nilai dibaca tapi tidak ada (dengan saran salah ketik), nilai diubah tapi tak pernah dibaca, anggota kurang isian,
          Kumpulan belum dipanggil, aturan yang tak pernah dipicu, penulisan ke data tetap, JavaScript yang tak terlacak, cerita yang belum terbaca.
   Aturan: tidak menebak. Bila ada JavaScript bebas (tak terlacak), pemeriksaan "tidak pernah dibaca/dipanggil" dilewati, diganti satu catatan.
   Larangan: tidak mengubah cerita; tidak menyentuh DOM. Memakai: hubungan.js (hubungan, hbKait), ide-kumpulan-data.js (kmRows, kmAnak, kmTabel, kmTetap tidak dipakai di sini). */

function pmJarak(a,b){
  if(Math.abs(a.length-b.length)>2)return 9;
  const m=[];for(let i=0;i<=a.length;i++){m[i]=[i];}for(let j=1;j<=b.length;j++)m[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return m[a.length][b.length];
}
const pmPola=a=>a.includes('*');

function periksa(s){
  const out=[],T=(tingkat,kode,teks,tujuan)=>out.push({tingkat,kode,teks,tujuan:tujuan||null,salin:`[${tingkat}] ${teks}`});
  let ind=null;try{ind=hubungan(s)}catch(e){T('galat','hubungan','Cerita belum bisa dianalisis: '+e.message);return out}
  ind.masalah.forEach(m=>T('galat','masalah','Ada bagian yang belum bisa dibaca: '+m));
  const rows=kmRows(s),tetap=new Set(Array.isArray(s.tetapKelompok)?s.tetapKelompok:[]);
  const awal=new Set(rows.map(r=>r.n)),tulis=ind.rujukan.filter(r=>r.aksi==='tulis'),baca=ind.rujukan.filter(r=>r.aksi==='baca');
  const label=id=>ind.sumber[id].label,tuju=sc=>sc.berkas?{jenis:'f',id:sc.berkas}:sc.bagian?{jenis:'p',id:sc.bagian}:null;
  const adaDiAwal=a=>awal.has(a)||rows.some(r=>r.n.startsWith(a+'.'));
  const dituliskan=seg=>tulis.some(w=>hbKait(w.seg,seg));
  const bebas=ind.takTerlacak.length>0;
  /* 1. dibaca tetapi tidak ada */
  const sudah=new Set(),kandidat=[...new Set([...rows.map(r=>r.n),...tulis.filter(w=>!pmPola(w.alamat)&&!w.perkiraan).map(w=>w.alamat)])];
  baca.forEach(r=>{
    if(pmPola(r.alamat)||r.perkiraan||r.daftar||r.alamat.startsWith('_')||sudah.has(r.alamat))return;
    if(adaDiAwal(r.alamat)||dituliskan(r.seg))return;
    sudah.add(r.alamat);
    const mirip=kandidat.filter(k=>pmJarak(k,r.alamat)<=2).sort((a,b)=>pmJarak(a,r.alamat)-pmJarak(b,r.alamat))[0];
    T('peringatan','tak-ada',`"${r.alamat}" dibaca oleh ${label(r.sumber)}, tetapi tidak ada di Nilai awal dan tidak pernah diisi.`+(mirip?` Maksudmu "${mirip}"?`:''),tuju(ind.sumber[r.sumber]));
  });
  /* 2. diubah tetapi tidak pernah dibaca */
  if(!bebas){
    const lapor=new Set();
    tulis.forEach(w=>{
      if(w.kelompok||pmPola(w.alamat)||w.perkiraan||w.daftar||lapor.has(w.alamat))return;
      if(baca.some(r=>!r.sendiri&&hbKait(r.seg,w.seg)))return;
      lapor.add(w.alamat);
      T('peringatan','tak-dibaca',`"${w.alamat}" diubah oleh ${label(w.sumber)}, tetapi tidak pernah dibaca oleh teks, syarat, atau aturan mana pun. Mungkin tidak berguna.`,tuju(ind.sumber[w.sumber]));
    });
  }
  /* 3. anggota kurang isian (kelompok tingkat atas dan satu tingkat di bawahnya) */
  let n3=0;
  const kurang=(path)=>{
    const t=kmTabel(rows,path);if(t.anggota.length<2||!t.kol.length)return;
    t.anggota.forEach(a=>{
      const punya=new Set(kmAnak(rows,a.path).map(x=>x.nama)),hilang=t.kol.filter(c=>!punya.has(c));
      if(hilang.length&&n3++<20)T('peringatan','kurang-isian',`Anggota "${a.nama}" di "${path}" belum punya isian: ${hilang.join(', ')}.`,{jenis:'k',id:path});
    });
  };
  const top=kmAnak(rows,'').filter(g=>g.grup);
  top.forEach(g=>{kurang(g.nama);kmAnak(rows,g.nama).filter(x=>x.grup).slice(0,200).forEach(x=>kurang(x.path))});
  if(n3>20)T('peringatan','kurang-isian',`Dan ${n3-20} anggota lain yang juga kurang isian.`);
  /* 4. Kumpulan belum dipanggil */
  if(!bebas)top.forEach(g=>{const r=hubunganDi(ind,g.nama);if(!r.diubah.length&&!r.dibaca.length)T('info','tak-dipanggil',`Kumpulan "${g.nama}" belum dipanggil oleh pilihan, teks, atau aturan mana pun.`,{jenis:'k',id:g.nama})});
  /* 5. aturan yang tidak pernah dipicu */
  if(!bebas){
    const dipancar=new Set(ind.memicu.map(m=>m.peristiwa));
    ind.aturan.forEach(a=>{
      if(a.saat==='tick'||/^(masuk|mulai|berubah\s)/.test(a.saat)||dipancar.has(a.saat))return;
      T('peringatan','tak-terpicu',`${label(a.sumber)} tidak pernah dipicu: tidak ada yang memancarkan "${a.saat}".`,tuju(ind.sumber[a.sumber]));
    });
  }
  /* 6. menulis ke data tetap */
  const tl=new Set();
  tulis.forEach(w=>{
    const t=w.seg[0];if(!tetap.has(t))return;
    const k=t+'|'+w.sumber;if(tl.has(k))return;tl.add(k);
    T('info','tulis-tetap',`${label(w.sumber)} mengubah "${t}" yang ditandai data tetap. Perubahannya menjadi timpaan (tidak mengubah katalog) dan ikut tersimpan di save.`,tuju(ind.sumber[w.sumber]));
  });
  /* 7. JavaScript tak terlacak */
  if(bebas)T('info','js-bebas',`Ada ${ind.takTerlacak.length} bagian JavaScript bebas (${ind.takTerlacak.map(x=>ind.sumber[x.sumber].label).join(', ')}). Isinya tidak bisa dilacak, jadi pemeriksaan "tidak pernah dibaca/dipanggil" dilewati.`);
  ind.catatan.forEach(c=>T('info','catatan',c));
  /* 8. rujukan aset yang tidak ada */
  const al=new Set();
  if(typeof rujukanAset==='function')rujukanAset(s).forEach(r=>{if(entriCerita(s,r.id))return;const k=r.id+'|'+r.tempat;if(al.has(k))return;al.add(k);
    T('peringatan','aset-hilang',`Aset "${r.id}" dirujuk oleh ${r.tempat}, tetapi tidak ada di daftar aset.`,r.tujuan)});
  /* satu jenis temuan terlalu banyak: tampilkan 12 pertama + ringkasan, supaya daftar tetap terbaca */
  const hit={},hasil=[];
  out.forEach(x=>{hit[x.kode]=(hit[x.kode]||0)+1;if(hit[x.kode]<=12)hasil.push(x)});
  Object.keys(hit).forEach(k=>{if(hit[k]>12){const c=out.find(x=>x.kode===k);const m=`Dan ${hit[k]-12} temuan serupa lainnya (${hit[k]} seluruhnya).`;hasil.push({tingkat:c.tingkat,kode:k,teks:m,tujuan:null,salin:`[${c.tingkat}] ${m}`})}});
  const urut={galat:0,peringatan:1,info:2};
  return hasil.sort((a,b)=>urut[a.tingkat]-urut[b.tingkat]);
}
