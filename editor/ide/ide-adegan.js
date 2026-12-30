/* ═══ editor/ide/ide-adegan.js — formulir "properti adegan": figur kiri/tengah/kanan dan transisi ═══
   Tidak punya data sendiri: membaca dan menulis baris `panggung.kiri = "id_aset"` yang sama dengan yang diketik di skrip.
   Sumber yang dibaca: kolom "Saat bagian ini dibuka" dan skrip yang hanya milik bagian ini. Baris bersyarat (menjorok / di dalam { }) tidak disentuh.
   Menulis: baris lama dibuang, baris baru diletakkan di awal skrip milik bagian. Hanya editor. */
const ADG_KUNCI=[['kiri','Figur kiri'],['tengah','Figur tengah'],['kanan','Figur kanan'],['transisi','Transisi gambar']];
const ADG_TRANSISI=[['dissolve','Larut (bawaan)'],['fade','Pudar lewat gelap'],['tanpa','Tanpa transisi']];
const adgPola=k=>new RegExp(`^panggung\\.${k}\\s*=\\s*(["'])([^"']*)\\1$`);
/* Skrip yang hanya berlaku di bagian ini (milik bagian, atau hasil pindahan kolom "saat dibuka"). */
const adgBerkas=(s,p)=>(s.files||[]).filter(f=>terhubung(f,p)&&s.passages.filter(q=>terhubung(f,q)).length===1);
/* Memproses baris tingkat atas sebelum bagian css/js; fn(potongan) mengembalikan false bila potongan itu dibuang. */
function adgSaring(teks,fn){
  const baris=String(teks||'').split('\n');let dalam=0,selesai=false;const out=[];
  for(const b of baris){
    if(/^[ \t]*(css|js)[ \t]*$/.test(b))selesai=true;
    const buka=(b.match(/\{/g)||[]).length,tutup=(b.match(/\}/g)||[]).length;
    if(selesai||dalam>0||buka||tutup||/^\s/.test(b)){dalam+=buka-tutup;out.push(b);continue}
    const bagian=b.split(';'),sisa=bagian.filter(x=>fn(x.trim())!==false);
    if(sisa.length===bagian.length)out.push(b);else if(sisa.some(x=>x.trim()))out.push(sisa.map(x=>x.trim()).filter(Boolean).join('; '));
  }
  return out.join('\n');
}
/* Nilai yang diatur bagian ini: null = tidak diubah, "" = dikosongkan. */
function adgBaca(s,p,k){
  let v=null;const r=adgPola(k),lihat=x=>{const m=x.match(r);if(m)v=m[2]};
  adgSaring(p.masuk,lihat);adgBerkas(s,p).forEach(f=>adgSaring(f.code,lihat));
  return v;
}
function adgTulis(s,p,k,nilai){
  const r=adgPola(k),buang=x=>!r.test(x);
  if(p.masuk){p.masuk=adgSaring(p.masuk,buang).trim()}
  adgBerkas(s,p).forEach(f=>{f.code=adgSaring(f.code,buang)});
  if(nilai===null)return;
  if(/["'\n;{}]/.test(nilai))return;
  const f=ideKodeMilik(s,p,true);f.code=`panggung.${k} = "${nilai}"`+(f.code?'\n'+f.code:'');
}
/* Ada pengaturan lain yang tidak bisa dibaca formulir (bersyarat, atau di skrip bersama beberapa bagian)? */
function adgLain(s,p,k){
  const sebut=new RegExp(`panggung\\.${k}\\s*=`,'g'),jml=t=>(String(t||'').match(sebut)||[]).length;
  let biasa=0;const r=adgPola(k),hitung=x=>{if(r.test(x))biasa++};
  adgSaring(p.masuk,hitung);const milik=adgBerkas(s,p);milik.forEach(f=>adgSaring(f.code,hitung));
  const semua=jml(p.masuk)+komposisi(s,p).kode.split('\n').reduce((n,b)=>n+jml(b),0);
  return semua>biasa;
}
function ideAdeganHTML(s,p){
  const gambar=Object.keys(daftarAset(s)).filter(id=>String((entriCerita(s,id)||{}).tipe||'').startsWith('image/'))
    .sort((a,b)=>(metaAset(s,b).jenis==='karakter')-(metaAset(s,a).jenis==='karakter'));
  return ADG_KUNCI.map(([k,label])=>{
    const v=adgBaca(s,p,k),o=(val,l,on)=>`<option value="${esc(val)}"${on?' selected':''}>${esc(l)}</option>`;
    let isi=o('-','Tidak diubah (ikut sebelumnya)',v===null);
    if(k==='transisi')isi+=ADG_TRANSISI.map(([x,l])=>o('='+x,l,v===x)).join('');
    else isi+=o('=','Kosong (tidak ada figur)',v==='')+gambar.map(id=>o('='+id,id,v===id)).join('');
    if(v&&!(k==='transisi'?ADG_TRANSISI.some(x=>x[0]===v):gambar.includes(v)))isi+=o('='+v,v+' (belum ada di daftar aset)',true);
    return `<label for="ide-adg-${k}">${label}</label><select id="ide-adg-${k}" data-adg="${k}">${isi}</select>`+
      (adgLain(s,p,k)?`<p class="ide-hint">Juga diatur di skrip lain atau bersyarat; hasil akhir mengikuti skrip.</p>`:'');
  }).join('')+`<p class="ide-hint">Figur dan transisi tampil di mode visual novel. Sama dengan menulis <code>panggung.kiri = "id_aset"</code> di skrip bagian.</p>`;
}
function ideAdeganPasang(s,p){const h=document.getElementById('ide-adg');if(h&&p)h.innerHTML=ideAdeganHTML(s,p)}
try{document.addEventListener('change',e=>{
  const k=e.target&&e.target.dataset&&e.target.dataset.adg,s=S(),A=ideAktif;if(!k||!s||!A||A.t!=='p')return;const p=P(s,A.id);if(!p)return;
  adgTulis(s,p,k,e.target.value==='-'?null:e.target.value.slice(1));save();ideAdeganPasang(s,p);ideSbRender();ideSegar();
})}catch(e){}
