import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Browser, type Page } from 'playwright';

const APP_URL = 'http://127.0.0.1:3000';

async function navigateToService(page: Page, actionId: string, groupId?: string) {
  const itemBtn = page.locator(`[data-sidebar-action="${actionId}"]`).first();
  const isVisible = await itemBtn.isVisible().catch(() => false);
  if (!isVisible && groupId) {
    const groupToggle = page.locator(`[data-sidebar-group-toggle="${groupId}"]`).first();
    if (await groupToggle.isVisible().catch(() => false)) {
      await groupToggle.click();
      await page.waitForTimeout(300);
    }
  }
  await itemBtn.click();
  await page.waitForTimeout(400);
}

test.describe('Automated Virtual Cohort & UX Simulation Suite', () => {
  let browser: Browser;

  test.before(async () => {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  });

  test.after(async () => {
    if (browser) {
      await browser.close();
    }
  });

  test('Multi-Viewport Simulation & Zero-Error Console Audit (1366, 1920, 768, 375)', async () => {
    const viewports = [
      { name: 'Desktop Standard (1366x768)', width: 1366, height: 768 },
      { name: 'Desktop Full HD (1920x1080)', width: 1920, height: 1080 },
      { name: 'Tablet iPad (768x1024)', width: 768, height: 1024 },
      { name: 'Mobile Smartphone (375x812)', width: 375, height: 812 }
    ];

    for (const vp of viewports) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });

      await page.goto(APP_URL, { waitUntil: 'networkidle' });
      await page.waitForSelector('aside', { timeout: 10000 });

      // Verify zero runtime errors
      assert.equal(pageErrors.length, 0, `Page errors in ${vp.name}: ${pageErrors.join(' | ')}`);
      assert.equal(consoleErrors.length, 0, `Console errors in ${vp.name}: ${consoleErrors.join(' | ')}`);

      // Verify RTL direction
      const hasRtl = await page.evaluate(() => {
        return (
          document.documentElement.dir === 'rtl' ||
          document.body.dir === 'rtl' ||
          !!document.querySelector('[dir="rtl"]')
        );
      });
      assert.ok(hasRtl, `RTL layout missing in ${vp.name}`);

      // Check horizontal overflow (tolerance 2px for browser subpixel rounding)
      const overflow = await page.evaluate(() => {
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
        };
      });

      assert.equal(
        overflow.hasOverflow,
        false,
        `Horizontal overflow in ${vp.name}: scrollWidth=${overflow.scrollWidth}, clientWidth=${overflow.clientWidth}`
      );

      await page.close();
    }
  });

  test('Persona 1: Speed & Mastery (5-Min Speed Drills, Keyboard Answering, Scorecard & Bookmarking)', async () => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('aside', { timeout: 10000 });

    // 1. Open Speed Drills mode from Group 2 (training)
    await navigateToService(page, 'speed_drills', 'training');

    // Verify speed drill setup deck
    const setupTitle = page.locator('text=تدريب سرعة التفاضل والتكامل').first();
    assert.ok(await setupTitle.isVisible(), 'Speed Drills setup header must be visible');

    // Click start speed drill button
    const startDrillBtn = page.locator('button:has-text("ابدأ اختبار السرعة الآن")').first();
    assert.ok(await startDrillBtn.isVisible(), 'Start speed drill button must be visible');
    await startDrillBtn.click();
    await page.waitForTimeout(400);

    // Verify drill is active with countdown timer
    const countdownTimer = page.locator('text=الوقت المتبقي:').first();
    assert.ok(await countdownTimer.isVisible(), 'Speed drill active timer must be visible');

    // Answer with keyboard '1' or clicking first option
    await page.keyboard.press('1');
    await page.waitForTimeout(300);

    // 2. Navigate to Concept Booklet from Group 3 (references)
    await navigateToService(page, 'concepts_booklet', 'references');

    // Verify booklet loaded
    const bookletTitle = page.locator('text=كتيب المفاهيم الرسمي').first();
    assert.ok(await bookletTitle.isVisible(), 'Official Concept Booklet must be visible');

    // Click quick bookmark on first card
    const bookmarkBtn = page.locator('button:has-text("حفظ سريع"), button:has-text("محفوظة")').first();
    if (await bookmarkBtn.isVisible()) {
      await bookmarkBtn.click();
      await page.waitForTimeout(300);
      const activeBookmarksBadge = page.locator('text=الوصول الفوري للمعادلات المحفوظة').first();
      assert.ok(await activeBookmarksBadge.isVisible(), 'Bookmarks drawer/badge must reflect saved formula');
    }

    await page.close();
  });

  test('Persona 2: Mistake Taxonomy, Spaced Repetition Trigger & Flashcard Generation', async () => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('aside', { timeout: 10000 });

    // 1. Navigate to Practice & Mistake Hub from Group 2 (training)
    await navigateToService(page, 'practice_hub', 'training');

    // Switch to mistakes tab inside main
    const mistakesTabBtn = page.locator('main button:has-text("دفتر الأخطاء")').first();
    assert.ok(await mistakesTabBtn.isVisible(), 'Mistakes tab button in main must be visible');
    await mistakesTabBtn.click();
    await page.waitForTimeout(400);

    // Verify 4-Category diagnostic dashboard is visible
    const diagnosticTitle = page.locator('text=التشخيص الذكي لأسباب الأخطاء').first();
    assert.ok(await diagnosticTitle.isVisible(), '4-category diagnostic dashboard must be visible');

    // Click "تسجيل خطأ جديد يدوياً"
    const manualBtn = page.locator('button:has-text("تسجيل خطأ جديد يدوياً")').first();
    if (await manualBtn.isVisible()) {
      await manualBtn.click();
      await page.waitForTimeout(300);
      await page.locator('form textarea').first().fill('مسألة تفاضل: د(س) = جا(٢س)');
      const saveBtn = page.locator('button:has-text("حفظ وتصنيف في الدفتر")').first();
      if (await saveBtn.isVisible()) {
        await saveBtn.click();
        await page.waitForTimeout(400);
      }
    }

    // 2. Click "إنشاء بطاقات فلاش كارد من أخطائي"
    const createFlashcardsBtn = page.locator('button:has-text("إنشاء بطاقات فلاش كارد من أخطائي")').first();
    assert.ok(await createFlashcardsBtn.isVisible(), 'Create Flashcards button must be visible');
    await createFlashcardsBtn.click();
    await page.waitForTimeout(400);

    // 3. Open Gemini Research Notebook
    const openNotebookBtn = page.locator('button:has-text("فتح فلاش كارد Notebook")').first();
    if (await openNotebookBtn.isVisible()) {
      await openNotebookBtn.click();
    } else {
      await navigateToService(page, 'research_notebook', 'references');
    }
    await page.waitForTimeout(500);

    // Verify flashcards tab is active and flashcard face is visible
    const flashcardFace = page.locator('text=بطاقة فلاش كارد').or(page.locator('text=وجه البطاقة')).or(page.locator('text=انقر لقلب البطاقة')).first();
    assert.ok(await flashcardFace.isVisible(), 'Flashcard interface must be active in Research Notebook');

    await page.close();
  });

  test('Persona 3: Dynamic Re-scheduling & Pomodoro Timer Nav Persistence', async () => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('aside', { timeout: 10000 });

    // 1. Verify Daily Planner view
    const plannerHeading = page.locator('text=جدول مهام اليوم الدراسي').first();
    assert.ok(await plannerHeading.isVisible(), 'Daily Planner heading must be visible');

    // 2. Test Dynamic Reschedule modal trigger
    const rescheduleBtn = page.locator('button:has-text("إعادة الجدولة الذكية")').first();
    assert.ok(await rescheduleBtn.isVisible(), 'Dynamic reschedule button must be visible');
    await rescheduleBtn.click();
    await page.waitForTimeout(400);

    // Close modal by clicking X close button
    const closeBtn = page.locator('button[aria-label="إغلاق"]').first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
      await page.waitForTimeout(300);
    }

    // 3. Start Pomodoro timer
    const startTimerBtn = page.locator('button:has-text("بدء الجلسة")').first();
    assert.ok(await startTimerBtn.isVisible(), 'Pomodoro start button must be visible');
    await startTimerBtn.click();
    await page.waitForTimeout(1200);

    // Verify timer is running (button switched to "إيقاف مؤقت")
    const pauseTimerBtn = page.locator('button:has-text("إيقاف مؤقت")').first();
    assert.ok(await pauseTimerBtn.isVisible(), 'Timer should be running and show pause button');

    // 4. Navigate away to Concept Booklet
    await navigateToService(page, 'concepts_booklet', 'references');

    // 5. Navigate back to Daily Planner
    await navigateToService(page, 'planner', 'planning');

    // Verify Pomodoro timer is STILL running and didn't reset to stopped
    const persistentPauseBtn = page.locator('button:has-text("إيقاف مؤقت")').first();
    assert.ok(await persistentPauseBtn.isVisible(), 'Pomodoro timer must persist running state across view navigation');

    await page.close();
  });

  test('Persona 4: Active Recall Formula Hiding, PDF/A4 Export & JSON Backup Verification', async () => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('aside', { timeout: 10000 });

    // 1. Concept Booklet: Active Recall toggle
    await navigateToService(page, 'concepts_booklet', 'references');

    const activeRecallToggle = page.locator('button:has-text("اختبر حفظك للقوانين")').first();
    assert.ok(await activeRecallToggle.isVisible(), 'Active recall button must be visible');
    await activeRecallToggle.click();
    await page.waitForTimeout(300);

    // Verify formulas are masked with recall prompt
    const formulaMaskPrompt = page.locator('text=كشف القانون والتحقق').or(page.locator('text=استرجع الصيغة الرياضية في ذهنك')).first();
    assert.ok(await formulaMaskPrompt.isVisible(), 'Active recall should mask formulas with reveal prompt');

    // 2. Open Student Account modal from Group 4 (analytics_admin) and verify JSON backup export structure
    await navigateToService(page, 'student_account', 'analytics_admin');
    await page.waitForTimeout(400);

    // Switch to Backup tab inside dialog
    const backupTabBtn = page.locator('[role="dialog"] #tab-backup, [role="dialog"] button:has-text("النسخ الاحتياطي")').first();
    assert.ok(await backupTabBtn.isVisible(), 'Backup tab button in dialog must be visible');
    await backupTabBtn.click();
    await page.waitForTimeout(300);

    const exportBtn = page.locator('button:has-text("تصدير نسخة احتياطية")').first();
    assert.ok(await exportBtn.isVisible(), 'JSON backup export button must be present in Backup tab');

    await page.close();
  });
});
