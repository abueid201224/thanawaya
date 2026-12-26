import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { DailyScheduleSlot } from '../../src/types';
import type { ReminderPreferences, SmartCoachingPlan } from '../../src/services/onboardingScheduleService';
import {
  ONBOARDING_COACHING_KEY,
  ONBOARDING_COMPLETED_KEY,
  ONBOARDING_PROFILE_KEY,
  buildReminderSchedule,
  calculateBacklogSharePercent,
  calculateSleepDurationMinutes,
  computeBlockedIntervals,
  computeProtectedSleepWindow,
  createDefaultOnboardingProfile,
  createLateNightBacklogStressProfile,
  dispatchSmartReminder,
  generateSmartScheduleFromOnboarding,
  getRecommendedSleepRangeForAge,
  isMinimumSleepMet,
  isOnboardingCompleted,
  loadOnboardingProfile,
  loadSmartCoachingPlan,
  parseHHMM,
  saveOnboardingResult,
  skipOnboardingWithDefaults,
  verifyScheduleInvariants
} from '../../src/services/onboardingScheduleService';
import {
  STUDENT_BACKUP_KEY_DEFINITIONS,
  applyStudentBackup,
  buildStudentBackupPayload
} from '../../src/services/studentBackupService';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    }
  };
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
}

test('onboarding: sleep duration calculation enforces age-matched healthy guidelines (13, 17, 18)', () => {
  // Age-matched minimums (WHO / AASM / NSF)
  assert.equal(getRecommendedSleepRangeForAge(13).minHours, 9);
  assert.equal(getRecommendedSleepRangeForAge(17).minHours, 8);
  assert.equal(getRecommendedSleepRangeForAge(18).minHours, 7);

  // 23:30 to 07:00 => 7.5h (450m): healthy for 18+, warns & auto-protects for 17-year-old
  assert.equal(calculateSleepDurationMinutes('07:00', '23:30'), 450);
  const teen17 = isMinimumSleepMet('07:00', '23:30', 17);
  assert.equal(teen17.hasWarning, true);
  assert.equal(teen17.minRequiredHours, 8);
  const protected17 = computeProtectedSleepWindow('07:00', '23:30', 17);
  assert.equal(protected17.wasAutoProtected, true);
  assert.equal(protected17.effectiveSleepTime, '23:00');
  assert.equal(protected17.effectiveHours, 8);

  const adult18 = isMinimumSleepMet('07:00', '23:30', 18);
  assert.equal(adult18.hasWarning, false);
  assert.equal(adult18.hours, 7.5);

  // 01:00 to 06:00 => 5h (300m), warning expected for all ages
  assert.equal(calculateSleepDurationMinutes('06:00', '01:00'), 300);
  const shortSleep = isMinimumSleepMet('06:00', '01:00', 17);
  assert.equal(shortSleep.hasWarning, true);
  assert.ok(shortSleep.warningAr && shortSleep.warningAr.includes('8'));
});

