/* ═══ player/player-halaman.js — halaman berkolom dan posisi baca (tuan rumah; renderer tetap murni) ═══
   Posisi baca disimpan sebagai (paragraf, offset karakter), bukan nomor halaman, sehingga tetap benar saat ukuran huruf atau orientasi berubah.
   Hanya gerakan pemain (ganti halaman, gulir) yang memperbarui posisi; menata ulang tidak pernah menggesernya.
   Dua cara baca di miring pendek: "halaman" (ketuk tepi / geser) atau "gulir" (gulir mendatar yang berhenti di tiap kolom). Ikut ke HTML ekspor. */
let hal=null; /* keadaan halaman aktif: {s, kunci, el, jendela, kolom, n, langkah, total, kini, gulir} */
let halGulirWaktu=null,halDiamSampai=0;
const halKunciSimpan=s=>'divonel-baca-'+s.id;
function posisiBaca(s){if(eng&&eng.posisi)return eng.posisi;try{return JSON.parse(gudang.baca(halKunciSimpan(s))||'null')}catch(e){return null}}
function posisiTulis(s,p){if(eng)eng.posisi=p;try{gudang.tulis(halKunciSimpan(s),JSON.stringify(p))}catch(e){}}
function posisiLupa(s){if(eng)eng.posisi=null;try{gudang.hapus(halKunciSimpan(s))}catch(e){}}

/* Karakter ke-i sebuah paragraf → Range satu karakter (menyusuri semua simpul teksnya). */
function halRange(el,i){
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){if(i<n.length){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);return r}i-=n.length}
  return null;
}
/* Karakter pertama (dalam urutan baca) yang memenuhi `lolos(rect)`. lolos harus monoton: sekali benar, benar seterusnya. */
function halCariKarakter(akar,lolos){
  for(const el of akar.querySelectorAll('[data-p]')){
    const n=el.textContent.length;let a=0,b=n;
    while(a<b){const t=(a+b)>>1;let j=t,r=null;while(j<b&&!(r=(halRange(el,j)||{getClientRects:()=>[]}).getClientRects()[0]))j++;
      if(!r){b=t;continue}
      if(lolos(r))b=t;else a=j+1}
    if(a<n)return{p:+el.dataset.p,o:a};
  }
  return null;
}
const halKolomDari=r=>Math.max(0,Math.floor((r.left-hal.kolom.getBoundingClientRect().left+2)/hal.langkah));
function halKolomPosisi(p){
  if(p.p<0){const e=hal.kolom.querySelector('.tx-pilih');return e?halKolomDari(e.getClientRects()[0]):0}
  const el=hal.kolom.querySelector(`[data-p="${p.p}"]`);if(!el)return 0;
  let r=null;for(let i=Math.min(p.o,el.textContent.length-1);i>=0&&!r;i--){const g=halRange(el,i);r=g&&g.getClientRects()[0]}
  return r?halKolomDari(r):halKolomDari(el.getClientRects()[0]);
}
/* Tampilkan kolom/halaman tertentu (tanpa menyimpan posisi). */
function halTampil(kolom){
  if(!hal)return;
  if(hal.gulir){hal.kini=Math.max(0,Math.min(hal.total-1,kolom));halDiamSampai=Date.now()+250;hal.jendela.scrollLeft=hal.kini*hal.langkah}
  else{const jml=Math.ceil(hal.total/hal.n);hal.kini=Math.max(0,Math.min(jml-1,Math.floor(kolom/hal.n)))*hal.n;hal.kolom.style.transform=`translateX(${-hal.kini*hal.langkah}px)`}
  halNomor();
}
function halNomor(){
  const t=hal.el.querySelector('.tx-hal');if(!t)return;
  const per=hal.gulir?1:hal.n,jml=hal.gulir?Math.max(1,hal.total-hal.n+1):Math.ceil(hal.total/hal.n);
  t.textContent=jml>1?`${Math.min(jml,Math.floor(hal.kini/per)+1)} / ${jml}`:'';
}
function halSimpanPosisi(){
  if(!hal)return;
  if(hal.komik){posisiTulis(hal.s,{kunci:hal.kunci,p:hal.kini,o:0});return}
  const batas=hal.jendela.getBoundingClientRect().left-2+(hal.gulir?0:0);
  const c=halCariKarakter(hal.kolom,r=>r.left>=batas);
  posisiTulis(hal.s,{kunci:hal.kunci,p:c?c.p:-1,o:c?c.o:0});
}
function halGeser(arah){if(!hal)return;halTampil(hal.kini+arah*(hal.gulir?1:hal.n));halSimpanPosisi()}

