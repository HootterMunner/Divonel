/* ═══ editor/ide/ide-kode.js — editor kode (sorot sintaks) + sub-tab Kode untuk bagian dan skrip ═══
   Tugas: ideKodeEditor (textarea + lapisan sorot, nomor baris, Tab/Enter pintar; tanpa dependensi, jalan offline),
          Dual-Layer di bagian cerita (kode khusus bagian = skrip milik-bagian f.milik + "Panggil Passage Kode"),
          sub-tab Kode skrip (kode + daftar bagian pemakai).
   Format kode (sama dengan skrip lama): aturan DSL di atas; baris `css` memulai CSS; baris `js` memulai JavaScript.
   Larangan: tidak memakai CodeMirror/Monaco (situs statis tanpa bundler: PETA.md bagian 4). Tidak mengubah mesin.
   Dipanggil oleh: ide-editor.js. Memakai: pisah/pustaka/parseKode/collectKnown/titleIds (player/*), pemilihBagian. */

/* ── Sorot sintaks ── */
const IDE_KW_DSL=new Set(['if','else','selama','ulang','kali','teks','pergi','ke','punya','ambil','buang','function','daftar','dan','atau','tidak','return','acak','acakBerbobot']);
const IDE_KW_JS=new Set(['const','let','var','function','return','if','else','for','while','do','break','continue','new','this','true','false','null','undefined','switch','case','default','typeof','of','in','try','catch','throw']);
const _e=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function ideTok(ln,re,kelas){
  let o='',i=0,m;re.lastIndex=0;
  while((m=re.exec(ln))){
    if(m.index>i)o+=_e(ln.slice(i,m.index));
    const k=kelas(m);
    o+=k?`<span class="${k}">${_e(m[0])}</span>`:_e(m[0]);
    i=m.index+m[0].length;
    if(m[0]==='')re.lastIndex++;
  }
  return o+_e(ln.slice(i));
}
const IDE_RE_DSL=/(\/\/.*$)|("(?:[^"\\]|\\.)*"?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w.]*)/g;
const IDE_RE_JS=/(\/\/.*$|\/\*.*?(?:\*\/|$))|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`(?:[^`\\]|\\.)*`?)|(\b\d+(?:\.\d+)?\b)|(\bg\.[A-Za-z_]\w*)|([A-Za-z_$][\w$]*)/g;
const IDE_RE_CSS=/(\/\*.*?(?:\*\/|$))|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(-?\b\d+(?:\.\d+)?(?:px|em|rem|%|s|ms|vh|vw)?\b)|([a-z-]+)(?=\s*:)|(#[0-9a-fA-F]{3,8}\b)/g;
function ideKodeSorot(txt){
  let sek='dsl';const out=[];
  for(const ln of String(txt).split('\n')){
    if(/^[ \t]*js[ \t]*$/.test(ln)&&sek!=='js'){sek='js';out.push(`<span class="tk-m">${_e(ln)}</span>`);continue}
    if(/^[ \t]*css[ \t]*$/.test(ln)&&sek==='dsl'){sek='css';out.push(`<span class="tk-m">${_e(ln)}</span>`);continue}
    if(sek==='js')out.push(ideTok(ln,IDE_RE_JS,m=>m[1]?'tk-c':m[2]?'tk-s':m[3]?'tk-n':m[4]?'tk-f':IDE_KW_JS.has(m[5])?'tk-k':''));
    else if(sek==='css')out.push(ideTok(ln,IDE_RE_CSS,m=>m[1]?'tk-c':m[2]?'tk-s':m[3]?'tk-n':m[4]?'tk-p':m[5]?'tk-n':''));
    else out.push(ideTok(ln,IDE_RE_DSL,m=>m[1]?'tk-c':m[2]?'tk-s':m[3]?'tk-n':IDE_KW_DSL.has(m[4])?'tk-k':''));
  }
  return out.join('\n')+'\n ';
}

/* host: elemen kosong. o={nilai, onUbah(teks), penuh?, placeholder?}. Mengembalikan {ta, set(teks)}. */
function ideKodeEditor(host,o){
  host.innerHTML=`<div class="ke${o.penuh?' penuh':''}"><pre class="ke-g" aria-hidden="true"></pre><div class="ke-w"><pre class="ke-h" aria-hidden="true"></pre>`+
    `<textarea class="ke-t" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" wrap="off" data-tanpa-live aria-label="Editor kode" placeholder="${esc(o.placeholder||'')}"></textarea></div></div>`;
  const g=host.querySelector('.ke-g'),h=host.querySelector('.ke-h'),t=host.querySelector('.ke-t');
  t.value=o.nilai||'';
  const gambar=()=>{
    h.innerHTML=ideKodeSorot(t.value);
    const n=t.value.split('\n').length;let s='';for(let i=1;i<=n;i++)s+=i+'\n';g.textContent=s;
    g.style.minWidth=(String(n).length*8+22)+'px';
  };
  const sinkron=()=>{h.scrollTop=t.scrollTop;h.scrollLeft=t.scrollLeft;g.scrollTop=t.scrollTop};
  t.addEventListener('input',()=>{gambar();sinkron();if(o.onUbah)o.onUbah(t.value)});
  t.addEventListener('scroll',sinkron);
  t.addEventListener('keydown',e=>{
    if(e.key==='Tab'){e.preventDefault();document.execCommand('insertText',false,'  ');return}
    if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){
      const i=t.selectionStart,ln=t.value.slice(t.value.lastIndexOf('\n',i-1)+1,i),ind=(ln.match(/^[ \t]*/)||[''])[0];
      e.preventDefault();
      document.execCommand('insertText',false,'\n'+ind+(/[{(\[]\s*$/.test(ln)?'  ':''));
    }
  });
  gambar();
  return{ta:t,set(v){t.value=v;gambar()}};
}

/* Validasi kode skrip: kembalikan pesan galat atau ''. selfId = id skrip yang diedit (dikeluarkan dari pustaka). */
function ideKodeGalat(s,code,selfId){
  let k;
  try{
    k=pisah(code);const L=pustaka({files:(s.files||[]).filter(x=>x.id!==selfId)});
    parseKode(k.kode,collectKnown(s),titleIds(s),L.fn);
  }catch(e){return e.message}
  try{new Function('g',k.js)}catch(e){if(!(e instanceof EvalError))return 'JavaScript: '+e.message}
  return '';
}
function ideKodeStatus(id,galat){
  const e=document.getElementById(id);if(!e)return;
  e.className=galat?'ide-err':'ide-ok';
  if(!galat){e.textContent='✓ Kode valid';return}
  e.innerHTML=`<span>⚠ ${esc(galatSingkat(S(),galat))}</span>`+(/^JavaScript/.test(galat)?'':`\n<button type="button" class="sm" data-a="ide-galat-baris" data-pesan="${esc(galat)}">Tunjukkan barisnya</button>`);
}

const IDE_KODE_HINT=`Aturan ditulis biasa (tingkat 1–4, lihat Panduan). Baris <code>css</code> memulai gaya CSS, baris <code>js</code> memulai JavaScript.`;
const IDE_KODE_PH='emas = 5\nif punya kunci {\n  teks "Pintu terbuka."\n}\ncss\n.stage{letter-spacing:.2px}\njs\ng.teks("Halo dari JS")';

/* ═══ Sub-tab Kode: BAGIAN CERITA (Dual-Layer) ═══ */
function ideKodePHTML(s,p){
  return `<div class="ide-sec"><span>Kode khusus bagian ini</span></div><p class="ide-hint">${IDE_KODE_HINT}</p>`+fmContohKodeHTML()+
    `<div id="ide-ke"></div><div id="ide-kv" class="ide-ok"></div>`+
    `<div class="ide-sec"><span>Passage kode yang dipanggil</span></div><div id="ide-skr"></div>`+
    `<div class="ide-row"><select id="ide-skr-pil" class="grow" style="margin:0" aria-label="Panggil passage kode"></select></div>`+
    `<p class="ide-hint">Skrip yang namanya sama dengan judul bagian ini tersambung otomatis. Skrip jenis Otomatis berjalan di semua bagian.</p>`;
}
function ideSkripPSegar(s,p){
  const dp=ideSkripDipanggil(s,p),h=document.getElementById('ide-skr');
  if(h)h.innerHTML=dp.length?dp.map(x=>`<span class="skr-chip"><b data-a="ide-buka" data-k="f" data-id="${x.f.id}" title="Buka">${esc(x.f.name)}</b><span class="mt">${x.cara==='tiap'?'otomatis':x.cara==='nama'?'nama sama':''}</span>${x.cara==='tiap'?'':`<button type="button" data-a="ide-skr-lepas" data-id="${x.f.id}" aria-label="Lepas">×</button>`}</span>`).join(''):'<span class="ide-hint">Belum ada passage kode yang dipanggil.</span>';
  const sl=document.getElementById('ide-skr-pil');
  if(sl){
    const ada=new Set(dp.map(x=>x.f.id));
    const opt=ideSkripUmum(s).filter(f=>mode(f)==='biasa'&&!ada.has(f.id)).map(f=>{const j=jalur(s,f.folder);return `<option value="${f.id}">${esc((j?j+'/':'')+f.name)}</option>`}).join('');
    sl.innerHTML=`<option value="">+ Import / Panggil Passage Kode…</option>`+opt;
  }
}
function ideKodePPasang(s,p){
  const host=document.getElementById('ide-ke');if(!host||!p)return;
  const f0=ideKodeMilik(s,p,false);
  const ed=ideKodeEditor(host,{nilai:f0?f0.code:'',placeholder:IDE_KODE_PH,penuh:true,onUbah:v=>{
    const f=ideKodeMilik(S(),p,true);f.code=v;
    ideKodeStatus('ide-kv',ideKodeGalat(S(),v,f.id));
    clearTimeout(_ideSimT);_ideSimT=setTimeout(()=>{save();ideLive();ideSegar()},350);
  }});
  ideKodeStatus('ide-kv',f0?ideKodeGalat(s,f0.code,f0.id):'');
  if(!f0||!f0.code){const k=document.getElementById('ide-kv');if(k){k.className='ide-hint';k.textContent='Kosong: tidak ada kode khusus untuk bagian ini.'}}
  ideSkripPSegar(s,p);
}

/* ═══ Sub-tab Kode: SKRIP (passage kode) ═══ */
function ideKodeFHTML(s,f){
  const md=mode(f);
  return `<div class="ide-sec"><span>Kode</span></div><p class="ide-hint">${IDE_KODE_HINT}</p>`+fmContohKodeHTML()+
    `<div id="ide-ke"></div><div id="ide-kv" class="ide-ok"></div>`+
    `<div class="ide-sec"><span>Dipakai oleh bagian</span></div>`+
    (md==='biasa'?`<div id="ide-pakai"></div><button type="button" class="sm" data-a="ide-pakai-tambah">+ Sambungkan ke bagian…</button><div id="ide-pb" hidden style="margin-top:8px"></div>`
      :`<p class="ide-hint">${md==='tiap'?'Skrip Otomatis: berjalan di setiap bagian, tanpa perlu disambungkan.':'Skrip Bersama: berisi fungsi yang dipakai skrip lain.'}</p>`);
}
function ideKodeFPasang(s,f){
  const host=document.getElementById('ide-ke');if(!host||!f)return;
  ideKodeEditor(host,{nilai:f.code||'',placeholder:IDE_KODE_PH,penuh:true,onUbah:v=>{
    const x=ideAdaSkrip(S(),f.id);if(!x)return;
    x.code=v;ideKodeStatus('ide-kv',ideKodeGalat(S(),v,x.id));
    clearTimeout(_ideSimT);_ideSimT=setTimeout(()=>{save();ideLive();ideSegar()},350);
  }});
  ideKodeStatus('ide-kv',ideKodeGalat(s,f.code||'',f.id));
  idePakaiSegar(s,f);
}
function idePakaiSegar(s,f){
  const h=document.getElementById('ide-pakai');if(!h)return;
  const L=s.passages.filter(p=>terhubung(f,p));
  h.innerHTML=L.length?L.map(p=>`<span class="skr-chip"><b data-a="ide-buka" data-k="p" data-id="${p.id}">${esc(p.title)}</b><span class="mt">${(p.refs||[]).includes(f.id)?'':'nama sama'}</span><button type="button" data-a="ide-pakai-lepas" data-id="${p.id}" aria-label="Lepas">×</button></span>`).join(''):'<span class="ide-hint">Belum tersambung ke bagian mana pun (⚠).</span>';
}
function idePakaiPemilih(s,f){
  const host=document.getElementById('ide-pb');if(!host)return;
  host.hidden=!host.hidden;if(host.hidden)return;
  pemilihBagian(host,{s,tampil:p=>!terhubung(f,p),onPilih:id=>{
    if(ideSambungSkrip(s,f.id,id)){save();idePakaiSegar(s,f);ideSegar();toast('Tersambung ke "'+P(s,id).title+'"')}
    idePbTutup(host);
  }});
}
function idePbTutup(host){host.hidden=true;host.innerHTML=''}
