/* ═══ editor/peta/peta-sambung.js — Peta: sambung bagian (tarik garis, ke folder, lembar bawah di HP) ═══
   Tugas: logika sambung bagian → bagian/folder + lembar bawah "Sambungkan ke…". Larangan: tidak mengubah skema (hanya a.choices.push).
   Juga: node skrip (kode) di Peta — kodeDiLevel, kodeNodesHTML, edgesKodeHTML, sambungKode (hanya baca/ubah p.refs, f.x/f.y opsional).
   Dipanggil dari peta.js & peta-interaksi.js. Memakai S, P, uid, esc, toast, save, drawMap, terhubung (player.js), clipBox (peta.js). */

/* Bagian pertama di sebuah folder (bagian ★ awal dulu, lalu urutan biasa; turun ke sub-bab bila kosong). */
function bagianPertamaFolder(s,cid){
  const antre=[cid],lihat=new Set();
  while(antre.length){
    const c=antre.shift();if(lihat.has(c))continue;lihat.add(c);
    const ps=s.passages.filter(p=>p.chapter===c);
    if(ps.length)return (ps.find(p=>p.start)||ps[0]).id;
    s.chapters.filter(x=>x.parent===c).forEach(x=>antre.push(x.id));
  }
  return null;
}

/* Sambung a → tujuan. keFolder=true: keId adalah id folder. Mengembalikan teks hasil (untuk toast). */
function sambungKe(s,dariId,keId,keFolder){
  const a=P(s,dariId);if(!a)return 'Bagian asal tidak ditemukan.';
  const tujuan=keFolder?bagianPertamaFolder(s,keId):keId;
  if(!tujuan)return 'Folder itu belum punya bagian.';
  const b=P(s,tujuan);if(!b)return 'Bagian tujuan tidak ditemukan.';
  if(a.id===b.id)return 'Tidak bisa menyambung ke bagian yang sama.';
  if(a.choices.some(c=>c.to===b.id))return 'Sudah tersambung ke "'+b.title+'".';
  a.choices.push({id:uid(),text:b.title,to:b.id});
  save();
  return 'Tersambung ke "'+b.title+'".';
}

/* Garis putus-putus sementara saat menarik dari node. d = state drag (ada d.obj), e = pointer event. */
function garisSementara(d,e){
  const sv=document.getElementById('msv'),mg=document.getElementById('mg');if(!sv||!mg)return;
  const r=sv.getBoundingClientRect();
  const x=(e.clientX-r.left-view.x)/view.k,y=(e.clientY-r.top-view.y)/view.k;
  let t=document.getElementById('tmpl');
  if(!t){
    t=document.createElementNS('http://www.w3.org/2000/svg','path');
    t.id='tmpl';t.setAttribute('fill','none');t.setAttribute('stroke','#3B82F6');
    t.setAttribute('stroke-width','2.5');t.setAttribute('stroke-dasharray','7 5');
    t.setAttribute('marker-end','url(#mb)');t.style.pointerEvents='none';
    mg.appendChild(t);
  }
  t.setAttribute('d','M'+(d.obj.x+70)+' '+(d.obj.y+35)+' L'+x+' '+y);
  /* sorot tujuan di bawah jari */
  const atas=document.elementFromPoint(e.clientX,e.clientY),nd=atas&&atas.closest?atas.closest('.nd'):null;
  document.querySelectorAll('.nd.tujuan').forEach(n=>{if(n!==nd)n.classList.remove('tujuan')});
  if(nd&&nd.dataset.id!==d.id)nd.classList.add('tujuan');
}

/* Selesai menarik: sambung ke node/folder di bawah jari (atau batal bila dilepas di kosong). */
function akhiriTarik(d,e){
  const t=document.getElementById('tmpl');if(t)t.remove();
  document.querySelectorAll('.nd.tujuan').forEach(n=>n.classList.remove('tujuan'));
  const atas=document.elementFromPoint(e.clientX,e.clientY),nd=atas&&atas.closest?atas.closest('.nd'):null;
  if(!nd||nd.dataset.id===d.id)return;
  if(nd.dataset.kode)toast(sambungKode(S(),d.id,nd.dataset.id));
  else toast(sambungKe(S(),d.id,nd.dataset.id,nd.classList.contains('folder')));
}

