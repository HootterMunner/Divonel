/* ═══ player/renderer-vn.js — renderer "vn" (visual novel). Kontrak: lihat renderer.js. ═══
   Lapisan dari bawah: latar (gambar bagian) → figur (nilai panggung.kiri/tengah/kanan = id aset) → efek → antarmuka (kotak teks, pilihan) → overlay (menu cepat).
   Tiap baris teks = satu kotak dialog. "Nama: ucapan" menampilkan papan nama. Ketuk untuk lanjut; pilihan muncul di baris terakhir. */
function vnBaris(k){
  const hasil=[];
  [...k.elemen.filter(e=>e.jenis==='teks').map(e=>e.isi),...k.tambahan].forEach(t=>{
    String(t).split(/(?:\r?\n|<br\s*\/?>|<\/p>\s*(?:<p[^>]*>)?|<\/div>\s*(?:<div[^>]*>)?)+/i).map(x=>x.replace(/^\s*<(?:p|div)[^>]*>/i,'').trim()).filter(Boolean).forEach(x=>{
      const m=x.match(/^([\p{L}][\p{L}\p{N} .'-]{0,23}):\s+([\s\S]+)$/u);
      hasil.push(m?{nama:m[1],teks:m[2]}:{nama:'',teks:x});
    });
  });
  return hasil.length?hasil:[{nama:'',teks:''}];
}
daftarRenderer('vn',{
  awal:(k,o)=>({baris:o&&o.keAkhir?vnBaris(k).length-1:0}),
  peristiwa(e,k,lokal){
    const n=vnBaris(k).length,b=Math.max(0,Math.min(n-1,lokal.baris));
    if(e.nama==='ketuk')return{lokal:{...lokal,baris:Math.min(n-1,b+1)},permintaan:[]};
    if(e.nama==='mundur')return b>0?{lokal:{...lokal,baris:b-1},permintaan:[]}:{lokal,permintaan:k.bisaKembali?[{jenis:'aksi',aksi:'bk'}]:[]};
    return{lokal,permintaan:[]};
  },
  gambar(k,lokal){
    const permintaan=[],minta=r=>`data-a="rd" data-id="${permintaan.push(r)-1}"`;
    const baris=vnBaris(k),b=Math.max(0,Math.min(baris.length-1,lokal.baris)),x=baris[b],akhir=b===baris.length-1;
    const judul=(k.elemen.find(e=>e.jenis==='judul')||{}).isi||'';
    const ganti=k.latar!==k.latarLama,latar=k.latar?(ganti&&k.latarLama?k.gambarHTML(k.latarLama,'vn-latar'):'')+k.gambarHTML(k.latar,'vn-latar'+(ganti&&b===0?' vn-larut':'')):'';
    const figur=['kiri','tengah','kanan'].map(p=>k.panggung[p]?`<div class="vn-figur vn-${p}">${k.gambarHTML(k.panggung[p],'vn-orang')}</div>`:'').join('');
    let pilihan='';
    if(akhir&&k.pilihan.length)pilihan=`<div class="vn-pilihan">`+k.pilihan.map(c=>c.nonaktif?`<button class="ch terkunci" disabled aria-disabled="true"><span style="flex:1">${esc(c.label)}${c.alasan?`<small class="sub" style="display:block">🔒 ${esc(c.alasan)}</small>`:''}</span></button>`:`<button class="ch" ${minta({jenis:'pilih',id:c.id})}><span style="flex:1">${esc(c.label)}</span></button>`).join('')+`</div>`;
    else if(akhir)pilihan=`<div class="vn-pilihan"><p class="vn-tamat">Cerita berakhir di sini</p><button class="ch" ${minta({jenis:'aksi',aksi:'rs'})}><span style="flex:1">Mulai ulang</span></button></div>`;
    const kotak=`<div class="vn-kotak" ${akhir?'':minta({jenis:'peristiwa',nama:'ketuk'})}>${x.nama?`<div class="vn-nama">${esc(x.nama)}</div>`:(judul&&b===0?`<div class="vn-nama vn-judul">${esc(judul)}</div>`:'')}<div class="vn-teks">${sanitizeHTML(x.teks)}</div>${akhir?'':'<span class="vn-lanjut">▼</span>'}</div>`;
    const lapang=akhir?'':`<button class="vn-ketuk" aria-label="Lanjut" ${minta({jenis:'peristiwa',nama:'ketuk'})}></button>`;
    const q=(label,r,nyala)=>`<button class="${nyala?'on':''}" ${minta(r)}>${label}</button>`;
    const cepat=`<div class="vn-cepat">${q('Mundur',{jenis:'peristiwa',nama:'mundur'})}${q('Riwayat',{jenis:'layar',id:'riwayat'})}${q('Lewati',{jenis:'togel',nama:'lewati'},k.ui.lewati)}${q('Otomatis',{jenis:'togel',nama:'otomatis'},k.ui.otomatis)}${q('Simpan cepat',{jenis:'simpanCepat'})}${q('Menu',{jenis:'layar',id:'menu'})}</div>`;
    return{html:`<div class="vn" data-akhir="${akhir?1:0}" data-baris="${b}"><div class="vn-lapis vn-l-latar">${latar}</div><div class="vn-lapis vn-l-figur">${figur}</div><div class="vn-lapis vn-l-efek"></div><div class="vn-lapis vn-l-ui">${lapang}${pilihan}${kotak}</div><div class="vn-lapis vn-l-atas">${cepat}</div></div>`,
      permintaan,tampil:{nama:x.nama,teks:x.teks}};
  }
});
