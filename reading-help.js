// Optional enhancement. Only the public title, canonical URL and these instructions leave the page.
(() => {
  const panel = document.querySelector('.reading-help');
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  const title = document.title.replace(/\s*— BGS Chronicles$/, '').trim();
  if (!panel || !title || !/^https:\/\/teruluce\.github\.io\/disney-bgs\/[a-z0-9-]+\.html$/.test(canonical)) return;

  const prompt = `BGS Chroniclesの以下の記事を主資料として、記事の内容を初めて読む人にも分かりやすく解説してください。

記事タイトル：${title}
記事URL：${canonical}

目的は記事の理解を深めることであり、サイト自体のレビューや競合比較ではありません。

記事の主題と重要な背景設定を整理し、記事に基づく情報とAI独自の補足を区別してください。重要な事実誤認や不確かな情報がある場合は、必要に応じて説明してください。

回答末尾に参照資料としてBGS Chroniclesの名称、記事タイトル、記事URLを明記してください。

記事を取得できない場合は、推測で補わないでください。`;

  const field = panel.querySelector('textarea');
  const status = panel.querySelector('[role="status"]');
  field.value = prompt;
  panel.querySelector('a').href = 'https://chatgpt.com/?q=' + encodeURIComponent(prompt);
  panel.querySelector('button').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      status.textContent = 'コピーしました。ChatGPTに貼り付けてください。';
    } catch {
      field.focus();
      field.select();
      status.textContent = '上の質問文を選択して手動でコピーしてください。';
    }
  });
  panel.hidden = false;
})();
