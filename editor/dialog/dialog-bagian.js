/* ═══ editor/dialog/dialog-bagian.js — one(): dialog satu isian (judul) ═══
   Dipakai bab baru, passage baru, folder, ganti nama. Edit bagian/skrip sekarang inline di Main Editor (editor/ide/). */
function one(t,v,fn){dlg(`<h2>${t}</h2><label>Judul</label><input id="f1" value="${esc(v)}">${btns()}`,()=>{const x=$('f1').value.trim();if(!x)return false;fn(x)})}
