/* ═══ editor/dialog/sambung.js — sambungan otomatis antar bagian ═══
   link, joinChain, chain. Logika data, bukan dialog. */
function link(a,b,t){if(!a.choices.some(c=>c.to===b.id))a.choices.push({id:uid(),text:t,to:b.id})}
function joinChain(s,p){const l=s.passages.filter(x=>x.chapter===p.chapter&&x!==p).pop();if(l){link(l,p,'Lanjut ke: '+p.title);link(p,l,'Kembali ke: '+l.title)}}
function chain(s,cid){const ps=s.passages.filter(p=>p.chapter===cid);for(let i=1;i<ps.length;i++){link(ps[i-1],ps[i],'Lanjut ke: '+ps[i].title);link(ps[i],ps[i-1],'Kembali ke: '+ps[i-1].title)}}