/* Lebar panggung bisa berubah tanpa ukuran jendela berubah (layar "terbagi" dibuka/ditutup): hitung ulang halamannya. */
let halPantau=null;
function halPantauLebar(s,el){
  if(typeof ResizeObserver!=='function')return;if(halPantau)halPantau.disconnect();
  let lebar=el.getBoundingClientRect().width;
  halPantau=new ResizeObserver(()=>{const w=el.getBoundingClientRect().width;if(!el.isConnected||Math.abs(w-lebar)<1)return;lebar=w;setTimeout(()=>{if(el.isConnected)halamanPasang(s)},0)});
  halPantau.observe(el);
}
/* Dipanggil sesudah tiap penggambaran (rendererSesudah). */
function halamanPasang(s){
  hal=null;
  const el=document.querySelector('#app .tx-halaman,#app .km-halaman');
  if(!el){if(diGim())halGulirTegak(s);return}
  halPantauLebar(s,el);
  if(el.classList.contains('km-halaman')){ /* komik miring: satu panel per halaman; posisi = nomor panel (paragraf), bukan piksel */
    const jendela=el.querySelector('.km-jendela'),kolom=el.querySelector('.km-lintasan');kolom.style.transform='';
    hal={s,kunci:eng.rdKunci,el,jendela,kolom,n:1,langkah:jendela.getBoundingClientRect().width,total:kolom.children.length,kini:0,gulir:false,komik:true};
    const q=posisiBaca(s);halTampil(q&&q.kunci===hal.kunci?Math.max(0,q.p):0);return;
  }
  const jendela=el.querySelector('.tx-jendela'),kolom=el.querySelector('.tx-kolom'),n=+el.dataset.kolom||2,gulir=aturBaca('baca','halaman')==='gulir';
  el.classList.toggle('gulir',gulir);
  kolom.style.transform='';kolom.querySelectorAll('.tx-henti').forEach(x=>x.remove());
  const celah=parseFloat(getComputedStyle(kolom).columnGap)||24,lebar=(kolom.getBoundingClientRect().width-celah*(n-1))/n;
  hal={s,kunci:eng.rdKunci,el,jendela,kolom,n,langkah:lebar+celah,total:1,kini:0,gulir};
  /* sedikit pilihan: jadikan panel samping di kolom kanan halaman terakhir */
  const pilih=kolom.querySelector('.tx-pilih');
  if(pilih){pilih.style.breakBefore='';if(pilih.classList.contains('sedikit')&&!gulir&&halKolomDari(pilih.getClientRects()[0])%n===0&&kolom.querySelector('[data-p]'))pilih.style.breakBefore='column'}
  let maks=0;kolom.querySelectorAll('[data-p],.tx-pilih').forEach(x=>{for(const r of x.getClientRects())maks=Math.max(maks,halKolomDari(r))});
  hal.total=maks+1;
  if(gulir){
    for(let i=0;i<hal.total+n-1;i++){const h=document.createElement('i');h.className='tx-henti';h.style.cssText=`left:${i*hal.langkah}px;width:${i<hal.total?1:lebar}px`;kolom.appendChild(h)}
    jendela.addEventListener('scroll',()=>{if(!hal||hal.jendela!==jendela)return;clearTimeout(halGulirWaktu);halGulirWaktu=setTimeout(()=>{if(!hal||hal.jendela!==jendela||Date.now()<halDiamSampai)return;hal.kini=Math.round(jendela.scrollLeft/hal.langkah);halNomor();halSimpanPosisi()},140)},{passive:true});
  }
  const p=posisiBaca(s);
  halTampil(p&&p.kunci===hal.kunci?halKolomPosisi(p):0);
}
/* Tegak / lebar (gulir halaman biasa): kembalikan posisi baca yang sama setelah orientasi atau ukuran huruf berubah. */
function halGulirTegak(s){
  const app=document.querySelector('#app');if(!app||!app.querySelector('[data-p]')||app.querySelector('.stage.penuh'))return;
  const p=posisiBaca(s);if(!p||p.kunci!==eng.rdKunci||(p.p<=0&&!p.o))return;
  const el=app.querySelector(p.p<0?'.ch':`[data-p="${p.p}"]`);if(!el)return;
  const g=p.p<0||!el.textContent.length?null:halRange(el,Math.max(0,Math.min(p.o,el.textContent.length-1))),r=(g&&g.getClientRects()[0])||el.getBoundingClientRect();
  halDiamSampai=Date.now()+250;window.scrollTo(0,Math.max(0,r.top+window.scrollY-8));
}
try{window.addEventListener('scroll',()=>{if(!diGim()||Date.now()<halDiamSampai)return;clearTimeout(halGulirWaktu);halGulirWaktu=setTimeout(()=>{
  if(Date.now()<halDiamSampai||!eng||!eng.rdKunci||document.querySelector('#app .stage.penuh'))return;const app=document.getElementById('app');if(!app.querySelector('[data-p]'))return;
  let c=window.scrollY<4?{p:0,o:0}:null;
  if(!c&&app.querySelector('.km')){const x=[...app.querySelectorAll('.km-panel')].find(e=>e.getBoundingClientRect().bottom>60);if(x){const y=halCariKarakter({querySelectorAll:()=>[x]},r=>r.top>=-2);c={p:+x.dataset.p,o:y?y.o:0}}}
  else if(!c)c=halCariKarakter(app,r=>r.top>=-2);posisiTulis(S(),{kunci:eng.rdKunci,p:c?c.p:-1,o:c?c.o:0})},140)},{passive:true})}catch(e){}

