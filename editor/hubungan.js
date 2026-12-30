/* ═══ editor/hubungan.js — Indeks hubungan: siapa MENGUBAH dan siapa MEMBACA tiap nilai/kelompok (murni, tanpa DOM) ═══
   Tugas: hubungan(s) memindai cerita (teks bagian, pilihan, saat dibuka, skrip, aturan) dan mengembalikan indeks;
          hubunganDi(indeks, alamat) menjawab untuk satu alamat atau kelompok (mis. "daftar.a.nilai" atau "daftar").
          Hubungan DIHITUNG dari isi cerita, tidak pernah ditulis tangan.
   Kepastian: 'pasti' (alamat tertulis atau pola ber-*), 'perkiraan' (alamat dirakit, mis. daftar[pilihan].nilai).
   JavaScript bebas: dicatat di takTerlacak, tidak ditebak.
   Larangan: tidak mengubah cerita, tidak mengubah mesin, tidak menyentuh DOM. Nilai awal bukan "pemanggil" dan diabaikan.
   Dipanggil oleh: (Fase 2+) lencana dan lembar Hubungan. Memakai: dsl.js (parseEfek, parseSyarat, parseKode, pustaka, pisah, mode, terhubung,
   collectKnown, titleIds), hubungan-jelajah.js. */

function hubungan(s){
  const known=collectKnown(s),ids=titleIds(s);
  const ind={sumber:[],rujukan:[],memicu:[],aturan:[],takTerlacak:[],masalah:[],catatan:[],_awalan:null};
  const baru=(o)=>{ind.sumber.push({id:ind.sumber.length,...o});return ind.sumber.length-1};
  const jalan=(sid,fn)=>{
    const ctx={catat:(aksi,jalur,opsi)=>ind.rujukan.push({aksi,alamat:jalur,seg:jalur.split('.'),perkiraan:!!(opsi&&opsi.perkiraan),kelompok:!!(opsi&&opsi.kelompok),sendiri:!!(opsi&&opsi.sendiri),daftar:!!(opsi&&opsi.daftar),sumber:sid}),
      pancar:(nama)=>ind.memicu.push({peristiwa:nama,sumber:sid})};
    fn(ctx);
  };
  const coba=(label,fn)=>{try{return fn()}catch(e){ind.masalah.push(label+': '+e.message);return null}};
  const LIB=coba('Skrip bersama',()=>pustaka(s))||{fn:{},js:''};

  /* Bagian cerita: teks, saat dibuka, pilihan */
  s.passages.forEach(p=>{
    const nm=`Bagian "${p.title}"`;
    const st=baru({jenis:'teks',label:nm+' (teks)',bagian:p.id});
    jalan(st,c=>{hjTeks(p.title,c);String(p.content||'').split(/\n\s*\n/).forEach(t=>hjTeks(t,c))});
    const ef=coba(nm+' (saat dibuka)',()=>parseEfek(p.masuk,known,ids));
    if(ef&&ef.length)jalan(baru({jenis:'masuk',label:nm+' (saat dibuka)',bagian:p.id}),c=>hjEfek(ef,c));
    p.choices.forEach((ch,i)=>{
      const lb=`${nm}, pilihan "${ch.text}"`,sid=baru({jenis:'pilihan',label:lb,bagian:p.id,pilihan:i});
      const sy=coba(lb,()=>parseSyarat(ch.syarat,known)),e2=coba(lb,()=>parseEfek(ch.efek,known,ids));
      jalan(sid,c=>{hjTeks(ch.text,c);if(sy)hjSyarat(sy,c);if(e2)hjEfek(e2,c)});
    });
    if((p.js||'').trim())ind.takTerlacak.push({sumber:baru({jenis:'js',label:nm+' (JavaScript)',bagian:p.id}),alasan:'JavaScript bebas: hubungan di dalamnya tidak bisa dilacak.'});
  });

  /* Skrip: hanya yang aktif (selalu / tersambung ke minimal satu bagian). Skrip bersama hanya diperiksa JavaScript-nya. */
  (s.files||[]).forEach(f=>{
    const m=mode(f),nm=`Skrip "${f.name}"`,x=pisah(f.code);
    if(x.js.trim())ind.takTerlacak.push({sumber:baru({jenis:'js',label:nm+' (JavaScript)',berkas:f.id}),alasan:'JavaScript bebas: hubungan di dalamnya tidak bisa dilacak.'});
    if(m==='bersama')return;
    if(m==='biasa'&&!s.passages.some(p=>terhubung(f,p))){ind.catatan.push(`${nm} belum tersambung ke bagian mana pun, jadi tidak dihitung.`);return}
    const kd=coba(nm,()=>parseKode(x.kode,known,ids,LIB.fn));if(!kd)return;
    if(kd.efek.length)jalan(baru({jenis:'skrip',label:nm+' (saat bagian dibuka)',berkas:f.id}),c=>hjEfek(kd.efek,c));
    if(kd.teks.length)jalan(baru({jenis:'teks',label:nm+' (teks)',berkas:f.id}),c=>kd.teks.forEach(t=>{
      if(typeof t==='string')hjTeks(t,c);else{hjSyarat(t.jika,c);hjTeks(t.isi,c)}}));
    kd.aturan.forEach((r,i)=>{
      const sid=baru({jenis:'aturan',label:`Aturan "saat ${r.saat}" di skrip "${f.name}"`,berkas:f.id,saat:r.saat});
      ind.aturan.push({saat:r.saat,sumber:sid});
      jalan(sid,c=>{if(r.jika)hjSyarat(r.jika,c);hjEfek(r.efek,c)});
    });
    /* Menu dari data ("tawarkan"): membaca kumpulan, syarat, skor, label; efeknya berjalan dengan "@" = anggota yang diklik */
    (kd.tawar||[]).forEach(g=>{
      jalan(baru({jenis:'pilihan',label:`Menu "tawarkan ${g.pola}" di skrip "${f.name}"`,berkas:f.id}),c=>{
        const p=hjJalur(g.pola,'baca',c,{kelompok:true}),c2=p?{...c,ini:p.teks,iniPerkiraan:p.perkiraan}:c;
        if(g.syarat)hjSyarat(g.syarat,c2);if(g.buka)hjSyarat(g.buka,c2);if(g.alasan)hjTeks(g.alasan,c2);if(g.utamakan!==undefined)hjEkspresi(g.utamakan,c2);
        hjTeks(g.label,c2);if(g.efek)hjEfek(g.efek,c2)});
    });
  });

  /* Layar buatan pengguna juga pembaca: ikatan {alamat} di teksnya dan sumber daftar "dari". */
  const layar=s.layar&&typeof s.layar==='object'&&!Array.isArray(s.layar)?s.layar:{};
  Object.entries(layar).forEach(([nama,v])=>{
    jalan(baru({jenis:'layar',label:`Layar "${nama}"`,layar:nama}),c=>{
      const telusur=(x,ini,d)=>{
        if(d>30)return;
        if(typeof x==='string'){hjTeks(x.replace(/\{(param\.[^{}]*|halaman|jumlahHalaman)\}/g,''),ini?{...c,ini,iniPerkiraan:false}:c);return}
        if(!x||typeof x!=='object')return;
        let di=ini;
        const dari=x.tipe==='daftar'&&typeof x.dari==='string'?x.dari:'';
        if(dari&&dari!=='riwayat'&&dari!=='slot'&&!dari.includes('{')){c.catat('baca',dari,{kelompok:true});di=dari}
        else if(dari)di='';
        Object.values(x).forEach(y=>telusur(y,di,d+1));
      };
      telusur(v&&v.akar,'',0);
    });
  });
  return ind;
}

