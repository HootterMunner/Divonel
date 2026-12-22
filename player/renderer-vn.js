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
    if(e.nama==='lipat')return{lokal:{...lokal,lipat:!lokal.lipat},permintaan:[]};
    if(e.nama==='ketuk')return{lokal:{...lokal,lipat:false,baris:Math.min(n-1,b+1)},permintaan:[]};
    if(e.nama==='mundur')return b>0?{lokal:{...lokal,baris:b-1},permintaan:[]}:{lokal,permintaan:k.bisaKembali?[{jenis:'aksi',aksi:'bk'}]:[]};
    return{lokal,permintaan:[]};
  },
  gambar(k,lokal){
    const permintaan=[],minta=r=>`data-a="rd" data-id="${permintaan.push(r)-1}"`;
    const baris=vnBaris(k),b=Math.max(0,Math.min(baris.length-1,lokal.baris)),x=baris[b],akhir=b===baris.length-1;
    const judul=(k.elemen.find(e=>e.jenis==='judul')||{}).isi||'';
    /* Transisi hanya saat gambar BERGANTI (tuan rumah mengingat gambar sebelumnya). Jenis: dissolve (bawaan) | fade | tanpa (nilai panggung.transisi).
       Dimatikan saat Lewati; "kurangi gerak" dimatikan lewat CSS. */
    const jenis=k.transisi==='fade'||k.transisi==='tanpa'?k.transisi:'dissolve',bergerak=jenis!=='tanpa'&&!k.ui.lewati;
    const lapis=(baru,lama,kelas)=>{
      if(!bergerak||baru===lama)return baru?k.gambarHTML(baru,kelas):'';
      return (lama?k.gambarHTML(lama,`${kelas} vn-keluar vn-t-${jenis}`):'')+(baru?k.gambarHTML(baru,`${kelas} vn-masuk vn-t-${jenis}`):'');
    };
    const latar=lapis(k.latar,k.latarLama,'vn-latar');
    const figur=['kiri','tengah','kanan'].map(p=>{
      const baru=k.panggung[p]||'',lama=(k.panggungLama&&k.panggungLama[p])||'',isi=lapis(baru,lama,'vn-orang');
      return isi?`<div class="vn-figur vn-${p}${baru&&lama&&baru!==lama?' vn-ekspresi':''}">${isi}</div>`:'';
    }).join('');
    let pilihan='';
    if(akhir&&k.pilihan.length)pilihan=`<div class="vn-pilihan">`+k.pilihan.map(c=>c.nonaktif?`<button class="ch terkunci" disabled aria-disabled="true"><span style="flex:1">${esc(c.label)}${c.alasan?`<small class="sub" style="display:block">🔒 ${esc(c.alasan)}</small>`:''}</span></button>`:`<button class="ch" ${minta({jenis:'pilih',id:c.id})}><span style="flex:1">${esc(c.label)}</span></button>`).join('')+`</div>`;
    else if(akhir)pilihan=`<div class="vn-pilihan"><p class="vn-tamat">Cerita berakhir di sini</p><button class="ch" ${minta({jenis:'aksi',aksi:'rs'})}><span style="flex:1">Mulai ulang</span></button></div>`;
    const kotak=`<div class="vn-kotak" ${akhir?'':minta({jenis:'peristiwa',nama:'ketuk'})}>${x.nama?`<div class="vn-nama">${esc(x.nama)}</div>`:(judul&&b===0?`<div class="vn-nama vn-judul">${esc(judul)}</div>`:'')}<div class="vn-teks">${sanitizeHTML(x.teks)}</div>${akhir?'':'<span class="vn-lanjut">▼</span>'}</div>`;
    const lapang=akhir?'':`<button class="vn-ketuk" aria-label="Lanjut" ${minta({jenis:'peristiwa',nama:'ketuk'})}></button>`;
    const q=(label,r,nyala)=>`<button class="${nyala?'on':''}" ${minta(r)}>${label}</button>`;
    /* Miring pendek: hanya Mundur yang tampak, tombol sekunder dilipat di balik "⋯". */
    const pendek=k.kelas==='pendek',utama=q('Mundur',{jenis:'peristiwa',nama:'mundur'});
    const sekunder=()=>q('Riwayat',{jenis:'layar',id:'riwayat'})+q('Lewati',{jenis:'togel',nama:'lewati'},k.ui.lewati)+q('Otomatis',{jenis:'togel',nama:'otomatis'},k.ui.otomatis)+q('Simpan cepat',{jenis:'simpanCepat'})+q('Menu',{jenis:'layar',id:'menu'});
    const buka=!pendek||lokal.lipat||k.ui.lewati||k.ui.otomatis;
    const cepat=`<div class="vn-cepat">${utama}${buka?sekunder():''}${pendek?q('⋯',{jenis:'peristiwa',nama:'lipat'},lokal.lipat):''}</div>`;
    return{html:`<div class="vn kel-${k.kelas}" data-akhir="${akhir?1:0}" data-baris="${b}"><div class="vn-lapis vn-l-latar">${latar}</div><div class="vn-lapis vn-l-figur">${figur}</div><div class="vn-lapis vn-l-efek"></div><div class="vn-lapis vn-l-ui">${lapang}<div class="vn-isi${pilihan?' ada-pilihan':''}">${pilihan}${kotak}</div>${cepat}</div><div class="vn-lapis vn-l-atas"></div></div>`,
      permintaan,tampil:{nama:x.nama,teks:x.teks}};
  }
});
