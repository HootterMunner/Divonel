/* ═══ editor/peta.js — Peta: state, vMap, drawMap, edgesHTML, folder — pecahan tampilan.js ═══ */

let view={x:20,y:20,k:1},drag=null,conn=false,pend=null,lastTap={},pinch=null,mapPath=null;
let selectMode=false, selectIds=new Set(), hapusLanjut=null;
const viewPerLevel=new Map();
function vMap(s){
  const sub=mapPath?`<button type="button" class="sm" data-a="ncs" data-id="${mapPath}">+ Sub-bab</button>`:`<button type="button" class="sm" data-a="nc">+ Bab</button>`;
  const top=`<div class="peta-top"><div class="peta-crumb-wrap${mapPath?'':' akar'}"><div class="peta-crumb">${petaCrumb(s)}</div></div><div class="peta-acts"><div class="row" id="mtb"></div><button type="button" class="sm" data-a="mnp">+ Bagian</button>${sub}<button type="button" class="sm" data-a="ide-baru" data-id="kumpulan">+ Kumpulan</button><button type="button" class="sm" data-a="cari">🔍 Cari</button><button type="button" class="sm${selectMode?' on':''}" data-a="selmode">☑ Pilih</button><button type="button" class="sm al-tbl" id="al-tbl" data-a="alur" hidden></button></div></div>`;
  if(!s.passages.length && !s.chapters.length)return `<div id="peta-host">${top}${empty('Peta kosong','Buat bagian cerita untuk melihatnya di sini.',`<button class="pr" data-a="mnp">Tambah bagian</button>`)}</div>`;
  const {folders,nodes}=containersAt(s,mapPath);
  const help = mapPath && !folders.length && !nodes.length ?
  'Folder ini kosong. Tekan + Bagian atau + Sub-bab di atas.' :
  'Geser latar untuk menggeser, scroll/cubit untuk zoom. Ketuk folder untuk masuk. Ketuk 2x node untuk membuka di Editor. Menyambung: ketuk 2x, tahan, lalu geser ke node/folder tujuan.';
  return `<div id="peta-host">${top}`+
    `<div class="mapw"><svg id="msv"><defs><pattern id="gr" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" style="fill:var(--line)"/></pattern><marker id="ma" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#A3A3A3"/></marker><marker id="mb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3B82F6"/></marker></defs><rect width="100%" height="100%" fill="url(#gr)"/><g id="mg"><g id="eg"></g><g id="ng"></g></g><rect id="srect" class="selrect" x="0" y="0" width="0" height="0" visibility="hidden"/></svg></div>`+
    `<p class="peta-help sub" style="margin:0;padding:6px 12px;flex:none">${help}</p></div>`;
}

/* ╔══════════════════════════════════════════════════════════╗
   ║ AWAL — Helper navigasi Peta folder (Langkah 3c)          ║
   ║ Letak: tepat setelah function vMap                       ║
   ╚══════════════════════════════════════════════════════════╝ */
function containersAt(s, level){
  if (level === null || level === undefined) {
    return {folders: s.chapters.filter(c => !(c.parent || null)), nodes: s.passages.filter(p => !(p.chapter || null))};
  }
  return {folders: s.chapters.filter(c => (c.parent || null) === level), nodes: s.passages.filter(p => (p.chapter || null) === level)};
}

function containerOf(s, p, level){
  if (level !== null && level !== undefined && p.chapter === level) return p.id;
  return p.chapter || p.id;
}

function petaCrumb(s){
  const path = [];
  let cur = mapPath;
  while (cur) {
    const c = s.chapters.find(x => x.id === cur);
    if (!c) break;
    path.unshift({id: c.id, title: c.title});
    cur = c.parent || null;
  }
  let h = `<button data-a="mapnav" data-id="">Peta</button>`;
  path.forEach((c, i) => {
    h += `<span class="sep">/</span>`;
    if (i < path.length - 1) h += `<button data-a="mapnav" data-id="${c.id}">${esc(c.title)}</button>`;
    else h += `<span class="cur">${esc(c.title)}</span>`;
  });
  return h;
}

