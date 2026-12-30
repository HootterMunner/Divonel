/* ═══ editor/tukar-teks.js — Tukar teks: salin sebagian cerita sebagai teks biasa (+ ringkasan), tempel kembali teks yang sudah diedit di tempat lain, dengan pemeriksaan (murni, tanpa DOM) ═══
   Tugas: ttRingkasan(s), ttSalin(s,jenis,id) → teks biasa yang bisa disimpan, dibagikan, atau diedit di aplikasi lain; ttTerapkan(s,jenis,id,teks,uid) → salinan cerita dengan bagian
          yang diganti (TIDAK mengubah s) + laporan bahasa biasa; ttLaporanImpor(x) → laporan cerita hasil impor.
          jenis: 'kumpulan' (id = nama kelompok tingkat atas), 'skrip' (id = id skrip), 'bagian' (id = id bagian).
   Aturan: tidak pernah menerapkan teks yang menambah GALAT baru; peringatan baru ditampilkan tapi tidak menghalangi.
   Larangan: tidak menyentuh DOM atau db. Memakai: pemeriksa.js (periksa), hubungan.js, ide-kumpulan-data.js (kmRows, kmAnak, kmTabel, kmSimpan, kmDi), dsl.js (parseAwal, parseKode, pisah, collectKnown, titleIds, bangun). */

const TT_BLOK='```';
function ttBlok(nama,isi){return `${TT_BLOK}${nama}\n${isi}\n${TT_BLOK}`}
/* Ambil isi blok berpagar bernama `nama` (atau satu-satunya blok bila tanpa nama). Mengembalikan null bila tidak ada. */
function ttBacaBlok(teks,nama){
  const re=/```([^\n`]*)\n([\s\S]*?)\n?```/g;let m,semua=[];
  while((m=re.exec(String(teks)))!==null)semua.push({n:m[1].trim().toLowerCase(),isi:m[2]});
  const cocok=semua.find(x=>x.n===nama);
  if(cocok)return cocok.isi;
  return semua.length===1&&!semua[0].n?semua[0].isi:null;
}
const ttTujuan=(s,p,c)=>{const t=c.to&&s.passages.find(x=>x.id===c.to);return t?t.title:'tetap di sini'};

function ttRingkasan(s){
  const rows=kmRows(s),grup=kmAnak(rows,'').filter(g=>g.grup),tetap=new Set(s.tetapKelompok||[]);
  let h=`Judul cerita: ${s.title}\n\nBagian (${s.passages.length}):\n`+s.passages.map(p=>`- ${p.title}${p.start?' (awal)':''}`+(p.choices.length?` → ${p.choices.map(c=>ttTujuan(s,p,c)).filter((v,i,l)=>l.indexOf(v)===i).join(', ')}`:' (akhir)')).join('\n');
  h+=`\n\nSkrip (${(s.files||[]).length}):\n`+((s.files||[]).map(f=>`- ${f.name} (${mode(f)==='tiap'?'otomatis':mode(f)==='bersama'?'bersama':'biasa'})`).join('\n')||'(tidak ada)');
  h+=`\n\nKumpulan (${grup.length}):\n`+(grup.map(g=>{const t=kmTabel(rows,g.nama);return `- ${g.nama}: ${t.anggota.length||t.isian.length} ${t.anggota.length?'anggota':'isian'}${t.kol.length?` × ${t.kol.length} isian (${t.kol.slice(0,8).join(', ')})`:''}${tetap.has(g.nama)?' [data tetap]':''}`}).join('\n')||'(tidak ada)');
  try{const ind=hubungan(s),ev=[...new Set(ind.aturan.map(a=>a.saat))];if(ev.length)h+=`\n\nAturan peristiwa: ${ev.map(x=>'saat '+x).join(', ')}`}catch(e){}
  return h;
}

function ttHubunganTeks(s,alamat){
  try{
    const r=hubunganDi(hubungan(s),alamat),f=l=>l.length?l.slice(0,10).map(x=>`  - ${x.sumber.label}${x.kepastian==='perkiraan'?' (perkiraan)':''}`).join('\n'):'  (tidak ada)';
    return `Diubah oleh:\n${f(r.diubah)}\nDibaca oleh:\n${f(r.dibaca)}`;
  }catch(e){return ''}
}

const TT_CARA={
  kumpulan:'Edit isi blok `nilai-awal` saja. Satu baris = `alamat = nilai`. Semua alamat harus diawali nama kumpulan. Angka ditulis apa adanya, teks pakai tanda kutip. Kembalikan seluruh blok.',
  skrip:'Edit isi blok `kode` saja dan kembalikan seluruh isinya. Bahasa kode ini bukan JavaScript: ikuti contoh yang sudah ada.',
  bagian:'Edit isi blok `bagian` saja dan kembalikan seluruh blok dengan format yang sama. Setiap pilihan: `- teks => judul bagian tujuan | syarat: ... | efek: ...`. Tujuan harus judul bagian yang sudah ada, atau `tetap di sini`.',
};
function ttSalin(s,jenis,id){
  let judul,blok;
  if(jenis==='kumpulan'){
    const rows=kmRows(s).filter(r=>kmDi(r,id));judul=`Kumpulan "${id}"`;
    blok=ttBlok('nilai-awal',rows.map(r=>`${r.n} = ${r.v}`).join('\n'));
  }else if(jenis==='skrip'){
    const f=(s.files||[]).find(x=>x.id===id);judul=`Skrip "${f.name}"`;blok=ttBlok('kode',f.code||'');
  }else{
    const p=s.passages.find(x=>x.id===id);judul=`Bagian "${p.title}"`;
    blok=ttBlok('bagian',`judul: ${p.title}\nsaat dibuka: ${p.masuk||''}\n\nisi:\n${p.content||''}\n\npilihan:\n`+p.choices.map(c=>`- ${c.text} => ${ttTujuan(s,p,c)}`+(c.syarat?` | syarat: ${c.syarat}`:'')+(c.efek?` | efek: ${c.efek}`:'')).join('\n'));
  }
  const hub=jenis==='kumpulan'?`\n\n## Hubungan (dihitung otomatis)\n${ttHubunganTeks(s,id)}`:'';
  return `# Bagian cerita (teks biasa, boleh diedit di tempat lain)\n\n## Cara menempel kembali\n${TT_CARA[jenis]}\n\n## Ringkasan seluruh cerita\n${ttRingkasan(s)}\n\n## Bagian yang diedit: ${judul}\n${blok}${hub}\n`;
}

