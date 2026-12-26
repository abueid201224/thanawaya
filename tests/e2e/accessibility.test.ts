import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Browser, type Locator, type Page } from 'playwright';
import { APP_URL, ensureAppServerRunning } from './appServerHelper.ts';

function resolveChromiumExecutable(): string | undefined {
  const fromEnv = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim();
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;

  const defaultPath = chromium.executablePath();
  if (defaultPath && fs.existsSync(defaultPath)) return undefined;

  const cacheRoot = '/ms-playwright';
  if (fs.existsSync(cacheRoot)) {
    const candidates = fs
      .readdirSync(cacheRoot)
      .filter((name) => name.startsWith('chromium_headless_shell-'))
      .sort()
      .reverse();
    for (const dir of candidates) {
      const candidate = path.join(cacheRoot, dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

async function markOnboardingCompleted(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'thanaweya_onboarding_completed_v1',
      JSON.stringify({
        completed: true,
        skipped: true,
        completedAt: '2026-12-18T00:00:00.000Z',
        mode: 'default_skip'
      })
    );
  });
}

async function openSidebarAction(page: Page, actionId: string) {
  const itemBtn = page.locator(`[data-sidebar-action="${actionId}"]`).first();
  if (await itemBtn.isVisible().catch(() => false)) {
    await itemBtn.click();
    await page.waitForTimeout(400);
    return;
  }

  const groupToggles = page.locator('[data-sidebar-group-toggle]');
  const count = await groupToggles.count();
  for (let i = 0; i < count; i++) {
    const toggle = groupToggles.nth(i);
    if (!(await toggle.isVisible().catch(() => false))) continue;
    const expanded = await toggle.getAttribute('aria-expanded');
    if (expanded === 'false') {
      await toggle.click();
      await page.waitForTimeout(200);
    }
    if (await itemBtn.isVisible().catch(() => false)) {
      await itemBtn.click();
      await page.waitForTimeout(400);
      return;
    }
  }

  throw new Error(`Could not locate visible sidebar action "${actionId}"`);
}

interface UnlabeledIssue {
  tag: string;
  type: string;
  id: string;
  className: string;
  title: string;
}

async function findUnlabeledControls(page: Page, onlyTopDialog = false): Promise<UnlabeledIssue[]> {
  return page.evaluate(`(() => {
    function isVisible(el) {
      if (!(el instanceof HTMLElement)) return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function hasAccessibleName(el) {
      const ariaLabel = (el.getAttribute('aria-label') || '').trim();
      if (ariaLabel) return true;

      const labelledBy = (el.getAttribute('aria-labelledby') || '').trim();
      if (labelledBy) {
        const text = labelledBy
          .split(/\\s+/)
          .map((id) => {
            const target = document.getElementById(id);
            return target ? (target.textContent || '').trim() : '';
          })
          .join(' ')
          .trim();
        if (text) return true;
      }

      if (el.id) {
        const matchingLabel = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
        if (matchingLabel && (matchingLabel.textContent || '').trim()) return true;
      }

      const closestLabel = el.closest('label');
      if (closestLabel && (closestLabel.textContent || '').trim()) return true;

      if (el.tagName === 'BUTTON' || el.tagName === 'A') {
        if ((el.textContent || '').trim()) return true;
      }

      if (el.tagName === 'INPUT') {
        if (el.type === 'hidden') return true;
        if ((el.type === 'submit' || el.type === 'button') && (el.value || '').trim()) return true;
        if ((el.placeholder || '').trim()) return true;
      }

      if (el.tagName === 'TEXTAREA') {
        if ((el.placeholder || '').trim()) return true;
      }

      if (el.tagName === 'SELECT') {
        if ((el.getAttribute('title') || '').trim()) return true;
      }

      return false;
    }

    const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
    const root = ${onlyTopDialog ? 'dialogs[dialogs.length - 1] || document' : 'document'};
    const issues = [];
    const controls = root.querySelectorAll('button, input, select, textarea');
    controls.forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      if (node.getAttribute('aria-hidden') === 'true') return;
      if (!isVisible(node)) return;
      if (!hasAccessibleName(node)) {
        issues.push({
          tag: node.tagName.toLowerCase(),
          type: node.type || '',
          id: node.id || '',
          className: (node.className || '').toString().slice(0, 80),
          title: node.getAttribute('title') || ''
        });
      }
    });
    return issues;
  })()`);
}

interface ContrastFail {
  text: string;
  fg: string;
  bg: string;
  ratio: number;
  min: number;
  tag: string;
}

async function findContrastViolations(page: Page): Promise<ContrastFail[]> {
  return page.evaluate(`(() => {
    const cv = document.createElement('canvas');
    cv.width = 1;
    cv.height = 1;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    function toRgba(css) {
      if (!css || css === 'transparent') return [0, 0, 0, 0];
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000000';
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    }
    function blend(fg, bg) {
      const a = fg[3] + bg[3] * (1 - fg[3]);
      if (a === 0) return [244, 246, 250, 1];
      return [
        (fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / a,
        (fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / a,
        (fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / a,
        a
      ];
    }
    function toHex(c) {
      return '#' + [c[0], c[1], c[2]].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    }
    function lum(c) {
      const rgb = [c[0], c[1], c[2]].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    }
    function ratio(c1, c2) {
      const l1 = lum(c1);
      const l2 = lum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }
    function hasAncestorGradient(el) {
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur);
        if (cs.backgroundImage && cs.backgroundImage.includes('gradient')) return true;
        const bg = toRgba(cs.backgroundColor);
        if (bg[3] >= 0.99) return false;
        cur = cur.parentElement;
      }
      return false;
    }
    function effBg(el) {
      const layers = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const bg = toRgba(getComputedStyle(cur).backgroundColor);
        if (bg[3] > 0.01) layers.push(bg);
        if (bg[3] >= 0.99) break;
        cur = cur.parentElement;
      }
      let acc = [244, 246, 250, 1];
      for (let i = layers.length - 1; i >= 0; i--) acc = blend(layers[i], acc);
      return acc;
    }
    const fails = [];
    const seen = new Set();
    const els = document.querySelectorAll('h1,h2,h3,h4,p,span,button,a,label,li,th,td');
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.2) continue;
      const directText = Array.from(el.childNodes)
        .filter((n) => n.nodeType === 3 && n.textContent && n.textContent.trim())
        .map((n) => n.textContent.trim())
        .join(' ');
      if (!directText) continue;
      if (hasAncestorGradient(el)) continue;
      const bg = effBg(el);
      const fg = blend(toRgba(cs.color), bg);
      const cr = ratio(fg, bg);
      const fs = parseFloat(cs.fontSize);
      const bold = parseInt(cs.fontWeight, 10) >= 700;
      const min = fs >= 24 || (fs >= 18.66 && bold) ? 3.0 : 4.5;
      if (cr < min) {
        const key = toHex(fg) + '|' + toHex(bg) + '|' + directText.slice(0, 20);
        if (!seen.has(key)) {
          seen.add(key);
          fails.push({
            text: directText.slice(0, 35),
            fg: toHex(fg),
            bg: toHex(bg),
            ratio: Number(cr.toFixed(2)),
            min,
            tag: el.tagName.toLowerCase()
          });
        }
      }
    }
    return fails;
  })()`);
}

async function verifyModalBehavior(
  page: Page,
  opener: Locator,
  modalLabel: string
) {
  await opener.focus();
  await opener.click();
  const dialog = page.locator('[role="dialog"][aria-modal="true"]').last();
  await dialog.waitFor({ state: 'visible', timeout: 8000 });

  const labelledBy = await dialog.getAttribute('aria-labelledby');
  assert.ok(labelledBy, `${modalLabel}: missing aria-labelledby`);
  const headingText = await page.evaluate((id) => {
    const el = document.getElementById(id);
    return el ? el.textContent?.trim() || '' : '';
  }, labelledBy);
  assert.ok(headingText.length > 0, `${modalLabel}: aria-labelledby "${labelledBy}" did not resolve to non-empty heading`);

  // Ensure all interactive controls inside the opened dialog have accessible names
  const modalIssues = await findUnlabeledControls(page, true);
  assert.deepEqual(modalIssues, [], `${modalLabel}: unlabeled controls inside open modal: ${JSON.stringify(modalIssues)}`);

  // Ensure initial focus lands inside the dialog
  await page.waitForTimeout(100);
  const initialInside = await page.evaluate(() => {
    const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
    const top = dialogs[dialogs.length - 1];
    return !!top && top.contains(document.activeElement);
  });
  assert.ok(initialInside, `${modalLabel}: initial focus must move inside dialog`);

  // Verify Tab trap stays inside dialog for 12 presses
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const stillInside = await page.evaluate(() => {
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      const top = dialogs[dialogs.length - 1];
      return !!top && top.contains(document.activeElement);
    });
    assert.ok(stillInside, `${modalLabel}: Tab escaped dialog at step ${i + 1}`);
  }

  // Verify Shift+Tab trap stays inside dialog
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Shift+Tab');
    const stillInside = await page.evaluate(() => {
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      const top = dialogs[dialogs.length - 1];
      return !!top && top.contains(document.activeElement);
    });
    assert.ok(stillInside, `${modalLabel}: Shift+Tab escaped dialog at step ${i + 1}`);
  }

  // Verify Escape closes the dialog and restores focus to opener
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden', timeout: 5000 });
  await page.waitForTimeout(150);

  const focusRestored = await opener.evaluate((el) => document.activeElement === el);
  assert.ok(focusRestored, `${modalLabel}: focus must restore to opener after Escape close`);
}

