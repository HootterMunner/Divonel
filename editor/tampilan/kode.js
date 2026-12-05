/* ═══ editor/tampilan/kode.js — tab Kode ═══
   vKode: daftar skrip + folder, status sambungan, tombol Panduan/Aset. Dipanggil render() saat docView==='kd'. */
function vKode(s){
  const F=s.files||[],Fo=s.folders||[];
  const fl=f=>{const m=mode(f),L=s.passages.filter(p=>terhubung(f,p));
    const [c,t]=m==='tiap'?['oto','semua bagian']:m==='bersama'?['bs','fungsi bersama']:L.length?['on','→ '+L[0].title+(L.length>1?' +'+(L.length-1):'')]:['wt','belum tersambung'];
    return `<div class="fr" data-a="es" data-id="${f.id}"><span class="dt ${c}"></span><b>${esc(f.name)}</b><span class="mt">${esc(t)}</span></div>`};
  const dir=pid=>Fo.filter(x=>(x.parent||null)===pid).map(x=>`<details class="fd" open><summary>${esc(x.name)}</summary><div class="tr">${dir(x.id)}<div class="fa"><button class="ln" data-a="ns" data-id="${x.id}">+ Skrip</button><button class="ln" data-a="nf" data-id="${x.id}">+ Subfolder</button><button class="ln" data-a="rf" data-id="${x.id}">Ganti nama</button><button class="ln" data-a="df" data-id="${x.id}">Hapus</button></div></div></details>`).join('')+F.filter(x=>(x.folder||null)===pid).map(fl).join('');
  return head('Kode',F.length+' skrip · '+Fo.length+' folder')+`<p class="sub" style="margin-top:-8px">Skrip yang namanya sama dengan judul sebuah bagian tersambung otomatis, termasuk bagian yang baru dibuat nanti.</p><div class="row" style="margin-bottom:6px"><button class="pr sm" data-a="ns" data-id="">+ Skrip</button><button class="sm" data-a="nf" data-id="">+ Folder</button><button class="sm" data-a="guide-toggle">Panduan</button><button class="sm" data-a="aset">Aset (${Object.keys(daftarAset(s)).length})</button></div>`+(F.length||Fo.length?dir(null):empty('Belum ada skrip','Beri skrip nama yang sama dengan judul bagian cerita, maka keduanya tersambung otomatis.'))+`<p class="sub" style="margin-top:16px">Penyimpanan: <span id="stPersist">${labelPersist()}</span></p>`;
}
