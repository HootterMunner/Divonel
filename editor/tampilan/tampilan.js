/* ═══ editor/tampilan/tampilan.js — state UI global + render() ═══
   State: diPustaka, docView ('main'|'map'), sel, laci, more, riwayat bagian (recentStore). render() memilih Pustaka atau
   rangka IDE (ide/ide-panel.js: ideRender). State IDE (berkas aktif, tab, panel) ada di ide/ide-data.js. */
let diPustaka=true, docView='main', sel=null, hist=[], tmp=[], cur=null;
let sidebarBuka = true;
/* ╔═══ AWAL FUNGSI recentStore (riwayat passage) ═══╗
   Simpan 12 ID terakhir, tampil 4 di dialogCari.
   Per-cerita: localStorage "cerita.recent.<storyId>".
   ═══════════════════════════════════════════════════ */
let recentCache = { _sid: null, interacted: [], searched: [] };
function recentKey(sid){ return 'cerita.recent.' + sid; }
function recentLoad(sid){
  if(!sid) return;
  if(recentCache._sid === sid) return;
  try{
    const raw = localStorage.getItem(recentKey(sid));
    if(raw){
      const j = JSON.parse(raw);
      recentCache = { _sid: sid,
        interacted: Array.isArray(j.i)?j.i:[],
        searched:   Array.isArray(j.s)?j.s:[] };
      return;
    }
  }catch(_){}
  recentCache = { _sid: sid, interacted: [], searched: [] };
}
function recentSave(){
  if(!recentCache._sid) return;
  try{ localStorage.setItem(recentKey(recentCache._sid),
    JSON.stringify({ i: recentCache.interacted, s: recentCache.searched })); }catch(_){}
}
function recentPush(kind, sid, pid){
  if(!sid || !pid) return;
  recentLoad(sid);
  const arr = kind==='s' ? recentCache.searched : recentCache.interacted;
  const i = arr.indexOf(pid);
  if(i !== -1) arr.splice(i, 1);
  arr.unshift(pid);
  if(arr.length > 12) arr.length = 12;
  recentSave();
}
function recentClean(s, list){
  const ids = new Set(s.passages.map(p => p.id));
  return list.filter(id => ids.has(id));
}
/* ╚═══ AKHIR FUNGSI recentStore ═══╝ */

let laci=false; /* HP: drawer sidebar terbuka? */
let more={};
const btns=(ok='Simpan')=>`<div class="row" style="justify-content:flex-end"><button data-a="dx">Batal</button><button class="pr" data-a="ds">${ok}</button></div>`;

function render(){
  $('nav').innerHTML = ideTopbarHTML();
  const s = S(), app = $('app');
  if(diPustaka){
    app.className = ''; app.dataset.ide = '';
    app.innerHTML = vLib();
    return;
  }
  if(!s){
    app.className = ''; app.dataset.ide = '';
    app.innerHTML = head('Belum ada cerita','Pilih atau buat cerita di Pustaka.')+empty('Tidak ada cerita dipilih','',`<button class="pr" data-a="pustaka">Ke Pustaka</button>`);
    return;
  }
  ideRender(s);
}
