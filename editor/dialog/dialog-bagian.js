/* ═══ editor/dialog/dialog-bagian.js — dialog bagian + dialog satu input ═══
   pDlg (Ubah/Bagian baru, Favorit, gambar latar, skrip tersambung dengan cari + tombol Filter + ★, noAuto), one.
   Memakai cOpts, jalur (pilihan-opsi.js), joinChain (sambung.js), filterMenu/turunanFolder (filter-menu.js),
   pgbVal/pgbRender (aset-ui.js). Data opsional: p.fav (bagian favorit), f.fav (skrip favorit). */
function pDlg(id,cid){
  const s=S(),p=id?P(s,id):{title:'',content:'',chapter:cid||null,refs:[]};
  if(id) recentPush('i', s.id, id);
  pgbVal=typeof p.gambar==='string'&&p.gambar?p.gambar:null;
  const sk=(s.files||[]).filter(f=>mode(f)==='biasa').map(f=>{const j=jalur(s,f.folder),o=!!id&&nm(f.name)===nm(p.title),man=(p.refs||[]).includes(f.id),ck=man||(o&&!(p.noAuto||[]).includes(f.id));return `<label class="ck" data-n="${esc((j+'/'+f.name).toLowerCase())}" data-j="${esc(j)}" data-fo="${esc(f.folder||'')}" data-o="${o?1:0}" data-v="${f.fav?1:0}"><input type="checkbox" class="rf" value="${f.id}" ${ck?'checked':''}>${esc((j?j+'/':'')+f.name)}${o&&ck&&!man?' <span class="mt">otomatis</span>':''} <button type="button" class="ln" data-sf="${f.id}" aria-label="Favorit">${f.fav?'★':'☆'}</button></label>`}).join('');
  dlg(`<h2>${id?'Ubah bagian':'Bagian baru'}</h2><label>Judul</label><input id="f1" value="${esc(p.title)}"><label>Isi cerita</label><textarea id="f2">${sanitizeHTML(p.content)}</textarea><label>Bab</label><select id="f3">${cOpts(s,p.chapter)}</select><label class="ck"><input type="checkbox" id="pfav" ${p.fav?'checked':''}>★ Favorit</label><label>Gambar latar</label><div id="pgb"></div><label>Skrip tersambung (jalan saat bagian dibuka)</label>${sk?`<input id="rq" type="search" data-tanpa-live placeholder="Cari skrip…" autocomplete="off" style="margin-bottom:4px"><div id="rfb" style="margin-bottom:4px"></div><div class="cres" id="rl" style="margin-top:6px;padding:4px 8px;max-height:260px;overflow:auto">${sk}<p class="sub" id="rnone" style="display:none;margin:8px 0">Tidak ada skrip yang cocok.</p></div>`:'<p class="sub">Belum ada skrip. Buat di tab Kode.</p>'}${id&&!(s.files||[]).some(f=>mode(f)==='biasa'&&nm(f.name)===nm(p.title))?`<button class="sm" data-a="mks" data-id="${id}" style="margin-bottom:10px">+ Buat skrip bernama sama</button>`:''}${id?`<div class="row" style="margin:6px 0 10px">${p.start?'':`<button class="sm" data-a="st" data-id="${id}">Jadikan bagian awal</button>`}<button class="sm del" data-a="dp" data-id="${id}">Hapus bagian</button></div>`:''}${btns()}`,()=>{
    const t=$('f1').value.trim();if(!t){$('f1').focus();return false}
    const refs=[],noAuto=[];D.querySelectorAll('.rf').forEach(x=>{const o=x.closest('label').dataset.o==='1';if(x.checked){if(!o)refs.push(x.value)}else if(o)noAuto.push(x.value)});
    const fav=$('pfav').checked;
    if(id){const nc=$('f3').value||null,moved=nc!==(p.chapter||null);Object.assign(p,{title:t,content:$('f2').value,chapter:nc,refs});if(noAuto.length)p.noAuto=noAuto;else delete p.noAuto;if(fav)p.fav=true;else delete p.fav;if(pgbVal)p.gambar=pgbVal;else delete p.gambar;if(moved&&nc)joinChain(s,p)}
    else{const np={id:uid(),title:t,content:$('f2').value,chapter:$('f3').value||null,start:!s.passages.length,choices:[],refs,...(fav?{fav:true}:{}),...(pgbVal?{gambar:pgbVal}:{}),...(pend||{})};pend=null;s.passages.push(np);if(np.chapter)joinChain(s,np)}
  });
  pgbRender();
  if($('rq')){
    const fo=(s.folders||[]).map(f=>({id:f.id,nama:f.name,parent:f.parent||null})),biasa=(s.files||[]).filter(f=>mode(f)==='biasa');
    const dimensi=[
      {id:'status',judul:'Status',jenis:'satu',ingat:v=>v===''||v==='fav',pilihan:[{v:'',t:'Semua skrip'},{v:'on',t:'Tercentang'},{v:'off',t:'Belum dicentang'},{v:'fav',t:'★ Favorit'}]},
      {id:'folder',judul:'Folder',jenis:'pohon',ingat:true,pohon:{folders:fo,tanpa:true,hitung:id=>{const t=turunanFolder(fo,id);return biasa.filter(f=>t.has(f.folder)).length}}}
    ];
    let q='',fm=null;
    const pakai=()=>{
      const st=fm?fm.get():filterKosong(dimensi);let n=0,m=0;
      D.querySelectorAll('#rl .ck').forEach(l=>{
        const cb=l.querySelector('.rf'),stt=new Set([cb.checked?'on':'off']);if(l.dataset.v==='1')stt.add('fav');
        const ok=(!q||l.dataset.n.includes(q))&&cocokFilter(st,dimensi,{status:stt,folder:l.dataset.fo||null});
        l.style.display=ok?'':'none';m++;if(ok)n++});
      $('rnone').style.display=n?'none':'';
      if(fm)fm.hitungan(n,m);
    };
    fm=filterMenu($('rfb'),{dimensi,kunci:{cerita:s.id,tuan:'skrip-bagian'},onUbah:pakai,
      ringkasan:(n,m)=>(q||filterAktif(fm.get(),dimensi))?n+' dari '+m:null});
    $('rq').oninput=e=>{q=e.target.value.trim().toLowerCase();pakai()};
    $('rl').onclick=e=>{const b=e.target.closest('[data-sf]');if(!b)return;const f=(s.files||[]).find(x=>x.id===b.dataset.sf);if(!f)return;if(f.fav)delete f.fav;else f.fav=true;save();b.textContent=f.fav?'★':'☆';b.closest('label').dataset.v=f.fav?'1':'0';pakai()};
    pakai();
  }
}
function one(t,v,fn){dlg(`<h2>${t}</h2><label>Judul</label><input id="f1" value="${esc(v)}">${btns()}`,()=>{const x=$('f1').value.trim();if(!x)return false;fn(x)})}