function masukFolder(s, cid){
  const newPath = cid || null;
  if (newPath === mapPath) return;
  if (newPath && !s.chapters.find(c => c.id === newPath)) return;
  viewPerLevel.set(mapPath || 'root', {...view});
  mapPath = newPath;
  view = viewPerLevel.get(mapPath || 'root') || {x:20, y:20, k:1};
  sel = null;
selectMode = false;
selectIds.clear();
/* Langkah 3d: dorong history supaya tombol Back browser naik satu level, bukan keluar. */
history.pushState({ mapPath: newPath }, '');
}

/* ╔══════════════════════════════════════════════════════════╗
   ║ findFreeSpot — cari posisi kosong di level peta (3d)     ║
   ║ Dipakai oleh drawMap, case 'mnp', case 'ncs' agar        ║
   ║ node/folder baru tidak menumpuk dengan yang sudah ada.   ║
   ╚══════════════════════════════════════════════════════════╝ */
function findFreeSpot(s, level, preferX, preferY){
  let x = preferX, y = preferY, tries = 0;
  const used = () => {
    const all = [
      ...s.chapters.filter(c => (c.parent || null) === level && c.x != null && c.y != null),
      ...s.passages.filter(p => (p.chapter || null) === level && p.x != null && p.y != null)
    ];
    return all.some(o => Math.abs(o.x - x) < 180 && Math.abs(o.y - y) < 100);
  };
  while (used() && tries < 60) {
    y += 110;
    if (tries % 5 === 4) { y = preferY; x += 200; }
    tries++;
  }
  return {x, y};
}
/* ╚══════════════════════════════════════════════════════════╝ */
/* ╔══════════════════════════════════════════════════════════╗
   ║ AWAL — Peta folder-bab (Langkah 3b)                      ║
   ║ clipBox: hitung titik potong garis dari pusat kotak.     ║
   ║ edgesHTML: gambar garis antar-container (folder/node).   ║
   ║ drawMap: render folder bab + passage tanpa bab.          ║
   ╚══════════════════════════════════════════════════════════╝ */
function clipBox(cx,cy,hw,hh,ux,uy,pad){
  const t = Math.min(hw/(Math.abs(ux)||1e-9), hh/(Math.abs(uy)||1e-9));
  const l = Math.hypot(ux,uy) || 1;
  return [cx + ux*t + ux/l*pad, cy + uy*t + uy/l*pad];
}

