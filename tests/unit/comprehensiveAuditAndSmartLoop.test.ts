import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SIDEBAR_GROUP_DEFINITIONS } from '../../src/services/sidebarNavigationConfig';
import {
  evaluateAndRecordSpeedDrillRecommendation,
  evaluateAndRecordSmartExamRecommendations,
  loadRemedialRecommendations,
  buildRemedialScheduleSlot,
  markRemedialRecommendationApplied
} from '../../src/services/remedialRecommendationService';
import {
  createFlashcardsFromMistakes,
  loadNotebookFlashcards
} from '../../src/services/researchAssistantService';
import {
  MIN_SAFE_BREAK_MINUTES,
  calculateDynamicReschedule
} from '../../src/services/reschedulingEngine';
import {
  getRecommendedSpacedDaysForErrorType,
  isTimeShortageMistake
} from '../../src/services/errorTaxonomyService';
import {
  BACKUP_APP_NAME,
  BACKUP_SCHEMA_VERSION,
  STUDENT_BACKUP_KEY_DEFINITIONS,
  applyStudentBackup,
  buildStudentBackupPayload,
  validateStudentBackupObject
} from '../../src/services/studentBackupService';
import type { StorageBackend } from '../../src/services/studyPersistenceService';
import type { DailyScheduleSlot, MistakeEntry } from '../../src/types';

function createMemoryStorage(): StorageBackend {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    }
  };
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

test('Sidebar accordion defines 4 strict groups with exact service grouping', () => {
  assert.equal(SIDEBAR_GROUP_DEFINITIONS.length, 4);
  assert.deepEqual(
    SIDEBAR_GROUP_DEFINITIONS.map((g) => g.id),
    ['planning', 'training', 'references', 'analytics_admin']
  );

  const byId = new Map(SIDEBAR_GROUP_DEFINITIONS.map((g) => [g.id, g.itemIds]));

  assert.deepEqual(byId.get('planning'), ['planner', 'whatsapp_hub', 'progress']);
  assert.deepEqual(byId.get('training'), [
    'practice_hub',
    'speed_drills',
    'skip_exam',
    'monthly_exams',
    'essay_grader'
  ]);
  assert.deepEqual(byId.get('references'), [
    'research_notebook',
    'concepts_booklet',
    'curriculum',
    'grapher',
    'library',
    'coding_buddy'
  ]);
  assert.deepEqual(byId.get('analytics_admin'), [
    'heatmap',
    'tutor',
    'admin',
    'diagnostics',
    'student_account',
    'api_key_security'
  ]);

  const sidebarSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SidebarNav.tsx'),
    'utf8'
  );
  assert.ok(sidebarSource.includes('hidden={!isGroupOpen}'));
  assert.ok(!/:\s*any\b/.test(sidebarSource));
});

