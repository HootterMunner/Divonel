/* ═══ editor/ide/ide-teks.js — sub-tab Teks/Cerita: editor WYSIWYG + pilihan (choices) ═══
   Tugas: toolbar Rich Text (tebal, miring, garis bawah, judul, daftar, kutipan, tautan, gambar URL), serialisasi DOM →
          isi bagian (p.content tetap string HTML+baris baru, kompatibel dengan Play), editor pilihan inline
          (teks, tujuan lewat pemilihBagian, syarat, efek + validasi parseSyarat/parseEfek).
   Larangan: tidak menyimpan ke db selain p.content & p.choices; tidak memanggil render() penuh saat mengetik.
   Dipanggil oleh: ide-editor.js (ideTeksHTML/ideTeksPasang), aksi-ide.js (ideFmt, aksi pilihan). */

let ideRange=null;       /* seleksi terakhir di #wys (untuk toolbar/menu Format & dialog) */
let _ideSimT=null;

/* ── Serialisasi: DOM contenteditable → string isi bagian ──
   Teks biasa tetap teks dengan "\n" (Play memakai white-space:pre-wrap); hanya tag format yang dipertahankan. */
function ideWysKeTeks(root){
  let out='',tunda=false,blokAkhir=false;
  const BLOK_RAPAT=new Set(['UL','OL','H2','H3','BLOCKQUOTE']);
  const KEEP=new Set(['B','STRONG','I','EM','U','A','IMG']);
  const e=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const emit=str=>{
    if(tunda){if(out&&!out.endsWith('\n')&&!blokAkhir)out+='\n';tunda=false}
    out+=str;blokAkhir=false;
  };
  const tag=n=>n.tagName.toLowerCase().replace('strong','b').replace('em','i');
  const attr=n=>{
    if(n.tagName==='A'){const h=n.getAttribute('href')||'';return /^(https?:|mailto:)/i.test(h)?` href="${h.replace(/"/g,'&quot;')}"`:''}
    if(n.tagName==='IMG'){const h=n.getAttribute('src')||'';return /^https?:/i.test(h)?` src="${h.replace(/"/g,'&quot;')}"`:''}
    return '';
  };
  const walk=n=>{
    if(n.nodeType===3){emit(e(n.nodeValue.replace(/ /g,' ')));return}
    if(n.nodeType!==1)return;
    const T=n.tagName;
    if(T==='BR'){out+='\n';tunda=false;blokAkhir=false;return}
    if(T==='DIV'||T==='P'){
      if(out&&!out.endsWith('\n')&&!blokAkhir)out+='\n';
      tunda=false;
      n.childNodes.forEach(walk);
      tunda=true;return;
    }
    if(BLOK_RAPAT.has(T)){
      const t=T.toLowerCase();
      tunda=false;out+=`<${t}>`;blokAkhir=false;
      if(T==='UL'||T==='OL')n.childNodes.forEach(c=>{if(c.nodeType===1&&c.tagName==='LI')walkLi(c)});
      else n.childNodes.forEach(walk);
      out+=`</${t}>`;blokAkhir=true;tunda=false;return;
    }
    if(KEEP.has(T)){
      if(T==='IMG'){emit(attr(n)?`<img${attr(n)}>`:'');return}
      const t=tag(n);emit(`<${t}${attr(n)}>`);n.childNodes.forEach(walk);out+=`</${t}>`;return;
    }
    n.childNodes.forEach(walk); /* tag tak dikenal (span, font, dll): buang pembungkus, simpan isi */
  };
  const walkLi=n=>{
    out+='<li>';blokAkhir=false;tunda=false;
    n.childNodes.forEach(c=>{if(c.nodeType===1&&c.tagName==='BR')return;walk(c)});
    out+='</li>';
  };
  root.childNodes.forEach(walk);
  return out.replace(/\n+$/,'');
}

/* ── Simpan isi editor ke p.content (sinkron), save() ditunda ── */
function ideWysSimpan(){
  const s=S(),A=ideAktif,w=document.getElementById('wys');
  if(!s||!A||A.t!=='p'||!w)return;
  const p=P(s,A.id);if(!p)return;
  p.content=ideWysKeTeks(w);
  clearTimeout(_ideSimT);_ideSimT=setTimeout(()=>{save();ideLive()},300);
}