/* Ketuk tepi = pindah halaman; ketuk tengah = bilah; geser mendatar = pindah halaman; panah keyboard. */
let halSentuh=null,halBaruGeser=false; /* true: klik yang menyusul geseran tidak dihitung ketukan */
try{
  document.addEventListener('pointerdown',e=>{halBaruGeser=false;halSentuh=hal&&!hal.gulir&&e.target.closest&&e.target.closest('.tx-halaman,.km-halaman')?{x:e.clientX,y:e.clientY}:null});
  document.addEventListener('pointerup',e=>{const a=halSentuh;halSentuh=null;if(!a||!hal)return;const dx=e.clientX-a.x,dy=e.clientY-a.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5){halBaruGeser=true;halGeser(dx<0?1:-1)}});
  document.addEventListener('click',e=>{const t=e.target;if(!hal||!t||!t.closest||!t.closest('.tx-halaman,.km-halaman')||t.closest('button,summary,a,input')||halBaruGeser)return;
    const x=e.clientX/innerWidth;if(x<.18)halGeser(-1);else if(x>.82)halGeser(1);else bilahTogel()});
  document.addEventListener('keydown',e=>{if(!hal||document.querySelector('dialog[open]')||!document.body.contains(hal.el))return;if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();halGeser(1)}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();halGeser(-1)}});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(hal&&document.body.contains(hal.el))halamanPasang(hal.s)});
}catch(e){}
