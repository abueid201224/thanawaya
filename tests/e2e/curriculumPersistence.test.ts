import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { APP_URL, ensureAppServerRunning } from './appServerHelper.ts';

// Regression: curriculum defaults are code-split and merged after load.
// Saved unit progress must survive a reload and must never be overwritten
// by the empty pre-hydration state.

const UNITS_KEY = 'thanaweya_units_state_v1';
const SEEDED_UNIT = { id: 'unit_calc_01', status: 'completed', localResourcesCount: 3 };

function chromeExecutable(): string | undefined {
  const fromEnv = process.env.CHROME_PATH?.trim();
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;
  return fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined;
}

test('saved curriculum progress survives reload after code-split hydration', async (t) => {
  const stopServer = await ensureAppServerRunning();
  t.after(async () => { await stopServer(); });
  const executablePath = chromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'ar-EG' });
    await context.addInitScript(
      ({ key, value }) => {
        if (!sessionStorage.getItem('__seeded__')) {
          localStorage.setItem(key, value);
          sessionStorage.setItem('__seeded__', '1');
        }
      },
      { key: UNITS_KEY, value: JSON.stringify([SEEDED_UNIT]) },
    );
    const page = await context.newPage();
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    // Allow the code-split curriculum chunk to load and hydration to settle.
    await page.waitForTimeout(1500);

    const afterFirstLoad = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), UNITS_KEY);
    const firstUnit = afterFirstLoad.find((u: { id: string }) => u.id === SEEDED_UNIT.id);
    assert.ok(firstUnit, 'seeded unit must still be persisted after hydration');
    assert.equal(firstUnit.status, SEEDED_UNIT.status, 'hydration must not overwrite saved status');

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    const afterReload = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), UNITS_KEY);
    const reloadedUnit = afterReload.find((u: { id: string }) => u.id === SEEDED_UNIT.id);
    assert.ok(reloadedUnit, 'seeded unit must survive a reload');
    assert.equal(reloadedUnit.status, SEEDED_UNIT.status, 'status must survive a reload');
  } finally {
    await browser.close();
  }
});