test('onboarding stress-test: severe backlog + late-night lessons protect age-matched sleep with zero stacking', () => {
  for (const age of [13, 17, 18]) {
    const profile = createLateNightBacklogStressProfile(age);
    const result = generateSmartScheduleFromOnboarding(profile, 2);
    const { schedule, coachingPlan } = result;
    const minReq = getRecommendedSleepRangeForAge(age).minHours;

    // 1. Sleep auto-protected to match student age minimum
    assert.equal(coachingPlan.sleepAutoProtected, true, `Age ${age} must auto-protect sleep`);
    assert.ok(
      coachingPlan.sleepHours >= minReq,
      `Age ${age} effective sleep (${coachingPlan.sleepHours}h) must be >= ${minReq}h`
    );
    assert.equal(coachingPlan.hasSleepWarning, true);

    // 2. Late-night lesson (ends 23:00 with commute) collides with protected sleep for age 13 (21:30) and 17 (22:30), but fits before 23:30 for age 18
    if (age <= 17) {
      assert.ok(
        Boolean(coachingPlan.lateLessonSleepConflictAr),
        `Age ${age} must report late-night lesson intruding into protected sleep`
      );
    } else {
      assert.equal(
        coachingPlan.lateLessonSleepConflictAr,
        undefined,
        `Age ${age} sleep starts at 23:30 so lesson ending 23:00 should not collide`
      );
    }

    // 3. Zero overlap between ANY two slots AND zero overlap with sleep/lessons/commute/prayers/meals/exercise
    const invariants = verifyScheduleInvariants(schedule, coachingPlan.blockedIntervals);
    assert.equal(invariants.overlapCount, 0, `Age ${age}: zero overlaps allowed`);
    assert.equal(invariants.hasStackedSlots, false, `Age ${age}: zero stacked sessions allowed`);
    assert.equal(coachingPlan.overlapCount, 0);

    // 4. Every consecutive non-break study pair has >= 10 min break gap
    const studyOnly = schedule
      .filter((s) => s.slotType !== 'break')
      .sort((a, b) => parseHHMM(a.timeStart) - parseHHMM(b.timeStart));
    for (let i = 1; i < studyOnly.length; i += 1) {
      const gap = parseHHMM(studyOnly[i].timeStart) - parseHHMM(studyOnly[i - 1].timeEnd);
      assert.ok(gap >= 10, `Age ${age}: break gap (${gap}m) must be >= 10m`);
    }

    // 5. No slot ends after protected sleep start
    const protectedSleepStart = parseHHMM(coachingPlan.effectiveSleepTime || '22:30');
    const wakeMin = parseHHMM(profile.wakeTime);
    for (const slot of schedule) {
      const sStart = parseHHMM(slot.timeStart);
      const sEnd = parseHHMM(slot.timeEnd);
      assert.ok(sStart >= wakeMin, `Slot ${slot.timeStart} must start at/after wake ${profile.wakeTime}`);
      assert.ok(
        sEnd <= protectedSleepStart,
        `Slot ${slot.timeEnd} must end at/before protected sleep ${coachingPlan.effectiveSleepTime}`
      );
    }

    // 6. Excess backlog deferred safely rather than crammed into sleep
    assert.ok(
      (coachingPlan.deferredBacklogMinutes ?? 0) > 0,
      `Age ${age}: excess severe backlog must be deferred instead of stacked`
    );
  }
});

test('onboarding: generated schedule never overlaps sleep, lessons, commute, prayer, meals, or exercise', () => {
  const profile = createDefaultOnboardingProfile();
  profile.wakeTime = '07:00';
  profile.sleepTime = '23:00';
  profile.peakEnergy = 'morning';
  profile.fixedLessons = [
    {
      id: 'l1',
      subjectNameAr: 'الفيزياء',
      daysOfWeek: [0, 2, 4], // Sunday, Tuesday, Thursday
      timeStart: '16:00',
      timeEnd: '18:00',
      commuteRoundTripMinutes: 40 // 20 min before (15:40-16:00) and 20 min after (18:00-18:20)
    }
  ];

  const targetDayIndex = 0; // Sunday (lesson runs today)
  const blocked = computeBlockedIntervals(profile, targetDayIndex);
  const result = generateSmartScheduleFromOnboarding(profile, targetDayIndex);

  assert.ok(result.schedule.length > 0, 'Schedule must contain generated slots');

  // Ensure commute intervals were deducted both before and after lesson
  assert.ok(
    blocked.some((b) => b.kind === 'commute' && b.start === parseHHMM('15:40') && b.end === parseHHMM('16:00')),
    'Must reserve pre-lesson commute buffer'
  );
  assert.ok(
    blocked.some((b) => b.kind === 'commute' && b.start === parseHHMM('18:00') && b.end === parseHHMM('18:20')),
    'Must reserve post-lesson commute buffer'
  );

  // Check zero overlap for every non-break and break slot against all blocked intervals
  for (const slot of result.schedule) {
    const sStart = parseHHMM(slot.timeStart);
    const sEnd = parseHHMM(slot.timeEnd);
    assert.ok(sEnd > sStart, `Slot ${slot.id} must have positive duration`);
    for (const b of blocked) {
      assert.equal(
        overlaps(sStart, sEnd, b.start, b.end),
        false,
        `Slot ${slot.timeStart}-${slot.timeEnd} (${slot.topic}) overlaps blocked ${b.kind} ${b.label}`
      );
    }
  }
});

