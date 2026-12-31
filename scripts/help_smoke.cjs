// Run with the same Playwright setup and local server as browser_smoke.cjs.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BGS_TEST_URL || 'http://127.0.0.1:8765/';
const articles = require('../archive-order.json').groups.flatMap(g => g.articles);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BGS_CHROMIUM || '/usr/bin/chromium' });
  try {
    const page = await browser.newPage({ viewport: {width:390,height:844}, reducedMotion:'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://**', route => {
      if (route.request().url().startsWith('https://chatgpt.com/')) errors.push('Unexpected ChatGPT request');
      return route.abort();
    });
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      configurable:true, value: { writeText: async text => { window.copied = text; } }
    }));
    const panel = page.locator('.reading-help');
    for (const {url} of articles) {
      await page.setViewportSize({width:390,height:844});
      await page.goto(base + url);
      assert.equal(await page.locator('header + .reading-help:visible').count(), 1, url);
      const link = panel.locator('a');
      const target = new URL(await link.getAttribute('href'));
      assert.equal(target.origin + target.pathname, 'https://chatgpt.com/');
      assert.deepEqual([...target.searchParams.keys()], ['q']);
      assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
      const prompt = target.searchParams.get('q');
      const title = (await page.title()).replace(/\s*— BGS Chronicles$/, '');
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      assert.equal(canonical, 'https://teruluce.github.io/disney-bgs/' + url);
      assert.ok(prompt.includes('記事タイトル：' + title + '\n記事URL：' + canonical + '\n'), url);
      assert.ok(prompt.endsWith('記事を取得できない場合は、推測で補わないでください。'));
      assert.ok(prompt.includes("記事概要・章見出し："));
      const expectedChapters = await page.locator('main h2:not(.record-label)').allTextContents();
      assert.ok(expectedChapters.length, url);
      const headingLine = prompt.split('記事概要・章見出し：\n')[1].split('\n')[1];
      assert.equal(headingLine, expectedChapters.map(s => s.replace(/\s+/g, ' ').trim()).join(' ／ '), url);
      if (url === 'bgs-ss-columbia.html') assert.equal(expectedChapters.length, 9);
      assert.equal(await panel.locator(".rh-preset-btn").count(), 4);
      const summary = panel.locator('summary');
      for (const width of [320,390,768,1440]) {
        await page.setViewportSize({width,height:844});
        assert.equal(await panel.locator('p').isVisible(), false, url);
        assert.equal(await panel.locator('textarea').isVisible(), false, url);
        assert.ok((await panel.boundingBox()).height <= 56, url);
        if (width >= 1024) {
          const [ask, copy, choose] = await Promise.all([link, panel.locator(".rh-copy-inline"), summary].map(el => el.boundingBox()));
          for (const box of [copy, choose]) {
            assert.ok(Math.abs(box.y + box.height / 2 - ask.y - ask.height / 2) < 2, url);
          }
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, url);
        await summary.press('Enter');
        assert.equal(await panel.locator('p').isVisible(), true, url);
        assert.equal(await panel.locator('textarea').isVisible(), true, url);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, url);
        await summary.press('Enter');
      }
      await summary.press('Enter');
      assert.equal(await panel.locator('textarea').inputValue(), prompt);
      await panel.locator('details > button').press('Enter');
      assert.equal(await page.evaluate(() => window.copied), prompt);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, url);
    }
    const prompts = new Set();
    for (const button of await panel.locator('.rh-preset-btn').all()) {
      await button.click();
      const question = await panel.locator('textarea').inputValue();
      prompts.add(question);
      assert.equal(new URL(await panel.locator('a').getAttribute('href')).searchParams.get('q'), question);
      await panel.locator('.rh-copy-inline').click();
      assert.equal(await page.evaluate(() => window.copied), question);
    }
    assert.equal(prompts.size, 4);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value:undefined}));
    await panel.locator('details > button').press('Enter');
    assert.ok(await panel.locator('textarea').evaluate(e =>
      document.activeElement === e && e.selectionEnd-e.selectionStart === e.value.length));
    // Intercept the new tab's initial request without sending an article prompt externally.
    await page.context().route('https://chatgpt.com/**', route => route.fulfill({body:'OK'}));
    const link = panel.locator('a');
    const href = await link.getAttribute('href');
    const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
    await popup.waitForURL(href);
    await popup.close();
    assert.deepEqual(errors, []);
    console.log(articles.length, 'article prompts and copies passed, including manual fallback');
  } finally { await browser.close(); }
})();
