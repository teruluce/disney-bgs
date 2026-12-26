(() => {
  const panel = document.querySelector('.reading-help');
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  const title = document.title.replace(/\s*— BGS Chronicles$/, '').trim();
  if (!panel || !title || !/^https:\/\/teruluce\.github\.io\/disney-bgs\/[a-z0-9-]+\.html$/.test(canonical || '')) return;
  const PRESETS = [
    {
      id: 'explain',
      label: '分かりやすく解説',
      task: 'この記事の内容を初めて読む人にも分かりやすく整理して解説してください。物語内の設定と現実のパーク史が混在しないよう分けて説明してください。',
    },
    {
      id: 'verify',
      label: '出典・事実関係を確認',
      task: 'この記事で述べられている主な事実・年代・設定について、どの記述が一次資料や公式情報で裏付けられ、どの記述が二次資料・現地観察・考察・未確認事項にあたるかを整理してください。誤認や不確かな点があれば慎重に指摘してください。',
    },
    {
      id: 'field',
      label: '現地で探せるポイント',
      task: 'この記事の内容を踏まえ、実際のパークで観察しやすい看板・窓や壁面の装飾・小道具・刻印・建築様式などのポイントを優先順位つきで挙げてください。記事に記載がない現地情報は推測せず「AI独自の補足」として区別してください。',
    },
    {
      id: 'deepen',
      label: '関連人物・施設を深掘り',
      task: 'この記事に登場する主要な人物・組織・施設・出来事のつながりを整理し、BGS Chronicles の他のテーマや関連施設と合わせて調べる際の見通しを示してください。',
    },
  ];

  const overview = document.querySelector('meta[name="description"]').content;
  const chapters = [...document.querySelectorAll('main h2:not(.record-label)')]
    .map(el => el.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const field = panel.querySelector('textarea');
  const link = panel.querySelector('a');
  const details = panel.querySelector('details');
  const status = panel.querySelector('[role="status"]');
  const actions = document.createElement('div');
  actions.className = 'rh-actions';
  const copy = panel.querySelector('button');
  const quick = copy.cloneNode(true);
  quick.className = 'rh-copy-inline';
  link.before(actions);
  actions.append(link, quick);
  actions.after(status);
  const bar = document.createElement('div');
  bar.className = 'rh-presets';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '質問の用途を選択');
  field.before(bar);
  function apply(preset) {
    field.value = `記事タイトル：${title}
記事URL：${canonical}

記事概要・章見出し：
${overview}
${chapters.join(' ／ ')}

${preset.task}
記事の記述とAIの補足を区別し、不明点は推測しないでください。回答末尾にBGS Chronicles、記事名・URL、参照資料を明記してください。
記事を取得できない場合は、推測で補わないでください。`;
    link.href = 'https://chatgpt.com/?q=' + encodeURIComponent(field.value);
    for (const button of bar.children) button.setAttribute('aria-pressed', button.dataset.preset === preset.id);
    status.textContent = '';
  }
  for (const preset of PRESETS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rh-preset-btn';
    button.dataset.preset = preset.id;
    button.textContent = preset.label;
    button.onclick = () => apply(preset);
    bar.append(button);
  }
  quick.onclick = copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = 'コピーしました。ChatGPTに貼り付けてください。';
    } catch {
      details.open = true;
      field.focus();
      field.select();
      status.textContent = '質問文を選択して手動でコピーしてください。';
    }
  };
  apply(PRESETS[0]);
  panel.hidden = false;
})();
