/* TANIRO local backup & restore. Stores only Taniro-prefixed localStorage keys. */
(() => {
  const PREFIX = 'taniro_';
  const $ = id => document.getElementById(id);
  function collect() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX)) data[key] = localStorage.getItem(key);
    }
    return data;
  }
  function exportBackup() {
    const backup = {
      app: 'TANIRO', schemaVersion: 1,
      createdAt: new Date().toISOString(),
      description: 'Taniro local account backup',
      data: collect()
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().replace(/[:.]/g,'-');
    a.href = url; a.download = `TANIRO_BACKUP_${stamp}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    if (typeof toast === 'function') toast('فایل پشتیبان دانلود شد');
  }
  async function restoreFile(file) {
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (backup?.app !== 'TANIRO' || backup?.schemaVersion !== 1 || !backup?.data || typeof backup.data !== 'object') {
        throw new Error('این فایل پشتیبان معتبر Taniro نیست.');
      }
      const entries = Object.entries(backup.data);
      if (!entries.length || entries.some(([k,v]) => !k.startsWith(PREFIX) || typeof v !== 'string')) {
        throw new Error('محتوای پشتیبان نامعتبر است.');
      }
      const when = backup.createdAt ? new Date(backup.createdAt).toLocaleString('fa-IR') : 'نامشخص';
      const ok = confirm(`پشتیبان مربوط به ${when} است.\n\nاین کار اطلاعات ذخیره‌شده فعلی Taniro را با فایل جایگزین می‌کند و صفحه دوباره بارگذاری می‌شود.\n\nادامه می‌دهی؟`);
      if (!ok) return;
      // Remove current Taniro keys, then restore the snapshot. Other website localStorage keys are untouched.
      const oldKeys = [];
      for (let i=0; i<localStorage.length; i++) {
        const k=localStorage.key(i); if (k && k.startsWith(PREFIX)) oldKeys.push(k);
      }
      oldKeys.forEach(k=>localStorage.removeItem(k));
      entries.forEach(([k,v])=>localStorage.setItem(k,v));
      alert('بازیابی موفق بود. سایت دوباره باز می‌شود.');
      location.reload();
    } catch (err) {
      alert(err?.message || 'فایل قابل بازیابی نیست.');
    } finally {
      $('restoreFile').value = '';
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('backupBtn')?.addEventListener('click', exportBackup);
    $('restoreBtn')?.addEventListener('click', () => $('restoreFile')?.click());
    $('restoreFile')?.addEventListener('change', e => restoreFile(e.target.files?.[0]));
  });
})();
