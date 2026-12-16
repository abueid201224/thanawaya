import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CONCEPTS_BANK,
  findConceptCardById,
  matchConceptCardForMistake
} from '../../src/data/conceptBookletBank';
import {
  ERROR_TAXONOMY_DEFINITIONS,
  ORDERED_ERROR_TAXONOMY,
  analyzeMistakeTaxonomyOverview,
  inferMistakeErrorType,
  resolveLinkedConceptForMistake,
  sortMistakesByDiagnosticPriority
} from '../../src/services/errorTaxonomyService';
import {
  StudyPersistenceService,
  type StorageBackend
} from '../../src/services/studyPersistenceService';
import type { MistakeEntry } from '../../src/types';

function createMemoryStorage(): StorageBackend {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    }
  };
}

test('4-category error taxonomy defines ordered priorities 1..4 and Arabic remediation plans', () => {
  assert.equal(ORDERED_ERROR_TAXONOMY.length, 4);
  assert.deepEqual(
    ORDERED_ERROR_TAXONOMY.map((d) => d.id),
    ['CONCEPTUAL', 'FORMULA_SELECTION', 'ALGEBRAIC_CALC', 'MISREAD_GIVENS']
  );
  assert.deepEqual(
    ORDERED_ERROR_TAXONOMY.map((d) => d.priorityRank),
    [1, 2, 3, 4]
  );

  for (const def of ORDERED_ERROR_TAXONOMY) {
    assert.ok(def.labelAr.length > 5);
    assert.ok(def.diagnosticSummaryAr.length > 10);
    assert.ok(def.remediationActionAr.length > 10);
    assert.equal(ERROR_TAXONOMY_DEFINITIONS[def.id].id, def.id);
  }
});

test('inferMistakeErrorType classifies conceptual, unit/givens, formula, and algebraic mistakes', () => {
  assert.equal(
    inferMistakeErrorType({
      question: {
        questionText: 'أوجد النقاط الحرجة للدالة بشرط انتمائها إلى مجال f',
        targetedLearningOutcome: 'شرط النقطة الحرجة',
        explanation: ''
      },
      selectedKey: 'B'
    }),
    'CONCEPTUAL'
  );

  assert.equal(
    inferMistakeErrorType({
      question: {
        questionText: 'احسب قراءة الميزان بوحدة ث.كجم عندما يتحرك المصعد بعجلة 2 م/ث^2',
        targetedLearningOutcome: 'تحويل الوحدات في المصاعد',
        explanation: ''
      },
      selectedKey: 'A'
    }),
    'MISREAD_GIVENS'
  );

  assert.equal(
    inferMistakeErrorType({
      question: {
        questionText: 'أوجد تكامل الحجم الدوراني باستخدام صيغة التكامل المحدد',
        targetedLearningOutcome: 'الحجوم الدورانية',
        explanation: ''
      },
      selectedKey: 'C'
    }),
    'FORMULA_SELECTION'
  );

  assert.equal(
    inferMistakeErrorType({
      question: {
        questionText: 'أوجد قيمة 2x + 4 = 10',
        targetedLearningOutcome: 'حل معادلة خطية',
        explanation: 'بطرح 4 والقسمة على 2'
      },
      selectedKey: 'D'
    }),
    'ALGEBRAIC_CALC'
  );
});

test('concept bank and mistake linker match formulas across all math branches', () => {
  assert.equal(CONCEPTS_BANK.length >= 10, true);
  assert.equal(findConceptCardById('conc_calc_3')?.subjectCode, 'CALCULUS');

  const volumeConcept = matchConceptCardForMistake({
    subjectCode: 'CALCULUS',
    questionText: 'حساب حجم الجسم الدوراني الناشئ من دوران المنحنى حول محور السينات'
  });
  assert.equal(volumeConcept?.id, 'conc_calc_3');

  const elevatorConcept = matchConceptCardForMistake({
    subjectCode: 'DYNAMICS',
    questionText: 'وزن جسم على أرضية مصعد صاعد بعجلة منتظمة بوحدة ث.كجم'
  });
  assert.equal(elevatorConcept?.id, 'conc_dyn_2');

  const directResolved = resolveLinkedConceptForMistake({
    linkedConceptId: 'conc_stat_2',
    subjectCode: 'STATICS',
    questionText: 'سؤال بدون كلمات مفتاحية'
  });
  assert.equal(directResolved?.id, 'conc_stat_2');
});

