import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import {
  initialMultimediaLibrary,
  initialScoutedResources,
  initialSubjectProgress
} from '../../src/data/curriculumData';
import { initialCurriculumUnits, initialMonthlyExams } from '../../src/data/fullCurriculumData';
import {
  INITIAL_DOWNLOADED_MATERIALS,
  INITIAL_TEACHERS_PLATFORMS,
  MONTHLY_PACING_TIMELINE_DATA
} from '../../src/data/whatsappEducationData';
import { ALL_MATH_COPILOT_SUBJECTS } from '../../src/services/smartMistakeExamService';
import { ASSISTANT_SUBJECT_OPTIONS } from '../../src/services/researchAssistantService';
import {
  OFFICIAL_PLATFORMS_WHATSAPP_BUNDLE,
  buildDailyPlanWhatsAppUrl,
  buildOfficialResourcesWhatsAppUrl
} from '../../src/services/whatsAppEducationalService';
import { TRUSTED_SUBJECT_SOURCES } from '../../server/geminiAssistantService';

const REQUIRED_EIGHT = [
  'ARABIC',
  'ENGLISH',
  'CALCULUS',
  'ALGEBRA',
  'STATICS',
  'DYNAMICS',
  'PHYSICS',
  'CHEMISTRY'
] as const;

const TRUSTED_DOMAINS = ['moe.gov.eg', 'ekb.eg', 'nagwa.com'];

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

test('all 8 updated subjects are generalized across progress, library, WhatsApp hub, smart exam, and assistant', () => {
  const progressCodes = new Set(initialSubjectProgress.map((p) => p.subjectCode));
  const libCodes = new Set(initialMultimediaLibrary.map((m) => m.subjectCode));
  const teacherCodes = new Set(INITIAL_TEACHERS_PLATFORMS.map((t) => t.subjectCode));
  const materialCodes = new Set(INITIAL_DOWNLOADED_MATERIALS.map((m) => m.subjectCode));
  const smartExamCodes = new Set(ALL_MATH_COPILOT_SUBJECTS.map((s) => s.code));
  const assistantOptionCodes = new Set(ASSISTANT_SUBJECT_OPTIONS.map((s) => s.code));
  const trustedServerCodes = new Set(TRUSTED_SUBJECT_SOURCES.map((s) => s.subjectCode));
  const bundleCodes = new Set(OFFICIAL_PLATFORMS_WHATSAPP_BUNDLE.map((b) => b.subjectCode));

  for (const code of REQUIRED_EIGHT) {
    const waOrCombined = code === 'ALGEBRA' ? 'ALGEBRA_SOLID_GEO' : code;
    assert.ok(progressCodes.has(waOrCombined), `initialSubjectProgress missing ${waOrCombined}`);
    assert.ok(libCodes.has(waOrCombined), `initialMultimediaLibrary missing ${waOrCombined}`);
    assert.ok(teacherCodes.has(waOrCombined), `INITIAL_TEACHERS_PLATFORMS missing ${waOrCombined}`);
    assert.ok(materialCodes.has(waOrCombined), `INITIAL_DOWNLOADED_MATERIALS missing ${waOrCombined}`);
    assert.ok(bundleCodes.has(waOrCombined), `OFFICIAL_PLATFORMS_WHATSAPP_BUNDLE missing ${waOrCombined}`);
    assert.ok(smartExamCodes.has(code), `ALL_MATH_COPILOT_SUBJECTS missing ${code}`);
    assert.ok(assistantOptionCodes.has(code), `ASSISTANT_SUBJECT_OPTIONS missing ${code}`);
    assert.ok(trustedServerCodes.has(code), `TRUSTED_SUBJECT_SOURCES missing ${code}`);
  }

  // Legacy compatibility keys preserved
  assert.ok(assistantOptionCodes.has('LANGUAGES'));
  assert.ok(trustedServerCodes.has('LANGUAGES'));
  assert.ok(trustedServerCodes.has('SOLID_GEO'));
  assert.ok(smartExamCodes.has('SOLID_GEO'));
});

