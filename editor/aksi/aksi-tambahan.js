/* ═══ editor/aksi/aksi-tambahan.js — _syncLokalKeCloud (sinkron lokal → cloud saat login) ═══ */
/* ╔═══ AWAL FUNGSI _syncLokalKeCloud ═══╗ */
async function _syncLokalKeCloud() {
  if(!sb || !sbUser) return;
  if(sbUser.is_anonymous) return;
  await new Promise(r => setTimeout(r, 500));

  // ← TAMBAH: verifikasi ID
  const { data: { session } } = await sb.auth.getSession();
  console.log('[sync] sbUser.id =', sbUser.id);
  console.log('[sync] session.user.id =', session?.user?.id);
  console.log('[sync] sama? =', sbUser.id === session?.user?.id);

  if(!db || !Array.isArray(db.stories) || db.stories.length === 0) return;
  for (const story of db.stories) {
    if(!story || !story.id || !story.title) continue;
    try { await sbSaveStory(story); }
    catch(e) { console.warn('Sync lokal gagal:', e.message || e, '| story.id:', story.id); }
  }
  
}
/* ╚═══ AKHIR FUNGSI _syncLokalKeCloud ═══╝ */
