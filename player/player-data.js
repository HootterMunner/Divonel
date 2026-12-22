/* ═══ player/player-data.js — data bersama ═══
   Keadaan dan pembantu murni tanpa DOM: db, S, P, esc, sanitizeHTML, uid, serta komposisi skrip per bagian (gabung/pisah/mode/terhubung/pustaka/komposisi) dan migrasi cerita.
   Bagian dari pecahan player.js (Tahap 2). Urutan muat: player-data, player-ui, player-tampilan, player-aksi. Ikut ke HTML ekspor. */
/* ── Pembantu bersama (editor & ekspor) ── */
console.log("Player script loaded!");
let db={stories:[],active:null},onSave=null,askFn=null;
let save=()=>{};
/* Lapisan penyimpanan yang bisa diganti: semua simpanan pemain lewat sini, bukan langsung ke localStorage.
   Bawaan = localStorage browser. Ganti seluruh objeknya (mis. ke server atau memori) tanpa menyentuh logika simpan/muat.
   baca(k) -> teks atau null; tulis(k,v) melempar galat bila gagal (mis. penuh); hapus(k). */
let gudang={baca:k=>localStorage.getItem(k),tulis:(k,v)=>localStorage.setItem(k,v),hapus:k=>localStorage.removeItem(k)};
const uid=()=>Math.random().toString(36).slice(2,10);
const S=()=>db.stories.find(s=>s.id===db.active);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* ╔═══ AWAL FUNGSI sanitizeHTML ═══╗ */
const sanitizeHTML = (html) => {
  if(!html) return '';
  let clean = String(html).replace(/<(script|iframe|object|embed|style)[^>]*>[\s\S]*?<\/\1>/gi, '');
  clean = clean.replace(/\son\w+\s*=\s*["'][^"']*["']/gi, '');
  clean = clean.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, '');
  return clean;
};
/* ╚═══ AKHIR FUNGSI sanitizeHTML ═══╝ */
const P=(s,id)=>s.passages.find(p=>p.id===id);
const gabung=p=>[(p.masuk||'').trim(),(p.kode||'').trim(),(p.js||'').trim()?'js\n'+p.js:''].filter(Boolean).join('\n');
const pisah=t=>{t=String(t||'');const m=t.match(/^[ \t]*js[ \t]*$/m),a=m?t.slice(0,m.index):t,js=m?t.slice(m.index+m[0].length).replace(/^\r?\n/,''):'',c=a.match(/^[ \t]*css[ \t]*$/m);return c?{kode:a.slice(0,c.index),css:a.slice(c.index+c[0].length).replace(/^\r?\n/,''),js}:{kode:a,css:'',js}};
const mode=f=>f.mode||(f.lib?'bersama':'biasa');
const nm=t=>String(t||'').trim().toLowerCase().replace(/\s+/g,' ');
const terhubung=(f,p)=>mode(f)==='biasa'&&((p.refs||[]).includes(f.id)||(nm(f.name)===nm(p.title)&&!(p.noAuto||[]).includes(f.id)));
function pustaka(s){const fn={};let js='';(s.files||[]).filter(f=>mode(f)==='bersama').forEach(f=>{const k=pisah(f.code);ekspansi(tokKode(k.kode),fn,0);js+=k.js+'\n'});return{fn,js}}
function komposisi(s,p){const k=[],j=[],c=[];(s.files||[]).forEach(f=>{const m=mode(f);if(m==='bersama'||(m==='biasa'&&!terhubung(f,p)))return;const x=pisah(f.code);k.push(x.kode);j.push(x.js);c.push(x.css)});return{kode:k.join('\n'),js:j.join('\n'),css:c.join('\n')}}
function migrasi(s){
  s.files=s.files||[];s.folders=s.folders||[];
  s.passages.forEach(p=>{const kode=gabung(p);if(!kode.trim())return;
    let fo=s.folders.find(x=>x.name==='Bagian'&&!x.parent);if(!fo){fo={id:uid(),name:'Bagian',parent:null};s.folders.push(fo)}
    const f={id:uid(),name:p.title,folder:fo.id,code:kode,lib:false};s.files.push(f);
    p.refs=[...(p.refs||[]),f.id];p.masuk='';p.kode='';p.js=''});
}
