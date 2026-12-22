/* ═══ editor/peta/peta-kumpulan.js — Peta: simpul Kumpulan (grup tingkat atas di Nilai awal) + garis putus-putus dari pemanggilnya ═══
   Tugas: kmPetaInfo (kumpulan mana tampil di tingkat peta ini, siapa pemanggilnya), kmNodesHTML, edgesKmHTML, kmProxy (posisi untuk drag).
   Aturan: hubungan DIHITUNG dari isi kode (hubungan.js), bukan dari garis gambar tangan. Garis hanya untuk tingkat peta yang sedang dibuka.
          Kumpulan tanpa pemanggil tampil redup di tingkat paling atas, berlabel "belum dipanggil".
   Larangan: tidak mengubah cerita kecuali posisi opsional s.kmPos[nama]={x,y} saat simpul digeser; cerita lama tanpa kmPos terbuka tanpa perubahan.
   Dipanggil oleh: peta.js (drawMap, edgesHTML), peta-interaksi.js. Memakai: hubungan.js, ide-kumpulan-data.js, containerOf, kodeDiLevel, KODE_W. */

const KM_W=150,KM_H=60;
let kmInfo=null;

function kmPetaInfo(s,level,nodes,kodeFs){
  const rows=kmRows(s),grup=kmAnak(rows,'').filter(g=>g.grup);
  let ind=null;try{ind=typeof hbIndeks==='function'?hbIndeks(s):null}catch(e){}
  const visibel=new Set([...nodes.map(p=>containerOf(s,p,level)),...(containersAt(s,level).folders||[]).map(c=>c.id),...kodeFs.map(f=>f.id)]);
  const info=[];
  grup.forEach((g,i)=>{
    const sumber=new Set();let ada=false;
    if(ind){
      const r=hubunganDi(ind,g.nama),semua=[...r.diubah,...r.dibaca];
      ada=semua.length>0;
      semua.forEach(x=>{
        const sc=x.sumber;let id=null;
        if(sc.berkas&&kodeFs.some(f=>f.id===sc.berkas))id=sc.berkas;
        else if(sc.berkas){      /* skrip tidak tampil di tingkat ini: wakili dengan wadah bagian yang memakainya (maks 8 agar tidak kusut) */
          const f=(s.files||[]).find(x=>x.id===sc.berkas);
          if(f)for(const p of s.passages){if(sumber.size>=8)break;if(mode(f)==='tiap'||terhubung(f,p)){const c=containerOf(s,p,level);if(visibel.has(c))sumber.add(c)}}
        }
        else if(sc.bagian){const p=P(s,sc.bagian);if(p)id=containerOf(s,p,level)}
        if(id&&visibel.has(id))sumber.add(id);
      });
    }
    const redup=!ada&&!(ind&&ind.takTerlacak.length);
    const tampil=sumber.size>0||((level===null||level===undefined)&&!ada);
    if(tampil)info.push({nama:g.nama,idx:i,sumber:[...sumber],redup,anggota:kmAnak(rows,g.path).length,tetap:kmTetap(s,g.nama)});
  });
  /* posisi: tersimpan di s.kmPos, bila belum ada ditata di kolom di kanan simpul lain (tanpa mengubah cerita) */
  const ke=Math.max(0,...nodes.filter(p=>p.x!=null).map(p=>p.x+140),...(containersAt(s,level).folders||[]).filter(c=>c.x!=null).map(c=>c.x+160),...kodeFs.filter(f=>f.x!=null).map(f=>f.x+KODE_W))+70;
  info.forEach((k,i)=>{const p=s.kmPos&&s.kmPos[k.nama];k.x=p?p.x:ke;k.y=p?p.y:30+i*84});
  return kmInfo={level,key:(s.id||'')+'|'+hbKunci(s),info};
}

function kmNodesHTML(info,sel){
  return info.map(k=>{
    const t=k.nama.length>14?k.nama.slice(0,13)+'…':k.nama;
    return `<g class="nd km${k.redup?' redup':''}${sel==='km:'+k.nama?' on':''}" data-id="km:${esc(k.nama)}" data-km="1" transform="translate(${k.x} ${k.y})"><path d="M14 0H${KM_W-14}L${KM_W} 14V${KM_H-14}L${KM_W-14} ${KM_H}H14L0 ${KM_H-14}V14Z"/><text x="12" y="28" style="font-size:20px">${k.tetap?'🔒':'🗂'}</text><text x="40" y="26" class="t1">${esc(t)}</text><text x="40" y="45" class="t2">${k.redup?'belum dipanggil':k.anggota+' anggota'}</text></g>`;
  }).join('');
}

function edgesKmHTML(s,level){
  if(!kmInfo||kmInfo.level!==level)return '';
  const {nodes,folders}=containersAt(s,level);let out='';
  const pos=id=>{
    const p=nodes.find(x=>x.id===id);if(p&&p.x!=null)return{cx:p.x+70,cy:p.y+35,hw:70,hh:35};
    const c=(folders||[]).find(x=>x.id===id);if(c&&c.x!=null)return{cx:c.x+80,cy:c.y+44,hw:80,hh:44};
    const f=(s.files||[]).find(x=>x.id===id);if(f&&f.x!=null)return{cx:f.x+KODE_W/2,cy:f.y+KODE_H/2,hw:KODE_W/2,hh:KODE_H/2};
    return null;
  };
  kmInfo.info.forEach(k=>{
    const kx=k.x+KM_W/2,ky=k.y+KM_H/2;
    k.sumber.forEach(id=>{
      const a=pos(id);if(!a)return;const dx=kx-a.cx,dy=ky-a.cy;if(!(dx||dy))return;
      const [sx,sy]=clipBox(a.cx,a.cy,a.hw,a.hh,dx,dy,0),[ex,ey]=clipBox(kx,ky,KM_W/2,KM_H/2,-dx,-dy,0);
      const hl=sel&&(sel==='km:'+k.nama||sel===id);
      out+=`<path d="M${sx} ${sy} L${ex} ${ey}" fill="none" stroke="${hl?'#8B5CF6':'#B8A9D9'}" stroke-width="${hl?2:1.2}" stroke-dasharray="2 5" stroke-linecap="round"/>`;
    });
  });
  return out;
}

/* Objek penghubung agar drag peta bisa menulis posisi ke s.kmPos (bidang opsional). */
function kmProxy(s,nama){
  const k=kmInfo&&kmInfo.info.find(x=>x.nama===nama);
  const o={id:'km:'+nama,nama};
  Object.defineProperty(o,'x',{get:()=>(s.kmPos&&s.kmPos[nama]?s.kmPos[nama].x:k?k.x:0),set:v=>{s.kmPos=s.kmPos||{};s.kmPos[nama]=s.kmPos[nama]||{x:k?k.x:0,y:k?k.y:0};s.kmPos[nama].x=v;if(k)k.x=v}});
  Object.defineProperty(o,'y',{get:()=>(s.kmPos&&s.kmPos[nama]?s.kmPos[nama].y:k?k.y:0),set:v=>{s.kmPos=s.kmPos||{};s.kmPos[nama]=s.kmPos[nama]||{x:k?k.x:0,y:k?k.y:0};s.kmPos[nama].y=v;if(k)k.y=v}});
  return o;
}