/* ── Lembar bawah (khusus HP): ketuk dua kali node → Ubah isi / Sambungkan ke… ── */
const lembarBaru=e=>Date.now()-e._t<350;
function lembarTutup(){const e=document.getElementById('lembar');if(e)e.remove()}
function lembarBuka(html){
  lembarTutup();
  const e=document.createElement('div');e.id='lembar';e.className='lembar';
  e.innerHTML='<div class="lembar-scrim" data-l="tutup"></div><div class="lembar-isi">'+html+'</div>';
  e._t=Date.now(); /* klik susulan dari ketukan yang membuka lembar diabaikan (lihat lembarBaru) */
  document.body.appendChild(e);
  return e;
}
function lembarMenuBagian(id){
  const s=S(),p=P(s,id);if(!p)return;
  const e=lembarBuka('<h3>'+esc(p.title)+'</h3><button type="button" class="lembar-baris" data-l="ubah">✎ Ubah isi</button><button type="button" class="lembar-baris" data-l="sambung">🔗 Sambungkan ke…</button>');
  e.onclick=ev=>{
    if(lembarBaru(e))return;
    const b=ev.target.closest('[data-l]');if(!b)return;
    if(b.dataset.l==='tutup')return lembarTutup();
    if(b.dataset.l==='ubah'){lembarTutup();ideBukaBerkas('p',id);render();return}
    if(b.dataset.l==='sambung')lembarSambung(id);
  };
}
function lembarSambung(id){
  const s=S(),a=P(s,id);if(!a)return;
  const e=lembarBuka('<h3>Sambungkan ke…</h3><input type="search" class="lq" data-tanpa-live placeholder="Cari bagian atau folder…" autocomplete="off"><div class="lembar-daftar"></div>');
  const q=e.querySelector('.lq'),df=e.querySelector('.lembar-daftar');
  const gambar=()=>{
    const k=q.value.trim().toLowerCase(),sudah=new Set(a.choices.map(c=>c.to));
    const fl=s.chapters.filter(c=>bagianPertamaFolder(s,c.id)&&(!k||String(c.title).toLowerCase().includes(k)));
    const ps=s.passages.filter(p=>p.id!==id&&(!k||String(p.title).toLowerCase().includes(k)));
    const bar=(dat,ikon,judul,ket,sdh)=>'<button type="button" class="lembar-baris" '+dat+(sdh?' disabled':'')+'><span>'+ikon+' '+esc(judul)+'</span>'+(ket?'<small>'+esc(ket)+'</small>':'')+(sdh?'<small>sudah tersambung</small>':'')+'</button>';
    let h=fl.slice(0,20).map(c=>bar('data-f="'+c.id+'"','📁',c.title,'ke bagian pertama',sudah.has(bagianPertamaFolder(s,c.id)))).join('');
    h+=ps.slice(0,60).map(p=>{const b=s.chapters.find(c=>c.id===p.chapter);return bar('data-p="'+p.id+'"','📄',p.title,b?b.title:'',sudah.has(p.id))}).join('');
    df.innerHTML=h||'<p class="sub" style="padding:12px">Tidak ada yang cocok.</p>';
  };
  q.oninput=gambar;gambar();
  e.onclick=ev=>{
    if(lembarBaru(e))return;
    const b=ev.target.closest('[data-l],[data-p],[data-f]');if(!b||b.disabled)return;
    if(b.dataset.l==='tutup')return lembarTutup();
    const keF=!!b.dataset.f;
    const hasil=sambungKe(S(),id,keF?b.dataset.f:b.dataset.p,keF);
    lembarTutup();drawMap();toast(hasil);
  };
}

/* ── Node skrip (Kode) di Peta: kotak putus-putus berikon </>, garis putus-putus abu-abu ke bagian yang memakainya ── */
const KODE_W=140,KODE_H=56;
function kodeDiLevel(s,nodes){return (s.files||[]).filter(f=>!f.milik&&nodes.some(p=>terhubung(f,p)))}
function kodePosisi(s,nodes,fs){
  const ke=Math.max(0,...nodes.filter(p=>p.x!=null).map(p=>p.x))+220;let i=0;
  fs.forEach(f=>{if(f.x==null||f.y==null){f.x=ke;f.y=30+i*84}i++});
}
function kodeNodesHTML(s,nodes,fs){
  return fs.map(f=>{
    const n=nodes.filter(p=>terhubung(f,p)).length,t=f.name.length>16?f.name.slice(0,15)+'…':f.name;
    return `<g class="nd kode${sel===f.id?' on':''}" data-id="${f.id}" data-kode="1" transform="translate(${f.x} ${f.y})"><rect width="${KODE_W}" height="${KODE_H}" rx="10"${ideWarna(f)?` style="stroke:${ideWarna(f)};stroke-width:2.5;fill:${ideWarna(f)}26"`:''}/><text x="12" y="24" class="t1">&lt;/&gt; ${esc(t)}</text><text x="12" y="44" class="t2">dipakai ${n} bagian</text></g>`;
  }).join('');
}
function edgesKodeHTML(s,level){
  const {nodes}=containersAt(s,level),fs=kodeDiLevel(s,nodes);let out='';
  fs.forEach(f=>{
    if(f.x==null||f.y==null)return;
    const fcx=f.x+KODE_W/2,fcy=f.y+KODE_H/2;
    nodes.forEach(p=>{
      if(p.x==null||p.y==null||!terhubung(f,p))return;
      const pcx=p.x+70,pcy=p.y+35,dx=fcx-pcx,dy=fcy-pcy;if(!(dx||dy))return;
      const [sx,sy]=clipBox(pcx,pcy,70,35,dx,dy,0),[ex,ey]=clipBox(fcx,fcy,KODE_W/2,KODE_H/2,-dx,-dy,0);
      const hl=sel&&(sel===f.id||sel===p.id);
      out+=`<path d="M${sx} ${sy} L${ex} ${ey}" fill="none" stroke="${hl?'#3B82F6':'#A3A3A3'}" stroke-width="${hl?2:1.2}" stroke-dasharray="5 4"/>`;
    });
  });
  return out;
}
/* Tarik dari bagian ke skrip = sambungkan skrip itu ke bagian (p.refs). */
function sambungKode(s,pid,fid){
  const p=P(s,pid),f=(s.files||[]).find(x=>x.id===fid);if(!p||!f)return 'Skrip tidak ditemukan.';
  if(terhubung(f,p))return 'Skrip "'+f.name+'" sudah tersambung.';
  p.refs=p.refs||[];p.refs.push(f.id);
  if(p.noAuto)p.noAuto=p.noAuto.filter(x=>x!==f.id);
  save();return 'Skrip "'+f.name+'" disambungkan.';
}