/* Penerapan: kembalikan {galat} atau {s2, ringkas, baru:{galat:[...],peringatan:[...]}} */
function ttTerapkan(s,jenis,id,teks,uidFn){
  const s2=JSON.parse(JSON.stringify(s));let ringkas;
  if(jenis==='kumpulan'){
    const isi=ttBacaBlok(teks,'nilai-awal');if(isi===null)return{galat:'Blok ```nilai-awal ... ``` tidak ditemukan di teks yang ditempel.'};
    const baris=isi.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean),baru=[];
    for(const b of baris){
      const m=b.match(/^([^=]+?)\s*=\s*(.+)$/);if(!m)return{galat:`Baris ini bukan "alamat = nilai": ${b}`};
      const n=m[1].trim();if(!(n===id||n.startsWith(id+'.')))return{galat:`Alamat "${n}" bukan bagian dari kumpulan "${id}". Semua alamat harus diawali "${id}.".`};
      baru.push({n,v:m[2].trim()});
    }
    try{parseAwal(baru.map(x=>x.n+' = '+x.v).join('\n'))}catch(e){return{galat:'Ada nilai yang tidak sah: '+(typeof galatSingkat==='function'?galatSingkat(s2,e.message):e.message)}}
    const rows=kmRows(s2);let pos=rows.findIndex(r=>kmDi(r,id));if(pos<0)pos=rows.length;
    const sisa=rows.filter(r=>!kmDi(r,id));sisa.splice(pos,0,...baru);kmSimpan(s2,sisa);
    ringkas=`Kumpulan "${id}": ${rows.filter(r=>kmDi(r,id)).length} → ${baru.length} baris.`;
  }else if(jenis==='skrip'){
    const f=(s2.files||[]).find(x=>x.id===id);if(!f)return{galat:'Skrip tidak ditemukan.'};
    const isi=ttBacaBlok(teks,'kode');if(isi===null)return{galat:'Blok ```kode ... ``` tidak ditemukan di teks yang ditempel.'};
    try{const x=pisah(isi);if(!x.js.trim())parseKode(x.kode,collectKnown(s2),titleIds(s2),(pustaka(s2)||{fn:{}}).fn)}catch(e){return{galat:'Kode tidak bisa dibaca: '+(typeof galatSingkat==='function'?galatSingkat(s2,e.message):e.message)}}
    ringkas=`Skrip "${f.name}": ${(f.code||'').split('\n').length} → ${isi.split('\n').length} baris.`;f.code=isi;
  }else{
    const p=s2.passages.find(x=>x.id===id);if(!p)return{galat:'Bagian tidak ditemukan.'};
    const isi=ttBacaBlok(teks,'bagian');if(isi===null)return{galat:'Blok ```bagian ... ``` tidak ditemukan di teks yang ditempel.'};
    const L=isi.split('\n');let mode_='kepala',judul=p.title,masuk='',teksIsi=[],pil=[];
    for(const raw of L){
      const t=raw.trim();
      if(mode_==='kepala'){
        if(/^judul:/i.test(t))judul=t.replace(/^judul:\s*/i,'');
        else if(/^saat dibuka:/i.test(t))masuk=t.replace(/^saat dibuka:\s*/i,'');
        else if(/^isi:\s*$/i.test(t))mode_='isi';
      }else if(mode_==='isi'){
        if(/^pilihan:\s*$/i.test(t)){mode_='pilihan';continue}
        teksIsi.push(raw);
      }else if(t.startsWith('- '))pil.push(t.slice(2));
    }
    if(!judul.trim())return{galat:'Judul bagian kosong.'};
    if(s2.passages.some(x=>x.id!==id&&x.title===judul))return{galat:`Sudah ada bagian lain berjudul "${judul}".`};
    const lama=new Map(p.choices.map(c=>[c.text,c]));const choices=[];
    for(const t of pil){
      const i=t.indexOf(' => ');if(i<0)return{galat:`Pilihan ini tidak punya " => tujuan": ${t}`};
      const teksP=t.slice(0,i).trim(),bagian=t.slice(i+4).split(' | ').map(x=>x.trim());
      const tj=bagian[0],tujuan=/^(tetap di sini|-|)$/i.test(tj)?null:s2.passages.find(x=>x.title===tj||(x.id===id&&tj===judul));
      if(tj&&!/^(tetap di sini|-)$/i.test(tj)&&!tujuan&&tj!==judul)return{galat:`Pilihan "${teksP}" menuju bagian "${tj}" yang tidak ada.`};
      const sy=(bagian.find(x=>/^syarat:/i.test(x))||'').replace(/^syarat:\s*/i,''),ef=(bagian.find(x=>/^efek:/i.test(x))||'').replace(/^efek:\s*/i,'');
      const ada=lama.get(teksP);
      choices.push({id:ada?ada.id:uidFn(),text:teksP,to:tj===judul?id:tujuan?tujuan.id:null,syarat:sy,efek:ef});
    }
    ringkas=`Bagian "${p.title}": ${p.choices.length} → ${choices.length} pilihan${judul!==p.title?`, judul menjadi "${judul}"`:''}.`;
    p.title=judul;p.masuk=masuk;p.content=teksIsi.join('\n').replace(/^\n+|\n+$/g,'');p.choices=choices;
  }
  /* pemeriksaan: teks yang menambah GALAT ditolak, peringatan baru hanya dilaporkan */
  const a=periksa(s),b=periksa(s2),ada=new Set(a.map(x=>x.tingkat+'|'+x.teks));
  const baru=b.filter(x=>!ada.has(x.tingkat+'|'+x.teks));
  const g=baru.filter(x=>x.tingkat==='galat').map(x=>x.teks),w=baru.filter(x=>x.tingkat==='peringatan').map(x=>x.teks);
  if(g.length)return{galat:'Teks ini akan membuat cerita bermasalah, jadi tidak diterapkan:\n- '+g.slice(0,6).join('\n- ')};
  return{s2,ringkas,baru:{galat:g,peringatan:w}};
}

/* Laporan bahasa biasa untuk cerita hasil impor (x sudah dinormalkan). */
function ttLaporanImpor(x){
  const t=periksa(x),g=t.filter(y=>y.tingkat==='galat'),w=t.filter(y=>y.tingkat==='peringatan');
  return{galat:g.map(y=>y.teks),peringatan:w.map(y=>y.teks),bagian:x.passages.length,skrip:(x.files||[]).length,
    ringkas:`${x.passages.length} bagian, ${(x.files||[]).length} skrip, ${kmAnak(kmRows(x),'').filter(k=>k.grup).length} kumpulan.`};
}