test('Speed Drill < 70% or slow speed automatically creates a 25-minute Daily Planner remedial recommendation', () => {
  const storage = createMemoryStorage();

  // Case 1: Accuracy >= 70% and faster than target -> no recommendation needed
  const passingRec = evaluateAndRecordSpeedDrillRecommendation(
    {
      focusLabelAr: 'تحدي التفاضل السريع',
      accuracyPercent: 90,
      avgSecondsPerQuestion: 24,
      targetPerQuestionSec: 38
    },
    storage
  );
  assert.equal(passingRec, null);
  assert.equal(loadRemedialRecommendations(storage).length, 0);

  // Case 2: Low accuracy (< 70%) -> creates 25-min remedial recommendation
  const lowAccRec = evaluateAndRecordSpeedDrillRecommendation(
    {
      focusLabelAr: 'تحدي المشتقات الضمنية',
      accuracyPercent: 50,
      avgSecondsPerQuestion: 30,
      targetPerQuestionSec: 38
    },
    storage
  );
  assert.ok(lowAccRec);
  assert.equal(lowAccRec.recommendedMinutes, 25);
  assert.equal(lowAccRec.sourceType, 'speed_drill');
  assert.equal(loadRemedialRecommendations(storage).length, 1);

  // Case 3: High accuracy but slow speed (avgSecondsPerQuestion > targetPerQuestionSec) -> remedial speed rec
  const slowSpeedRec = evaluateAndRecordSpeedDrillRecommendation(
    {
      focusLabelAr: 'تكاملات الدوال الأسية',
      accuracyPercent: 80,
      avgSecondsPerQuestion: 55,
      targetPerQuestionSec: 38
    },
    storage
  );
  assert.ok(slowSpeedRec);
  assert.equal(slowSpeedRec.recommendedMinutes, 25);
  assert.equal(slowSpeedRec.reasonCode, 'slow_pace');

  const existingSchedule: DailyScheduleSlot[] = [
    {
      id: 'slot_1',
      timeStart: '18:00',
      timeEnd: '19:00',
      subjectCode: 'PHYSICS',
      subjectNameAr: 'الفيزياء',
      topic: 'الحث الكهرومغناطيسي',
      slotType: 'study',
      priority: 'high',
      isCompleted: false,
      aiPriorityReason: 'مراجعة أساسية'
    }
  ];

  const newSlot = buildRemedialScheduleSlot(lowAccRec, existingSchedule);
  assert.equal(newSlot.priority, 'critical');
  assert.equal(toMinutes(newSlot.timeEnd) - toMinutes(newSlot.timeStart), 25);
  assert.ok(
    toMinutes(newSlot.timeStart) >= toMinutes('19:00') ||
      toMinutes(newSlot.timeEnd) <= toMinutes('18:00')
  );

  markRemedialRecommendationApplied(lowAccRec.id, newSlot.id, storage);
  const updated = loadRemedialRecommendations(storage).find((r) => r.id === lowAccRec.id);
  assert.equal(updated?.addedSlotId, newSlot.id);
});

test('Smart Mistake Exam < 70% creates subject remedial recommendation for Daily Planner', () => {
  const storage = createMemoryStorage();
  const created = evaluateAndRecordSmartExamRecommendations(
    {
      breakdown: {
        correctCount: 3,
        totalQuestions: 5,
        percentage: 60,
        bySubject: [
          {
            subjectCode: 'STATICS',
            subjectNameAr: 'الاستاتيكا',
            total: 3,
            correct: 1,
            percentage: 33
          },
          {
            subjectCode: 'ALGEBRA',
            subjectNameAr: 'الجبر',
            total: 2,
            correct: 2,
            percentage: 100
          }
        ],
        byErrorType: []
      },
      elapsedSeconds: 300,
      targetSeconds: 240
    },
    storage
  );

  assert.equal(created.length, 1);
  assert.equal(created[0].subjectCode, 'STATICS');
  assert.equal(created[0].recommendedMinutes, 25);
  assert.equal(created[0].sourceType, 'smart_exam');
});

test('createFlashcardsFromMistakes converts unresolved mistakes cleanly without duplicates', () => {
  const storage = createMemoryStorage();
  const mistakes: MistakeEntry[] = [
    {
      id: 'm1',
      questionId: 'q_calc_chain',
      unitId: 'u_calc_1',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل والتكامل',
      questionText: 'أوجد مشتقة $\\sin(3x^2)$ بالنسبة إلى $x$',
      selectedKey: 'A',
      correctKey: 'B',
      explanation: 'نطبق قاعدة السلسلة بضرب مشتقة الزاوية في مشتقة الدالة.',
      errorType: 'CONCEPTUAL',
      studentNote: 'نسيت الضرب في مشتقة الزاوية',
      createdAt: '2026-04-01T10:00:00.000Z',
      updatedAt: '2026-04-01T10:00:00.000Z',
      nextReviewAt: '2026-04-02T10:00:00.000Z',
      reviewIntervalDays: 1,
      reviewCount: 0,
      resolved: false,
      questionVersion: 1
    },
    {
      id: 'm2',
      questionId: 'q_resolved',
      unitId: 'u_alg_1',
      subjectCode: 'ALGEBRA',
      subjectNameAr: 'الجبر',
      questionText: 'سؤال متقن لا يجب تحويله',
      selectedKey: 'A',
      correctKey: 'A',
      explanation: 'تم حله بشكل صحيح.',
      errorType: 'ALGEBRAIC_CALC',
      createdAt: '2026-04-01T10:00:00.000Z',
      updatedAt: '2026-04-01T10:00:00.000Z',
      nextReviewAt: '2026-04-04T10:00:00.000Z',
      reviewIntervalDays: 3,
      reviewCount: 4,
      resolved: true,
      questionVersion: 1
    }
  ];

  const firstRun = createFlashcardsFromMistakes(mistakes, storage);
  assert.equal(firstRun.createdCount, 1);
  assert.equal(firstRun.totalCount, 1);

  const cards = loadNotebookFlashcards(storage);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].id, 'mst_fc_m1');
  assert.ok(cards[0].back.includes('نسيت الضرب في مشتقة الزاوية'));

  const secondRun = createFlashcardsFromMistakes(mistakes, storage);
  assert.equal(secondRun.createdCount, 0);
  assert.equal(loadNotebookFlashcards(storage).length, 1);
});

