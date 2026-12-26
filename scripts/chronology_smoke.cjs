const assert = require('node:assert/strict');
const events = require('../timeline-data.json');

async function checkCitation(page, link) {
  const sources = page.locator('.citation-sources');
  assert.equal(await sources.getAttribute('open'), null);
  const target = await link.getAttribute('href');
  const origin = await link.getAttribute('id');
  await link.press('Enter');
  assert.equal(new URL(page.url()).hash, target);
  assert.ok(await page.locator(target).isVisible());
  await page.locator(target + ' a[href="#' + origin + '"]').click();
  assert.equal(new URL(page.url()).hash, '#' + origin);
}

module.exports = async function checkIndexes(page, plain, base) {
  for (const width of [320, 390, 768, 1366]) {
    await page.setViewportSize({width,height:844});
    await page.goto(base + 'timeline.html?track=facilities&park=hk');
    assert.equal(await page.locator('.tl-item:visible').count(), 1);
    await page.locator('.tl-reset-btn').click();
    for (const track of ['tdr','facilities','fictional']) {
      await page.locator('button[data-track="'+track+'"]').click();
      assert.equal(await page.locator('.tl-item:visible').count(), events.filter(e => e.track === track).length);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    }
    await page.fill('input[type=search]', 'ザンベジ');
    assert.equal(await page.locator('.tl-item:visible').count(), 1);
    await checkCitation(page, page.locator('.cite-ref:visible'));
    await page.goto(base + 'changes.html?status=scheduled');
    assert.equal(await page.locator('.chg-item:visible').count(),events.filter(e=>e.status==='scheduled').length);
    await checkCitation(page, page.locator('.chg-item:visible .cite-ref').first());
    await page.locator('.tl-reset-btn').click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator('#chg-2026-aquatopia a[href^="timeline"]').click();
    assert.ok(await page.locator('#chg-2026-aquatopia').isVisible());
  }
  await page.goto(base + 'timeline.html?track=facilities&q=unmatched#fic-1538');
  assert.ok(await page.locator('#fic-1538').isVisible());
  assert.equal(new URL(page.url()).hash, '#fic-1538');
  assert.equal(await page.locator('input[type=search]').inputValue(), '');
  await page.setViewportSize({width:320,height:844});
  for (const name of ['sea','tot','ss-columbia']) {
    await page.goto(base + 'bgs-' + name + '.html');
    await page.locator('.bgs-tools-wrap > details > summary').first().click();
    const sources = page.locator('.bgs-tool-body details');
    for (let n = 1; n <= 3; n++) {
      const point = await page.locator('#fn-' + n).evaluate(el => el.parentElement.firstChild.textContent);
      assert.equal(await page.locator('#ref-' + n + ' dd').first().textContent(), point);
    }
    if (name === 'tot') assert.equal(await sources.locator('#ref-3 a[href="#prologue"]').count(), 1);
    if (name === 'ss-columbia') assert.equal(await sources.locator('#ref-3 a[href="#liners"]').count(), 1);
    assert.equal(await sources.getAttribute('open'), null);
    await page.locator('#fn-3').focus();
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#ref-3');
    assert.ok(await page.locator('#ref-3').isVisible());
    await page.locator('#ref-3 a[href="#fn-3"]').click();
    assert.equal(new URL(page.url()).hash, '#fn-3');
    const summary = page.locator('.bgs-tools-wrap > details > summary').last();
    assert.match(await summary.innerText(), /Field Note/);
    const check = page.locator('.bgs-check-item input').first();
    await summary.click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await check.check();
    await page.reload();
    await summary.click();
    assert.ok(await check.isChecked());
    await page.locator('.bgs-check-reset').click();
    assert.equal(await check.isChecked(), false);
  }
  await plain.goto(base + 'timeline.html');
  assert.equal(await plain.locator('.tl-item:visible').count(),events.length);
  assert.equal(await plain.locator('.ref-ledger').isVisible(), false);
  await plain.locator('.citation-sources > summary').click();
  assert.equal(await plain.locator('.ref-ledger > li:visible').count(), events.length);
  await plain.goto(base + 'changes.html');
  assert.equal(await plain.locator('.chg-item:visible').count(),events.filter(e=>e.status).length);
  assert.equal(await plain.locator('.ref-ledger').isVisible(), false);
  await plain.locator('.citation-sources > summary').click();
  assert.equal(await plain.locator('.ref-ledger > li:visible').count(), events.filter(e=>e.status).length);
  await plain.goto(base + 'bgs-sea.html');
  await plain.locator('.bgs-tool-box summary').first().click();
  await plain.locator('.bgs-tool-body details summary').click();
  assert.ok(await plain.locator('#ref-3').isVisible());
  await plain.locator('#ref-3 a[href="#fn-3"]').click();
  assert.equal(new URL(plain.url()).hash, '#fn-3');
  await plain.goto(base + 'bgs-bb.html');
  assert.ok(await plain.getByText('読了目安 · 4分', {exact:true}).isVisible());
  const overview = plain.locator('.article-overview');
  assert.equal(await overview.locator('p').isVisible(), false);
  await overview.locator('summary').click();
  assert.ok(await overview.locator('p').isVisible());
  console.log('PASS chronology: tracks, filters, references, changes, checklists, no JS');
};