async function verifyImagesHaveAlt(page: Page, contextLabel: string) {
  const missingAlt = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs
      .filter((img) => !img.hasAttribute('alt'))
      .map((img) => img.getAttribute('src')?.slice(0, 60) || '(no src)');
  });
  assert.deepEqual(missingAlt, [], `${contextLabel}: images missing alt attribute: ${missingAlt.join(', ')}`);
}

test.describe('Stage 2 Accessibility (WCAG 2.2 AA) Verification', () => {
  let browser: Browser;
  let stopServer: () => Promise<void> = async () => {};

  test.before(async () => {
    stopServer = await ensureAppServerRunning();
    const executablePath = resolveChromiumExecutable();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  });

  test.after(async () => {
    if (browser) await browser.close();
    await stopServer();
  });

  test('Onboarding Welcome & Step 1 time inputs have Arabic accessible names', async () => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    try {
      await page.goto(APP_URL, { waitUntil: 'networkidle' });
      const welcomeHeading = page.getByRole('heading', { level: 1 });
      await welcomeHeading.waitFor({ state: 'visible', timeout: 10000 });

      const welcomeIssues = await findUnlabeledControls(page);
      assert.deepEqual(welcomeIssues, [], `Onboarding welcome unlabeled controls: ${JSON.stringify(welcomeIssues)}`);

      // Advance from Welcome into Step 1
      await page.getByRole('button', { name: 'ابدأ الآن وإعداد يومك الدراسي' }).first().click();
      await page.waitForSelector('input[type="time"]', { timeout: 8000 });

      const timeLabels = await page.evaluate(`(() => {
        return Array.from(document.querySelectorAll('input[type="time"]')).map((el) => {
          const ariaLabel = (el.getAttribute('aria-label') || '').trim();
          const forLabel = el.id ? ((document.querySelector('label[for="' + CSS.escape(el.id) + '"]')?.textContent || '').trim()) : '';
          const wrapLabel = (el.closest('label')?.textContent || '').trim();
          return {
            value: el.value,
            accessibleName: ariaLabel || forLabel || wrapLabel
          };
        });
      })()`);
      assert.ok((timeLabels as Array<{ value: string; accessibleName: string }>).length >= 10, `Expected at least 10 Step 1 time inputs, got ${(timeLabels as Array<unknown>).length}`);
      for (const tl of timeLabels as Array<{ value: string; accessibleName: string }>) {
        assert.ok(tl.accessibleName.length > 0, `Time input (${tl.value}) missing accessible name`);
      }

      const step1Issues = await findUnlabeledControls(page);
      assert.deepEqual(step1Issues, [], `Onboarding step 1 unlabeled controls: ${JSON.stringify(step1Issues)}`);
    } finally {
      await page.close();
    }
  });

  test('Core modals implement dialog semantics, focus trap, Escape close, and focus restoration', async () => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    try {
      await markOnboardingCompleted(page);
      await page.goto(APP_URL, { waitUntil: 'networkidle' });
      await page.waitForSelector('aside', { timeout: 10000 });

      // 1. SecureApiKeyModal from Navbar
      const apiKeyOpener = page.getByRole('button', { name: /أمان المفتاح/ }).first();
      await verifyModalBehavior(page, apiKeyOpener, 'SecureApiKeyModal');

      // 2. DailyPlannerView add-slot modal
      const addSlotOpener = page.getByRole('button', { name: /إضافة حصة أو تدريب جديد/ }).first();
      await verifyModalBehavior(page, addSlotOpener, 'DailyPlannerSlotModal');

      // 3. OnboardingWizardView modal from SmartCoachingBanner
      const editRoutineOpener = page.getByRole('button', { name: /تعديل بيانات يومي \/ إعادة التوليد/ }).first();
      await verifyModalBehavior(page, editRoutineOpener, 'OnboardingWizardModal');

      // 4. MathScanOcrModal from AI Tutor
      await openSidebarAction(page, 'tutor');
      const ocrOpener = page.getByRole('button', { name: 'التقاط أو مسح مسألة رياضية بالكاميرا' }).first();
      await ocrOpener.waitFor({ state: 'visible', timeout: 8000 });
      await verifyModalBehavior(page, ocrOpener, 'MathScanOcrModal');
    } finally {
      await page.close();
    }
  });

  test('Schedule, Practice, Grading, and AI Tutor have labeled controls and image alt text', async () => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    try {
      await markOnboardingCompleted(page);
      await page.goto(APP_URL, { waitUntil: 'networkidle' });
      await page.waitForSelector('aside', { timeout: 10000 });

      const scheduleIssues = await findUnlabeledControls(page);
      assert.deepEqual(scheduleIssues, [], `Schedule unlabeled controls: ${JSON.stringify(scheduleIssues)}`);
      await verifyImagesHaveAlt(page, 'Schedule');
      assert.deepEqual(await findContrastViolations(page), [], 'Schedule contrast violations detected');

      await openSidebarAction(page, 'practice_hub');
      const practiceIssues = await findUnlabeledControls(page);
      assert.deepEqual(practiceIssues, [], `Practice unlabeled controls: ${JSON.stringify(practiceIssues)}`);
      await verifyImagesHaveAlt(page, 'Practice');
      assert.deepEqual(await findContrastViolations(page), [], 'Practice contrast violations detected');

      await openSidebarAction(page, 'essay_grader');
      const gradingIssues = await findUnlabeledControls(page);
      assert.deepEqual(gradingIssues, [], `Essay grader unlabeled controls: ${JSON.stringify(gradingIssues)}`);
      await verifyImagesHaveAlt(page, 'Essay Grader');
      assert.deepEqual(await findContrastViolations(page), [], 'Essay Grader contrast violations detected');

      await openSidebarAction(page, 'tutor');
      const tutorIssues = await findUnlabeledControls(page);
      assert.deepEqual(tutorIssues, [], `AI Tutor unlabeled controls: ${JSON.stringify(tutorIssues)}`);
      await verifyImagesHaveAlt(page, 'AI Tutor');
      assert.deepEqual(await findContrastViolations(page), [], 'AI Tutor contrast violations detected');
    } finally {
      await page.close();
    }
  });

  test('Respects prefers-reduced-motion and renders visible keyboard focus ring', async () => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await markOnboardingCompleted(page);
      await page.goto(APP_URL, { waitUntil: 'networkidle' });
      await page.waitForSelector('aside', { timeout: 10000 });

      const motionCheck = await page.evaluate(() => {
        const probe = document.createElement('button');
        probe.textContent = 'probe';
        probe.className = 'transition-all duration-500 animate-spin';
        document.body.appendChild(probe);
        const cs = window.getComputedStyle(probe);
        const result = {
          matchesReduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          animationDuration: cs.animationDuration,
          transitionDuration: cs.transitionDuration
        };
        probe.remove();
        return result;
      });
      assert.equal(motionCheck.matchesReduced, true, 'prefers-reduced-motion: reduce must match');
      assert.ok(
        parseFloat(motionCheck.animationDuration) <= 0.001,
        `Expected reduced animationDuration, got ${motionCheck.animationDuration}`
      );
      assert.ok(
        parseFloat(motionCheck.transitionDuration) <= 0.001,
        `Expected reduced transitionDuration, got ${motionCheck.transitionDuration}`
      );

      // Verify keyboard Tab shows a visible :focus-visible outline
      await page.keyboard.press('Tab');
      const focusStyle = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return { active: 'body', outlineStyle: 'none', outlineWidth: '0px', outlineColor: '' };
        const cs = window.getComputedStyle(el);
        return {
          active: el.tagName.toLowerCase(),
          outlineStyle: cs.outlineStyle,
          outlineWidth: cs.outlineWidth,
          outlineColor: cs.outlineColor
        };
      });
      assert.notEqual(focusStyle.active, 'body', 'Tab should move focus to an interactive element');
      assert.notEqual(focusStyle.outlineStyle, 'none', `Expected visible focus outline, got none on <${focusStyle.active}>`);
      assert.ok(
        parseFloat(focusStyle.outlineWidth) >= 2,
        `Expected focus outline width >= 2px, got ${focusStyle.outlineWidth}`
      );
    } finally {
      await page.close();
    }
  });
});
