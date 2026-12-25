const assert = require('node:assert/strict');
const events = require('../timeline-data.json');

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
    await page.locator('.cite-ref:visible').click();
    assert.ok(await page.locator('dialog').isVisible());
    await page.keyboard.press('Escape');
    await page.goto(base + 'changes.html?status=scheduled');
    assert.equal(await page.locator('.chg-item:visible').count(),events.filter(e=>e.status==='scheduled').length);
    await page.locator('.tl-reset-btn').click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator('#chg-2026-aquatopia a[href^="timeline"]').click();
    assert.ok(await page.locator('#chg-2026-aquatopia').isVisible());
  }
  await page.setViewportSize({width:320,height:844});
  for (const name of ['sea','tot','ss-columbia']) {
    await page.goto(base + 'bgs-' + name + '.html');
    await page.locator('.bgs-tools-wrap > details > summary').first().click();
    const sources = page.locator('.bgs-tool-body details');
    assert.equal(await sources.getAttribute('open'), null);
    await page.locator('#fn-3').focus();
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#ref-3');
    assert.ok(await page.locator('#ref-3').isVisible());
    await page.locator('#ref-3 a[href="#fn-3"]').click();
    assert.equal(new URL(page.url()).hash, '#fn-3');
    const summary = page.locator('.bgs-tools-wrap > details > summary').last();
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
  await plain.goto(base + 'changes.html');
  assert.equal(await plain.locator('.chg-item:visible').count(),events.filter(e=>e.status).length);
  await plain.goto(base + 'bgs-sea.html');
  await plain.locator('.bgs-tool-box summary').first().click();
  await plain.locator('.bgs-tool-body details summary').click();
  assert.ok(await plain.locator('#ref-3').isVisible());
  await plain.locator('#ref-3 a[href="#fn-3"]').click();
  assert.equal(new URL(plain.url()).hash, '#fn-3');
  console.log('PASS chronology: tracks, filters, references, changes, checklists, no JS');
};
