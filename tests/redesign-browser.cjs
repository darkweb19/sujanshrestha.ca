/* eslint-disable @typescript-eslint/no-require-imports -- Standalone browser acceptance checks. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/opt/codex/cua_node/lib/node_modules/playwright');
const baseURL = process.env.TOOLKIT_BASE_URL || 'http://localhost:3000';
const artifacts = process.env.TOOLKIT_ARTIFACTS || '/tmp/redesign-browser';
const checks = [];
const routePaths = ['/', '/blogs', '/blogs/reverse-proxy-ssrf-cannon', '/blogs/supabase-unlimited-free', '/agents-skill'];
function noOverflow(page) { return page.evaluate(() => document.documentElement.scrollWidth <= innerWidth); }
(async () => {
  fs.mkdirSync(artifacts, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true, ignoreHTTPSErrors: process.env.TOOLKIT_HTTPS_TEST === '1' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    // Public pages retain content, unique canonical metadata, usable layout and working links.
    for (const route of routePaths) {
      const response = await page.goto(baseURL + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
      assert.equal(response.status(), 200, route);
      assert.equal(await page.locator('h1').count(), 1, `${route} has one h1`);
      assert.ok((await page.title()).includes('Sujan'), `${route} title identifies author`);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), `https://sujanshrestha.ca${route === '/' ? '' : route}`, `${route} canonical`);
      for (const width of [375, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        assert.ok(await noOverflow(page), `${route} fits ${width}px`);
      }
    }
    checks.push('Five public routes return HTTP 200, one h1, correct canonical, and no overflow at 375/768/1440px');
    await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => ({ tag: document.activeElement.tagName, href: document.activeElement.getAttribute('href'), text: document.activeElement.textContent }));
    assert.equal(focus.tag, 'A'); assert.match(focus.text, /skip/i); assert.match(focus.href, /^#/);
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'MAIN');
    checks.push('Keyboard skip link is first and moves focus to main content');
    const noJS = await browser.newContext({ ignoreHTTPSErrors: process.env.TOOLKIT_HTTPS_TEST === '1', javaScriptEnabled: false, viewport: { width: 1440, height: 1000 } });
    const plain = await noJS.newPage();
    await plain.goto(baseURL, { waitUntil: 'domcontentloaded' });
    // The owner requested progressive reading; native disclosures also work without JS.
    for (const disclosure of await plain.locator('details > summary').all()) await disclosure.click();
    for (const text of ['Sujan Shrestha', 'Loyalist College', 'Tribhuwan University', 'Deerwalk Institute', 'ATSResumie', 'Outpost', 'DraftForge', 'NeverComes']) {
      assert.ok((await plain.locator('body').innerText()).toLowerCase().includes(text.toLowerCase()), `server content preserves ${text}`);
    }
    await noJS.close();
    checks.push('Professional facts, education and projects are present with JavaScript disabled');

    await page.setViewportSize({ width: 375, height: 844 });
    await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Toggle menu', exact: true }).click();
    await page.getByRole('navigation', { name: 'Mobile', exact: true }).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('navigation', { name: 'Mobile', exact: true }).waitFor({ state: 'detached' });
    assert.equal(await page.getByRole('button', { name: 'Toggle menu', exact: true }).evaluate(node => node === document.activeElement), true);
    await page.setViewportSize({ width: 1440, height: 1000 });
    checks.push('Mobile navigation opens by button and Escape closes it with focus restored');

    assert.deepEqual(errors, [], 'No uncaught browser errors');
    fs.writeFileSync(path.join(artifacts, 'redesign-results.json'), JSON.stringify({ checks, errors }, null, 2));
    console.log(JSON.stringify({ checks, errors }, null, 2));
  } catch (error) {
    await page.screenshot({ path: path.join(artifacts, 'failure.png'), fullPage: true }).catch(() => {});
    fs.writeFileSync(path.join(artifacts, 'redesign-results.json'), JSON.stringify({ checks, errors, failure: String(error) }, null, 2));
    throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
