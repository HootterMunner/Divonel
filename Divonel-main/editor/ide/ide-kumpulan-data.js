/* ═══ editor/ide/ide-kumpulan-data.js — Kumpulan: baca/tulis "Nilai awal" sebagai tabel (tanpa DOM) ═══
   Tugas: sumber kebenaran tetap teks s.awal (satu "nama = nilai" per baris). Di sini teks itu diurai jadi baris
          {n:'daftar.a.nilai', v:'6'}, diubah (isi sel, tambah/ganti nama/salin/hapus anggota dan isian), lalu ditulis
          kembali. Tidak mengenal isi game: nama apa pun boleh.
   Larangan: tidak boleh menyentuh DOM; tidak mengubah skema inti (s.awal tetap teks biasa).
   Dipakai oleh: ide-kumpulan.js, ide-sidebar.js, ide-data.js, ide-editor.js. Memakai: S (player.js), parseAwal (dsl.js) hanya di ide-kumpulan.js. */

const IDE_ROOT_KM='__km';
const kmNamaOk=n=>/^[\p{L}\p{N}_]{1,40}$/u.test(String(n||''));
const kmRuas=p=>p?String(p).split('.'):[];
const kmTop=p=>kmRuas(p)[0]||'';

function kmRows(s){
  return String(s.awal||'').split(/[\n;]+/).map(x=>x.trim()).filter(Boolean).map(x=>{
    const m=x.match(/^([^=]+?)\s*=\s*(.+)$/);
    return m?{n:m[1].trim(),v:m[2].trim()}:{n:'',v:x};
  });
}
function kmSimpan(s,rows){s.awal=rows.map(r=>r.n?r.n+' = '+r.v:r.v).join('\n')}
const kmAda=(rows,p)=>!!p&&rows.some(r=>r.n===p||r.n.startsWith(p+'.'));
const kmDi=(r,p)=>r.n===p||r.n.startsWith(p+'.');

/* Anak langsung dari p ('' = akar): [{nama, path, grup:boolean, daun:baris|null, jumlah}] urut kemunculan. */
function kmAnak(rows,p){
  const aw=p?p+'.':'',m=new Map();
  rows.forEach(r=>{
    if(!r.n||!r.n.startsWith(aw)||r.n===p)return;
    const sisa=r.n.slice(aw.length),i=sisa.indexOf('.'),nama=i<0?sisa:sisa.slice(0,i);
    let e=m.get(nama);if(!e){e={nama,path:aw+nama,grup:false,daun:null,jumlah:0};m.set(nama,e)}
    if(i<0)e.daun=r;else{e.grup=true;e.jumlah++}
  });
  return [...m.values()];
}
/* Bentuk tabel untuk p: isian (nilai langsung), anggota (kelompok di bawahnya), kol (isian bersama), sub (kelompok bersarang).
   Satu kali lewat semua baris (linear), supaya tetap cepat untuk ribuan nilai. */
function kmTabel(rows,p){
  const aw=p+'.',m=new Map();
  rows.forEach(r=>{
    if(!r.n.startsWith(aw))return;
    const sisa=r.n.slice(aw.length),i=sisa.indexOf('.'),nama=i<0?sisa:sisa.slice(0,i);
    let e=m.get(nama);if(!e){e={nama,path:aw+nama,grup:false,daun:null,jumlah:0,cucu:new Map()};m.set(nama,e)}
    if(i<0){e.daun=r;return}
    e.grup=true;e.jumlah++;
    const sub=sisa.slice(i+1),j=sub.indexOf('.'),cn=j<0?sub:sub.slice(0,j);
    if(j>=0||!e.cucu.has(cn))e.cucu.set(cn,j>=0);   /* true = cucu ini kelompok bersarang */
  });
  const semua=[...m.values()],isian=semua.filter(a=>!a.grup),anggota=semua.filter(a=>a.grup),kol=[],sub=[];
  const kolSet=new Set(),subSet=new Set();
  anggota.forEach(a=>a.cucu.forEach((grup,cn)=>{const S=grup?subSet:kolSet,L=grup?sub:kol;if(!S.has(cn)){S.add(cn);L.push(cn)}}));
  return{isian,anggota,kol,sub};
}
/* Peta nama -> nilai mentah, untuk mencari sel dengan cepat. */
const kmIndeks=rows=>{const m=new Map();rows.forEach(r=>{if(r.n)m.set(r.n,r.v)});return m};
const kmNilai=(rows,path)=>{const r=rows.find(x=>x.n===path);return r?r.v:undefined};
const kmTampil=v=>v===undefined?'':/^".*"$/.test(v)&&v.length>=2?v.slice(1,-1):v;

/* Teks yang diketik di sel -> bentuk yang sah di Nilai awal. */
function kmNormal(t){
  t=String(t).replace(/[;\n\r]+/g,', ').trim();
  if(t==='')return '""';
  if(/^[\p{L}_][\p{L}\p{N}_]*\(/u.test(t)&&!/\)$/.test(t))return null; /* tampak seperti perintah tapi kurungnya belum lengkap */
  if(/^-?\d+(\.\d+)?$/.test(t)||/^(ya|tidak)$/i.test(t)||/^daftar(\s|$)/i.test(t)||/^[\p{L}_][\p{L}\p{N}_]*\(.*\)$/u.test(t))return t;
  if(t.length>=2&&t[0]==='"'&&t[t.length-1]==='"'&&!t.slice(1,-1).includes('"'))return t;
  return '"'+t.replace(/"/g,"'")+'"';
}

function kmSet(rows,path,v){
  const r=rows.find(x=>x.n===path);if(r){r.v=v;return}
  /* sisipkan setelah baris terakhir milik leluhur terdekat yang sudah ada (jadi kelompoknya tetap berdekatan) */
  let induk=path,pos=-1;
  while(pos<0&&induk.includes('.')){induk=induk.slice(0,induk.lastIndexOf('.'));rows.forEach((x,i)=>{if(x.n.startsWith(induk+'.'))pos=i})}
  rows.splice(pos<0?rows.length:pos+1,0,{n:path,v});
}
function kmGanti(rows,dari,ke){
  if(!kmAda(rows,dari)||kmAda(rows,ke))return false;
  rows.forEach(r=>{if(r.n===dari)r.n=ke;else if(r.n.startsWith(dari+'.'))r.n=ke+r.n.slice(dari.length)});
  return true;
}
function kmSalin(rows,dari,ke){
  if(!kmAda(rows,dari)||kmAda(rows,ke))return false;
  const baru=rows.filter(r=>kmDi(r,dari)).map(r=>({n:ke+r.n.slice(dari.length),v:r.v}));
  let pos=-1;rows.forEach((r,i)=>{if(kmDi(r,dari))pos=i});
  rows.splice(pos+1,0,...baru);return true;
}
const kmHapus=(rows,path)=>rows.filter(r=>!kmDi(r,path));
/* Isian baru untuk semua anggota p (atau untuk p sendiri bila p hanya punya isian). Mengembalikan jumlah yang ditambah. */
function kmTambahIsian(rows,p,nama,nilai){
  const t=kmTabel(rows,p),sasaran=t.anggota.length?t.anggota.map(a=>a.path):[p];let n=0;
  sasaran.forEach(x=>{if(!kmAda(rows,x+'.'+nama)){kmSet(rows,x+'.'+nama,nilai);n++}});
  return n;
}
function kmHapusIsian(rows,p,nama){
  const t=kmTabel(rows,p),sasaran=t.anggota.length?t.anggota.map(a=>a.path):[p];
  return rows.filter(r=>!sasaran.some(x=>kmDi(r,x+'.'+nama)));
}
