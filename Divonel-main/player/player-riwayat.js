/* ═══ player/player-riwayat.js — riwayat perubahan nilai dan jejak alasan (panel di bawah Play) ═══
   Dipecah dari player.js lama. Hanya aktif di editor/pratinjau (lihat edit()); di game ekspor tidak melakukan apa-apa.
   Memakai global dari player.js lama (eng, esc, S) saat dijalankan. Ikut ke HTML ekspor. */
/* Riwayat perubahan (hanya di editor): nilai apa berubah akibat aksi terakhir, dari berapa ke berapa. Juga dikabarkan ke editor
   (kedipan di tabel Kumpulan). Pratinjau saja: tidak ikut ke game ekspor. */
const edit=()=>!!(typeof kaitScene!=='undefined'&&kaitScene||window.PRATINJAU);
function pantauPerubahan(inti){
  if(!edit())return;
  eng.riwayat=[];eng.sedang=null;
  inti.status.dengar((k,v,l)=>{if(eng.sedang)eng.sedang.perubahan.push({k,dari:l,ke:v})});
}
function riwayatMulai(label){
  if(!edit()||!eng||!eng.inti)return;
  let n0=0;try{n0=eng.inti.jejak.daftar().length}catch(e){}
  eng.sedang={aksi:label,perubahan:[],n0};
}
function riwayatSelesai(){
  const c=eng&&eng.sedang;if(!c)return;eng.sedang=null;
  const m=new Map();c.perubahan.forEach(x=>{const a=m.get(x.k);if(a)a.ke=x.ke;else m.set(x.k,{k:x.k,dari:x.dari,ke:x.ke})});
  c.perubahan=[...m.values()].filter(x=>JSON.stringify(x.dari)!==JSON.stringify(x.ke));
  let j=[];try{j=eng.inti.jejak.daftar()}catch(e){}
  c.aturan=[...new Set(j.slice(c.n0>j.length?0:c.n0).filter(e=>e.jenis==='aturan').map(e=>e.saat))];
  eng.riwayat.unshift(c);eng.riwayat.length=Math.min(eng.riwayat.length,10);
  const kab=c.perubahan.map(x=>({k:x.k,ke:x.ke}));
  if(kab.length){
    try{if(window.parent&&window.parent!==window)window.parent.postMessage({tipe:'divonel-ubah',daftar:kab},'*')}catch(e){}
    if(typeof kmKedipTambah==='function')kmKedipTambah(kab);
  }
}
const fmtNilai=v=>v===undefined?'(dihapus)':typeof v==='string'?'“'+(v.length>40?v.slice(0,39)+'…':v)+'”':Array.isArray(v)?'['+v.length+' isi]':String(v);
function vRiwayat(){
  if(!eng||!eng.inti||eng.err.length||eng.banner||!eng.riwayat)return '';
  const buka=!!eng.riwayatBuka,r=eng.riwayat;
  let o=`<div class="card" style="margin-top:12px"><div class="row sp"><b>Perubahan terakhir (${r.length?r[0].perubahan.length:0})</b><button class="sm" data-a="riwayat">${buka?'Sembunyikan':'Tampilkan'}</button></div>`;
  if(buka){
    if(!r.length)o+='<p class="sub" style="margin-top:8px">Belum ada aksi. Ketuk sebuah pilihan lalu lihat apa yang berubah.</p>';
    r.slice(0,3).forEach(c=>{
      o+=`<p style="margin-top:8px"><b>${esc(c.aksi)}</b></p>`;
      if(!c.perubahan.length)o+='<p class="sub">Tidak ada nilai yang berubah.</p>';
      c.perubahan.slice(0,40).forEach(x=>{o+=`<p class="sub" style="margin-top:2px">${esc(x.k)}: ${esc(fmtNilai(x.dari))} → <b>${esc(fmtNilai(x.ke))}</b></p>`});
      if(c.perubahan.length>40)o+=`<p class="sub">… dan ${c.perubahan.length-40} lainnya.</p>`;
      if(c.aturan.length)o+=`<p class="sub" style="margin-top:4px">Aturan yang berjalan: ${c.aturan.map(a=>esc('saat '+a)).join(', ')}</p>`;
    });
  }
  return o+'</div>';
}

/* Panel "Alasan di balik pilihan": hanya di editor (kaitScene terisi), tidak ikut ke game hasil ekspor. */
function vJejak(){
  if(!eng||!eng.inti||eng.err.length||eng.banner||!eng.inti.jejak)return '';
  let d;try{d=eng.inti.jejak.daftar()}catch(e){return ''}
  const buka=!!eng.jejakBuka,ang=v=>typeof v==='number'?Math.round(v*100)/100:v;
  let o=`<div class="card" style="margin-top:12px"><div class="row sp"><b>Alasan di balik pilihan (${d.length})</b><span class="row"><button class="sm" data-a="jejak">${buka?'Sembunyikan':'Tampilkan'}</button>${buka&&d.length?'<button class="sm" data-a="jejak-hapus">Bersihkan</button>':''}</span></div>`;
  if(buka){
    if(!d.length)o+='<p class="sub" style="margin-top:8px">Belum ada pilihan yang dicatat.</p>';
    d.slice(-30).reverse().forEach(e=>{
      if(e.jenis==='aturan'){o+=`<p class="sub" style="margin-top:6px">Aturan “${esc(e.saat)}” nomor ${e.nomor} berjalan · detak ${e.tick}</p>`;return}
      const k=e.kandidat||[],ragu=k.length>1&&e.selisih<=0.1*Math.max(1,...k.map(x=>Math.abs(x.skor)));
      o+=`<p style="margin-top:8px"><b>${e.terpilih===null?'(tidak ada yang terpilih)':esc(e.terpilih)}</b> terpilih${e.pola?` dari ${esc(e.pola)}`:''}${ragu?' <span class="badge">ragu-ragu</span>':''}<br><span class="sub">Skor: ${k.map(x=>`${esc(x.id)} ${ang(x.skor)}`).join(', ')}${(e.jumlah||0)>k.length?` (+${e.jumlah-k.length} lainnya)`:''} · jarak juara 1 dan 2: ${ang(e.selisih)}</span></p>`});
  }
  return o+'</div>';
}
