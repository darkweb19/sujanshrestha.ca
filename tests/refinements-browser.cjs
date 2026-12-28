/* eslint-disable @typescript-eslint/no-require-imports -- Standalone browser acceptance uses host tooling. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/opt/codex/cua_node/lib/node_modules/playwright');
const baseURL = process.env.TOOLKIT_BASE_URL || 'http://localhost:3000';
const artifacts = process.env.REFINEMENT_ARTIFACTS || '/tmp/refinements-browser';
(async () => {
 const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
 const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
 const page = await context.newPage();
 const checks = [], errors = [];
 page.on('pageerror', error => errors.push(error.message));
 fs.mkdirSync(artifacts, { recursive: true });
 try {
  for (const route of ['/', '/blogs', '/agents-skill', '/blogs/reverse-proxy-ssrf-cannon']) {
   await page.goto(baseURL + route);
   const shadow = await page.locator('h1').evaluate(node => getComputedStyle(node).textShadow);
   if (route === '/') assert.notEqual(shadow, 'none', 'Photographic hero retains contrast shadow');
   else assert.equal(shadow, 'none', route + ' title stays sharp without decoration');
  }
  await page.goto(baseURL);
  const hero = page.locator('.hero-gradient-blur');
  assert.match(await hero.evaluate(node => getComputedStyle(node).backdropFilter), /blur\(16px\)/);
  await page.screenshot({ path: path.join(artifacts, 'hero-desktop.png') });
  await page.emulateMedia({ forcedColors: 'active' });
  assert.equal(await page.locator('h1').evaluate(node => getComputedStyle(node).textShadow), 'none');
  checks.push('Photographic hero keeps bounded gradient blur and contrast shadow; normal page titles stay sharp and forced colors removes shadow');
  assert.deepEqual(errors, []);
  fs.writeFileSync(path.join(artifacts, 'results.json'), JSON.stringify({ checks, errors }, null, 2));
  console.log(JSON.stringify({ checks, errors }, null, 2));
 } catch (error) {
  await page.screenshot({ path: path.join(artifacts, 'failure.png'), fullPage: true }).catch(() => {});
  throw error;
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