test('onboarding: backlog allocation stays balanced within 25%–40% alongside new lessons and >=10m breaks', () => {
  const profile = createDefaultOnboardingProfile();
  profile.fixedLessons = [];
  profile.subjects = profile.subjects.map((sub, idx) => ({
    ...sub,
    backlogLevel: idx < 2 ? 'large' : idx === 2 ? 'medium' : 'none'
  }));

  const targetShare = calculateBacklogSharePercent(profile.subjects);
  assert.ok(targetShare >= 25 && targetShare <= 40, `Target share ${targetShare} must be in [25, 40]`);

  const result = generateSmartScheduleFromOnboarding(profile, 1);
  const { coachingPlan, schedule } = result;

  assert.ok(coachingPlan.totalStudyMinutes > 0, 'Total study minutes must be positive');
  assert.ok(coachingPlan.backlogMinutes > 0, 'Backlog minutes must be allocated');
  assert.ok(coachingPlan.newStudyMinutes > 0, 'New lesson minutes must also be allocated');
  assert.ok(coachingPlan.revisionMinutes > 0, 'Active Recall/revision block must be scheduled');
  assert.ok(
    coachingPlan.backlogSharePercent >= 25 && coachingPlan.backlogSharePercent <= 40,
    `Actual backlog share (${coachingPlan.backlogSharePercent}%) must stay between 25% and 40%`
  );

  const breaks = schedule.filter((s) => s.slotType === 'break');
  assert.ok(breaks.length > 0, 'Schedule must include recovery breaks');
  for (const brk of breaks) {
    const dur = parseHHMM(brk.timeEnd) - parseHHMM(brk.timeStart);
    assert.ok(dur >= 10, `Break duration (${dur}m) must be >= 10 minutes`);
  }
});

test('onboarding: coaching rationale reflects peak energy, backlog, and tone', () => {
  const profile = createDefaultOnboardingProfile();
  profile.peakEnergy = 'afternoon';
  profile.reminders.coachingTone = 'energetic_competitive';

  const result = generateSmartScheduleFromOnboarding(profile, 3);
  assert.equal(result.coachingPlan.coachingTone, 'energetic_competitive');
  assert.equal(result.coachingPlan.peakEnergy, 'afternoon');
  assert.ok(result.coachingPlan.headlineAr.includes('الظهيرة والعصر'));
  assert.ok(result.coachingPlan.rationalePointsAr.length >= 3);
  assert.ok(
    result.coachingPlan.rationalePointsAr.some((line) => line.includes('التراكمات')),
    'Rationale must explain backlog handling'
  );
  assert.ok(
    result.coachingPlan.rationalePointsAr.some((line) => line.includes('Active Recall')),
    'Rationale must mention Active Recall'
  );
});

test('onboarding: reminder builder & notification dispatch fallback gracefully when unsupported', () => {
  const profile = createDefaultOnboardingProfile();
  profile.reminders = {
    browserNotificationsEnabled: true,
    coachingTone: 'practical_direct',
    sessionStartReminder: true,
    pomodoroBreakReminder: true,
    eveningReviewReminder: true
  };
  const { schedule } = generateSmartScheduleFromOnboarding(profile, 2);
  const reminders = buildReminderSchedule(schedule, profile.reminders);

  assert.ok(reminders.some((r) => r.type === 'session_start'));
  assert.ok(reminders.some((r) => r.type === 'pomodoro_break'));
  assert.ok(reminders.some((r) => r.type === 'evening_review'));

  // In Node environment, Notification API is undefined -> must return in_app_fallback safely
  const dispatch = dispatchSmartReminder(reminders[0], { browserNotificationsEnabled: true });
  assert.equal(dispatch.deliveredVia, 'in_app_fallback');
  assert.equal(dispatch.permission, 'unsupported');
  assert.equal(dispatch.shouldPlayAudio, true);
  assert.equal(dispatch.titleAr, reminders[0].titleAr);
});

