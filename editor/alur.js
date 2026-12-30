/* ═══ editor/alur.js — alur cerita: tanda masalah dan tautan [[…]] ═══
   Tugas: (1) mencari tautan putus, jalan buntu, dan bagian tak terjangkau (hanya membaca, memakai bangun() dari dsl.js);
          (2) mengubah [[Nama]] / [[teks->Nama]] menjadi pilihan biasa (choices) dan bagian tujuan. Skema tidak berubah.
   Dipakai oleh: peta.js (tanda), cari-cloud.js (daftar), ide-teks.js (tautan), aksi-ide.js. Hanya editor: tidak ikut ekspor. */

/* ── Analisis alur ── */
const ALUR_JENIS=['putus','lepas','buntu'];
const ALUR_LABEL={putus:'tautan putus',lepas:'tak terjangkau',buntu:'jalan buntu'};
/* Bagian bertag "akhir" dianggap akhir cerita yang disengaja: tidak ditandai buntu. */
const alurAkhirSengaja=p=>ideTagDari(p).some(t=>t.toLowerCase()==='akhir');

function alurPergi(efek,keluar){ /* kumpulkan tujuan {pergi} dari pohon efek (termasuk if, selama, ulang, untuk setiap) */
  (Array.isArray(efek)?efek:[]).forEach(e=>{
    if(!e||typeof e!=='object')return;
    if(typeof e.pergi==='string')keluar.add(e.pergi);
    alurPergi(e.maka,keluar);alurPergi(e.lain,keluar);
    if(e.untukSetiap)alurPergi(e.untukSetiap.maka,keluar);
  });
}
function alurStringDi(o,cb){if(typeof o==='string')cb(o);else if(o&&typeof o==='object')Object.values(o).forEach(v=>alurStringDi(v,cb))}