function edgesHTML(s, level){
  const {folders, nodes} = containersAt(s, level);
  const visible = new Set();
  const elMap = new Map();
  folders.forEach(c => {visible.add(c.id); elMap.set(c.id, {type:'folder', el:c})});
  nodes.forEach(p => {visible.add(p.id); elMap.set(p.id, {type:'node', el:p})});

  const buckets = new Map();
  s.passages.forEach(p => {
    const srcC = containerOf(s, p, level);
    if (!visible.has(srcC)) return;
    if (!p.choices) return;
    p.choices.forEach(ch => {
      if (!ch.to) return;
      const tgt = s.passages.find(x => x.id === ch.to);
      if (!tgt) return;
      const dstC = containerOf(s, tgt, level);
      if (!visible.has(dstC)) return;
      if (srcC === dstC) return;
      const key = srcC + '>' + dstC;
      if (!buckets.has(key)) buckets.set(key, {src: srcC, dst: dstC, count: 0});
      buckets.get(key).count++;
    });
  });

  let out = '';
  buckets.forEach(({src, dst, count}) => {
    const sInfo = elMap.get(src), dInfo = elMap.get(dst);
    if (!sInfo || !dInfo) return;
    const sEl = sInfo.el, dEl = dInfo.el;
    if (sEl.x == null || sEl.y == null || dEl.x == null || dEl.y == null) return;
    const sw = sInfo.type === 'folder' ? 160 : 140;
    const sh = sInfo.type === 'folder' ? 88 : 70;
    const dw = dInfo.type === 'folder' ? 160 : 140;
    const dh = dInfo.type === 'folder' ? 88 : 70;
    const scx = sEl.x + sw/2, scy = sEl.y + sh/2;
    const dcx = dEl.x + dw/2, dcy = dEl.y + dh/2;
    const dx = dcx - scx, dy = dcy - scy, len = Math.hypot(dx, dy);
    if (!len) return;
    const midx = (scx + dcx)/2 - dy/len*28;
    const midy = (scy + dcy)/2 + dx/len*28;
    const [sx, sy] = clipBox(scx, scy, sw/2, sh/2, midx-scx, midy-scy, 0);
    const [ex, ey] = clipBox(dcx, dcy, dw/2, dh/2, midx-dcx, midy-dcy, 5);
    const hl = sel && (sel === src || sel === dst);
    out += `<path d="M${sx} ${sy} Q${midx} ${midy} ${ex} ${ey}" fill="none" stroke="${hl?'#3B82F6':'#A3A3A3'}" stroke-width="${hl?2.5:1.5}" marker-end="url(#${hl?'mb':'ma'})"/>`;
    if (count > 1) {
      out += `<g transform="translate(${midx} ${midy})"><circle r="9" fill="${hl?'#3B82F6':'#A3A3A3'}" stroke="var(--card)" stroke-width="2"/><text y="4" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${count}</text></g>`;
    }
  });
  return out+edgesKodeHTML(s, level)+edgesKmHTML(s, level);
}

const applyView=()=>$('mg')&&$('mg').setAttribute('transform',`translate(${view.x} ${view.y}) scale(${view.k})`);

