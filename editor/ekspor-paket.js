/* ═══ editor/ekspor-paket.js — "Ekspor paket": ZIP berisi game mandiri + manifest + ikon + README ═══
   Pengaturan cerita yang dibaca: cerita.paket = {layarPenuh (bawaan true), orientasi: 'bebas'|'miring'|'tegak', warna}. Bidang tambahan, boleh kosong.
   Ikon: aset gambar berjenis "ikon"; bila belum ada, dibuatkan ikon sementara (warna + huruf awal judul). Hanya editor. */
const paketSetel=s=>{const p=(s&&s.paket)||{};return{layarPenuh:p.layarPenuh!==false,orientasi:['miring','tegak'].includes(p.orientasi)?p.orientasi:'bebas',warna:/^#[0-9a-f]{6}$/i.test(p.warna||'')?p.warna:'#111111'}};
function paketManifest(s){
  const p=paketSetel(s),ikon=(n,m)=>({src:`icon-${m?'maskable-':''}${n}.png`,sizes:`${n}x${n}`,type:'image/png',purpose:m?'maskable':'any'});
  return{name:s.title,short_name:String(s.title).slice(0,12),start_url:'./index.html',scope:'./',display:p.layarPenuh?'fullscreen':'standalone',
    orientation:{bebas:'any',miring:'landscape',tegak:'portrait'}[p.orientasi],background_color:p.warna,theme_color:p.warna,icons:[ikon(192),ikon(512),ikon(192,true),ikon(512,true)]};
}
/* maskable = ikon yang boleh dipotong bundar/kotak membulat oleh Android: latar penuh, isi diperkecil ke area aman (lingkaran 80%). */
async function paketIkon(s,n,maskable){
  const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),warna=paketSetel(s).warna;
  g.fillStyle=warna;g.fillRect(0,0,n,n);
  let gambar=null;
  for(const id of Object.keys(daftarAset(s))){
    const m=metaAset(s,id);if(!m||m.jenis!=='ikon'||!m.tipe.startsWith('image/')||!idb)continue;
    const r=await asetGet(s.id,id).catch(()=>null);if(!r||!(r.blob instanceof Blob))continue;
    try{gambar=await createImageBitmap(r.blob)}catch(e){}if(gambar)break;
  }
  if(gambar){const k=Math.min(n/gambar.width,n/gambar.height)*(maskable?.56:1),w=gambar.width*k,h=gambar.height*k;g.drawImage(gambar,(n-w)/2,(n-h)/2,w,h)}
  else{const terang=parseInt(warna.slice(1,3),16)*.3+parseInt(warna.slice(3,5),16)*.6+parseInt(warna.slice(5,7),16)*.1>150;
    g.fillStyle=terang?'#111':'#fff';g.font=`bold ${maskable?n*.4:n/2}px system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText((Array.from(String(s.title).trim())[0]||'?').toUpperCase(),n/2,n/2+n*.03)}
  const b=await new Promise(ok=>c.toBlob(ok,'image/png'));return new Uint8Array(await b.arrayBuffer());
}
const paketReadme=s=>`# ${s.title}

Isi paket: index.html (game, bisa dibuka langsung; gambar dan suaranya ada di folder aset/ dan dimuat saat dibutuhkan), manifest.webmanifest, icon-192.png, icon-512.png, icon-maskable-192.png, icon-maskable-512.png (versi aman dipotong untuk ikon Android).

## Bermain di browser (itch.io)
Unggah berkas ZIP ini apa adanya, pilih jenis proyek HTML, lalu centang agar dimainkan di browser.

## Membuat APK dengan Capacitor
Butuh Node.js dan Android Studio. Di folder kosong:

    npm init -y
    npm install @capacitor/core @capacitor/cli @capacitor/android
    npx cap init "Nama Game" com.contoh.game --web-dir www
    mkdir www            (lalu salin semua isi paket ke dalam www)
    npx cap add android
    npx cap sync
    npx cap open android

Orientasi dan layar penuh di aplikasi Android diatur di proyek Android (AndroidManifest.xml dan tema); manifest.webmanifest tidak dibaca Capacitor.${{miring:' Game ini diatur MIRING: tambahkan android:screenOrientation="sensorLandscape" pada <activity> di AndroidManifest.xml.',tegak:' Game ini diatur TEGAK: tambahkan android:screenOrientation="sensorPortrait" pada <activity> di AndroidManifest.xml.',bebas:''}[paketSetel(s).orientasi]}

## Membuat APK dengan layanan pembuat APK (mis. PWABuilder)
Taruh isi paket di hosting HTTPS, lalu masukkan alamatnya ke layanan tersebut. Layanan itu membaca manifest.webmanifest (nama, warna, orientasi, ikon).

Ganti ikon: di editor, unggah gambar persegi sebagai aset dan pilih jenis "ikon", lalu ekspor paket lagi.
`;
/* ZIP tanpa kompresi (store), tanpa pustaka. */
const CRC_T=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC_T[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function buatZip(berkas){
  const enc=new TextEncoder(),bagian=[],pusat=[];let ofs=0;const d=new Date(),waktu=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),tgl=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  const kepala=(n,isi)=>{const b=new Uint8Array(n),v=new DataView(b.buffer);isi(v);return b};
  for(const[nama,data]of berkas){
    const nm=enc.encode(nama),isi=typeof data==='string'?enc.encode(data):data,crc=crc32(isi);
    const lokal=kepala(30,v=>{v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(10,waktu,true);v.setUint16(12,tgl,true);v.setUint32(14,crc,true);v.setUint32(18,isi.length,true);v.setUint32(22,isi.length,true);v.setUint16(26,nm.length,true)});
    pusat.push(kepala(46,v=>{v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x0800,true);v.setUint16(12,waktu,true);v.setUint16(14,tgl,true);v.setUint32(16,crc,true);v.setUint32(20,isi.length,true);v.setUint32(24,isi.length,true);v.setUint16(28,nm.length,true);v.setUint32(42,ofs,true)}),nm);
    bagian.push(lokal,nm,isi);ofs+=lokal.length+nm.length+isi.length;
  }
  const besar=pusat.reduce((a,b)=>a+b.length,0),akhir=kepala(22,v=>{v.setUint32(0,0x06054b50,true);v.setUint16(8,berkas.length,true);v.setUint16(10,berkas.length,true);v.setUint32(12,besar,true);v.setUint32(16,ofs,true)});
  return new Blob([...bagian,...pusat,akhir],{type:'application/zip'});
}
async function siapkanPaket(id){
  const x=db.stories.find(v=>v.id===id);if(!x)return null;
  const nama=(x.title||'cerita').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'cerita';
  /* Di paket, aset menjadi berkas terpisah di aset/: game hanya memuatnya saat bagiannya tampil. */
  const y=ceritaEkspor(x),data={},berkas=[];
  for(const[g,r]of Object.entries(await kumpulBlob(y))){const eks=EKS_ASET[r.tipe];if(!eks)continue;data[g]='aset/'+g+eks;berkas.push([data[g],new Uint8Array(await r.blob.arrayBuffer())])}
  const html=(await bangunGame(pasangData(y,data))).replace('<title>',()=>`<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="${paketSetel(x).warna}">\n<title>`);
  return{nama:nama+'-paket.zip',zip:buatZip([['index.html',html],['manifest.webmanifest',JSON.stringify(paketManifest(x),null,1)],['icon-192.png',await paketIkon(x,192)],['icon-512.png',await paketIkon(x,512)],['icon-maskable-192.png',await paketIkon(x,192,true)],['icon-maskable-512.png',await paketIkon(x,512,true)],['README.md',paketReadme(x)],...berkas])};
}
async function unduhPaket(id){
  try{
    const b=await siapkanPaket(id);if(!b)return;
    const u=URL.createObjectURL(b.zip),a=document.createElement('a');a.href=u;a.download=b.nama;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),10000);catat('Unduhan dimulai: '+b.nama);
  }catch(e){if(e instanceof SumberGagal)sumberGagal(e);else warn('Paket gagal dibuat: '+((e&&e.message)||e))}
}
/* Kolom pengaturan paket di dialog Ekspor. */
function paketSetelHTML(s){
  if(!s)return '';const p=paketSetel(s),o=(v,l)=>`<option value="${v}"${v===p.orientasi?' selected':''}>${l}</option>`;
  return `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-pk="layarPenuh" data-id="${s.id}"${p.layarPenuh?' checked':''}> Layar penuh</label><div class="row"><label for="pk-ori">Orientasi</label><select id="pk-ori" data-pk="orientasi" data-id="${s.id}">${o('bebas','Bebas')}${o('miring','Miring')}${o('tegak','Tegak')}</select><label for="pk-warna">Warna</label><input type="color" id="pk-warna" data-pk="warna" data-id="${s.id}" value="${p.warna}"></div>`;
}
try{document.addEventListener('change',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.pk;if(!k)return;const s=db.stories.find(x=>x.id===t.dataset.id);if(!s)return;s.paket={...paketSetel(s),...(s.paket||{}),[k]:t.type==='checkbox'?t.checked:t.value};save()})}catch(e){}