/* Apakah ref (ruas, boleh ber-*) berkaitan dengan target (ruas)? Awalan salah satunya cukup: ref lebih pendek = menyentuh seluruh kelompok. */
function hbKait(r,t){
  const n=Math.min(r.length,t.length);
  for(let i=0;i<n;i++)if(r[i]!=='*'&&t[i]!=='*'&&r[i]!==t[i])return false;
  return true;
}
function hbAwalan(ind){
  if(ind._awalan)return ind._awalan;
  const m=new Map();
  ind.rujukan.forEach(r=>{const k=r.seg[0];if(!m.has(k))m.set(k,[]);m.get(k).push(r)});
  return ind._awalan=m;
}

/* Jawaban untuk satu alamat/kelompok: {diubah:[{sumber,kepastian,luas}], dibaca:[...], takTerlacak:[...]}.
   luas = rujukan menyentuh kelompok yang lebih besar dari alamat ini (mis. "hapus daftar" atau "untuk setiap daftar.*"). */
function hubunganDi(ind,alamat){
  const t=String(alamat).split('.'),m=hbAwalan(ind),kand=[...(m.get(t[0])||[]),...(t[0]==='*'?[]:(m.get('*')||[]))];
  const hasil={diubah:new Map(),dibaca:new Map()};
  kand.forEach(r=>{
    if(!hbKait(r.seg,t))return;
    const tujuan=r.aksi==='tulis'?hasil.diubah:hasil.dibaca,lama=tujuan.get(r.sumber);
    const kep=r.perkiraan?'perkiraan':'pasti',luas=r.seg.length<t.length;
    if(!lama||(lama.kepastian==='perkiraan'&&kep==='pasti'))tujuan.set(r.sumber,{sumber:ind.sumber[r.sumber],kepastian:kep,luas});
    else if(lama.luas&&!luas)lama.luas=false;
  });
  return{diubah:[...hasil.diubah.values()],dibaca:[...hasil.dibaca.values()],takTerlacak:ind.takTerlacak.map(x=>ind.sumber[x.sumber])};
}
