/* ═══ player/renderer-komik.js — renderer "komik". Kontrak: lihat renderer.js. ═══
   Satu data, dua varian: miring = satu panel/blok per layar (halaman horizontal), tegak = semua panel bergulir ke bawah.
   Data: isi bagian biasa. Tiap blok (dipisah baris kosong) = satu panel; baris "[panel: id_aset]" memberi gambar pada panel (dan memulai panel baru);
   gambar latar bagian dipakai panel pertama yang tak punya gambar; "Nama: ucapan" menjadi balon bernama. */
const KOMIK_PANEL=/^\s*\[panel:\s*([\w.-]+)\s*\]\s*$/i;
function komikPanel(k){
  const hasil=[];
  [...k.elemen.filter(e=>e.jenis==='teks').map(e=>e.isi),...k.tambahan].forEach(blok=>{
    let p=null;
    String(blok).split(/\r?\n|<br\s*\/?>/i).forEach(baris=>{
      const g=baris.match(KOMIK_PANEL);
      if(g){p={gambar:g[1],baris:[]};hasil.push(p);return}
      if(!baris.trim())return;
      if(!p){p={gambar:'',baris:[]};hasil.push(p)}
      const m=baris.trim().match(/^([\p{L}][\p{L}\p{N} .'-]{0,23}):\s+([\s\S]+)$/u);
      p.baris.push(m?{nama:m[1],teks:m[2]}:{nama:'',teks:baris.trim()});
    });
  });
  if(k.latar){if(!hasil.length)hasil.push({gambar:k.latar,baris:[]});else if(!hasil[0].gambar)hasil[0].gambar=k.latar}
  return hasil.length?hasil:[{gambar:'',baris:[]}];
}
daftarRenderer('komik',{
  awal:()=>({}),
  peristiwa:(e,k,lokal)=>({lokal,permintaan:[]}),
  gambar(k){
    const permintaan=[],minta=r=>`data-a="rd" data-id="${permintaan.push(r)-1}"`;
    const halaman=k.kelas==='pendek'||(k.gim&&k.kelas==='lebar'); /* miring: per halaman; tegak (dan pratinjau editor): gulir */
    const panel=komikPanel(k),judul=(k.elemen.find(e=>e.jenis==='judul')||{}).isi||'';
    const tombol=(c,i)=>c.nonaktif?`<button class="ch terkunci" disabled aria-disabled="true"><i>${i+1}</i><span style="flex:1">${esc(c.label)}${c.alasan?`<small class="sub" style="display:block">🔒 ${esc(c.alasan)}</small>`:''}</span></button>`:`<button class="ch" ${minta({jenis:'pilih',id:c.id})}><i>${i+1}</i><span style="flex:1">${esc(c.label)}</span></button>`;
    const pilihan=()=>k.pilihan.length?`<div class="km-pilih">${k.pilihan.map(tombol).join('')}</div>`:`<div class="km-pilih"><p class="sub">Cerita berakhir di sini</p><button class="ch" ${minta({jenis:'aksi',aksi:'rs'})}><span style="flex:1">Mulai ulang</span></button></div>`;
    const isi=panel.map((p,i)=>{
      const teks=p.baris.map(b=>`<p class="pc km-balon">${b.nama?`<b class="km-nama">${esc(b.nama)}</b> `:''}${sanitizeHTML(b.teks)}</p>`).join('');
      const akhir=halaman&&i===panel.length-1,samping=teks||akhir;
      return `<section class="km-panel${p.gambar?'':' tanpa-gambar'}${p.gambar&&!samping?' hanya-gambar':''}" data-p="${i}">${p.gambar?`<div class="km-gbr">${k.gambarHTML(p.gambar,'km-img')}</div>`:''}${samping?`<div class="km-teks">${teks}${akhir?pilihan():''}</div>`:''}</section>`;
    }).join('');
    if(halaman)return{html:`<div class="km km-halaman"><div class="km-jendela"><div class="km-lintasan">${isi}</div></div><span class="tx-hal" aria-live="polite"></span></div>`,permintaan};
    return{html:`<div class="km km-gulir"><div class="row sp" style="margin-bottom:8px"><span class="sub" style="margin:0">${judul?esc(judul):'Bagian '+k.nomor}</span>${k.bisaKembali?`<button class="sm" ${minta({jenis:'aksi',aksi:'bk'})}>← Kembali</button>`:''}</div>${isi}${pilihan()}</div>`,permintaan};
  }
});
