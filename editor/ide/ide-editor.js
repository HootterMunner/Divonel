/* ═══ editor/ide/ide-editor.js — Main Editor: header (judul + status), sub-tab, perakit isi ═══
   Tugas: ideEditorHTML (header + sub-tab Teks/Kode/Properti + isi sesuai tipe berkas), ideEditorRender (pasang ke #ide-main
          + inisialisasi widget), ideSegar (segarkan turunan: pohon, status, panel info, live Play) tanpa render penuh.
   Larangan: isi tiap sub-tab ada di berkas sendiri (ide-teks.js, ide-kode.js, ide-properti.js, ide-aset.js); jangan
          menulis ratusan baris di sini. Header & tab di sini hanya markup.
   Dipanggil oleh: render() (tampilan.js), aksi-ide.js. Memakai: ide-data.js, ide-sidebar.js, ide-panel.js, vGuide (panduan.js). */

function ideStatusHTML(s,A){
  let ok=true,teks='';
  if(A.t==='p'){
    const p=P(s,A.id);if(!p)return '';
    ok=ideTersambungP(s,p);
    const m=ideBagianMasuk(s,p.id).length,k=(p.choices||[]).filter(c=>c.to).length;
    teks=ok?`Tersambung · ${p.start?'awal · ':''}${m} masuk · ${k} keluar`:'Belum tersambung';
  }else if(A.t==='f'){
    const f=ideAdaSkrip(s,A.id);if(!f)return '';
    ok=ideTersambungF(s,f);const md=mode(f),n=s.passages.filter(p=>terhubung(f,p)).length;
    teks=md==='tiap'?'Otomatis di semua bagian':md==='bersama'?'Fungsi bersama':ok?`Dipakai ${n} bagian`:'Belum tersambung';
  }else if(A.t==='a'&&A.id){
    const n=ideAsetDipakai(s,A.id).length;ok=ideTersambungA(s,A.id);teks=n?`Dipakai ${n} bagian`:ok?'Dipakai':'Belum dipakai';
  }else return '';
  return `<span class="ide-st ${ok?'ok':'no'}" id="ide-st" title="${esc(teks)}">${ok?'●':'⚠️'} <span class="lbl">${esc(teks)}</span></span>`;
}

function ideHeaderHTML(s,A){
  if(A.t==='g')return `<div class="ide-head"><div class="ti" style="font:700 18px Inter,system-ui,sans-serif;padding:4px 8px">📖 Panduan</div></div>`;
  let judul='',ro=false;
  if(A.t==='p'){const p=P(s,A.id);judul=p?p.title:''}
  else if(A.t==='f'){const f=ideAdaSkrip(s,A.id);judul=f?f.name:''}
  else if(A.t==='a'){judul=A.id||'Aset baru';ro=true}
  else if(A.t==='k'){judul=A.id;ro=true}
  const ikon=A.t==='p'?'📄':A.t==='f'?'&lt;/&gt;':A.t==='k'?'🗂':'🖼';
  const uji=A.t==='p'?`<button type="button" class="sm ide-uji-btn" data-a="ide-uji" data-id="${A.id}" title="Main langsung dari bagian ini" aria-label="Uji dari bagian ini">▶ Uji<span class="lbl"> dari sini</span></button>`:'';
  return `<div class="ide-head"><span style="font-size:18px">${ikon}</span><input class="ti" id="ide-ti" value="${esc(judul)}" ${ro?'readonly':''} aria-label="Judul berkas" data-tanpa-live autocomplete="off" spellcheck="false">${ideStatusHTML(s,A)}${uji}</div>`;
}

function ideTabsHTML(A){
  const ts=ideTabsUntuk(A.t);
  if(ts.length<2&&A.t!=='p'&&A.t!=='f')return ts.length?`<div class="ide-tabs"><button type="button" class="on" data-a="ide-tab" data-id="${ts[0]}">${IDE_TAB_LABEL[ts[0]]}</button></div>`:'';
  return `<div class="ide-tabs" role="tablist">`+ts.map(t=>`<button type="button" role="tab" data-a="ide-tab" data-id="${t}" class="${ideTab===t?'on':''}">${IDE_TAB_LABEL[t]}</button>`).join('')+`</div>`;
}

