import test from 'node:test';
import assert from 'node:assert/strict';
import { initialCurriculumUnits, initialMonthlyExams } from '../../src/data/fullCurriculumData';
import {
  analyzeMistakeProfile,
  collectApprovedQuestionPool,
  generateSmartMistakeExam,
  summarizeSmartExamResult
} from '../../src/services/smartMistakeExamService';
import { ConceptBookletNotesService } from '../../src/services/conceptBookletNotesService';
import type { MistakeEntry, StudyAttempt } from '../../src/types';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    }
  };
}

test('collectApprovedQuestionPool enforces Student Content Gate across units and exams without duplicates', () => {
  const pool = collectApprovedQuestionPool(initialCurriculumUnits, initialMonthlyExams);
  assert.ok(pool.length >= 8);

  const ids = new Set<string>();
  for (const item of pool) {
    assert.equal(item.question.reviewStatus, 'reviewed');
    assert.equal(ids.has(item.question.id), false, `Duplicate id in pool: ${item.question.id}`);
    ids.add(item.question.id);
  }

  // Unreviewed questions must never leak into the smart exam pool
  assert.equal(ids.has('pq_calc_3_1'), false);
  assert.equal(ids.has('pq_stat_4_1'), false);
  assert.equal(ids.has('pq_dyn_1_1'), false);
  assert.equal(ids.has('pq_phys_1_1'), false);
  assert.equal(ids.has('mq_nov_1'), false);
  assert.equal(ids.has('mq_mid_1'), false);

  // Mixed exam question mq_oct_2 (statics) is classified accurately under STATICS
  const oct2 = pool.find((p) => p.question.id === 'mq_oct_2');
  assert.equal(oct2?.subjectCode, 'STATICS');
});

test('generateSmartMistakeExam prioritizes due conceptual mistakes across all subjects', () => {
  const now = new Date('2026-12-09T10:00:00.000Z');
  const pastDue = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const futureDate = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();

  const mistakes: MistakeEntry[] = [
    {
      id: 'm_stat_due',
      questionId: 'pq_stat_1_1',
      questionVersion: 1,
      unitId: 'unit_stat_01',
      subjectCode: 'STATICS',
      subjectNameAr: 'الاستاتيكا',
      questionText: 'جسم وزنه 40 N...',
      selectedKey: 'A',
      correctKey: 'D',
      explanation: '...',
      errorType: 'CONCEPTUAL',
      reviewIntervalDays: 1,
      reviewCount: 0,
      nextReviewAt: pastDue,
      createdAt: pastDue,
      updatedAt: pastDue,
      resolved: false
    },
    {
      id: 'm_calc_not_due',
      questionId: 'pq_calc_2_1',
      questionVersion: 1,
      unitId: 'unit_calc_02',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل والتكامل',
      questionText: 'قيمة التكامل...',
      selectedKey: 'B',
      correctKey: 'A',
      explanation: '...',
      errorType: 'ALGEBRAIC_CALC',
      reviewIntervalDays: 3,
      reviewCount: 1,
      nextReviewAt: futureDate,
      createdAt: pastDue,
      updatedAt: pastDue,
      resolved: false
    }
  ];

  const attempts: StudyAttempt[] = [
    {
      id: 'att_1',
      questionId: 'pq_stat_1_1',
      questionVersion: 1,
      unitId: 'unit_stat_01',
      subjectCode: 'STATICS',
      mode: 'practice',
      selectedKey: 'A',
      isCorrect: false,
      hintTierUsed: 1,
      timestamp: pastDue
    }
  ];

  const smartExam = generateSmartMistakeExam({
    units: initialCurriculumUnits,
    exams: initialMonthlyExams,
    mistakes,
    attempts,
    selectedSubjects: ['ALL'],
    scope: 'mistakes_only',
    maxQuestions: 5,
    now
  });

  assert.equal(smartExam.questions.length, 2);
  assert.equal(smartExam.questions[0].question.id, 'pq_stat_1_1');
  assert.equal(smartExam.questions[0].selectionReason, 'due_conceptual_mistake');
  assert.equal(smartExam.questions[1].question.id, 'pq_calc_2_1');
  assert.equal(smartExam.questions[1].selectionReason, 'unresolved_mistake');
  assert.equal(smartExam.directMistakeQuestionsCount, 2);
  assert.equal(smartExam.reinforcementQuestionsCount, 0);

  // Subject filter works cleanly
  const staticsOnly = generateSmartMistakeExam({
    units: initialCurriculumUnits,
    exams: initialMonthlyExams,
    mistakes,
    attempts,
    selectedSubjects: ['STATICS'],
    scope: 'mistakes_plus_reinforcement',
    maxQuestions: 5,
    now
  });
  assert.ok(staticsOnly.questions.length >= 2);
  assert.equal(
    staticsOnly.questions.every((q) => q.subjectCode === 'STATICS'),
    true
  );

  // Result summary breaks down by subject and error type
  const summary = summarizeSmartExamResult(smartExam.questions, {
    pq_stat_1_1: 'D',
    pq_calc_2_1: 'C'
  });
  assert.equal(summary.correctCount, 1);
  assert.equal(summary.percentage, 50);
  assert.equal(summary.bySubject.length, 2);
  assert.equal(summary.byErrorType.length, 2);
});

