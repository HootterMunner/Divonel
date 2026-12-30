/* ═══ editor/ide/ide-simulasi-data.js — Simulasi: jalankan satu peristiwa berkali-kali, rangkum hasilnya (tanpa DOM) ═══
   Tugas: membangun mesin dari cerita (jalur yang sama dengan game: bangun() + Mesin), memicu satu peristiwa N kali
          (tiap kali di mesin baru dengan benih berbeda, atau berurutan di mesin yang sama), lalu merangkum nilai yang diamati
          dan keputusan berskor (berapa kali, seberapa sering ragu-ragu). Tidak mengubah cerita.
   Larangan: tidak menyentuh DOM atau penyimpanan; tidak mengenal isi game (nama variabel apa pun boleh).
   Dipakai oleh: ide-simulasi.js. Memakai: bangun, collectKnown, titleIds, parseEfek (dsl.js), Mesin (mesin.js). */

const SIM_MAKS_KALI=2000,SIM_MAKS_MS=4000,SIM_ATURAN='siapkan_simulasi';

/* "Ragu-ragu": dua skor teratas hampir sama (selisih <= 10% skor terbesar, minimal 1). Sama dengan panel jejak di Play. */
function simRagu(e){const k=e.kandidat||[];return k.length>1&&e.selisih<=0.1*Math.max(1,...k.map(x=>Math.abs(x.skor)))}

function simRingkasNilai(daftar){
  const n=daftar.length,unik=new Map();
  daftar.forEach(v=>{const k=typeof v==='string'?v:JSON.stringify(v);unik.set(k,(unik.get(k)||0)+1)});
  if(daftar.every(v=>typeof v==='number')&&unik.size>12){
    const u=[...daftar].sort((a,b)=>a-b);
    return{jenis:'angka',min:u[0],maks:u[n-1],rata:u.reduce((p,q)=>p+q,0)/n,tengah:u[Math.floor(n/2)]};
  }
  const baris=[...unik.entries()].sort((a,b)=>b[1]-a[1]).map(([nilai,jumlah])=>({nilai,jumlah,persen:jumlah/n*100}));
  return{jenis:'frekuensi',baris:baris.slice(0,15),lainnya:Math.max(0,baris.length-15)};
}

/* Peristiwa yang punya aturan "saat ..." di cerita (untuk saran di formulir). */
function simPeristiwa(s){
  try{const b=bangun(s);return[...new Set((b.cerita.aturan||[]).map(r=>r.saat))]}catch(e){return[]}
}

/* o = {peristiwa, kali, cara:'terpisah'|'berurutan', siapkan:'efek sebelum tiap kejadian', amati:[nama...], benih}
   Hasil: {galat} atau {jumlah, sebagian, ms, ringkas:[{nama, ...}], keputusan:[{pola, jumlah, ragu, kosong}]} */
function simulasi(s,o){
  const kali=Math.floor(+o.kali);
  if(!(kali>=1))return{galat:'Jumlah kejadian harus angka 1 atau lebih.'};
  const peristiwa=String(o.peristiwa||'').trim();
  if(!peristiwa)return{galat:'Isi nama peristiwa, misalnya tick atau nama setelah "saat" di kode.'};
  const amati=(o.amati||[]).map(x=>String(x).trim()).filter(Boolean);
  const benih=Number.isFinite(+o.benih)?Math.floor(+o.benih):1;
  /* versi mudah dibaca bila penjelas galat tersedia (di editor) */
  const jelas=m=>typeof galatSingkat==='function'?galatSingkat(s,m):m,daftar=()=>typeof galatSemua==='function'?galatSemua(s):[];
  let b;try{b=bangun(s)}catch(e){return{galat:'Cerita belum bisa dijalankan: '+e.message,daftar:daftar()}}
  if(b.masalah.length)return{galat:'Cerita belum bisa dijalankan: '+b.masalah[0],daftar:daftar()};
  const ada=(b.cerita.aturan||[]).map(r=>r.saat);
  if(peristiwa!=='tick'&&!ada.includes(peristiwa)&&!/^(masuk|berubah\s)/.test(peristiwa))
    return{galat:`Tidak ada aturan "saat ${peristiwa}" di cerita.`+(ada.length?` Yang ada: ${[...new Set(ada)].join(', ')}.`:' Tulis aturan "saat ..." di tab Kode dulu.')};
  let siap;
  try{siap=String(o.siapkan||'').trim()?parseEfek(o.siapkan,collectKnown(s),titleIds(s)):undefined}
  catch(e){return{galat:'Bagian "Siapkan": '+jelas(e.message)}}
  const bikin=(bn)=>{
    const c={...b.cerita,aturan:[...(b.cerita.aturan||[])],benih:bn};
    if(siap)c.aturan.push({saat:SIM_ATURAN,efek:siap});
    const inti=Mesin.buatInti({cerita:c,status:Mesin.buatStatus(b.awal,b.tetap)}).pasang(Mesin.teksDasar);
    const v=inti.validasi();if(v.galat.length)throw new Error(v.galat[0]);
    inti.mulai();return inti;
  };
  const nilai=Object.fromEntries(amati.map(n=>[n,[]])),keputusan=new Map();
  const t0=Date.now();let jumlah=0,sebagian=false;
  try{
    let inti=o.cara==='berurutan'?bikin(benih):null;
    for(let i=0;i<Math.min(kali,SIM_MAKS_KALI);i++){
      if(Date.now()-t0>SIM_MAKS_MS){sebagian=true;break}
      if(!inti||o.cara!=='berurutan')inti=bikin(benih+i);
      inti.jejak.bersihkan();
      if(siap)inti.pancar(SIM_ATURAN);
      if(peristiwa==='tick')inti.tick(1);else inti.pancar(peristiwa);
      amati.forEach(n=>{const v=inti.status.baca(n);nilai[n].push(v===undefined?'(kosong)':v)});
      inti.jejak.daftar().filter(e=>e.jenis==='pilih'||e.jenis==='terbaik'||e.jenis==='acakSkor').forEach(e=>{
        const k=e.pola||e.jenis;let d=keputusan.get(k);if(!d){d={pola:k,jumlah:0,ragu:0,kosong:0};keputusan.set(k,d)}
        d.jumlah++;if(simRagu(e))d.ragu++;if(e.terpilih===null)d.kosong++;
      });
      jumlah++;
    }
  }catch(e){return{galat:'Simulasi berhenti: '+jelas(e.message)}}
  if(kali>SIM_MAKS_KALI)sebagian=true;
  return{jumlah,sebagian,ms:Date.now()-t0,
    ringkas:amati.map(n=>({nama:n,...simRingkasNilai(nilai[n])})),
    keputusan:[...keputusan.values()].map(d=>({...d,ragu:d.jumlah?d.ragu/d.jumlah*100:0}))};
}
