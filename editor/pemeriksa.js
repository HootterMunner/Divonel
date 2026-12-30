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
  const out=[],T=(tingkat,kode,teks,tujuan,cara)=>out.push({tingkat,kode,teks,tujuan:tujuan||null,cara:cara||'',salin:`[${tingkat}] ${teks}`+(cara?` (Cara memperbaiki: ${cara})`:'')});
  let ind=null;try{ind=hubungan(s)}catch(e){T('galat','hubungan','Cerita belum bisa dianalisis: '+e.message);return out}
  /* galat yang membuat cerita tidak bisa dimainkan: di mana, apa, cara memperbaiki, dan tujuan lompat (galat.js) */
  const gl=typeof galatSemua==='function'?galatSemua(s):[],cara=m=>typeof galatCara==='function'?galatCara(s,m):'';
  gl.forEach(g=>T('galat','masalah',`${g.tempat}: ${g.apa}`,g.di.jenis==='lain'?null:{jenis:'galat',di:g.di},g.cara));
  ind.masalah.filter(m=>!gl.some(g=>m.endsWith(g.pesan))).forEach(m=>T('galat','masalah','Ada bagian yang belum bisa dibaca: '+m,null,cara(m.replace(/^[^:]*: /,''))));
  /* pilihan tanpa tujuan dan tanpa efek disembunyikan pemutar: mudah tidak disadari */
  const adaBagian=new Set((s.passages||[]).map(p=>p.id));
  (s.passages||[]).forEach(p=>(p.choices||[]).forEach((c,i)=>{if(adaBagian.has(c.to)||String(c.efek||'').trim())return;
    const n=String(c.text||'').trim();
    T('peringatan','pilihan-kosong',`Bagian "${p.title}", pilihan ${n?`"${n}"`:'ke-'+(i+1)} belum punya tujuan, jadi tidak tampil saat dimainkan.`,{jenis:'galat',di:{jenis:'pilihan',p:p.id,i}},'Ketuk tombol tujuan di bawah pilihan itu, atau tombol + Bagian.')}));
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
    T('peringatan','tak-ada',`"${r.alamat}" dibaca oleh ${label(r.sumber)}, tetapi tidak ada di Nilai awal dan tidak pernah diisi.`+(mirip?` Maksudmu "${mirip}"?`:''),tuju(ind.sumber[r.sumber]),'Perbaiki ejaannya, atau tambahkan di Nilai awal (menu Edit).');
  });
  /* 2. diubah tetapi tidak pernah dibaca */
  if(!bebas){
    const lapor=new Set();
    tulis.forEach(w=>{
      if(w.kelompok||pmPola(w.alamat)||w.perkiraan||w.daftar||lapor.has(w.alamat)||w.alamat.startsWith('panggung.'))return;   /* panggung.* dibaca oleh penampil VN */
      if(baca.some(r=>!r.sendiri&&hbKait(r.seg,w.seg)))return;
      lapor.add(w.alamat);
      T('peringatan','tak-dibaca',`"${w.alamat}" diubah oleh ${label(w.sumber)}, tetapi tidak pernah dibaca oleh teks, syarat, atau aturan mana pun. Mungkin tidak berguna.`,tuju(ind.sumber[w.sumber]),`Tampilkan di teks sebagai {${w.alamat}} atau pakai di syarat. Kalau memang tidak perlu, hapus barisnya.`);
    });
  }
  /* 3. anggota kurang isian (kelompok tingkat atas dan satu tingkat di bawahnya) */
  let n3=0;
  const kurang=(path)=>{
    const t=kmTabel(rows,path);if(t.anggota.length<2||!t.kol.length)return;
    t.anggota.forEach(a=>{
      const punya=new Set(kmAnak(rows,a.path).map(x=>x.nama)),hilang=t.kol.filter(c=>!punya.has(c));
      if(hilang.length&&n3++<20)T('peringatan','kurang-isian',`Anggota "${a.nama}" di "${path}" belum punya isian: ${hilang.join(', ')}.`,{jenis:'k',id:path},'Isi kolom yang kosong di tabel Kumpulan.');
    });
  };
  const top=kmAnak(rows,'').filter(g=>g.grup);
  top.forEach(g=>{kurang(g.nama);kmAnak(rows,g.nama).filter(x=>x.grup).slice(0,200).forEach(x=>kurang(x.path))});
  if(n3>20)T('peringatan','kurang-isian',`Dan ${n3-20} anggota lain yang juga kurang isian.`);
  /* 4. Kumpulan belum dipanggil */
  if(!bebas)top.forEach(g=>{const r=hubunganDi(ind,g.nama);if(!r.diubah.length&&!r.dibaca.length)T('info','tak-dipanggil',`Kumpulan "${g.nama}" belum dipanggil oleh pilihan, teks, atau aturan mana pun.`,{jenis:'k',id:g.nama},'Biarkan saja kalau belum dipakai; kalau sudah waktunya, sisipkan lewat tombol "Pakai kumpulan".')});
  /* 5. aturan yang tidak pernah dipicu */
  if(!bebas){
    const dipancar=new Set(ind.memicu.map(m=>m.peristiwa));
    ind.aturan.forEach(a=>{
      if(a.saat==='tick'||/^(masuk|mulai|berubah\s)/.test(a.saat)||dipancar.has(a.saat))return;
      T('peringatan','tak-terpicu',`${label(a.sumber)} tidak pernah dipicu: tidak ada yang memancarkan "${a.saat}".`,tuju(ind.sumber[a.sumber]),`Tulis "pancar ${a.saat}" di efek sebuah pilihan, atau hapus aturan itu.`);
    });
  }
  /* 6. menulis ke data tetap */
  const tl=new Set();
  tulis.forEach(w=>{
    const t=w.seg[0];if(!tetap.has(t))return;
    const k=t+'|'+w.sumber;if(tl.has(k))return;tl.add(k);
    T('info','tulis-tetap',`${label(w.sumber)} mengubah "${t}" yang ditandai data tetap. Perubahannya menjadi timpaan (tidak mengubah katalog) dan ikut tersimpan di save.`,tuju(ind.sumber[w.sumber]),'Tidak perlu diubah kalau memang disengaja.');
  });
  /* 7. JavaScript tak terlacak */
  if(bebas)T('info','js-bebas',`Ada ${ind.takTerlacak.length} bagian JavaScript bebas (${ind.takTerlacak.map(x=>ind.sumber[x.sumber].label).join(', ')}). Isinya tidak bisa dilacak, jadi pemeriksaan "tidak pernah dibaca/dipanggil" dilewati.`);
  ind.catatan.forEach(c=>T('info','catatan',c));
  /* 8. rujukan aset yang tidak ada */
  const al=new Set();
  if(typeof rujukanAset==='function')rujukanAset(s).forEach(r=>{if(entriCerita(s,r.id))return;const k=r.id+'|'+r.tempat;if(al.has(k))return;al.add(k);
    T('peringatan','aset-hilang',`Aset "${r.id}" dirujuk oleh ${r.tempat}, tetapi tidak ada di daftar aset.`,r.tujuan,'Tambahkan aset dengan nama itu (+ Baru lalu Aset), atau ganti rujukannya.')});
  /* 9. anggaran ukuran aset per bagian (cerita.anggaranAdegan dalam KB, bawaan 2048) */
  if(typeof rujukanAset==='function'){
    const batas=(Number(s.anggaranAdegan)>0?Number(s.anggaranAdegan):2048)*1024,per=new Map(),mulai=(s.passages||[]).find(p=>p.start);
    const catat=(id,a)=>{if(!per.has(id))per.set(id,new Set());per.get(id).add(a)};
    rujukanAset(s).forEach(r=>{const t=r.tujuan;
      if(t&&t.jenis==='p')catat(t.id,r.id);
      else if(t&&t.jenis==='f'){const f=(s.files||[]).find(x=>x.id===t.id);if(f&&typeof terhubung==='function')(s.passages||[]).filter(p=>terhubung(f,p)).forEach(p=>catat(p.id,r.id))}
      else if(r.tempat==='Nilai awal'&&mulai)catat(mulai.id,r.id)});
    per.forEach((ids,pid)=>{const isi=[...ids].map(a=>({a,u:(entriCerita(s,a)||{}).ukuran})).filter(x=>Number.isFinite(x.u)).sort((x,y)=>y.u-x.u),total=isi.reduce((n,x)=>n+x.u,0);
      if(total<=batas)return;const p=(s.passages||[]).find(x=>x.id===pid);
      T('peringatan','anggaran-aset',`Bagian "${p?p.title:pid}" memuat ${ukuranTeks(total)} aset, melebihi anggaran ${ukuranTeks(batas)}. Terbesar: ${isi.slice(0,3).map(x=>`${x.a} (${ukuranTeks(x.u)})`).join(', ')}.`,{jenis:'p',id:pid},'Perkecil gambar atau suaranya, atau pindahkan ke bagian lain.')});
  }
  /* 10. anggaran total dan ekspor sebagian (hanya di editor) */
  if(typeof asetDipakai==='function'&&typeof ekBatasTotal==='function'){
    let y=s;try{y=ceritaEkspor(s)}catch(e){}
    const total=asetDipakai(y).reduce((n,a)=>n+(Number((entriCerita(s,a)||{}).ukuran)||0),0),batas=ekBatasTotal(s);
    if(total>batas)T('peringatan','anggaran-total',`Aset yang ikut diekspor ${ukuranTeks(total)}, melebihi anggaran total ${ukuranTeks(batas)}.`,null,'Perkecil aset, atau naikkan anggaran total.');
    if(ekAktif(s)){
      ekRujukan(s,ekPilih.bab).forEach(r=>T('peringatan','ekspor-rujuk',ekTeksRujuk(r),null,'Ikutkan bab itu di Ekspor sebagian, atau ubah baris yang menyebutnya.'));
      try{const z=ceritaEkspor(s);if(typeof bangun==='function'){const asli=new Set(bangun(JSON.parse(JSON.stringify(s))).masalah);
        bangun(JSON.parse(JSON.stringify(z))).masalah.filter(m=>!asli.has(m)).forEach(m=>T('peringatan','ekspor-galat','Di hasil ekspor sebagian: '+m,null,cara(m.replace(/^[^:]*: /,''))))}}
      catch(e){T('galat','ekspor-galat','Ekspor sebagian: '+e.message,null)}
      if(!ekPilih.tanpaAwal)T('info','ekspor-isi',`Ikut di ekspor sebagian, Nilai awal: ${String(s.awal||'').trim()||'(kosong)'}`,null);
      if(!ekPilih.tanpaLayar)T('info','ekspor-isi',`Ikut di ekspor sebagian, layar: ${Object.entries(s.layar||{}).map(([id,l])=>id+' '+JSON.stringify(l)).join('; ')||'(bawaan)'}`,null);
    }
  }
  /* satu jenis temuan terlalu banyak: tampilkan 12 pertama + ringkasan, supaya daftar tetap terbaca */
  const hit={},hasil=[];
  out.forEach(x=>{hit[x.kode]=(hit[x.kode]||0)+1;if(hit[x.kode]<=12)hasil.push(x)});
  Object.keys(hit).forEach(k=>{if(hit[k]>12){const c=out.find(x=>x.kode===k);const m=`Dan ${hit[k]-12} temuan serupa lainnya (${hit[k]} seluruhnya).`;hasil.push({tingkat:c.tingkat,kode:k,teks:m,tujuan:null,cara:'',salin:`[${c.tingkat}] ${m}`})}});
  const urut={galat:0,peringatan:1,info:2};
  return hasil.sort((a,b)=>urut[a.tingkat]-urut[b.tingkat]);
}
