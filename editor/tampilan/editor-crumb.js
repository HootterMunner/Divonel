/* ═══ editor/tampilan/editor-crumb.js — helper jalur bab + breadcrumb Editor ═══
   Mandiri. Memakai global: esc, edPath (tampilan.js).
   Dipakai oleh: editor-utama.js (vEd → edBreadcrumb). */

function chapterPath(s,cid){
  const path=[];let cur=cid,guard=0;
  while(cur&&guard++<50){
    const c=s.chapters.find(x=>x.id===cur);
    if(!c)break;
    path.unshift({id:c.id,title:c.title});
    cur=c.parent||null;
  }
  return path;
}

function edBreadcrumb(s){
  if(edPath===null)return `<span class="cur">Semua bab</span>`;
  const path=chapterPath(s,edPath);
  let h=`<button data-a="edpath" data-id="">Semua</button>`;
  path.forEach((c,i)=>{
    h+=`<span class="sep">/</span>`;
    if(i<path.length-1)h+=`<button data-a="edpath" data-id="${c.id}">${esc(c.title)}</button>`;
    else h+=`<span class="cur">${esc(c.title)}</span>`;
  });
  return h;
}
