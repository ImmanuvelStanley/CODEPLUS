// Run against the built app with an unconfigured local API and generated test data.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const url = 'http://127.0.0.1:3517';
const server = spawn(process.execPath, ['backend/server.js'], {
  stdio: 'inherit',
  env: { ...process.env, HOST: '127.0.0.1', PORT: '3517', GROQ_API_KEY: '' },
});
let browser;
try {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw Error('CodePlus exited before startup');
    if (await fetch(url + '/health').then(r => r.ok).catch(() => false)) break;
    await delay(250);
  }
  browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', err => { console.error(err.message); errors.push(err.message); });
  await page.route('https://**', route => route.abort());
  const button = name => page.getByRole('button', { name, exact: true });
  await page.goto(url);
  await page.locator('.cm-content').waitFor();
  const art = page.locator('.art-cap');
  const animation = () => art.evaluate(node => getComputedStyle(node).animationName);
  const motion = button('Reduce motion');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await animation(), 'cp-fan');
  await motion.click();
  assert.equal(await animation(), 'none');
  await page.reload();
  await page.locator('.cm-content').waitFor();
  assert.equal(await motion.getAttribute('aria-pressed'), 'true');
  assert.equal(await animation(), 'none');
  await motion.click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await animation(), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const hints = new Set();
  const symbols = new Set();
  for (const choice of await page.locator('.focus-option').all()) {
    await choice.click();
    hints.add(await page.locator('.focus-hint').innerText());
    symbols.add(await page.locator('.art-symbol').getAttribute('class'));
  }
  assert.equal(hints.size, 6);
  assert.equal(symbols.size, 6);
  await page.locator('[data-mode="general"]').click();
  await page.getByTitle('Expand editor').click();
  await page.keyboard.press('Escape');
  await page.getByTitle('Expand editor').waitFor();
  for (const width of [320, 360, 390, 768, 820, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + width);
    const number = page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^1$/ });
    const firstLine = page.locator('.cm-content .cm-line').first();
    await number.waitFor();
    const [gutter, line] = await Promise.all([number.boundingBox(), firstLine.boundingBox()]);
    assert(Math.abs(gutter.y - line.y) < 2, 'Line numbers misaligned at ' + width);
  }
  await page.getByTitle('Copy code').click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /fibonacci/);
  await page.getByTitle('Clear editor').click();
  await page.getByTitle('Restore previous code').click();
  await button('Model settings').click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await button('Import from GitHub').click();
  await page.locator('#github-import-input').waitFor();
  await button('Close dialog').click();
  await button('Examples').click();
  await page.getByText('Duplicate transactions', { exact: true }).click();
  assert(await page.getByRole('radio', { name: 'Performance' }).isChecked());
  await button('Review code').click();
  await page.getByText('Local checks', { exact: true }).waitFor();
  await page.locator('.review-summary').waitFor();
  await page.setViewportSize({ width: 360, height: 800 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Mobile report overflow');
  await page.setViewportSize({ width: 1440, height: 900 });
  await button('Export').click();
  await page.getByText(/Download Markdown Report/).waitFor();
  await button('Close results').click();
  await button('Review history').click();
  await page.locator('.history-card').first().waitFor();
  await page.getByTitle('Close history drawer').click();
  await button('Compare models').click();
  await page.locator('.modal-overlay').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.modal-overlay').waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('Workspace smoke test passed');
} finally {
  await browser?.close();
  server.kill();
}
