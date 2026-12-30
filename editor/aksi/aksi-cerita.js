/* ═══ editor/aksi-cerita.js — aksi: pustaka cerita: cerita baru/hapus, ekspor, impor, demo, papan klip ═══
   Dipanggil dari aksi.js. Nilai kembali: undefined = bukan aksi modul ini; true = save()+render();
   false = selesai tanpa render; 'stop' = selesai (render ditangani sendiri); 'render' = render saja. */
/* Gambar contoh tertanam sebagai data URL; disimpan ke penyimpanan aset seperti unggahan biasa. */
async function demoTanamAset(idc,daftar){
  try{
    for(const [id,url] of Object.entries(daftar)){
      const [kepala,isi]=url.split(','),b=atob(isi),u=new Uint8Array(b.length);
      for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
      await tambahAset(idc,id,new Blob([u],{type:kepala.slice(5,kepala.indexOf(';'))}));
    }
    render();
  }catch(e){warn('Gambar contoh belum bisa disimpan: '+e.message)}
}
function aksiCerita(a,id,el,s){
  let go=true;
  switch(a){
    case 'news':dlg(`<h2>Cerita baru</h2><label>Judul</label><input id="f1"><label>Deskripsi</label><input id="f2"><label>Penulis</label><input id="f3">${btns('Buat')}`,()=>{const t=$('f1').value.trim();if(!t)return false;const n={id:uid(),title:t,description:$('f2').value,author:$('f3').value,chapters:[],passages:[]};db.stories.push(n);db.active=n.id;dkSesudahBaru(n.id);});go=false;break;
    case 'dels':ask('Hapus cerita ini beserta isinya?',()=>{db.stories=db.stories.filter(x=>x.id!==id);if(db.active===id)db.active=db.stories[0]?.id||null;});go=false;break;
    case 'exp':{ekMulai(id);inlineJanji.delete(id);inlineSiap(id);sumberPlayer(true).catch(()=>{});dlg(`<h2>Ekspor cerita</h2><p class="sub">Pilih bentuk berkas yang akan disimpan.</p><div class="card" data-a="dlh" data-id="${id}" style="cursor:pointer"><h3>Game (.html)</h3><p>Game lengkap dengan semua aset. Untuk dibagikan ke pembaca.</p></div><div class="card" data-a="dlj" data-id="${id}" style="cursor:pointer"><h3>Cadangan (.json)</h3><p>Logika cerita saja, tanpa aset. Untuk versioning dan pindah editor.</p></div><div class="card" data-a="dlz" data-id="${id}" style="cursor:pointer"><h3>Proyek lengkap (.zip)</h3><p>Cerita beserta semua gambar dan suara. Untuk cadangan, pindah perangkat, atau aplikasi Windows.</p></div><div class="card"><div data-a="dlp" data-id="${id}" style="cursor:pointer"><h3>Paket (.zip)</h3><p>Game + manifest + ikon + panduan APK. Untuk itch.io dan pembungkus aplikasi.</p></div>${paketSetelHTML(db.stories.find(v=>v.id===id))}</div>${ekPilihHTML(db.stories.find(v=>v.id===id))}<p id="dnote" class="sub"></p><div class="row" style="align-items:center;flex-wrap:wrap"><span class="sub" style="margin:0">Tidak terunduh? Lihat teksnya:</span><button class="sm" data-a="fbh" data-id="${id}">.html</button><button class="sm" data-a="fbj" data-id="${id}">.json</button></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button data-a="dx">Tutup</button></div>`,null);go=false;break}
    case 'dlh':case 'dlj':go=false;unduh(id,a==='dlh'?'html':'json');break;
    case 'dlp':go=false;unduhPaket(id);break;
    case 'dlz':go=false;unduhProyek(id);break;
    case 'more':more[id]=true;return 'render';
    case 'demo':{go=false;document.querySelector('[data-a="imp"]').click();$('f1').value=id==='kumpulan'?DEMO_KUMPULAN:id==='dunia'?DEMO_DUNIA:id==='tulis'?DEMO_TULIS:DEMO;window.demoOk=1;document.querySelector('[data-a="ds"]').click();window.demoOk=0;if(id==='tulis')demoTanamAset(db.active,DEMO_TULIS_ASET);break}
    case 'clip':go=false;navigator.clipboard.readText().then(x=>{$('f1').value=x}).catch(()=>warn('Papan klip tidak bisa dibaca di sini. Tekan lama di kotak lalu pilih Tempel.'));break;
    case 'cp':{const t=$('f1'),v=t.value,ok=()=>catat('Tersalin ke papan klip.'),manual=()=>{t.focus();t.select();t.setSelectionRange(0,v.length);let k=false;try{k=document.execCommand('copy')}catch(_){}catat(k?'Tersalin ke papan klip.':'Teks sudah terpilih. Tekan lama lalu pilih Salin.')};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(ok,manual);else manual();go=false;break}
    case 'fbh':case 'fbj':go=false;fallback(id,a==='fbh'?'html':'json','Cara lain jika unduhan tidak berjalan.');break;
    case 'fbo':{go=false;siapkan(id,el.dataset.j).then(b=>{if(!b)return;const u=URL.createObjectURL(new Blob([b.data],{type:b.mime==='application/json'?'text/plain':b.mime}));if(!window.open(u,'_blank'))catat('Tab baru diblokir browser. Izinkan pop-up atau pakai Salin.');setTimeout(()=>URL.revokeObjectURL(u),60000)});break}
    case 'pilihsumber':go=false;pilihSumber();break;
    case 'imp':imporDlg();go=false;break;
    default: return undefined;
  }
  return go;
}
