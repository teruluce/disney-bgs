/* Start the local server as for browser_smoke.cjs. No external requests required. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {records, relations} = require('../research.json');
const base = process.env.BGS_TEST_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({executablePath:process.env.BGS_CHROMIUM || '/usr/bin/chromium'});
  try {
    const page = await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://fonts.**/*', route => route.abort());
    await page.goto(base + 'connections.html');
    const selected = page.locator('article:visible');
    const nodes = page.locator('.plot a');
    const query = page.locator('input');
    const list = page.locator('#directory li:visible');
    const reset = page.locator('button[type=reset]');
    assert.equal(await selected.getAttribute('id'), 'sea');
    assert.equal(await list.count(), Object.keys(records).length);
    assert.equal(await nodes.count(),Object.keys(records).length);
    assert.equal(await page.locator('.plot path').count(),relations.length);
    await query.fill('ハイタワー');
    assert.ok(await list.count() > 0 && await list.count() < Object.keys(records).length);
    await reset.click();
    await page.locator('[data-view=tree]').click();
    await page.locator('#tree select').selectOption('hightower');
    await page.locator('[data-depth="2"]').click();
    assert.ok(await page.locator('.layers [data-level="2"]').count());
    await page.locator('[data-depth="1"]').click();
    assert.equal(await page.locator('.layers [data-level="2"]').count(), 0);
    await page.locator('.layers a[href="#hotel"]').click();
    assert.equal(await page.locator('#tree select').inputValue(), 'hightower');
    await selected.locator('.center-on').click();
    assert.equal(await page.locator('.layers [data-level="0"]').getAttribute('href'), '#hotel');
    await page.locator('[data-view=network]').click();
    await page.locator('.plot a[href="#hightower"]').hover();
    assert.equal(await page.locator('.plot .direct').count(),
      relations.filter(e => [e.from,e.to].includes('hightower')).length);
    await page.mouse.move(0,0);
    assert.equal(await page.locator('.plot .direct').count(),0);
    const transform = () => page.locator('.plot').evaluate(e => e.style.transform);
    const scale = value => Number(value.match(/scale\(([^)]+)\)/)[1]);
    const initial = scale(await transform());
    await page.getByLabel('拡大', {exact:true}).click();
    const zoomed = await transform();
    assert.ok(Math.abs(scale(zoomed) / initial - 1.2) < .001);
    await page.locator('.frame').evaluate(frame => frame.scrollIntoView({block:'start'}));
    const box = await page.locator('.frame').boundingBox();
    await page.mouse.move(box.x+40,box.y+35);
    await page.mouse.down();
    await page.mouse.move(box.x+100,box.y+85,{steps:5});
    await page.mouse.up();
    assert.notEqual(await transform(), zoomed);
    await page.getByText('位置と倍率を戻す').click();
    await page.locator('.frame').press('ArrowLeft');
    assert.match(await transform(), /40px/);
    await page.locator('.frame').press('0');
    await page.locator('.plot a[href="#falco"]').press('Enter');
    assert.equal(await selected.getAttribute('id'), 'falco');
    await selected.locator('summary').first().click();
    assert.ok(await selected.locator('.source').first().isVisible());
    await selected.locator('.cross').click();
    await page.waitForURL('**/archives.html#entry-falco');
    assert.ok(await page.locator('#entry-falco[open]').count());
    await page.locator('#entry-falco .cross').click();
    await page.waitForURL('**/connections.html#falco');
    await page.locator('[data-view=list]').click();
    assert.ok(await page.locator('#network').isHidden());
    await page.setViewportSize({width:320,height:800});
    await page.goto(base+'connections.html');
    assert.ok(await page.locator('#network').isHidden());
    await page.locator('[data-view=network]').click();
    const frameWidth = await page.locator('.frame').evaluate(e => e.getBoundingClientRect().width);
    assert.ok(frameWidth <= 320, `chart frame overflows the screen: ${frameWidth}px`);
    await page.locator('[data-view=list]').click();
    await page.setViewportSize({width:768,height:900});
    await page.goto(base+'connections.html');
    await page.waitForFunction(() => document.querySelector('.plot').style.transform);
    assert.equal(await page.evaluate(() => {
      const f = document.querySelector('.frame').getBoundingClientRect();
      return [...document.querySelectorAll('.plot a')].filter(a => {
        const r = a.getBoundingClientRect();
        return r.left < f.left || r.right > f.right || r.top < f.top || r.bottom > f.bottom;
      }).length;
    }), 0, 'nodes clipped on tablet');
    await page.setViewportSize({width:320,height:800});
    await page.goto(base+'connections.html');
    // Phones start from a few people and places, with the record right below.
    await page.locator('.hubs a[href="#hightower"]').click();
    assert.equal(await selected.getAttribute('id'),'hightower');
    assert.equal(await page.locator('.hubs a[aria-current]').getAttribute('href'),'#hightower');
    const order = await page.evaluate(() => ['.hubs','.notes','#directory']
      .map(s => document.querySelector(s).getBoundingClientRect().top));
    assert.ok(order[0] < order[1] && order[1] < order[2], `phone order ${order}`);
    for (const key of Object.keys(records)) {
      await page.locator(`#directory a[href="#${key}"]`).click();
      assert.equal(await selected.getAttribute('id'),key);
      assert.equal(await selected.locator('.neighbor').count(),relations.filter(e => [e.from,e.to].includes(key)).length);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),false);
    }
    await page.goto(base + 'archives.html');
    for (const park of records.sea.parks) {
      await page.selectOption('#park', park);
      assert.ok(await page.locator('#book-sea').isVisible(), park);
    }
    await reset.click();
    await query.fill('Laughing Place');
    assert.ok(await page.locator('#book-sea[open]').isVisible());
    await reset.click();
    await page.selectOption('#kind','出典未確認');
    assert.equal(await page.locator('.entry:visible:not([data-kind="出典未確認"])').count(),0);
    await reset.click();
    await page.locator('details').evaluateAll(nodes => nodes.forEach(d => d.open = true));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),false);
    assert.deepEqual(errors,[]);
    const plain = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await plain.route('https://fonts.**/*', route => route.abort());
    await plain.goto(base+'connections.html');
    assert.equal(await plain.locator('article:visible').count(),Object.keys(records).length);
    await plain.goto(base+'archives.html');
    assert.ok(await plain.locator('.book').count());
    assert.ok(await plain.locator('form').isHidden());
    await require('./chronology_smoke.cjs')(page, plain, base);
    assert.deepEqual(errors, []);
    console.log('PASS research: graph, search, filters, cross-links, mobile records, bibliography and no JS');
  } finally { await browser.close(); }
})();