test('onboarding: local persistence and JSON backup allowlist round-trip cleanly', () => {
  const storage = createMemoryStorage();
  assert.equal(isOnboardingCompleted(storage), false);

  const profile = createDefaultOnboardingProfile();
  profile.peakEnergy = 'morning';
  const generated = generateSmartScheduleFromOnboarding(profile, 6);
  saveOnboardingResult(profile, generated.coachingPlan, storage);

  assert.equal(isOnboardingCompleted(storage), true);
  assert.equal(loadOnboardingProfile(storage).peakEnergy, 'morning');
  assert.ok(loadSmartCoachingPlan(storage)?.headlineAr);

  // Ensure all 3 onboarding keys are registered in backup allowlist
  for (const key of [ONBOARDING_COMPLETED_KEY, ONBOARDING_PROFILE_KEY, ONBOARDING_COACHING_KEY]) {
    assert.ok(
      STUDENT_BACKUP_KEY_DEFINITIONS.some((def) => def.key === key),
      `Backup allowlist must include ${key}`
    );
  }

  const payload = buildStudentBackupPayload(storage);
  assert.ok(payload.studentData[ONBOARDING_COMPLETED_KEY]);
  assert.ok(payload.studentData[ONBOARDING_PROFILE_KEY]);
  assert.ok(payload.studentData[ONBOARDING_COACHING_KEY]);

  const targetStorage = createMemoryStorage();
  const restore = applyStudentBackup(payload, targetStorage);
  assert.equal(restore.ok, true);
  assert.equal(isOnboardingCompleted(targetStorage), true);
  assert.equal(loadOnboardingProfile(targetStorage).peakEnergy, 'morning');

  // Verify skipOnboardingWithDefaults marks onboarding complete without errors
  const skippedStorage = createMemoryStorage();
  skipOnboardingWithDefaults(skippedStorage);
  assert.equal(isOnboardingCompleted(skippedStorage), true);
});

test('shows regenerate control immediately after onboarding completes', async () => {
  const bannerUrl = new URL('../../src/components/SmartCoachingBanner.tsx', import.meta.url).href;
  const bannerModule = (await import(bannerUrl)) as {
    SmartCoachingBanner: React.ComponentType<{
      coachingPlan: SmartCoachingPlan | null;
      reminderPreferences?: ReminderPreferences | null;
      schedule: DailyScheduleSlot[];
      onEditOnboarding: () => void;
    }>;
  };
  const { SmartCoachingBanner } = bannerModule;

  const storage = createMemoryStorage();
  const profile = createDefaultOnboardingProfile();
  profile.peakEnergy = 'morning';
  const generated = generateSmartScheduleFromOnboarding(profile, 2);

  saveOnboardingResult(profile, generated.coachingPlan, storage);
  assert.equal(isOnboardingCompleted(storage), true);

  const savedPlan = loadSmartCoachingPlan(storage);
  assert.ok(savedPlan, 'Coaching plan must be readable immediately after saveOnboardingResult');

  const withPlanHtml = renderToStaticMarkup(
    React.createElement(SmartCoachingBanner, {
      coachingPlan: savedPlan,
      reminderPreferences: profile.reminders,
      schedule: generated.schedule,
      onEditOnboarding: () => {}
    })
  );
  assert.ok(
    withPlanHtml.includes('تعديل بيانات يومي / إعادة التوليد'),
    'Regenerate button must render immediately after completing onboarding wizard'
  );
  assert.ok(
    withPlanHtml.includes('لماذا تم اختيار هذه الأوقات؟'),
    'Coaching rationale heading must render alongside regenerate button'
  );

  // Also verify skipped onboarding (null coachingPlan) still exposes the regenerate control
  const skippedStorage = createMemoryStorage();
  skipOnboardingWithDefaults(skippedStorage);
  assert.equal(isOnboardingCompleted(skippedStorage), true);

  const skippedHtml = renderToStaticMarkup(
    React.createElement(SmartCoachingBanner, {
      coachingPlan: loadSmartCoachingPlan(skippedStorage),
      reminderPreferences: null,
      schedule: generated.schedule,
      onEditOnboarding: () => {}
    })
  );
  assert.ok(
    skippedHtml.includes('تعديل بيانات يومي / إعادة التوليد'),
    'Regenerate button must also render when student skipped onboarding with defaults'
  );
  assert.ok(
    skippedHtml.includes('أنت تستخدم الجدول الافتراضي حالياً'),
    'Default-schedule prompt must render when coachingPlan is null'
  );

  // Guard against silent omission in DailyPlannerView
  const fs = await import('node:fs');
  const path = await import('node:path');
  const plannerSrc = fs.readFileSync(path.resolve('src/components/DailyPlannerView.tsx'), 'utf8');
  assert.ok(
    /onEditOnboarding:\s*\(\)\s*=>\s*void;/.test(plannerSrc),
    'DailyPlannerView must require onEditOnboarding prop'
  );
  assert.ok(
    !/\{onEditOnboarding\s*&&\s*\([\s\S]*?<SmartCoachingBanner/.test(plannerSrc),
    'DailyPlannerView must render SmartCoachingBanner unconditionally'
  );
});

