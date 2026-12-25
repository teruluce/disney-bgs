(() => {
  const panel = document.querySelector('.bgs-tools-wrap');
  // Open the source before the browser follows the original fragment link.
  panel.addEventListener('click', event => {
    const link = event.target.closest('.cite-ref');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const note = document.getElementById(link.hash.slice(1));
    const sources = note?.closest('details');
    if (sources) sources.open = true;
  });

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