function drawMap(){
  const s=S();if(!s||docView!=='map'||!$('mg'))return;
  if(mapPath && !s.chapters.find(c => c.id === mapPath)){mapPath = null; view = {x:20, y:20, k:1};}

  const {folders, nodes} = containersAt(s, mapPath);

  folders.forEach((c,i) => {
    if(c.x==null||c.y==null){
      const spot = findFreeSpot(s, mapPath, 30+(i%3)*220, 30+Math.floor(i/3)*140);
      c.x = spot.x; c.y = spot.y;
    }
  });
  nodes.forEach((p,i) => {
    if(p.x==null||p.y==null){
      const spot = findFreeSpot(s, mapPath, 30+(i%3)*200, 30+Math.floor(i/3)*120);
      p.x = spot.x; p.y = spot.y;
    }
  });

  const kodeFs = kodeDiLevel(s, nodes);
  kodePosisi(s, nodes, kodeFs);
  const al = alurCerita(s);
  let n='';
  folders.forEach(c => {
    const ps = s.passages.filter(p => p.chapter === c.id).length;
    const sub = s.chapters.filter(x => x.parent === c.id).length;
    const t = c.title.length > 14 ? c.title.slice(0,13)+'…' : c.title;
    const dalam = turunanFolder(s.chapters, c.id), kena = s.passages.filter(p => dalam.has(p.chapter)).map(p => alurJenis(al, p.id)[0]).filter(Boolean);
    const lbg = kena.length ? alurLencana(ALUR_JENIS.find(j => kena.includes(j)), 156, 4, kena.length) : '';
    n += `<g class="nd folder${sel===c.id?' on':''}${selectIds.has(c.id)?' sel':''}" data-id="${c.id}" transform="translate(${c.x} ${c.y})"><rect width="160" height="88" rx="14"/><text x="14" y="46" style="font-size:22px">📁</text><text x="46" y="30" class="t1">${esc(t)}</text><text x="46" y="52" class="t2">${ps} bagian${sub?` · ${sub} sub`:''}</text>${lbg}</g>`;
  });
  nodes.forEach(p => {
    const inn = s.passages.reduce((k,x) => k + x.choices.filter(c => c.to === p.id).length, 0);
    const t = p.title.length > 17 ? p.title.slice(0,16)+'…' : p.title;
    const j = alurJenis(al, p.id)[0] || '';
    const ket = j ? (j==='buntu'?'■ ':'⚠ ')+ALUR_LABEL[j] : `${p.choices.length} keluar · ${inn} masuk`;
    n += `<g class="nd${p.start?' st':''}${sel===p.id?' on':''}${selectIds.has(p.id)?' sel':''}${j?' al-'+j:''}" data-id="${p.id}" transform="translate(${p.x} ${p.y})"><rect width="140" height="70" rx="12"${ideWarna(p)?` style="stroke:${ideWarna(p)};stroke-width:2.5;fill:${ideWarna(p)}26"`:''}/><text x="12" y="30" class="t1">${esc(t)}</text><text x="12" y="52" class="t2">${ket}</text>${p.start?'<text x="118" y="18" class="stt">★</text>':''}${j?alurLencana(j,138,2):''}</g>`;
  });

  n += kodeNodesHTML(s, nodes, kodeFs);
  let kmI=[];try{kmI=kmPetaInfo(s, mapPath, nodes, kodeFs).info}catch(e){kmInfo=null}
  n += kmNodesHTML(kmI, sel);
  $('eg').innerHTML = edgesHTML(s, mapPath);
  $('ng').innerHTML = n;
  applyView();

  // Tombol + Bagian/+ Sub-bab/Cari/Pilih ada di vMap (peta-top). Di sini hanya aksi untuk yang dipilih.
  // TIDAK ada tombol Fit/pusatkan (dihapus total: navigasi cukup pan + zoom).
  let tb = '';
  if (selectMode) {
    tb += `<button class="sm" data-a="selmode">✕ Batal</button>`;
    tb += `<button class="sm" data-a="selall">Pilih Semua</button>`;
    if (selectIds.size > 0) tb += `<button class="sm del" data-a="seldel">Hapus (${selectIds.size})</button>`;
  } else if (sel && nodes.some(x => x.id === sel)) {
    tb += `<button class="sm" data-a="ep" data-id="${sel}">Buka di Editor</button><button class="sm" data-a="ide-peta-sambung" data-id="${sel}">+ Tersambung</button><button class="sm" data-a="ide-uji" data-id="${sel}">▶ Uji dari sini</button>`;
    if (alurBisaAkhir(al, sel)) tb += `<button class="sm" data-a="ide-akhir" data-id="${sel}">✓ Memang akhir</button>`;
  } else if (sel && kodeFs.some(f => f.id === sel)) {
    tb += `<button class="sm" data-a="es" data-id="${sel}">Buka skrip</button>`;
  } else if (sel && sel.startsWith('km:')) {
    tb += `<button class="sm" data-a="ide-km-peta" data-id="${esc(sel.slice(3))}">Buka Kumpulan</button>`;
  }
  const mtb = $('mtb');
  if(mtb) mtb.innerHTML = tb;
  const tbl = $('al-tbl');
  if(tbl){const jml = alurJumlah(s, al);tbl.hidden = !jml;tbl.textContent = '⚠ Alur ('+jml+')';}
}
/* Geser Peta seperlunya agar simpul bagian ini terlihat (dipakai sesudah membuat bagian tersambung). */
function petaTampakkan(p){
  const r=$('msv')&&$('msv').getBoundingClientRect();if(!r||p.x==null||p.y==null)return;
  const x=view.x+p.x*view.k,y=view.y+p.y*view.k,w=140*view.k,h=70*view.k;
  if(x<8||x+w>r.width-8||y<8||y+h>r.height-110){view.x=r.width/2-(p.x+70)*view.k;view.y=r.height/2-(p.y+35)*view.k;applyView()}
}
/* ╚══════════════════════════════════════════════════════════╝ */
