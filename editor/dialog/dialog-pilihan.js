/* ═══ editor/dialog/dialog-pilihan.js — dialog pilihan cerita ═══
   rc (dialog pilihan), grab (baca isian ke tmp), labelTujuan.
   Tujuan tiap pilihan dipilih lewat pemilihBagian (pemilih-bagian.js), bukan <select>.
   Nilainya disimpan di <input type="hidden" class="cto"> supaya grab() tidak berubah. */
function labelTujuan(s,to){const p=to?P(s,to):null;if(!p)return '— ujung buntu — (ketuk untuk memilih tujuan)';const b=s.chapters.find(x=>x.id===p.chapter);return '→ '+p.title+(b?' ('+b.title+')':'')}
function rc(s,pid){
  $('dlg').innerHTML=`<h2>Pilihan cerita</h2><p class="sub">Dari: ${esc(P(s,pid).title)}</p><p class="sub">Syarat: punya kunci, emas >= 10. Efek: emas + 5; ambil kunci (pisahkan dengan ;)</p>`+(tmp.map((c,i)=>{const ada=c.to&&P(s,c.to)?c.to:null;return `<div class="card"><input class="ct" value="${esc(c.text)}" placeholder="Teks pilihan"><div class="tj"><input type="hidden" class="cto" value="${esc(ada||'')}"><button type="button" class="sm tjb" style="width:100%;text-align:left;margin-bottom:6px">${esc(labelTujuan(s,ada))}</button><div class="tjp" hidden></div></div><details${c.syarat||c.efek?' open':''}><summary>Syarat dan efek</summary><input class="cs" value="${esc(c.syarat||'')}" placeholder="Muncul jika… (contoh: punya kunci)"><input class="ce" value="${esc(c.efek||'')}" placeholder="Lalu ubah… (contoh: emas + 5; ambil kunci)"></details><button class="sm del" data-a="rmc" data-id="${i}">Hapus pilihan</button></div>`}).join('')||'<p class="sub">Belum ada pilihan.</p>')+`<button class="sm" data-a="addc" style="margin-bottom:14px">Tambah pilihan</button>`+btns();
  $('dlg').querySelectorAll('.tj').forEach(w=>{
    const hid=w.querySelector('.cto'),btn=w.querySelector('.tjb'),pan=w.querySelector('.tjp');let pb=null;
    btn.onclick=()=>{
      pan.hidden=!pan.hidden;if(pan.hidden)return;
      if(pb){pb.render();return}
      pb=pemilihBagian(pan,{s,tampil:p=>p.id!==pid,terpilih:()=>hid.value||null,tanpa:true,onPilih:id=>{hid.value=id||'';btn.textContent=labelTujuan(s,id);pan.hidden=true}});
    };
  });
}
function grab(){const t=[...D.querySelectorAll('.ct')],o=[...D.querySelectorAll('.cto')],cs=[...D.querySelectorAll('.cs')],ce=[...D.querySelectorAll('.ce')];tmp=t.map((x,i)=>({id:tmp[i]?.id||uid(),text:x.value,to:o[i].value||null,syarat:cs[i].value.trim(),efek:ce[i].value.trim()}))}
