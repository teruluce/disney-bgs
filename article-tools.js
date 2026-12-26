(() => {
  const panel = document.querySelector('.bgs-tools-wrap');
  const checks = [...panel.querySelectorAll('input')];
  const key = 'bgs-field-notes-v1:' + location.pathname.split('/').pop();
  const foot = panel.querySelector('.bgs-check-foot');
  function refresh() {
    const selected = checks.filter(c => c.checked).map(c => c.value);
    panel.querySelector('.bgs-tool-badge').textContent = selected.length + ' / ' + checks.length;
    for (const c of checks) c.closest('li').classList.toggle('is-done', c.checked);
    return selected;
  }
  function unavailable() {
    foot.querySelector('span').textContent = 'このブラウザーでは保存できません。';
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    for (const c of checks) c.checked = Array.isArray(saved) && saved.includes(c.value);
  } catch { unavailable(); }
  function save() {
    const selected = refresh();
    try { localStorage.setItem(key, JSON.stringify(selected)); } catch { unavailable(); }
  }
  panel.addEventListener('change', save);
  foot.querySelector('button').onclick = () => {
    for (const c of checks) c.checked = false;
    save();
  };
  refresh();
  foot.hidden = false;
})();
