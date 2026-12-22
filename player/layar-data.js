/* ═══ player/layar-data.js — Layar sebagai DATA: skema, pemeriksaan, ikatan nilai, aksi, penomoran halaman ═══
   Menu, simpan, muat, pengaturan, dialog, ponsel palsu, dan sebagainya adalah "layar": pohon komponen yang ditulis sebagai data
   (cerita.layar = { id: { judul?, param?, akar | pakai } }), bukan kode. File ini TIDAK menyentuh DOM maupun state game:
   semua yang dibutuhkan masuk lewat objek konteks `k` (k.baca(path), k.param, k.halaman, k.jumlahHalaman, k.anggota, k.slot).
   Renderer (layar-tampilan.js) hanya menerima data + konteks dan mengembalikan HTML + daftar PERMINTAAN aksi; ia tidak menulis state.
   Yang menjalankan permintaan adalah lapisan aksi (player-aksi.js, `layarJalankan`). Ikut ke HTML ekspor. Tidak boleh memakai editor/. */

const LAYAR_TIPE=['jendela','kolom','baris','teks','tombol','gambar','daftar','bar','kartu'];
const LAYAR_WADAH=['jendela','kolom','baris','kartu','daftar']; /* tipe yang punya `isi` */
const LAYAR_AKSI=['mundur','riwayat','lewati','otomatis','simpan','muat','halamanSlot','simpanCepat','pengaturan','bukaLayar','tutupLayar','pindahKe','ubahNilai','bisu','atur'];
/* Tata layar: dialog = kotak modal di atas segalanya; penuh = menutupi seluruh layar (menu utama); terbagi = panel di samping/bawah dan adegan tetap terlihat; berlapis = jendela melayang di atas adegan, adegan tetap bisa dipakai. */
const LAYAR_TATA=['dialog','penuh','terbagi','berlapis'];
const LAYAR_BATAS={kedalaman:8,simpul:400,panjang:400,perHalaman:20,rantaiPakai:5,tumpukan:8};
const _ada=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const _biasa=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);

