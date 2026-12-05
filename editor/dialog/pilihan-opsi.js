/* ═══ editor/dialog/pilihan-opsi.js — pembantu <option> untuk dialog ═══
   cOpts, chapterParentOpts, tOpts, jalur, fOpts. Hanya fungsi murni (mengembalikan string HTML). */

/* Pilihan bab untuk dialog bagian — hierarki dengan indentasi. */
function cOpts(s,cur){
  const opts=[`<option value="">Tanpa bab</option>`];
  const walk=(pid, level)=>{
    s.chapters.filter(c=>(c.parent||null)===pid).forEach(c=>{
      opts.push(`<option value="${c.id}" ${c.id===cur?'selected':''}>${'— '.repeat(level)}${esc(c.title)}</option>`);
      walk(c.id, level+1);
    });
  };
  walk(null, 0);
  return opts.join('');
}
/* Pilihan induk bab — untuk dialog "Ubah bab". Menyembunyikan diri sendiri dan keturunannya (cegah siklus). */
function chapterParentOpts(s,selfId,cur){
  const opts=[`<option value="" ${!cur?'selected':''}>(tanpa induk)</option>`];
  const block=new Set([selfId]);
  let berubah=true;
  while(berubah){berubah=false;s.chapters.forEach(c=>{if(!block.has(c.id)&&c.parent&&block.has(c.parent)){block.add(c.id);berubah=true}})}
  const walk=(pid, level)=>{
    s.chapters.filter(c=>(c.parent||null)===pid).forEach(c=>{
      if(block.has(c.id))return;
      opts.push(`<option value="${c.id}" ${c.id===cur?'selected':''}>${'— '.repeat(level)}${esc(c.title)}</option>`);
      walk(c.id, level+1);
    });
  };
  walk(null, 0);
  return opts.join('');
}
function tOpts(s,from,cur){return `<option value="">— ujung buntu —</option>`+s.passages.filter(p=>p.id!==from).map(p=>{const c=s.chapters.find(x=>x.id===p.chapter);return `<option value="${p.id}" ${p.id===cur?'selected':''}>${esc(p.title)}${c?' ('+esc(c.title)+')':''}</option>`}).join('')}
function jalur(s,fid){const n=[];let f=(s.folders||[]).find(x=>x.id===fid),g=0;while(f&&g++<20){n.unshift(f.name);f=s.folders.find(x=>x.id===f.parent)}return n.join('/')}
function fOpts(s,cur){return `<option value="">(tanpa folder)</option>`+(s.folders||[]).map(f=>`<option value="${f.id}" ${f.id===cur?'selected':''}>${esc(jalur(s,f.id))}</option>`).join('')}
