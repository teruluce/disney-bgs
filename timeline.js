// Filter the published HTML. The bibliography stays available without JavaScript.
(() => {
  const all = selector => [...document.querySelectorAll(selector)];
  const one = selector => document.querySelector(selector);
  const ledgers = all('[data-ledger]');
  const buttons = all('.track-switch button');
  const fields = all('.tl-filters select');
  const query = one('.tl-filters input');
  const jumps = one('.era-jumps');
  const url = new URL(location.href);
  const normalize = text => text.normalize('NFKC').toLowerCase().trim();
  const labels = {tdl:'東京ディズニーランド', tds:'東京ディズニーシー', hk:'香港ディズニーランド',
    wdw:'ウォルト・ディズニー・ワールド', dlr:'カリフォルニア ディズニーランド・リゾート',
    closed:'終了済み', updated:'変更済み', scheduled:'予定'};
  let current;

  function filter(update = true) {
    const term = normalize(query.value);
    const params = new URLSearchParams();
    if (buttons.length) params.set('track', current);
    if (term) params.set('q', query.value);
    for (const field of fields) if (field.value) params.set(field.name, field.value);
    let count = 0;
    for (const row of all('.tl-item,.chg-item')) {
      row.hidden = row.closest('[data-ledger]').hidden || !normalize(row.textContent).includes(term)
        || fields.some(f => f.value && row.dataset[f.name] !== f.value);
      document.getElementById('ref-' + row.id).hidden = row.hidden;
      if (!row.hidden) count++;
    }
    jumps.replaceChildren();
    for (const era of all('.era-section')) {
      era.hidden = !era.querySelector('.tl-item:not([hidden])');
      if (era.hidden) continue;
      const link = document.createElement('a');
      link.href = '#' + era.id;
      link.textContent = era.querySelector('h3').textContent;
      const li = document.createElement('li');
      li.append(link);
      jumps.append(li);
    }
    one('.references').hidden = !count;
    one('output').textContent = count ? count + '件' : '該当する記録はありません。';
    if (update) history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''));
  }

  function selectTrack(track, initial = false) {
    current = track;
    for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.track === current);
    const ledger = ledgers.find(el => el.dataset.ledger === current);
    for (const el of ledgers) el.hidden = el !== ledger;
    query.value = initial ? url.searchParams.get('q') || '' : '';
    for (const field of fields) {
      field.length = 1;
      const values = new Set([...ledger.querySelectorAll('.tl-item,.chg-item')].map(row => row.dataset[field.name]));
      for (const value of values) field.add(new Option(labels[value] || value, value));
      const value = url.searchParams.get(field.name);
      if (initial && values.has(value)) field.value = value;
    }
    filter(!initial);
  }

  const target = document.getElementById(location.hash.slice(1).replace(/^(ref|fn)-/, ''));
  const requested = target?.closest('[data-ledger]')?.dataset.ledger || url.searchParams.get('track');
  selectTrack(ledgers.find(el => el.dataset.ledger === requested)?.dataset.ledger || ledgers[0].dataset.ledger, true);
  // A direct record link takes priority if the URL filters would hide it.
  if (target?.matches('.tl-item,.chg-item') && target.hidden) {
    const fragment = location.hash;
    selectTrack(current);
    history.replaceState(null, '', location.pathname + location.search + fragment);
    const destination = document.getElementById(fragment.slice(1));
    const sources = destination?.closest('.citation-sources');
    if (sources) sources.open = true;
    destination?.scrollIntoView();
  }
  for (const button of buttons) button.onclick = () => selectTrack(button.dataset.track);
  for (const el of all('.tl-filters,.track-switch')) el.hidden = false;
  one('.tl-filters').oninput = () => filter();
  one('.tl-reset-btn').onclick = () => selectTrack(current);
  one('.tl-filter-toggle').onclick = event => {
    event.currentTarget.setAttribute('aria-expanded', one('#filters').classList.toggle('open'));
  };
})();