test('sortMistakesByDiagnosticPriority and analyzeMistakeTaxonomyOverview rank due & high-severity mistakes first', () => {
  const now = new Date('2026-12-16T12:00:00.000Z');
  const dueIso = '2026-12-16T10:00:00.000Z';
  const futureIso = '2026-12-19T10:00:00.000Z';

  const sample: MistakeEntry[] = [
    {
      id: 'm_resolved',
      questionId: 'q1',
      questionVersion: 1,
      unitId: 'u1',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل والتكامل',
      questionText: 'متقن',
      selectedKey: 'A',
      correctKey: 'B',
      explanation: '',
      errorType: 'CONCEPTUAL',
      reviewIntervalDays: 14,
      reviewCount: 4,
      nextReviewAt: dueIso,
      createdAt: dueIso,
      updatedAt: dueIso,
      resolved: true
    },
    {
      id: 'm_alg_due',
      questionId: 'q2',
      questionVersion: 1,
      unitId: 'u1',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل والتكامل',
      questionText: 'تبسيط جبري',
      selectedKey: 'A',
      correctKey: 'B',
      explanation: '',
      errorType: 'ALGEBRAIC_CALC',
      reviewIntervalDays: 3,
      reviewCount: 1,
      nextReviewAt: dueIso,
      createdAt: dueIso,
      updatedAt: dueIso,
      resolved: false
    },
    {
      id: 'm_conc_future',
      questionId: 'q3',
      questionVersion: 1,
      unitId: 'u1',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل والتكامل',
      questionText: 'شرط النقطة الحرجة',
      selectedKey: 'A',
      correctKey: 'B',
      explanation: '',
      errorType: 'CONCEPTUAL',
      reviewIntervalDays: 1,
      reviewCount: 0,
      nextReviewAt: futureIso,
      createdAt: dueIso,
      updatedAt: dueIso,
      resolved: false
    },
    {
      id: 'm_conc_due',
      questionId: 'q4',
      questionVersion: 1,
      unitId: 'u1',
      subjectCode: 'STATICS',
      subjectNameAr: 'الاستاتيكا',
      questionText: 'قوة الاحتكاك النهائي ووشك الانزلاق',
      selectedKey: 'A',
      correctKey: 'B',
      explanation: '',
      errorType: 'CONCEPTUAL',
      reviewIntervalDays: 1,
      reviewCount: 0,
      nextReviewAt: dueIso,
      createdAt: dueIso,
      updatedAt: dueIso,
      resolved: false
    }
  ];

  const sorted = sortMistakesByDiagnosticPriority(sample, now);
  assert.deepEqual(
    sorted.map((m) => m.id),
    ['m_conc_due', 'm_alg_due', 'm_conc_future', 'm_resolved']
  );

  const overview = analyzeMistakeTaxonomyOverview(sample, now);
  assert.equal(overview.totalUnresolved, 3);
  assert.equal(overview.totalDue, 2);
  assert.equal(overview.dominantCategory?.id, 'CONCEPTUAL');
  assert.ok(overview.linkedConceptsCount >= 1);
});

test('captureManualMistake auto-links matching Concept Booklet card and enforces 24h schedule for CONCEPTUAL', () => {
  const storage = createMemoryStorage();
  const service = new StudyPersistenceService(storage);
  const now = new Date('2026-12-16T08:00:00.000Z');

  const res = service.captureManualMistake({
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    questionText: 'حساب حجم الجسم الدوراني حول محور السينات',
    selectedAnswerText: 'نسيت ضرب التكامل في باي',
    correctAnswerText: 'pi * integral(y^2 dx)',
    errorType: 'CONCEPTUAL',
    studentNote: 'كتابة معامل باي أولاً قبل التكامل',
    now
  });

  assert.equal(res.ok, true);
  assert.equal(res.data?.errorType, 'CONCEPTUAL');
  assert.equal(res.data?.reviewIntervalDays, 1);
  assert.equal(res.data?.linkedConceptId, 'conc_calc_3');
  assert.equal(res.data?.linkedConceptTitle, 'حجم الجسم الدوراني حول محور السينات والصادات');
});

test('Phase 3 UI contrast, dark-variant configuration, sidebar 4-group layout, and zero any types hold', () => {
  const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
  const planner = fs.readFileSync(path.resolve('src/components/DailyPlannerView.tsx'), 'utf8');
  const sidebar = fs.readFileSync(path.resolve('src/components/SidebarNav.tsx'), 'utf8');
  const notebook = fs.readFileSync(
    path.resolve('src/components/PracticeAndMistakesView.tsx'),
    'utf8'
  );
  const taxonomy = fs.readFileSync(path.resolve('src/services/errorTaxonomyService.ts'), 'utf8');

  assert.match(css, /@custom-variant dark/);

  // DailyPlannerView schedule cards must use high-contrast light cards with dark: overrides (not dark-mode-only faint cards)
  assert.match(planner, /bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700/);
  assert.match(planner, /bg-emerald-50\/80 dark:bg-emerald-950\/40/);
  assert.match(planner, /bg-indigo-50 dark:bg-indigo-950 border border-indigo-200/);
  assert.ok(!/text-slate-400/.test(planner.slice(planner.indexOf('Schedule Slots List'), planner.indexOf('Add / Edit Modal'))));

  // Sidebar renders 4 collapsible groups explicitly
  assert.match(sidebar, /4 مجموعات رئيسية قابلة للطي/);
  assert.match(sidebar, /data-sidebar-group=\{group\.id\}/);

  // Mistake Notebook has 4-category diagnostic UI, manual form, and linked concept preview
  assert.match(notebook, /التشخيص الذكي لأسباب الأخطاء/);
  assert.match(notebook, /تسجيل خطأ جديد يدوياً/);
  assert.match(notebook, /بطاقة القانون المرتبطة في كتيب المفاهيم الرسمي/);

  // Strict zero `any` checks on Phase 3 code
  for (const [name, src] of [
    ['DailyPlannerView', planner],
    ['SidebarNav', sidebar],
    ['PracticeAndMistakesView', notebook],
    ['errorTaxonomyService', taxonomy]
  ]) {
    assert.ok(!/:\s*any\b/.test(src), `${name} must not use explicit : any`);
  }
});
