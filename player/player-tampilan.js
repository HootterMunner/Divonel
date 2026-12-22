/* ═══ player/player-tampilan.js — tampilan Play ═══
   Hanya menghasilkan HTML/CSS dari state: stageCss, latar gambar, CSS bagian, vPlay dan vPlay0. Tidak mengubah state.
   Bagian dari pecahan player.js (Tahap 2). Urutan muat: player-data, player-ui, player-tampilan, player-aksi. Ikut ke HTML ekspor. */
function stageCss(){
  const t=(eng&&eng.tema)||{},z=v=>String(v).replace(/[^\w#(),.% \-]/g,''),c=[];
  if(t.latar)c.push(`--bg:${z(t.latar)};background:${z(t.latar)}`);
  if(t.kartu)c.push(`--card:${z(t.kartu)}`);
  if(t.teks)c.push(`--t:${z(t.teks)};--t2:${z(t.teks)};color:${z(t.teks)}`);
  if(t.aksen)c.push(`--p:${z(t.aksen)}`);
  if(t.font)c.push(`font-family:${({serif:'Georgia,serif',mono:'ui-monospace,monospace',sans:'inherit'})[t.font]||z(t.font)}`);
  if(t.ukuran)c.push(`font-size:${Math.max(12,Math.min(24,+t.ukuran||14))}px`);
  if(diGim())c.push(`--huruf:${Math.max(16,Math.min(24,+aturBaca('huruf','16')||16))}px`);
  const f=eng&&eng.fx&&eng.fx.masuk;if(f)c.push(`animation:fin ${f}ms ease both`);
  return c.join(';');
}
/* Gambar latar bagian aktif (passage.gambar = id aset). Dibaca SETELAH vPlay0 (jalankanJs bisa memindah scene).
   Editor (kaitScene terisi): src diisi sesudah render oleh pasangGambar lewat resolveAset. Ekspor: src dari s.aset[id].data (data URI gambar). */
const DATA_GAMBAR=/^data:image\/(?:png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+\/=]+$/;
function latarGambar(s){
  try{
    if(!eng||!eng.inti||eng.err.length||eng.banner)return '';
    const p=P(s,eng.inti.tampilan().scene),g=p&&typeof p.gambar==='string'?p.gambar:'';
    if(!g)return '';
    let src='';
    if(!kaitScene){const a=s.aset&&Object.prototype.hasOwnProperty.call(s.aset,g)?s.aset[g]:null,d=a&&typeof a.data==='string'?a.data:'';if(!DATA_GAMBAR.test(d))return window.PRATINJAU?`<div class="bgi rd-kosong">${esc(g)}</div>`:'';src=` src="${d}"`}
    return `<img class="bgi" alt="" data-gambar="${esc(g)}"${src}>`;
  }catch(e){return ''}
}
function cssBagian(s){try{const sc=eng&&eng.inti&&eng.inti.tampilan().scene,p=sc&&P(s,sc);if(!p)return '';return komposisi(s,p).css.replace(/<\/?style[^>]*>/gi,'').replace(/@import[^;]*;?/gi,'').replace(/expression\s*\(/gi,'x(').replace(/url\(\s*(?!['"]?data:image)[^)]*\)/gi,'none')}catch(_){return ''}}
function vPlay(s){if(kaitScene)kaitScene(eng);setTimeout(()=>suaraSinkron(s),0);const o=vPlay0(s),vn=/class="vn[ "]/.test(o),komik=o.includes('class="km '),g=vn||komik?'':latarGambar(s),css=cssBagian(s),penuh=diGim()&&(vn||o.includes('class="tx ')||o.includes('class="km km-halaman'));const hasil=`<div class="stage${g?' gb':''}${penuh?' penuh':''}" style="${stageCss()}">${css.trim()?`<style>${css}</style>`:''}${g}${penuh?zonaBilah():''}${o}</div>`;return hasil+((kaitScene||window.PRATINJAU)?vJejak()+vRiwayat():'')}
function vPlay0(s){
  const h0=ok=>`<div class="row sp kepala">${head('Main',esc(s.title))}<div class="row">${ok?'<button data-a="sv">Simpan</button><button data-a="ld">Muat</button><button data-a="ly-buka" data-id="menu">Menu</button>':''}${adaSuara(s)?`<button data-a="bisu" title="Suara latar">${suaraBisu()?'🔇':'🔊'}</button>`:''}<button data-a="rs">Mulai ulang</button>${diGim()&&bisaLayarPenuh()?'<button data-a="layar-penuh" title="Layar penuh" aria-label="Layar penuh">⛶</button>':''}</div></div>`,h=h0(false);
  if(!s.passages.length)return h+empty('Cerita masih kosong','Tulis bagian di tab Editor.');
  if(!s.passages.some(p=>p.start))return h+empty('Tidak ada bagian awal','Tandai satu bagian sebagai awal di Editor.');
  if(!eng){layarLepas();mulaiMain(s);if(!eng.err.length){sinkronNyata();/* dengan menu utama, "Lanjutkan" ada di menu; tanpa menu utama pakai kartu lanjutkan */if(s.menuUtama===true&&layarSemua(s).utama){const e0=eng;setTimeout(()=>{if(eng===e0)layarMulai(s,'utama')},0)}else{const r=bacaRec(s.id,'auto');if(r)eng.banner=r}}}
  jalankanJs(s);
  if(eng.err.length)return h+`<div class="card"><h3>Ada yang perlu diperbaiki</h3>${eng.err.map(m=>`<p>• ${esc(m)}</p>`).join('')}</div>`;
  if(eng.dirty){eng.dirty=false;jadwalAuto(s)}
  if(eng.banner){const r=eng.banner;return h+`<div class="card"><h3>Lanjutkan dari “${esc((P(s,r.scene)||{}).title||r.judul)}”?</h3><p>Disimpan ${esc(fmtT(r.t))} · Bagian ke-${r.n}</p><div class="row" style="margin-top:10px"><button class="pr" data-a="lanjut">Lanjutkan</button><button data-a="baru">Mulai baru</button></div></div>`}
  let v;try{v=eng.inti.tampilan()}catch(e){return h+`<div class="card"><h3>Terjadi kesalahan</h3><p>${esc(e.message)}</p></div>`}
  return h0(true)+rendererGambar(s,v); /* isi bagian digambar oleh renderer sesuai mode bagiannya (renderer.js) */
}