test('Error taxonomy enforces 3-day cadence metadata for algebraic/misread and detects time shortage', () => {
  assert.equal(getRecommendedSpacedDaysForErrorType('CONCEPTUAL'), 1);
  assert.equal(getRecommendedSpacedDaysForErrorType('FORMULA_SELECTION'), 1);
  assert.equal(getRecommendedSpacedDaysForErrorType('ALGEBRAIC_CALC'), 3);
  assert.equal(getRecommendedSpacedDaysForErrorType('MISREAD_GIVENS'), 3);

  assert.equal(
    isTimeShortageMistake({
      errorType: 'ALGEBRAIC_CALC',
      selectedKey: 'غير مجاب',
      studentNote: 'انتهاء الوقت قبل التبسيط'
    }),
    true
  );
  assert.equal(
    isTimeShortageMistake({
      errorType: 'CONCEPTUAL',
      selectedKey: 'A',
      studentNote: 'خلط بين المشتقة الأولى والثانية'
    }),
    false
  );
});

test('Dynamic rescheduling preserves critical slots across overflow and enforces >= 10 min breaks', () => {
  const schedule: DailyScheduleSlot[] = [
    {
      id: 'c1',
      timeStart: '08:00',
      timeEnd: '09:30',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل',
      topic: 'التكامل بالتجزئة',
      slotType: 'study',
      priority: 'critical',
      isCompleted: false,
      aiPriorityReason: 'أولوية قصوى 1'
    },
    {
      id: 'h1',
      timeStart: '10:00',
      timeEnd: '11:30',
      subjectCode: 'PHYSICS',
      subjectNameAr: 'الفيزياء',
      topic: 'التيار المتردد',
      slotType: 'study',
      priority: 'high',
      isCompleted: false,
      aiPriorityReason: 'مراجعة هامة'
    },
    {
      id: 'c2',
      timeStart: '11:45',
      timeEnd: '13:15',
      subjectCode: 'STATICS',
      subjectNameAr: 'الاستاتيكا',
      topic: 'الازدواج',
      slotType: 'study',
      priority: 'critical',
      isCompleted: false,
      aiPriorityReason: 'أولوية قصوى 2'
    },
    {
      id: 'm1',
      timeStart: '13:30',
      timeEnd: '14:45',
      subjectCode: 'ALGEBRA',
      subjectNameAr: 'الجبر',
      topic: 'المصفوفات',
      slotType: 'study',
      priority: 'medium',
      isCompleted: false,
      aiPriorityReason: 'مراجعة عادية'
    },
    {
      id: 'c3',
      timeStart: '15:00',
      timeEnd: '16:30',
      subjectCode: 'DYNAMICS',
      subjectNameAr: 'الديناميكا',
      topic: 'الدفع والتصادم',
      slotType: 'study',
      priority: 'critical',
      isCompleted: false,
      aiPriorityReason: 'أولوية قصوى 3'
    },
    {
      id: 'c4',
      timeStart: '17:00',
      timeEnd: '18:30',
      subjectCode: 'SOLID_GEO',
      subjectNameAr: 'الهندسة الفراغية',
      topic: 'معادلة المستقيم',
      slotType: 'study',
      priority: 'critical',
      isCompleted: false,
      aiPriorityReason: 'أولوية قصوى 4'
    },
    {
      id: 'c5',
      timeStart: '19:00',
      timeEnd: '20:30',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل',
      topic: 'المساحات والحجوم',
      slotType: 'study',
      priority: 'critical',
      isCompleted: false,
      aiPriorityReason: 'أولوية قصوى 5'
    }
  ];

  const result = calculateDynamicReschedule(schedule, '22:00');
  const distributed = result.redistributedSlots;

  // Every critical slot c1..c5 must be preserved with priority === 'critical' (even overflow > 4 items)
  for (const criticalId of ['c1', 'c2', 'c3', 'c4', 'c5']) {
    const found = distributed.find((s: DailyScheduleSlot) => s.id.startsWith(criticalId));
    assert.ok(found, `Critical slot ${criticalId} must never be dropped`);
    assert.equal(found.priority, 'critical');
  }

  // Every generated break slot must have >= MIN_SAFE_BREAK_MINUTES
  const breakSlots = distributed.filter((s: DailyScheduleSlot) => s.slotType === 'break');
  assert.ok(breakSlots.length >= 1);
  for (const brk of breakSlots) {
    assert.ok(toMinutes(brk.timeEnd) - toMinutes(brk.timeStart) >= MIN_SAFE_BREAK_MINUTES);
  }
});

