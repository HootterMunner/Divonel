/* ═══ editor/tampilan/editor-utama.js — vEd: perakit tampilan Editor ═══
   Hanya merakit: sidebar + breadcrumb + isi. Hanya boleh ada SATU vEd di seluruh proyek.
   Memakai: sidebarHTML (editor-sidebar.js), edBreadcrumb (editor-crumb.js),
            edRoot/edInside (editor-isi.js); state edPath, laci (tampilan.js).
   Dipanggil oleh: render() di tampilan.js. */

function vEd(s){
  if(edPath!==null&&!s.chapters.find(x=>x.id===edPath))edPath=null;
  const body = edPath===null ? edRoot(s) : edInside(s, edPath);
  return `<div class="ed-wrap">`+
  `<aside class="ed-side${laci?' open':''}" id="edside">${sidebarHTML(s)}</aside>`+
  `${laci?'<div class="ed-scrim" data-a="laci"></div>':''}`+
  `<div class="ed-main">`+
         `<div class="ed-bar">` +
    `<div class="crumb">${edBreadcrumb(s)}</div>` +
    `</div>` +
    body +
    `</div>` +
  `</div>`;
}
