/* ═══ editor/dialog/dialog-skrip.js — dialog skrip ═══
   KA (atribut textarea kode), sDlg (nama/folder/jenis/kode + sambung ke bagian), setupSambung
   (chip bagian terpilih + pemilihBagian bertingkat). Memakai fOpts (pilihan-opsi.js).
   Sambungan otomatis yang dimatikan disimpan di p.noAuto (daftar id skrip). */
const KA='spellcheck="false" autocapitalize="off" autocorrect="off" style="min-height:200px;font:13px/1.5 ui-monospace,monospace"';
function sDlg(id,fid,nama){
  const s=S(),nid=id||uid(),f=id?s.files.find(x=>x.id===id):{name:nama||'',folder:fid||null,code:'',lib:false};
  const cocok=f.name?s.passages.filter(p=>nm(p.title)===nm(f.name)&&!(p.noAuto||[]).includes(nid)):[],oto=mode(f)!=='biasa'?'':!f.name?'Beri nama yang sama dengan judul sebuah bagian agar tersambung otomatis.':cocok.length?'Tersambung otomatis ke: '+cocok.map(p=>esc(p.title)).join(', ')+'.':'Belum ada bagian bernama "'+esc(f.name)+'". Begitu bagian itu dibuat, skrip ini otomatis tersambung.';const pil=new Set(s.passages.filter(p=>(p.refs||[]).includes(nid)).map(p=>p.id));
  dlg(`<h2>${id?'Ubah skrip':'Skrip baru'}</h2><label>Nama</label><input id="f1" value="${esc(f.name)}"><label>Folder</label><select id="f2">${fOpts(s,f.folder)}</select><label>Jenis</label><select id="f3"><option value="biasa" ${mode(f)==='biasa'?'selected':''}>Biasa: jalan di bagian yang disambungkan</option><option value="tiap" ${mode(f)==='tiap'?'selected':''}>Otomatis: jalan di setiap bagian</option><option value="bersama" ${mode(f)==='bersama'?'selected':''}>Bersama: fungsi untuk skrip lain</option></select><label>Kode (tingkat 1 sampai 4, lihat Panduan)</label><textarea id="f4" ${KA}>${esc(f.code)}</textarea><div id="sb" ${mode(f)==='biasa'?'':'hidden'}><p class="sub" style="margin:0 0 8px">${oto}</p><label>Sambungkan juga ke</label><div class="chips" id="chips"></div><div id="pbh"></div></div>${id?`<div class="row" style="margin-bottom:10px"><button class="sm del" data-a="dfl" data-id="${id}">Hapus skrip</button></div>`:''}${btns()}`,()=>{
    const n=$('f1').value.trim();if(!n){$('f1').focus();return false}
    const code=$('f4').value,k=pisah(code);
    try{const L=pustaka({files:(s.files||[]).filter(x=>x.id!==id)});parseKode(k.kode,collectKnown(s),titleIds(s),L.fn);new Function('g',k.js)}catch(e){warn(e.message);return false}
    const mo=$('f3').value,d={name:n,folder:$('f2').value||null,code,mode:mo,lib:mo==='bersama'};
    if(id)Object.assign(f,d);else(s.files=s.files||[]).push({id:nid,...d});const pk=pil;s.passages.forEach(p=>{const r=(p.refs||[]).filter(x=>x!==nid);if(pk.has(p.id)){r.push(nid);if(p.noAuto){p.noAuto=p.noAuto.filter(x=>x!==nid);if(!p.noAuto.length)delete p.noAuto}}p.refs=r});
  });
  setupSambung(s,pil,nid);
}
function setupSambung(s,pil,nid){
  let pb=null;
  const draw=()=>{
    $('chips').innerHTML=[...pil].map(i=>{const p=s.passages.find(x=>x.id===i);return p?`<span class="chip">${esc(p.title)}<button type="button" data-x="${i}">×</button></span>`:''}).join('')||'<span class="mt">Belum ada</span>';
    if(pb)pb.render();
  };
  pb=pemilihBagian($('pbh'),{s,
    tampil:p=>!pil.has(p.id)&&(nm(p.title)!==nm($('f1').value)||(p.noAuto||[]).includes(nid)),
    onPilih:id=>{pil.add(id);draw()}});
  $('chips').onclick=e=>{const x=e.target.closest('[data-x]');if(x){pil.delete(x.dataset.x);draw()}};
  $('f3').onchange=()=>{$('sb').hidden=$('f3').value!=='biasa'};
  $('f1').oninput=draw;
  draw();
}
