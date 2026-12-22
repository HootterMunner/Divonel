/* ═══ player/dsl-ekspresi.js — penerjemah ekspresi dan nilai DSL ═══
   Dipecah dari dsl.js: tokEkspresi, parseEkspresi, cobaEkspresi, parseNilai, parseJalur, parseItem.
   Fungsi global biasa (dipanggil saat dijalankan, jadi urutan muat tidak penting). Ikut ke HTML ekspor. */
const NUM=/^-?\d+(\.\d+)?$/;

/* Ekspresi hitung: angka, "teks", nama variabel (boleh bertitik: grup.a.nilai), + - * / %, tanda kurung, dan fungsi
   min, maks, bulat, abs, jepit, panjang, acak, terbaik, acakSkor. Menghasilkan pohon {hitung:[op,a,b]} dst. untuk Mesin.hitung.
   Mengembalikan null bila teks BUKAN ekspresi (mis. teks biasa tanpa kutip), supaya perilaku lama tetap berlaku. */
const FN_KUMPUL={jumlah:'jumlah',rata:'rata',terbesar:'maks',terkecil:'min',banyak:'hitung',selisihTeratas:'selisih'},FN_PILIH={pilihTerbaik:'terbaik',pilihAcak:'acakSkor'};
const FN_EKSPRESI=/^(min|maks|bulat|abs|jepit|panjang|acak|terbaik|acakSkor|jumlah|rata|terbesar|terkecil|banyak|selisihTeratas|pilihTerbaik|pilihAcak|rakit|rakitTerbaik)$/;
function tokEkspresi(t){
  const T=[];let i=0;
  while(i<t.length){const c=t[i];
    if(/\s/.test(c)){i++;continue}
    if(c==='"'){let j=i+1;while(j<t.length&&t[j]!=='"')j++;if(j>=t.length)throw new Error('Ada tanda kutip " yang belum ditutup');T.push({k:'s',v:t.slice(i+1,j)});i=j+1;continue}
    let m;
    if(m=t.slice(i).match(/^\d+(\.\d+)?/)){T.push({k:'n',v:+m[0]});i+=m[0].length;continue}
    if(T.length&&T[T.length-1].k==='o'&&T[T.length-1].v===']'&&(m=t.slice(i).match(/^\.(\*|[\p{L}_][\p{L}\p{N}_]*)/u))){T.push({k:'p',v:m[1]});i+=m[0].length;continue}
    if(m=t.slice(i).match(/^(@(?:nama|kunci)(?![\p{L}\p{N}_.])|@|[\p{L}_][\p{L}\p{N}_]*)(\.(\*|[\p{L}_][\p{L}\p{N}_]*))*/u)){T.push({k:'i',v:m[0]});i+=m[0].length;continue}
    if('+-*/%(),:[]='.includes(c)){T.push({k:'o',v:c});i++;continue}
    throw new Error(`Karakter "${c}" tidak dimengerti dalam hitungan`)}
  if(T.length>200)throw new Error('Hitungan terlalu panjang');
  return T;
}
function parseEkspresi(t,known,ketat){
  let T;try{T=tokEkspresi(t)}catch(e){if(ketat)throw e;return null}
  let i=0;const gagal=m=>{throw new Error(m)};
  const op=c=>T[i]&&T[i].k==='o'&&T[i].v===c;
  const ambil=c=>{if(!op(c))gagal(`Hitungan "${t}": diharapkan "${c}"`);i++};
  function ekspr(){let a=suku();while(op('+')||op('-')){const o=T[i++].v;a={hitung:[o,a,suku()]}}return a}
  function suku(){let a=unari();while(op('*')||op('/')||op('%')){const o=T[i++].v;a={hitung:[o,a,unari()]}}return a}
  function unari(){if(op('-')){i++;return{hitung:['-',0,unari()]}}return utama()}
  function utama(){const k=T[i];if(!k)gagal(`Hitungan "${t}" belum lengkap`);
    if(k.k==='n'){i++;return k.v}
    if(k.k==='s'){i++;return k.v}
    if(op('(')){i++;const a=ekspr();ambil(')');return a}
    if(k.k==='i'){i++;
      if(op('(')){if(!FN_EKSPRESI.test(k.v))gagal(`Fungsi "${k.v}" tidak dikenal. Yang ada: min, maks, bulat, abs, jepit, panjang, acak, terbaik, acakSkor, jumlah, rata, terbesar, terkecil, banyak, selisihTeratas, pilihTerbaik, pilihAcak, rakit, rakitTerbaik`);i++;return fungsi(k.v)}
      if(/^ya$/i.test(k.v))return true;if(/^tidak$/i.test(k.v))return false;
      if(op('[')){const bag=[k.v];
        while(op('[')){i++;bag.push(ekspr());ambil(']');while(T[i]&&T[i].k==='p')bag.push(T[i++].v)}
        return{dari:bag}}
      if(k.v==='@nama'||k.v==='@kunci')return{anggota:k.v.slice(1)};
      if(k.v==='@'||k.v.startsWith('@.')||k.v.includes('*'))return{dari:k.v};
      if(!known.has(k.v))gagal(`"${k.v}" bukan nama nilai yang dikenal`);
      return{dari:k.v}}
    return gagal(`Hitungan "${t}" tidak dimengerti dekat "${k.v}"`)}
  function args(){const a=[];if(op(')')){i++;return a}for(;;){a.push(ekspr());if(op(',')){i++;continue}ambil(')');return a}}
  function pasang(){const p=[];if(op(')')){i++;return p}for(;;){const n=ekspr();ambil(':');p.push([n,ekspr()]);if(op(',')){i++;continue}ambil(')');return p}}
  function kumpulan(n){
    const k=T[i];if(!k||k.k!=='i')gagal(`${n} butuh pola kumpulan, mis. ${n}(daftar.*.nilai) atau ${n}(daftar.* : @.nilai * @.jumlah)`);i++;
    let pola=k.v;if(op('[')){pola=[k.v];while(op('[')){i++;pola.push(ekspr());ambil(']');while(T[i]&&T[i].k==='p')pola.push(T[i++].v)}}
    let skor;if(op(':')){i++;skor=ekspr()}ambil(')');
    if(n in FN_PILIH){if(skor===undefined)gagal(`${n} butuh skor setelah titik dua, mis. ${n}(daftar.* : @.jumlah)`);return{pilih:{pola,skor,cara:FN_PILIH[n]}}}
    return{kumpul:{op:FN_KUMPUL[n],pola,...(skor!==undefined?{skor}:{})}}}
  function rakit(n){
    const teks=ekspr();ambil(',');const k=T[i];if(!k||k.k!=='i')gagal(`${n} butuh nama kamus sebagai isian kedua, mis. ${n}("#sapaan# #inti#", kamus)`);i++;
    let skor,tandai;if(op(':')){i++;skor=ekspr()}
    if(T[i]&&T[i].k==='i'&&T[i].v==='tandai'){i++;const b=T[i];if(!b||b.k!=='i')gagal('tandai butuh nama isian, mis. tandai terakhir = waktu');i++;if(!op('='))gagal('tandai butuh "=", mis. tandai terakhir = waktu');i++;tandai={bidang:b.v,nilai:ekspr()}}
    ambil(')');
    return{rakit:{teks,akar:k.v,cara:n==='rakitTerbaik'?'terbaik':'acakSkor',...(skor!==undefined?{skor}:{}),...(tandai?{tandai}:{})}}}
  function fungsi(n){
    if(n==='rakit'||n==='rakitTerbaik')return rakit(n);
    if(n in FN_KUMPUL||n in FN_PILIH)return kumpulan(n);
    if(n==='terbaik'||n==='acakSkor'){const p=pasang();if(!p.length)gagal(`${n} butuh pasangan nilai: skor, mis. ${n}("marah": 3, "tenang": emas)`);return{[n]:p}}
    const a=args(),perlu={min:2,maks:2,bulat:1,abs:1,jepit:3,acak:2,panjang:1}[n];
    if(a.length!==perlu)gagal(`${n} butuh ${perlu} isian, tapi diberi ${a.length}`);
    if(n==='jepit')return{jepit:a};
    if(n==='acak'){if(!a.every(Number.isInteger)||a[0]>a[1])gagal('acak butuh dua bilangan bulat a ≤ b, mis. acak(1, 6)');return{acak:a}}
    if(n==='panjang'){if(!a[0]||a[0].dari===undefined)gagal('panjang butuh nama nilai, mis. panjang(tas)');return{panjang:a[0].dari}}
    return{hitung:[n,...a]}}
  try{const h=ekspr();if(i<T.length)gagal(`Hitungan "${t}" tidak dimengerti dekat "${T[i].v}"`);return h}
  catch(e){if(ketat)throw e;return null}
}
const LUAR=t=>String(t).replace(/"[^"]*"/g,'""');
const BERHITUNG=t=>/[+\-*\/%(]/.test(LUAR(t));
function cobaEkspresi(t,known){
  if(!(BERHITUNG(t)||/^@(nama|kunci)$/.test(t))||/^acakBerbobot\b/i.test(t)||/^acak\s*\(\s*-?\d+\s*,\s*-?\d+\s*\)$/i.test(t))return null;
  const ketat=new RegExp('^(min|maks|bulat|abs|jepit|panjang|terbaik|acakSkor|jumlah|rata|terbesar|terkecil|banyak|selisihTeratas|pilihTerbaik|pilihAcak|rakit|rakitTerbaik)\\s*\\(').test(t)||/[\[@]/.test(t);
  const h=parseEkspresi(t,known,ketat);
  return h!==null&&typeof h==='object'?h:null; /* satu angka/teks/nama saja bukan hitungan */
}
function parseNilai(t,known){t=String(t??'').trim();
  if(!t)throw new Error('Nilai kosong. Tulis angka, ya/tidak, acak(1, 6), atau "teks"');
  if(NUM.test(t))return +t;
  {const hx=cobaEkspresi(t,known);if(hx)return hx}
  if((t.match(/"/g)||[]).length%2||(t[0]==='"')!==(t[t.length-1]==='"'))throw new Error(`Kutip tidak seimbang: ${t}. Tulis "teks" dengan kutip pembuka dan penutup`);
  if(/^acakBerbobot\b/i.test(t)){const mb=t.match(/^acakBerbobot\s*\(([\s\S]*)\)$/i),contoh='acakBerbobot([["emas", 1], ["nyawa", 2]])';
    if(!mb)throw new Error(`acakBerbobot ditulis seperti ini: ${contoh}. Tertulis: ${t}`);
    let d;try{d=JSON.parse(mb[1])}catch{throw new Error(`Daftar acakBerbobot tidak terbaca. Tulis seperti ${contoh} (teks pakai kutip dua, pisahkan dengan koma). Tertulis: ${t}`)}
    const g=Mesin.cekBerbobot(d);if(g)throw new Error(g);return{acakBerbobot:d}}
  if(/^acak\s*\(/i.test(t)){const ma=t.match(/^acak\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/i);if(!ma||+ma[1]>+ma[2])throw new Error(`acak butuh dua bilangan bulat dengan a ≤ b, mis. acak(1, 6). Tertulis: ${t}`);return{acak:[+ma[1],+ma[2]]}}
  if(/^ya$/i.test(t))return true;if(/^tidak$/i.test(t))return false;
  const m=t.match(/^"(.*)"$/);if(m)return m[1];
  if(/^(?:[=<>]|!=)/.test(t))throw new Error(`Operator ganda di "${t}". Tulis satu operator saja, mis. emas >= 5`);
  if(/[<>=]/.test(t))throw new Error(`Nilai "${t}" berisi < > =. Kalau itu teks, bungkus dengan kutip`);
  if(/^[-+]?\s*[.,]?\d[\d.,]*$/.test(t))throw new Error(`Angka tidak valid: "${t}". Pakai titik untuk desimal, mis. 1.5 atau -2`);
  if(/^@(\.[^\s.\[\]]+)*$/.test(t)||/^[\p{L}_][\p{L}\p{N}_.]*\[/u.test(t)){const e=parseEkspresi(t,known,true);if(e&&typeof e==='object')return e}
  return known.has(t)?{dari:t}:t}
/* Alamat di sisi kiri (nama yang diubah / dihapus / disalin): teks biasa, atau daftar bagian bila memakai [ ] atau @. */
function parseJalur(t,known){t=String(t).trim();
  if(!/[\[@]/.test(t))return t;
  const e=parseEkspresi(t,known,true);if(!e||typeof e!=='object'||e.dari===undefined)throw new Error(`Alamat "${t}" tidak dimengerti. Contoh: daftar[nama].nilai atau @.nilai`);
  return e.dari}
function parseItem(v){v=String(v??'').trim();
  if(!v)throw new Error('Nama item kosong. Contoh: ambil kunci');
  if(NUM.test(v))return +v;
  if((v.match(/"/g)||[]).length%2||(v[0]==='"')!==(v[v.length-1]==='"'))throw new Error(`Kutip tidak seimbang: ${v}. Tulis "nama item" dengan kutip pembuka dan penutup`);
  const m=v.match(/^"(.*)"$/);if(m)return m[1];
  if(/[<>=]/.test(v))throw new Error(`Nama item "${v}" berisi < > =. Perbandingan hanya untuk kolom Syarat; kalau ini nama item, bungkus dengan kutip`);
  return v}