test('analyzeMistakeProfile reports all subjects including unreviewed subjects without inventing questions', () => {
  const pool = collectApprovedQuestionPool(initialCurriculumUnits, initialMonthlyExams);
  const profile = analyzeMistakeProfile({
    mistakes: [],
    attempts: [],
    pool
  });

  const codes = new Set(profile.bySubject.map((s) => s.subjectCode));
  assert.ok(codes.has('CALCULUS'));
  assert.ok(codes.has('STATICS'));
  assert.ok(codes.has('DYNAMICS'));
  assert.ok(codes.has('ALGEBRA'));
  assert.ok(codes.has('SOLID_GEO'));
  assert.ok(codes.has('PHYSICS'));
});

test('ConceptBookletNotesService persists personal notes, edits, deletes, bookmarks, and mastery state', () => {
  const service = new ConceptBookletNotesService(createMemoryStorage());

  const emptyAdd = service.addNote({
    conceptId: 'conc_calc_1',
    category: 'quick_note',
    content: '   '
  });
  assert.equal(emptyAdd.ok, false);

  const added = service.addNote({
    conceptId: 'conc_calc_1',
    category: 'exam_trap',
    content: 'لا تنسَ ضرب مشتقة الزاوية الداخلية في قاعدة السلسلة',
    now: new Date('2026-12-09T09:00:00.000Z')
  });
  assert.equal(added.ok, true);
  assert.ok(added.data?.id);

  const notes = service.getNotesForConcept('conc_calc_1');
  assert.equal(notes.length, 1);
  assert.equal(notes[0].category, 'exam_trap');

  const updated = service.updateNote({
    noteId: notes[0].id,
    category: 'problem_link',
    content: 'مربوطة بسؤال 1 في اختبار أكتوبر',
    now: new Date('2026-12-09T09:30:00.000Z')
  });
  assert.equal(updated.ok, true);
  assert.equal(service.getNotesForConcept('conc_calc_1')[0].category, 'problem_link');

  const bm = service.toggleBookmark('conc_calc_1');
  assert.equal(bm.ok, true);
  assert.deepEqual(bm.data?.bookmarkedIds, ['conc_calc_1']);

  const mast = service.setMastery('conc_calc_1', 'mastered');
  assert.equal(mast.ok, true);
  assert.equal(mast.data?.masteryMap.conc_calc_1, 'mastered');

  const del = service.deleteNote(notes[0].id);
  assert.equal(del.ok, true);
  assert.equal(service.getNotesForConcept('conc_calc_1').length, 0);
});