function ideKosongHTML(s){
  const w=s.passages.filter(p=>!ideTersambungP(s,p)).length;
  return `<div class="ide-body"><div class="ide-kosong"><b>${esc(s.title)}</b>`+
    `Pilih berkas di sidebar untuk mulai menulis, atau buat yang baru.`+
    `<div class="ide-row" style="justify-content:center;margin-top:16px"><button class="pr" data-a="ide-baru" data-id="cerita">+ Passage cerita</button><button data-a="ide-mulai">🚀 Cara membuat game</button><button data-a="ide-baru" data-id="bab">+ Bab</button><button data-a="ide-baru" data-id="kode">+ Passage kode</button></div>`+
    `<p class="ide-hint" style="margin-top:16px">${ideRingkasInfo(s)}${w?'':''}</p></div></div>`;
}

function ideEditorHTML(s){
  const A=ideValidasi(s);
  if(!A)return ideKosongHTML(s);
  let isi='';
  if(A.t==='g')isi=`<div class="ide-body"><div class="ide-wrap">${vGuide()}</div></div>`;
  else{
    let b='';
    if(A.t==='p'){const p=P(s,A.id);b=ideTab==='teks'?ideTeksHTML(s,p):ideTab==='kode'?ideKodePHTML(s,p):idePropHTML(s,'p',p)}
    else if(A.t==='f'){const f=ideAdaSkrip(s,A.id);b=ideTab==='kode'?ideKodeFHTML(s,f):idePropHTML(s,'f',f)}
    else if(A.t==='a')b=ideAsetHTML(s,A);
    else if(A.t==='k')b=ideKumpulanHTML(s,A);
    if(typeof hbChipsHTML==='function'&&((A.t==='p'&&(ideTab==='teks'||ideTab==='kode'))||(A.t==='f'&&ideTab==='kode')))b+=hbChipsHTML(s,A);
    isi=`<div class="ide-body" id="ide-body"><div class="ide-wrap${ideTab==='kode'||ideTab==='isi'?' lebar':''}">${b}</div></div>`;
  }
  return ideHeaderHTML(s,A)+ideTabsHTML(A)+isi;
}

/* Pasang editor ke #ide-main dan inisialisasi widget sesuai sub-tab. */
function ideEditorRender(){
  const s=S(),m=document.getElementById('ide-main');if(!s||!m)return;
  m.innerHTML=ideEditorHTML(s);
  const A=ideAktif;if(!A)return;
  if(A.t==='p'){
    if(ideTab==='teks')ideTeksPasang(s,P(s,A.id));
    else if(ideTab==='kode')ideKodePPasang(s,P(s,A.id));
    else{ideGambarPasang(s,P(s,A.id));ideAdeganPasang(s,P(s,A.id));ideSuaraPasang(s,P(s,A.id))}
  }else if(A.t==='f'){
    if(ideTab==='kode')ideKodeFPasang(s,ideAdaSkrip(s,A.id));
  }else if(A.t==='a')ideAsetPasang(s,A);
}

/* Segarkan semua turunan data tanpa render penuh. o.sidebar = bangun ulang sidebar (daftar tag berubah). */
function ideSegar(o){
  const s=S();if(!s)return;
  o=o||{};
  if(o.sidebar)ideSbRender();else ideTreeRender();
  const A=ideAktif,st=document.getElementById('ide-st');
  if(A&&st){const h=ideStatusHTML(s,A);if(h){const t=document.createElement('div');t.innerHTML=h;st.replaceWith(t.firstChild)}}
  if(typeof idePanelInfoRender==='function')idePanelInfoRender();
  if(typeof idePeriksaTunda==='function')idePeriksaTunda();
  const jd=document.querySelector('.tb-m .tb-jdl');if(jd&&A)jd.textContent=ideNamaBerkas(s,A);
  ideLive();
}

/* Kirim cerita terbaru ke Play (bila iframe ada), ditunda 400 ms. */
let _ideLiveT=null;
function ideLive(){
  clearTimeout(_ideLiveT);
  _ideLiveT=setTimeout(()=>{
    ideKirimPlay();
  },400);
}
/* Kirim cerita aktif ke iframe Play. Cerita beraset dikirim bersama gambar/suaranya (data URI), sebab iframe tidak membaca penyimpanan aset. */
async function ideKirimPlay(){
  const f=document.getElementById('play-iframe'),s=S();if(!f||!f.contentWindow||!s)return;
  let data=s;
  if(s.aset&&Object.keys(s.aset).length){inlineJanji.delete(s.id);await inlineSiap(s.id);if(S()!==s)return;data=denganInline(s)}
  data=ideUjiData(s,data);ideUjiBar();ideGalatPlay(data);
  f.contentWindow.postMessage({type:'LOAD_STORY',data},'*');
}