test('Student JSON backup covers remedial recommendations and flashcardsCount with legacy compatibility', () => {
  const storage = createMemoryStorage();
  storage.setItem(
    'thanaweya_notebook_flashcards_v1',
    JSON.stringify([{ id: 'fc1', front: 'Q1', back: 'A1' }])
  );
  storage.setItem(
    'thanaweya_smart_remedial_rec_v1',
    JSON.stringify([{ id: 'rec1', subjectCode: 'CALCULUS', recommendedMinutes: 25 }])
  );

  assert.ok(
    STUDENT_BACKUP_KEY_DEFINITIONS.some((d) => d.key === 'thanaweya_smart_remedial_rec_v1')
  );

  const payload = buildStudentBackupPayload(storage);
  const validation = validateStudentBackupObject(payload);
  assert.equal(validation.valid, true);
  assert.equal(validation.summary?.flashcardsCount, 1);
  assert.equal(validation.summary?.remedialRecommendationsCount, 1);

  // Restore older backup lacking remedial/flashcards keys must still succeed
  const legacyPayload = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: '2026-04-01T10:00:00.000Z',
    appName: BACKUP_APP_NAME,
    studentData: {
      thanaweya_study_attempts_v1: [{ id: 'a1' }]
    }
  };
  const restoreTarget = createMemoryStorage();
  const res = applyStudentBackup(legacyPayload, restoreTarget);
  assert.equal(res.ok, true);
  assert.equal(res.summary?.flashcardsCount, 0);
});

test('Critical audit files maintain zero explicit any casts', () => {
  const files = [
    'src/components/DailyPlannerView.tsx',
    'src/components/SidebarNav.tsx',
    'src/components/PracticeAndMistakesView.tsx',
    'src/components/ResearchNotebookAssistantView.tsx',
    'src/components/CalculusSpeedDrillPanel.tsx',
    'src/components/SmartMistakeExamPanel.tsx',
    'src/components/BreakMotivationModal.tsx',
    'src/services/errorTaxonomyService.ts',
    'src/services/remedialRecommendationService.ts',
    'src/services/reschedulingEngine.ts',
    'src/services/studentBackupService.ts'
  ];

  for (const rel of files) {
    const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.ok(!/:\s*any\b/.test(content), `Found explicit ": any" in ${rel}`);
  }
});
