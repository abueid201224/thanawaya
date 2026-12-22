import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { initialCurriculumUnits } from '../../src/data/fullCurriculumData';
import {
  CURRICULUM_FLASHCARDS,
  CURRICULUM_STUDY_NOTES,
  CURRICULUM_SUBJECT_CATALOG,
  CURRICULUM_SUMMARY_CAPSULES
} from '../../src/data/curriculumStudyPackData';
import { CurriculumStudyHubService } from '../../src/services/curriculumStudyHubService';
import { getReviewedUnitsForStudent } from '../../src/services/contentGate';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    }
  };
}

function extractMathSegments(text: string): string[] {
  const segments: string[] = [];
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const expr = (match[1] ?? match[2] ?? '').trim();
    if (expr) segments.push(expr);
  }
  return segments;
}

test('all 8 official subjects including Arabic and English have reviewed units, notes, summaries, and flashcards', () => {
  const requiredSubjects = [
    'ARABIC',
    'ENGLISH',
    'CALCULUS',
    'ALGEBRA',
    'STATICS',
    'DYNAMICS',
    'PHYSICS',
    'CHEMISTRY'
  ];

  const catalogCodes = new Set(CURRICULUM_SUBJECT_CATALOG.map((s) => s.code));
  const reviewedUnits = getReviewedUnitsForStudent(initialCurriculumUnits);

  for (const code of requiredSubjects) {
    assert.equal(catalogCodes.has(code as never), true, `Missing subject in catalog: ${code}`);
    const subjUnits = reviewedUnits.filter((u) => u.subjectCode === code);
    const subjReviewedQuestions = subjUnits.flatMap((u) => u.practiceQuestions);
    assert.ok(subjUnits.length >= 1, `No units for subject: ${code}`);
    assert.ok(subjReviewedQuestions.length >= 1, `No reviewed questions for subject: ${code}`);

    assert.ok(
      CURRICULUM_STUDY_NOTES.some((n) => n.subjectCode === code),
      `Missing study notes for subject: ${code}`
    );
    assert.ok(
      CURRICULUM_SUMMARY_CAPSULES.some((c) => c.subjectCode === code),
      `Missing summary capsule for subject: ${code}`
    );
    assert.ok(
      CURRICULUM_FLASHCARDS.filter((f) => f.subjectCode === code).length >= 4,
      `Expected >= 4 flashcards for subject: ${code}`
    );
  }

  // English units and flashcards should declare LTR direction
  assert.equal(
    CURRICULUM_STUDY_NOTES.filter((n) => n.subjectCode === 'ENGLISH').every((n) => n.direction === 'ltr'),
    true
  );
  assert.equal(
    CURRICULUM_FLASHCARDS.filter((f) => f.subjectCode === 'ENGLISH').every((f) => f.direction === 'ltr'),
    true
  );
});

test('all KaTeX formulas in study notes, summary capsules, and flashcards compile cleanly', () => {
  let count = 0;

  for (const note of CURRICULUM_STUDY_NOTES) {
    for (const sec of note.sections) {
      const texts = [...sec.points, sec.formulaOrExample || ''];
      for (const txt of texts) {
        for (const expr of extractMathSegments(txt)) {
          assert.doesNotThrow(
            () => katex.renderToString(expr, { throwOnError: true, strict: 'ignore' }),
            `Invalid KaTeX in note ${note.id}: ${expr}`
          );
          count++;
        }
      }
    }
  }

  for (const cap of CURRICULUM_SUMMARY_CAPSULES) {
    for (const txt of [...cap.goldenRules, ...cap.examTraps]) {
      for (const expr of extractMathSegments(txt)) {
        assert.doesNotThrow(
          () => katex.renderToString(expr, { throwOnError: true, strict: 'ignore' }),
          `Invalid KaTeX in capsule ${cap.id}: ${expr}`
        );
        count++;
      }
    }
  }

  for (const fc of CURRICULUM_FLASHCARDS) {
    for (const txt of [fc.front, fc.back, fc.hint || '']) {
      for (const expr of extractMathSegments(txt)) {
        assert.doesNotThrow(
          () => katex.renderToString(expr, { throwOnError: true, strict: 'ignore' }),
          `Invalid KaTeX in flashcard ${fc.id}: ${expr}`
        );
        count++;
      }
    }
  }

  assert.ok(count >= 40, `Expected >= 40 study pack formulas verified, got ${count}`);
});

test('CurriculumStudyHubService persists personal notes, checklists, mastery, bookmarks, and custom flashcards locally', () => {
  const storage = createMemoryStorage();
  const hub = new CurriculumStudyHubService(storage);

  // Personal Notes CRUD
  const badNote = hub.addPersonalNote({
    subjectCode: 'ARABIC',
    title: '  ',
    content: '',
    tag: 'summary'
  });
  assert.equal(badNote.ok, false);

  const added = hub.addPersonalNote({
    subjectCode: 'ARABIC',
    title: 'ملاحظات الممنوع من الصرف',
    content: 'يُجر بالفتحة إذا خلا من ال والإضافة.',
    tag: 'exam_trap'
  });
  assert.equal(added.ok, true);
  assert.equal(hub.getPersonalNotes('ARABIC').length, 1);

  const updatedOk = hub.updatePersonalNote({
    id: added.note!.id,
    title: 'ملاحظات الممنوع من الصرف (محدّث)',
    content: 'صيغة منتهى الجموع تُجر بالفتحة عند التجرد من ال والإضافة.',
    tag: 'formula'
  });
  assert.equal(updatedOk, true);
  assert.equal(hub.getPersonalNotes('ARABIC')[0].tag, 'formula');

  // Checklist persistence
  hub.toggleChecklistItem('cap_ar_1', 0);
  hub.toggleChecklistItem('cap_ar_1', 2);
  assert.equal(hub.getChecklistState('cap_ar_1')[0], true);
  assert.equal(hub.getChecklistState('cap_ar_1')[2], true);

  // Flashcard mastery & bookmark persistence across service re-instantiation
  hub.setCardMastery('fc_en_1', 'mastered');
  hub.toggleCardBookmark('fc_en_1');

  const customRes = hub.addCustomFlashcard({
    subjectCode: 'ENGLISH',
    topicTag: 'Vocabulary',
    front: 'What is "bias by omission"?',
    back: 'Intentionally leaving out facts that support another viewpoint.',
    difficulty: 'easy',
    direction: 'ltr'
  });
  assert.equal(customRes.ok, true);

  const reloadedHub = new CurriculumStudyHubService(storage);
  assert.equal(reloadedHub.getPersonalNotes('ARABIC').length, 1);
  assert.equal(reloadedHub.getCardProgress('fc_en_1').status, 'mastered');
  assert.equal(reloadedHub.getCardProgress('fc_en_1').bookmarked, true);
  assert.equal(reloadedHub.getCustomFlashcards('ENGLISH').length, 1);
  assert.equal(reloadedHub.getChecklistState('cap_ar_1')[0], true);

  // Deletion & reset
  reloadedHub.deletePersonalNote(added.note!.id);
  assert.equal(reloadedHub.getPersonalNotes('ARABIC').length, 0);
  reloadedHub.deleteCustomFlashcard(customRes.card!.id);
  assert.equal(reloadedHub.getCustomFlashcards('ENGLISH').length, 0);
  reloadedHub.resetFlashcardProgress(['fc_en_1']);
  assert.equal(reloadedHub.getCardProgress('fc_en_1').status, 'new');
});
