/* ═══ player/renderer-teks.js — renderer "teks" (bawaan; diambil dari tampilan Play lama). Kontrak: lihat renderer.js. ═══ */
daftarRenderer('teks',{
  awal:()=>({}),
  peristiwa:(e,k,lokal)=>({lokal,permintaan:[]}),
  gambar(k){
    const permintaan=[],minta=r=>`data-a="rd" data-id="${permintaan.push(r)-1}"`;
    /* Paragraf bernomor (data-p): dasar posisi baca. Teks polos dipecah di baris kosong; teks ber-HTML blok dibiarkan utuh. */
    let np=0;
    const par=t=>(/<(p|div|ul|ol|table|br|pre|h\d)\b/i.test(t)?[t]:String(t).split(/\n[ \t]*\n+/).filter(x=>x.trim())).map(x=>`<p class="pc" data-p="${np++}" style="color:var(--t);font-size:15px;margin-top:10px">${sanitizeHTML(x)}</p>`).join('');
    const pendek=k.kelas==='pendek'; /* miring pendek: halaman berkolom; tombol sekunder ada di bilah */
    let o=pendek?'':`<div class="row sp" style="margin-bottom:8px"><span class="sub" style="margin:0">Bagian ${k.nomor}</span>${k.bisaKembali?`<button class="sm" ${minta({jenis:'aksi',aksi:'bk'})}>← Kembali</button>`:''}</div><div class="card">`;
    k.elemen.forEach(e=>{if(e.jenis==='judul')o+=`<div class="row sp"><h2 style="margin:0">${esc(e.isi)}</h2>${k.bagian.awal?'<span class="badge">Awal</span>':''}</div>`;else if(e.jenis==='teks')o+=par(e.isi)});
    if(!k.elemen.some(e=>e.jenis==='teks')&&!k.tambahan.length)o+='<p class="sub" style="margin-top:10px"><i>Bagian ini belum memiliki teks.</i></p>';
    k.tambahan.forEach(t=>o+=par(t));
    if(!pendek)o+='</div>';
    const bungkus=pilih=>{if(!pendek)return o+pilih;
      const jenis=k.pilihan.length<=3?'sedikit':k.pilihan.length<=10?'grid':'grid panjang';
      return `<div class="tx tx-halaman" data-kolom="${k.lebar>1100?3:2}"><div class="tx-jendela"><div class="tx-kolom">${o}<div class="tx-pilih ${jenis}">${pilih}</div></div></div><span class="tx-hal" aria-live="polite"></span></div>`};
    if(!k.pilihan.length)return{html:bungkus(empty('Cerita berakhir di sini','Tidak ada pilihan lagi untuk dilanjutkan.',`<button class="pr" ${minta({jenis:'aksi',aksi:'rs'})}>Mulai ulang</button>`+(k.bisaKembali?`<button ${minta({jenis:'aksi',aksi:'bk'})}>Kembali ke bagian sebelumnya</button>`:''))),permintaan};
    const tombol=(c,i)=>c.nonaktif?`<button class="ch terkunci" disabled aria-disabled="true"><i>${i+1}</i><span style="flex:1">${esc(c.label)}${c.alasan?`<small class="sub" style="display:block">🔒 ${esc(c.alasan)}</small>`:''}</span></button>`:`<button class="ch" ${minta({jenis:'pilih',id:c.id})}><i>${i+1}</i><span style="flex:1">${esc(c.label)}</span></button>`;
    const utama=k.pilihan.filter(c=>c.lapis!=='lainnya'),lain=k.pilihan.filter(c=>c.lapis==='lainnya');
    const daftar=(pendek?'':`<p class="sub">Pilihan:</p>`)+utama.map((c,i)=>tombol(c,i)).join('')+(lain.length?`<details class="lainnya"><summary class="sub">Lainnya (${lain.length})</summary>`+lain.map((c,i)=>tombol(c,utama.length+i)).join('')+'</details>':'');
    return{html:bungkus(daftar),permintaan};
  }
});