/* ── Toolbar ── */
function ideToolbarHTML(){
  const b=(c,l,t)=>`<button type="button" data-a="fmt" data-id="${c}" title="${t}" aria-label="${t}">${l}</button>`;
  return `<div class="wys-tb" role="toolbar" aria-label="Format teks">`+
    b('bold','<b>B</b>','Tebal (Ctrl+B)')+b('italic','<i>I</i>','Miring (Ctrl+I)')+b('underline','<u>U</u>','Garis bawah (Ctrl+U)')+
    `<span class="sp"></span>`+b('h2','H2','Judul')+b('h3','H3','Sub-judul')+b('quote','❝','Kutipan')+
    `<span class="sp"></span>`+b('ul','•&nbsp;List','Daftar poin')+b('ol','1.&nbsp;List','Daftar angka')+
    `<span class="sp"></span>`+b('link','🔗','Tautan')+b('img','🖼','Gambar (URL)')+b('clear','⌫','Bersihkan format')+
    `<span class="sp"></span>`+b('undo','↶','Urungkan')+b('redo','↷','Ulangi')+`</div>`;
}

/* Jalankan perintah format pada #wys. cmd: bold|italic|underline|h2|h3|quote|ul|ol|clear|undo|redo|link:<url>|img:<url> */
function ideFmt(cmd){
  const w=document.getElementById('wys');if(!w)return;
  w.focus();
  if(ideRange){const sl=window.getSelection();sl.removeAllRanges();sl.addRange(ideRange)}
  const ex=(c,v)=>document.execCommand(c,false,v);
  if(cmd==='bold')ex('bold');
  else if(cmd==='italic')ex('italic');
  else if(cmd==='underline')ex('underline');
  else if(cmd==='ul')ex('insertUnorderedList');
  else if(cmd==='ol')ex('insertOrderedList');
  else if(cmd==='undo')ex('undo');
  else if(cmd==='redo')ex('redo');
  else if(cmd==='clear'){ex('removeFormat');ex('formatBlock','div')}
  else if(cmd==='h2'||cmd==='h3'||cmd==='quote'){
    const tg=cmd==='quote'?'blockquote':cmd,sl=window.getSelection();
    let n=sl.anchorNode;while(n&&n!==w&&!(n.nodeType===1&&/^(H2|H3|BLOCKQUOTE)$/.test(n.tagName)))n=n.parentNode;
    const sudah=n&&n!==w&&n.tagName.toLowerCase()===tg;
    ex('formatBlock',sudah?'div':tg);
  }else if(cmd.startsWith('link:')){const u=cmd.slice(5);if(/^(https?:|mailto:)/i.test(u))ex('createLink',u)}
  else if(cmd.startsWith('img:')){const u=cmd.slice(4);if(/^https?:/i.test(u))ex('insertImage',u)}
  ideWysSimpan();
}

/* Dialog URL (tautan / gambar). Seleksi disimpan di ideRange sebelum dialog membuka. */
function ideFmtDialog(jenis){
  const w=document.getElementById('wys');if(!w)return;
  const sl=window.getSelection();
  if(sl.rangeCount&&w.contains(sl.anchorNode))ideRange=sl.getRangeAt(0).cloneRange();
  dlg(`<h2>${jenis==='img'?'Sisipkan gambar':'Tambah tautan'}</h2><label>Alamat (https://…)</label><input id="f1" placeholder="https://" autocapitalize="off" spellcheck="false">${btns('Sisipkan')}`,()=>{
    const u=$('f1').value.trim();
    if(!/^(https?:|mailto:)/i.test(u)||(jenis==='img'&&!/^https?:/i.test(u))){warn('Alamat harus diawali https:// (atau mailto: untuk tautan).');return false}
    setTimeout(()=>ideFmt((jenis==='img'?'img:':'link:')+u),0);
  });
}

/* ── Pilihan (choices) ── */
function ideLabelTujuan(s,to){
  const p=to?P(s,to):null;
  if(!p)return '— ujung buntu — (ketuk untuk memilih tujuan)';
  const b=s.chapters.find(x=>x.id===p.chapter);
  return '→ '+p.title+(b?' ('+b.title+')':'');
}
function idePilGalat(s,c){
  try{const kn=collectKnown(s),ids=titleIds(s);parseSyarat(c.syarat,kn);parseEfek(c.efek,kn,ids)}catch(e){return e.message}
  return '';
}
function idePilHTML(s,p){
  if(!p.choices.length)return `<p class="ide-hint">Belum ada pilihan. Bagian tanpa pilihan menjadi akhir cerita.</p>`;
  return p.choices.map((c,i)=>{
    const g=idePilGalat(s,c);
    return `<div class="pil" data-i="${i}"><div class="pil-top"><span class="pil-n">${i+1}</span>`+
      `<input class="pil-t" data-i="${i}" data-tanpa-live value="${esc(c.text)}" placeholder="Teks pilihan" autocomplete="off">`+
      `<button type="button" class="sm del" data-a="ide-pil-hapus" data-id="${i}" aria-label="Hapus pilihan">✕</button></div>`+
      `<div class="pil-to"><button type="button" class="tjb" data-a="ide-pil-tujuan" data-id="${i}">${esc(ideLabelTujuan(s,c.to))}</button>`+
      `<button type="button" class="sm" data-a="ide-pil-baru" data-id="${i}" title="Buat bagian tujuan baru">+ Bagian</button></div>`+
      `<div class="tjp" hidden></div>`+
      `<details${c.syarat||c.efek||g?' open':''}><summary>Syarat dan efek</summary>`+
      `<input class="pil-s" data-i="${i}" data-tanpa-live value="${esc(c.syarat||'')}" placeholder="Syarat: punya kunci, emas >= 10" autocomplete="off">`+
      `<input class="pil-e" data-i="${i}" data-tanpa-live value="${esc(c.efek||'')}" placeholder="Efek: emas + 5; ambil kunci" autocomplete="off">`+
      `<div class="ide-err" data-gl="${i}">${esc(g)}</div></details></div>`;
  }).join('');
}
function idePilSegar(){
  const s=S(),A=ideAktif,h=document.getElementById('ide-pils');if(!s||!A||!h)return;
  const p=P(s,A.id);if(!p)return;
  h.innerHTML=idePilHTML(s,p);
}