function alurHitung(s){
  const ada=new Set(s.passages.map(p=>p.id)),b=bangun(s),ids=titleIds(s);
  const putus=new Map(),keluar=new Map(),aksi=new Set(),global=new Set();
  const tambahPutus=(id,t)=>{const a=putus.get(id)||[];if(!a.includes(t))a.push(t);putus.set(id,a)};
  /* Jalan yang tidak menempel pada satu bagian: aturan "saat", tombol layar, dan JavaScript g.pergi. */
  (b.cerita.aturan||[]).forEach(r=>alurPergi(r.efek,global));
  alurStringDi(s.layar,x=>{if(ada.has(x))global.add(x)});
  let ragu=false;
  const js=[...(s.files||[]).map(f=>pisah(f.code).js),...s.passages.map(p=>p.js||'')].join('\n');
  if(/\bpergi\s*\(/.test(js)){ragu=true;js.replace(/(["'`])([^"'`\n]+)\1/g,(m,q,isi)=>{const id=ids.get(isi.trim().toLowerCase());if(id)global.add(id);return m})}

  s.passages.forEach(p=>{
    const sc=b.cerita.scene[p.id]||{},set=new Set();
    (p.choices||[]).forEach(c=>{
      const nama=`pilihan “${String(c.text||'').trim()||'(tanpa teks)'}”`;
      if(c.to){if(ada.has(c.to))set.add(c.to);else tambahPutus(p.id,nama+' menuju bagian yang sudah dihapus')}
      else if(!String(c.efek||'').trim())tambahPutus(p.id,nama+' belum punya tujuan');
    });
    (sc.pilihan||[]).forEach(c=>{if(!c.ke)aksi.add(p.id);alurPergi(c.efek,set)}); /* pilihan yang hanya mengubah nilai (efeknya sah) */
    alurPergi(sc.saatMasuk,set);
    (sc.pilihanDari||[]).forEach(g=>{if(g.ke)set.add(g.ke);else aksi.add(p.id);alurPergi(g.efek,set)});
    set.delete(p.id); /* kembali ke dirinya sendiri bukan jalan keluar */
    keluar.set(p.id,set);
  });
  /* "pergi ke X" / "lalu ke X" yang salah nama dilaporkan bangun(); pasangkan dengan bagian pemiliknya. */
  b.masalah.forEach(m=>{
    const t=m.match(/^.*: Bagian "(.*)" tidak ditemukan$/);if(!t)return;
    const p=s.passages.find(x=>m.startsWith(`Bagian "${x.title}"`));if(p)tambahPutus(p.id,`tujuan “${t[1]}” tidak ditemukan`);
  });

  const buntu=new Set(s.passages.filter(p=>!keluar.get(p.id).size&&!alurAkhirSengaja(p)&&!(aksi.has(p.id)&&global.size)).map(p=>p.id));
  const awal=s.passages.find(p=>p.start),jangkau=new Set(),antre=[];
  const masuk=id=>{if(ada.has(id)&&!jangkau.has(id)){jangkau.add(id);antre.push(id)}};
  if(awal){masuk(awal.id);global.forEach(masuk)}
  while(antre.length)keluar.get(antre.shift()).forEach(masuk);
  const lepas=new Set(awal?s.passages.filter(p=>!jangkau.has(p.id)).map(p=>p.id):[]);
  return{putus,buntu,lepas,ragu,adaAwal:!!awal};
}

/* Hasil disimpan sampai isi yang memengaruhi alur berubah (posisi node dan teks cerita tidak ikut: sering berubah). */
let _alurKunci=null,_alurHasil=null;
function alurSidik(s){
  return JSON.stringify([s.id,s.awal,s.layar,(s.files||[]).map(f=>[f.id,f.name,f.code,f.mode,f.lib,f.milik]),
    s.passages.map(p=>[p.id,p.title,p.start,p.tags,p.masuk,p.kode,p.js,p.refs,p.noAuto,(p.choices||[]).map(c=>[c.text,c.to,c.syarat,c.efek])])]);
}
function alurCerita(s){
  const k=alurSidik(s);if(k===_alurKunci)return _alurHasil;
  let h;try{h=alurHitung(s)}catch(e){console.warn('[alur]',e);h={putus:new Map(),buntu:new Set(),lepas:new Set(),ragu:true,adaAwal:true}}
  _alurKunci=k;return _alurHasil=h;
}
const alurJenis=(h,id)=>ALUR_JENIS.filter(k=>h[k].has(id));
const alurBisaAkhir=(h,id)=>h.buntu.has(id)&&!h.putus.has(id); /* buntu karena tautan putus: betulkan tautannya, jangan ditandai akhir */
const alurJumlah=(s,h)=>s.passages.reduce((n,p)=>n+(alurJenis(h,p.id).length?1:0),0);

/* Lencana bulat di pojok simpul Peta. isi kosong = lambang jenisnya. */
const ALUR_LAMBANG={putus:'!',lepas:'?',buntu:'■'};
function alurLencana(jenis,x,y,isi){return `<g class="al-lencana al-l-${jenis}" transform="translate(${x} ${y})"><circle r="10"/><text y="4" text-anchor="middle">${isi===undefined?ALUR_LAMBANG[jenis]:isi}</text></g>`}

/* ── Tautan [[Nama]] dan [[teks->Nama]] ── */
const ALUR_TAUT=/\[\[([^\[\]\n]{1,120}?)\]\]/g;
const alurAdaTaut=t=>[...String(t||'').matchAll(ALUR_TAUT)].some(m=>alurPisahTaut(m[1]));
function alurPisahTaut(isi){
  const m=String(isi).match(/^(.*?)(?:->|→)(.*)$/);
  const judul=(m?m[2]:String(isi)).replace(/\s+/g,' ').trim();if(!judul)return null;
  return{judul,teks:(m&&m[1].replace(/\s+/g,' ').trim())||judul};
}
/* Satu baris teks → {tautan, hanya, teks}. hanya = baris itu cuma berisi tautan (boleh dihapus). */
function alurOlahBaris(baris){
  const tautan=[];
  const sisa=String(baris).replace(ALUR_TAUT,(m,isi)=>{const t=alurPisahTaut(isi);if(!t)return m;tautan.push(t);return '\u0000'+(tautan.length-1)+'\u0000'});
  return{tautan,hanya:tautan.length>0&&!sisa.replace(/\u0000\d+\u0000/g,'').trim(),teks:sisa.replace(/\u0000(\d+)\u0000/g,(m,i)=>tautan[+i].teks)};
}
/* Pakai bagian berjudul sama (huruf besar/kecil diabaikan) atau buat baru di bab yang sama, lalu tambahkan pilihan di p.
   Tanpa sambungan otomatis antar bagian dalam bab: penulis sudah menentukan sambungannya sendiri. */
function alurTautkan(s,p,t){
  const k=nm(t.judul);let q=s.passages.find(x=>nm(x.title)===k),baru=false;
  if(!q){
    const pos=p.x!=null&&p.y!=null?findFreeSpot(s,p.chapter||null,p.x+190,p.y):null;
    q=ideBagianBaru(s,t.judul,p.chapter||null,pos,{tanpaSambung:true});baru=true;
  }
  let pil=false;
  if(!p.choices.some(c=>c.to===q.id&&nm(c.text)===nm(t.teks))){
    const d=p.choices.find(c=>!c.to&&!String(c.efek||'').trim()&&nm(c.text)===nm(t.teks));
    if(d)d.to=q.id;else p.choices.push({id:uid(),text:t.teks,to:q.id});
    pil=true;
  }
  return{q,baru,pil};
}
function alurPesanTaut(hasil){
  const baru=hasil.filter(h=>h.baru).length,pil=hasil.filter(h=>h.pil).length;
  if(!pil)return 'Pilihan itu sudah ada.';
  if(pil===1&&hasil.length===1)return baru?`Bagian “${hasil[0].q.title}” dibuat dan disambung`:`Disambung ke “${hasil[0].q.title}”`;
  return `${pil} pilihan dibuat`+(baru?`, ${baru} bagian baru`:'');
}