/** Memeriksa seluruh kumpulan layar. Mengembalikan daftar pesan galat (kosong = sah). */
function layarPeriksa(semua){
  const g=[];
  if(semua==null)return g;
  if(!_biasa(semua))return ['layar harus berupa objek { id: layar }'];
  for(const id of Object.keys(semua)){
    if(!/^[\p{L}_][\p{L}\p{N}_-]{0,40}$/u.test(id)){g.push(`id layar "${id}" tidak sah (huruf/angka/_/-)`);continue}
    const L=semua[id];if(!_biasa(L)){g.push(`layar "${id}" harus berupa objek`);continue}
    if(L.tata!==undefined&&!LAYAR_TATA.includes(L.tata))g.push(`layar "${id}": tata "${L.tata}" tidak dikenal (${LAYAR_TATA.join(', ')})`);
    if(L.pakai!==undefined){
      if(typeof L.pakai!=='string'||!_ada(semua,L.pakai))g.push(`layar "${id}": pakai menunjuk layar yang tidak ada ("${L.pakai}")`);
      if(L.param!==undefined&&!_biasa(L.param))g.push(`layar "${id}": param harus berupa objek`);
      continue;
    }
    if(!_biasa(L.akar)){g.push(`layar "${id}": butuh "akar" (komponen) atau "pakai"`);continue}
    let n=0;
    const jalan=(c,d,jejak)=>{
      if(++n>LAYAR_BATAS.simpul){if(n===LAYAR_BATAS.simpul+1)g.push(`layar "${id}": terlalu banyak komponen (maks ${LAYAR_BATAS.simpul})`);return}
      if(!_biasa(c)){g.push(`layar "${id}" ${jejak}: komponen harus berupa objek`);return}
      if(d>LAYAR_BATAS.kedalaman){g.push(`layar "${id}" ${jejak}: terlalu dalam (maks ${LAYAR_BATAS.kedalaman} tingkat)`);return}
      if(!LAYAR_TIPE.includes(c.tipe)){g.push(`layar "${id}" ${jejak}: tipe "${c.tipe}" tidak dikenal (${LAYAR_TIPE.join(', ')})`);return}
      for(const k of ['teks','label','judul','ikon','nilai','maks','aset','dari','tanda','alasan','aktif','gaya','kosong']){
        if(c[k]!==undefined&&typeof c[k]!=='string'&&typeof c[k]!=='number')g.push(`layar "${id}" ${jejak}: "${k}" harus teks atau angka`);
        else if(typeof c[k]==='string'&&c[k].length>LAYAR_BATAS.panjang)g.push(`layar "${id}" ${jejak}: "${k}" terlalu panjang`);
      }
      if(c.tipe==='tombol'||c.aksi!==undefined){
        if(c.aksi===undefined)g.push(`layar "${id}" ${jejak}: tombol butuh "aksi"`);
        else{
          const a=c.aksi;
          if(!_biasa(a)||typeof a.aksi!=='string'||(!/^\{/.test(a.aksi)&&!LAYAR_AKSI.includes(a.aksi)))g.push(`layar "${id}" ${jejak}: aksi "${_biasa(a)?a.aksi:a}" tidak dikenal (${LAYAR_AKSI.join(', ')})`);
          else if((a.aksi==='bukaLayar')&&typeof a.id==='string'&&!/\{/.test(a.id)&&!_ada(semua,a.id))g.push(`layar "${id}" ${jejak}: bukaLayar menunjuk layar yang tidak ada ("${a.id}")`);
        }
      }
      if(c.tipe==='daftar'){
        if(typeof c.dari!=='string'||!c.dari)g.push(`layar "${id}" ${jejak}: daftar butuh "dari" ("slot" atau alamat berbintang seperti daftar.*)`);
        else if(c.dari!=='slot'&&c.dari!=='riwayat'&&!/^[\p{L}_][\p{L}\p{N}_.*\[\]]*$/u.test(c.dari))g.push(`layar "${id}" ${jejak}: "dari" tidak sah ("${c.dari}")`);
        if(c.perHalaman!==undefined&&!(Number.isInteger(c.perHalaman)&&c.perHalaman>=1&&c.perHalaman<=LAYAR_BATAS.perHalaman))g.push(`layar "${id}" ${jejak}: perHalaman harus bilangan bulat 1 sampai ${LAYAR_BATAS.perHalaman}`);
      }
      if(c.tipe==='bar'&&c.nilai===undefined)g.push(`layar "${id}" ${jejak}: bar butuh "nilai"`);
      if(c.tipe==='gambar'&&c.aset===undefined)g.push(`layar "${id}" ${jejak}: gambar butuh "aset"`);
      if(LAYAR_WADAH.includes(c.tipe)){
        if(c.isi!==undefined&&!Array.isArray(c.isi))g.push(`layar "${id}" ${jejak}: "isi" harus berupa daftar`);
        else (c.isi||[]).forEach((x,i)=>jalan(x,d+1,jejak+'/'+(x&&x.tipe||i)));
      }else if(c.isi!==undefined)g.push(`layar "${id}" ${jejak}: ${c.tipe} tidak punya "isi"`);
    };
    jalan(L.akar,1,L.akar&&L.akar.tipe||'akar');
  }
  return g;
}

/** Layar dengan `pakai` diurai menjadi layar asli + param yang digabung (param pemanggil menimpa). → {akar, judul, param} atau null. */
function layarUraikan(semua,id,param){
  let L=semua&&_ada(semua,id)?semua[id]:null,p={},rantai=0,tata=L&&LAYAR_TATA.includes(L.tata)?L.tata:null;
  while(L&&L.pakai!==undefined){
    if(++rantai>LAYAR_BATAS.rantaiPakai)return null;
    p={...(L.param||{}),...p};
    L=_ada(semua,L.pakai)?semua[L.pakai]:null;
    if(!tata&&L&&LAYAR_TATA.includes(L.tata))tata=L.tata; /* tata layar pemanggil menang; bila tak ada, ikut layar yang dipakai */
  }
  if(!L||!_biasa(L.akar))return null;
  return{akar:L.akar,judul:L.judul||'',tata:tata||'dialog',param:{...(L.param||{}),...p,...(param||{})}};
}

/* Ikatan nilai: {param.x} {halaman} {jumlahHalaman} {@.isian} (anggota daftar yang sedang dirender) {alamat.nilai} (nilai game). Tidak ada ekspresi. */
function layarNilai(teks,k,ini){
  teks=String(teks==null?'':teks);
  const ambil=t=>{
    t=t.trim();
    if(t==='halaman')return k.halaman==null?1:k.halaman;
    if(t==='jumlahHalaman')return k.jumlahHalaman==null?1:k.jumlahHalaman;
    if(t.startsWith('param.')){const v=(k.param||{})[t.slice(6)];return v===undefined?'':v}
    if(t.startsWith('@.')){let v=ini;for(const s of t.slice(2).split('.')){if(v==null||typeof v!=='object'||!_ada(v,s)){v=undefined;break}v=v[s]}return v===undefined?'':v}
    if(/^[\p{L}_][\p{L}\p{N}_.\[\]]*$/u.test(t)){try{const v=k.baca?k.baca(t):undefined;return v===undefined||v===null?'':v}catch(e){return ''}}
    return '{'+t+'}';
  };
  const satu=teks.match(/^\{([^{}]+)\}$/);
  if(satu)return ambil(satu[1]);
  return teks.replace(/\{([^{}]+)\}/g,(_,t)=>{const v=ambil(t);return typeof v==='object'?'':String(v)});
}
const layarTeks=(teks,k,ini)=>{const v=layarNilai(teks,k,ini);return v==null?'':String(v)};

/** Permintaan aksi dari data aksi komponen. {aksi:'simpan',slot:'{@.nomor}'} → {jenis:'simpan',slot:3}. null bila tak sah. */
function layarAksi(a,k,ini){
  if(!_biasa(a)||typeof a.aksi!=='string')return null;
  const nama=layarTeks(a.aksi,k,ini);
  if(!LAYAR_AKSI.includes(nama))return null;
  const r={jenis:nama};
  for(const x of Object.keys(a)){
    if(x==='aksi'||x==='__proto__')continue;
    const v=a[x];r[x]=typeof v==='string'?layarNilai(v,k,ini):v;
  }
  return r;
}

/** Penomoran halaman dari data halaman aktif (bukan angka tetap): { halaman, jumlah, dari, sampai } dengan dari..sampai berbasis 1. */
function layarHalaman(total,halaman,per){
  per=Math.max(1,Math.min(LAYAR_BATAS.perHalaman,Math.floor(per)||1));total=Math.max(0,Math.floor(total)||0);
  const jumlah=Math.max(1,Math.ceil(total/per));
  const h=Math.max(1,Math.min(jumlah,Math.floor(halaman)||1));
  return{halaman:h,jumlah,dari:total?(h-1)*per+1:0,sampai:Math.min(total,h*per),per};
}

/* Tumpukan layar yang terbuka (keadaan antarmuka, BUKAN state game: tidak ikut simpan/undo). */
const layarBaru=()=>({tumpukan:[]});
function layarBuka(st,id,param){
  if(st.tumpukan.length>=LAYAR_BATAS.tumpukan)st.tumpukan.shift();
  st.tumpukan.push({id:String(id),param:_biasa(param)?{...param}:{},halaman:1});return st;
}
function layarTutup(st){st.tumpukan.pop();return st}
const layarAtas=st=>st&&st.tumpukan.length?st.tumpukan[st.tumpukan.length-1]:null;
function layarGeser(st,arah,jumlah){const t=layarAtas(st);if(!t)return st;t.halaman=Math.max(1,Math.min(Math.max(1,jumlah||1),(t.halaman||1)+(Math.sign(+arah)||0)));return st}