function ideTeksHTML(s,p){
  return ideToolbarHTML()+
    `<div id="wys" class="wys" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Isi cerita" data-ph="Tulis ceritamu di sini…" spellcheck="true"></div>`+
    `<div class="ide-sec"><span>Pilihan</span><button type="button" class="sm" data-a="ide-pil-tambah">+ Pilihan</button></div>`+
    `<p class="ide-hint">Pembaca memilih salah satu pilihan untuk berpindah bagian. Syarat dan efek memakai bahasa skrip (lihat Panduan).</p>`+
    `<div id="ide-pils">${idePilHTML(s,p)}</div>`+
    `<details class="masuk"${p.masuk?' open':''}><summary>Saat bagian ini dibuka (efek otomatis)</summary>`+
    `<input id="ide-masuk" data-tanpa-live value="${esc(p.masuk||'')}" placeholder="Efek: nyawa - 1; ambil kunci" autocomplete="off">`+
    `<div class="ide-err" id="ide-masuk-g">${esc(ideMasukGalat(s,p))}</div></details>`;
}
function ideMasukGalat(s,p){try{parseEfek(p.masuk||'',collectKnown(s),titleIds(s))}catch(e){return e.message}return ''}
function ideTeksPasang(s,p){
  const w=document.getElementById('wys');if(!w||!p)return;
  w.innerHTML=sanitizeHTML(p.content||'');
}

/* ── Pendengar global untuk sub-tab Teks (delegasi; dipasang sekali) ── */
document.addEventListener('selectionchange',()=>{
  const w=document.getElementById('wys'),sl=window.getSelection();
  if(w&&sl.rangeCount&&w.contains(sl.anchorNode))ideRange=sl.getRangeAt(0).cloneRange();
});
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.closest)return;
  if(t.id==='wys'){ideWysSimpan();return}
  const s=S(),A=ideAktif;if(!s||!A||A.t!=='p')return;
  const p=P(s,A.id);if(!p)return;
  if(t.id==='ide-masuk'){p.masuk=t.value.trim();const g=document.getElementById('ide-masuk-g');if(g)g.textContent=ideMasukGalat(s,p);clearTimeout(_ideSimT);_ideSimT=setTimeout(()=>{save();ideLive()},300);return}
  if(t.classList.contains('pil-t')||t.classList.contains('pil-s')||t.classList.contains('pil-e')){
    const i=+t.dataset.i,c=p.choices[i];if(!c)return;
    if(t.classList.contains('pil-t'))c.text=t.value;
    else if(t.classList.contains('pil-s'))c.syarat=t.value.trim();
    else c.efek=t.value.trim();
    const g=document.querySelector(`[data-gl="${i}"]`);if(g)g.textContent=idePilGalat(s,c);
    clearTimeout(_ideSimT);_ideSimT=setTimeout(()=>{save();ideLive()},300);
  }
});
/* Teks pilihan kosong → isi dengan judul tujuan saat kehilangan fokus. */
document.addEventListener('focusout',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('pil-t'))return;
  const s=S(),A=ideAktif;if(!s||!A||A.t!=='p')return;
  const p=P(s,A.id),c=p&&p.choices[+t.dataset.i];if(!c)return;
  if(!t.value.trim()&&c.to&&P(s,c.to)){c.text=P(s,c.to).title;t.value=c.text;save()}
});
/* Tempel sebagai teks biasa (tanpa gaya dari situs lain). */
document.addEventListener('paste',e=>{
  const t=e.target;if(!t||t.id!=='wys')return;
  e.preventDefault();
  const x=(e.clipboardData||window.clipboardData).getData('text/plain');
  document.execCommand('insertText',false,x);
});
