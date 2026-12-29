import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const pageErrors = [], consoleErrors = [], failedRequests = [];
page.on('pageerror', error => pageErrors.push(error.message));
page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('requestfailed', req => failedRequests.push(req.url() + ' :: ' + (req.failure()?.errorText || 'failed')));

try {
  await page.goto('http://127.0.0.1:8080', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.museum && window.PHONES?.length === 27, { timeout: 30000 }).catch(async () => {
    throw new Error('Museum scene did not initialize. globals=' + JSON.stringify(await page.evaluate(() => ({
      three: !!window.THREE, phones: window.PHONES?.length || 0, museum: !!window.museum,
      stage: !!document.querySelector('#stage'), scripts: [...document.scripts].map(x => ({src:x.src, ready:!!x.dataset.loaded}))
    }))) + ' pageErrors=' + JSON.stringify(pageErrors) +
      ' consoleErrors=' + JSON.stringify(consoleErrors) + ' failedRequests=' + JSON.stringify(failedRequests));
  });
  await page.waitForSelector('#stage canvas', { timeout: 15000 });
  await page.waitForFunction(() => window.__lab, { timeout: 30000 }).catch(() => {
    throw new Error('Repair lab module did not initialize. pageErrors=' + JSON.stringify(pageErrors) +
      ' consoleErrors=' + JSON.stringify(consoleErrors) + ' failedRequests=' + JSON.stringify(failedRequests));
  });
  const canvas = await page.locator('#stage canvas').evaluate(el => ({ width: el.width, height: el.height }));
  assert.ok(canvas.width > 0 && canvas.height > 0, 'Three.js canvas should have a drawable size');

  // Exercise every catalogue entry through the actual app selection path.
  const modelCount = await page.evaluate(() => {
    for (let i = 0; i < window.PHONES.length; i++) {
      window.museum.select(i, { noAnim: true });
      if (!window.museum.current?.model?.group) throw new Error('Model failed at index ' + i);
    }
    return window.PHONES.length;
  });
  assert.equal(modelCount, 27);

  // Check model-specific battery persistence and wired / wireless charging UI.
  await page.evaluate(() => window.museum.select(25, { noAnim: true }));
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#labWireless').isEnabled(), true);
  await page.locator('#labBattery').evaluate(el => {
    el.value = '68';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#labCharge').click();
  assert.match(await page.locator('#labChargeState').textContent(), /有线充电/);
  await page.locator('#labWireless').click();
  assert.match(await page.locator('#labChargeState').textContent(), /无线充电/);
  await page.locator('#labWireless').click();
  await page.locator('#labBattery').evaluate(el => {
    el.value = '68';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.evaluate(() => window.museum.select(24, { noAnim: true }));
  await page.waitForTimeout(120);
  await page.evaluate(() => window.museum.select(25, { noAnim: true }));
  await page.waitForTimeout(120);
  assert.equal(await page.evaluate(() => window.__lab.battery), 68);

  // Verify the teardown workflow starts and can be reset cleanly.
  await page.evaluate(() => window.museum.select(21, { noAnim: true }));
  await page.locator('[data-lab-tab="repair"]').click();
  await page.locator('#tearNext').click();
  assert.equal((await page.locator('#tearStepCount').textContent()).trim(), '1 / 9');
  await page.locator('#tearReset').click();
  assert.equal((await page.locator('#tearStepCount').textContent()).trim(), '0 / 9');

  // Drop at low height, wait for the physics body to settle, then pick the phone up.
  await page.locator('[data-lab-tab="drop"]').click();
  await page.locator('#labHeight').evaluate(el => {
    el.value = '0.2';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#labDrop').click();
  await page.waitForFunction(() => !document.querySelector('#labDamageStatus').textContent.includes('正在下落'), { timeout: 12000 });
  assert.equal(await page.evaluate(() => window.__labPhysicsActive), true, 'Landed phone should stay paused until picked up');
  await page.locator('#labPick').click();
  assert.match(await page.locator('#labDamageStatus').textContent(), /已捡起/);

  assert.deepEqual(pageErrors, [], 'Browser should not emit uncaught page errors');
  assert.deepEqual(consoleErrors, [], 'Browser should not emit console errors');
  console.log('Browser smoke test passed: 27 models, WebGL canvas, charging, battery persistence, teardown start/reset, and drop/pick-up.');
  console.log('Console errors: ' + JSON.stringify(consoleErrors) + '; failed requests: ' + JSON.stringify(failedRequests));
} finally {
  await browser.close();
}