test('initialSubjectProgress totalChapters matches exact initialCurriculumUnits counts', () => {
  for (const prog of initialSubjectProgress) {
    const unitCount = initialCurriculumUnits.filter(
      (u) =>
        u.subjectCode === prog.subjectCode ||
        (prog.subjectCode === 'ALGEBRA_SOLID_GEO' && u.subjectCode === 'ALGEBRA')
    ).length;
    assert.equal(
      prog.totalChapters,
      unitCount,
      `totalChapters mismatch for ${prog.subjectCode}: expected ${unitCount}, got ${prog.totalChapters}`
    );
  }
});

test('all library and scouted resources come exclusively from trusted official domains', () => {
  assert.ok(initialScoutedResources.length >= 9);
  for (const r of initialScoutedResources) {
    assert.ok(
      TRUSTED_DOMAINS.some((d) => r.url.includes(d)),
      `Untrusted scouted resource URL: ${r.url}`
    );
  }
  for (const item of initialMultimediaLibrary) {
    assert.ok(
      TRUSTED_DOMAINS.some((d) => item.url.includes(d)),
      `Untrusted library resource URL: ${item.url}`
    );
  }
});

test('WhatsApp share URL builders use web.whatsapp.com/send with safe encoding and all months have pacing plans', () => {
  const resUrl = buildOfficialResourcesWhatsAppUrl('اللغة العربية', [
    { title: 'بوابة الوزارة', url: 'https://studentbooks.moe.gov.eg/books/Books-sec/' }
  ]);
  assert.ok(resUrl.startsWith('https://web.whatsapp.com/send?text='));
  assert.ok(resUrl.includes(encodeURIComponent('اللغة العربية')));
  assert.ok(resUrl.includes(encodeURIComponent('https://studentbooks.moe.gov.eg/books/Books-sec/')));

  const planUrl = buildDailyPlanWhatsAppUrl([
    { timeStart: '15:30', timeEnd: '17:00', subjectNameAr: 'اللغة العربية', topic: 'النحو', isCompleted: true }
  ]);
  assert.ok(planUrl.startsWith('https://web.whatsapp.com/send?text='));
  assert.ok(planUrl.includes(encodeURIComponent('النحو')));

  assert.ok(MONTHLY_PACING_TIMELINE_DATA.length >= 9);
  for (const month of MONTHLY_PACING_TIMELINE_DATA) {
    assert.ok(month.weekPlans.length >= 1, `Missing weekPlans for ${month.monthKey}`);
  }
});

test('new reviewed monthly exams cover all subjects and compile valid KaTeX', () => {
  const examIds = new Set(initialMonthlyExams.map((e) => e.id));
  for (const expectedId of [
    'exam_ar_2026',
    'exam_en_2026',
    'exam_alg_2026',
    'exam_chem_2026',
    'exam_phys_2026',
    'exam_dyn_2026'
  ]) {
    assert.ok(examIds.has(expectedId), `Missing monthly exam: ${expectedId}`);
    const exam = initialMonthlyExams.find((e) => e.id === expectedId)!;
    assert.ok(exam.questions.length >= 1);
    for (const q of exam.questions) {
      assert.equal(q.reviewStatus, 'reviewed', `New exam question ${q.id} should be reviewed`);
      const allTexts = [
        q.questionText,
        q.explanation,
        ...q.options.map((o) => o.text),
        ...(q.solutionSteps || []),
        ...(q.hints || [])
      ];
      for (const txt of allTexts) {
        for (const expr of extractMathSegments(txt)) {
          assert.doesNotThrow(
            () => katex.renderToString(expr, { throwOnError: true, strict: 'ignore' }),
            `Invalid KaTeX in ${q.id}: ${expr}`
          );
        }
      }
    }
  }
});
