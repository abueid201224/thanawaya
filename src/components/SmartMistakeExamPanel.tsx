import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  Target,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCcw,
  SlidersHorizontal,
  BookOpen,
  ArrowRight,
  Layers
} from 'lucide-react';
import type {
  CurriculumUnit,
  MistakeEntry,
  MistakeErrorType,
  MonthlyExam,
  StudyAttempt
} from '../types';
import { MixedTextRenderer } from './MathRenderer';
import {
  MISTAKE_ERROR_LABELS,
  studyPersistenceService
} from '../services/studyPersistenceService';
import {
  ALL_MATH_COPILOT_SUBJECTS,
  GeneratedSmartExam,
  SmartExamResultBreakdown,
  SmartExamScope,
  analyzeMistakeProfile,
  collectApprovedQuestionPool,
  generateSmartMistakeExam,
  summarizeSmartExamResult
} from '../services/smartMistakeExamService';
import { evaluateAndRecordSmartExamRecommendations } from '../services/remedialRecommendationService';

interface SmartMistakeExamPanelProps {
  units: CurriculumUnit[];
  exams: MonthlyExam[];
  onNavigateToPractice?: () => void;
}

export const SmartMistakeExamPanel: React.FC<SmartMistakeExamPanelProps> = ({
  units,
  exams,
  onNavigateToPractice
}) => {
  const [mistakes, setMistakes] = useState<MistakeEntry[]>(() =>
    studyPersistenceService.getMistakes()
  );
  const [attempts, setAttempts] = useState<StudyAttempt[]>(() =>
    studyPersistenceService.getAttempts()
  );

  // Configuration state
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['ALL']);
  const [selectedErrorTypes, setSelectedErrorTypes] = useState<MistakeErrorType[]>([]);
  const [scope, setScope] = useState<SmartExamScope>('mistakes_plus_reinforcement');
  const [includeResolved, setIncludeResolved] = useState<boolean>(true);
  const [maxQuestions, setMaxQuestions] = useState<number>(8);
  const [selectedDuration, setSelectedDuration] = useState<number>(15);

  // Active exam runner state
  const [activeSmartExam, setActiveSmartExam] = useState<GeneratedSmartExam | null>(null);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [examSubmitted, setExamSubmitted] = useState<boolean>(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [syncNotice, setSyncNotice] = useState<string>('');
  const [capturedNewMap, setCapturedNewMap] = useState<Record<string, MistakeErrorType>>({});
  const [capturedSavedIds, setCapturedSavedIds] = useState<Record<string, boolean>>({});
  const [generationNotice, setGenerationNotice] = useState<string>('');
  const [remedialCreatedCount, setRemedialCreatedCount] = useState<number>(0);

  const examStartedAtRef = useRef<number>(Date.now());

  const refreshLocalData = useCallback(() => {
    setMistakes(studyPersistenceService.getMistakes());
    setAttempts(studyPersistenceService.getAttempts());
  }, []);

  useEffect(() => {
    let active = true;
    studyPersistenceService.hydrateFromStore().then((hydrated) => {
      if (active && hydrated) {
        refreshLocalData();
      }
    });
    return () => {
      active = false;
    };
  }, [refreshLocalData]);

  const approvedPool = useMemo(
    () => collectApprovedQuestionPool(units, exams),
    [units, exams]
  );

  const profile = useMemo(
    () =>
      analyzeMistakeProfile({
        mistakes,
        attempts,
        pool: approvedPool
      }),
    [mistakes, attempts, approvedPool]
  );

  const toggleSubject = (code: string) => {
    setGenerationNotice('');
    if (code === 'ALL') {
      setSelectedSubjects(['ALL']);
      return;
    }
    setSelectedSubjects((prev) => {
      const withoutAll = prev.filter((item) => item !== 'ALL');
      if (withoutAll.includes(code)) {
        const next = withoutAll.filter((item) => item !== code);
        return next.length === 0 ? ['ALL'] : next;
      }
      return [...withoutAll, code];
    });
  };

  const toggleErrorType = (errType: MistakeErrorType) => {
    setGenerationNotice('');
    setSelectedErrorTypes((prev) =>
      prev.includes(errType) ? prev.filter((t) => t !== errType) : [...prev, errType]
    );
  };

  const handleGenerateAndStart = () => {
    refreshLocalData();
    const freshMistakes = studyPersistenceService.getMistakes();
    const freshAttempts = studyPersistenceService.getAttempts();

    const generated = generateSmartMistakeExam({
      units,
      exams,
      mistakes: freshMistakes,
      attempts: freshAttempts,
      selectedSubjects,
      selectedErrorTypes,
      scope,
      includeResolvedMistakes: includeResolved,
      maxQuestions,
      durationMinutes: selectedDuration
    });

    if (generated.questions.length === 0) {
      setGenerationNotice(
        scope === 'mistakes_only'
          ? 'لا توجد أسئلة مراجَعة مطابقة لأخطائك المسجلة في التصفية الحالية. جرّب اختيار «جميع المواد» أو وضع «أخطائي + تعزيز النقاط الضعيفة».'
          : 'لا توجد أسئلة مراجَعة متاحة حالياً ضمن المواد المختارة.'
      );
      return;
    }

    setGenerationNotice('');
    setActiveSmartExam(generated);
    setCurrentIdx(0);
    setAnswers({});
    setExamSubmitted(false);
    setConfirmSubmitOpen(false);
    setSyncNotice('');
    setCapturedNewMap({});
    setCapturedSavedIds({});
    setRemedialCreatedCount(0);
    examStartedAtRef.current = Date.now();
    setSecondsLeft(generated.durationMinutes * 60);
  };

  const finalizeSubmit = useCallback(() => {
    if (!activeSmartExam) return;

    let savedAttempts = true;
    let spacedUpdatedCount = 0;

    for (const item of activeSmartExam.questions) {
      const chosen = answers[item.question.id] || '';
      const isCorrect = chosen === item.question.correctKey;

      const attRes = studyPersistenceService.recordAttempt({
        question: item.question,
        unitId: item.sourceId,
        subjectCode: item.subjectCode,
        mode: 'test',
        selectedKey: chosen
      });
      if (!attRes.ok) savedAttempts = false;

      if (item.linkedMistakeId) {
        const currentMistakes = studyPersistenceService.getMistakes();
        const linked = currentMistakes.find((m) => m.id === item.linkedMistakeId);
        if (linked && !linked.resolved) {
          const revRes = studyPersistenceService.recordSpacedReviewOutcome(
            linked.id,
            isCorrect
          );
          if (revRes.ok) spacedUpdatedCount += 1;
        }
      }
    }

    const computedBreakdown = summarizeSmartExamResult(activeSmartExam.questions, answers);
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - examStartedAtRef.current) / 1000)
    );
    const targetSeconds =
      activeSmartExam.durationMinutes > 0
        ? activeSmartExam.durationMinutes * 60
        : activeSmartExam.questions.length * 90;

    const remedialCreated = evaluateAndRecordSmartExamRecommendations({
      breakdown: computedBreakdown,
      elapsedSeconds,
      targetSeconds
    });
    setRemedialCreatedCount(remedialCreated.length);

    refreshLocalData();
    setExamSubmitted(true);
    setConfirmSubmitOpen(false);
    if (savedAttempts) {
      setSyncNotice(
        spacedUpdatedCount > 0
          ? `تم حفظ المحاولات وتحديث جدول المراجعة المتباعدة لـ ${spacedUpdatedCount} خطأ تلقائياً.`
          : 'تم حفظ نتائج الاختبار الذكي في سجلك المحلي.'
      );
    } else {
      setSyncNotice('تعذر التحقق من حفظ بعض المحاولات محلياً.');
    }
  }, [activeSmartExam, answers, refreshLocalData]);

  const finalizeSubmitRef = useRef(finalizeSubmit);
  finalizeSubmitRef.current = finalizeSubmit;

  useEffect(() => {
    if (!activeSmartExam || examSubmitted || activeSmartExam.durationMinutes <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finalizeSubmitRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSmartExam, examSubmitted]);

  const handleSaveNewMistakeFromExam = (itemId: string) => {
    if (!activeSmartExam) return;
    const item = activeSmartExam.questions.find((q) => q.question.id === itemId);
    if (!item) return;

    const chosen = answers[item.question.id] || 'لم يُجب';
    const errorType = capturedNewMap[item.question.id] || 'CONCEPTUAL';

    const res = studyPersistenceService.captureMistake({
      question: item.question,
      unitId: item.sourceId,
      subjectCode: item.subjectCode,
      subjectNameAr: item.subjectNameAr,
      selectedKey: chosen,
      errorType,
      studentNote: 'رُصد من الاختبار التجريبي الذكي'
    });

    if (res.ok) {
      setCapturedSavedIds((prev) => ({ ...prev, [item.question.id]: true }));
      refreshLocalData();
    }
  };

  const resultBreakdown: SmartExamResultBreakdown | null = useMemo(() => {
    if (!activeSmartExam || !examSubmitted) return null;
    return summarizeSmartExamResult(activeSmartExam.questions, answers);
  }, [activeSmartExam, examSubmitted, answers]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60).toString().padStart(2, '0');
    const rem = (secs % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  // =======================================================
  // ACTIVE EXAM RUNNER / RESULTS VIEW
  // =======================================================
  if (activeSmartExam) {
    const questions = activeSmartExam.questions;
    const safeIdx = Math.min(currentIdx, Math.max(0, questions.length - 1));
    const currentItem = questions[safeIdx];
    const unansweredCount = questions.filter((item) => !answers[item.question.id]).length;

    return (
      <div className="bg-slate-100 border border-slate-300 rounded-3xl p-6 lg:p-8 space-y-6 shadow-2xl">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-300">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveSmartExam(null)}
              className="min-h-[40px] text-xs text-blue-900 hover:text-blue-900 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>تعديل إعدادات الاختبار الذكي</span>
            </button>
            <h3 className="text-lg font-bold text-slate-950">{activeSmartExam.title}</h3>
            <p className="text-xs text-slate-800 tabular-nums">
              {questions.length} أسئلة · {activeSmartExam.directMistakeQuestionsCount} من أخطائك ·{' '}
              {activeSmartExam.reinforcementQuestionsCount} لتعزيز النقاط الضعيفة
            </p>
          </div>

          <div className="flex items-center gap-3 font-mono tabular-nums">
            {activeSmartExam.durationMinutes > 0 ? (
              <div className="flex items-center gap-1.5 bg-slate-200 border border-slate-300 rounded-xl px-3.5 py-2 text-amber-950 text-sm font-bold">
                <Clock className="w-4 h-4" />
                <span>{formatTimer(secondsLeft)}</span>
              </div>
            ) : (
              <span className="text-xs text-slate-900 bg-slate-200 border border-slate-300 rounded-xl px-3 py-2">
                وضع مفتوح بدون مؤقت
              </span>
            )}
          </div>
        </div>

        {/* Question Navigator Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {questions.map((item, idx) => {
            const isCurrent = idx === safeIdx;
            const isAnswered = Boolean(answers[item.question.id]);
            const isCorrect =
              examSubmitted && answers[item.question.id] === item.question.correctKey;

            let navClass = 'bg-slate-200 border-slate-300 text-slate-900 hover:text-slate-950';
            if (examSubmitted) {
              navClass = isCorrect
                ? 'bg-emerald-100 border-emerald-400 text-emerald-950 font-bold'
                : 'bg-rose-100 border-rose-400 text-rose-900 font-bold';
            } else if (isCurrent) {
              navClass = 'bg-blue-600 border-blue-400 text-white font-bold';
            } else if (isAnswered) {
              navClass = 'bg-slate-200 border-slate-500 text-slate-950 font-semibold';
            }

            return (
              <button
                key={item.question.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`min-h-[40px] min-w-[40px] px-3 rounded-xl border text-xs font-mono tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${navClass}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Post-Submit Summary Banner */}
        {examSubmitted && resultBreakdown && (
          <div className="p-5 rounded-2xl bg-slate-200 border border-slate-300 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-900">نتيجة الاختبار التجريبي الذكي</div>
                <div className="text-2xl font-bold text-slate-950 tabular-nums mt-0.5">
                  {resultBreakdown.correctCount} من {resultBreakdown.totalQuestions} (
                  {resultBreakdown.percentage}%)
                </div>
              </div>
              <div className="space-y-1 text-left">
                {syncNotice && (
                  <div className="text-xs text-emerald-950 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{syncNotice}</span>
                  </div>
                )}
                {remedialCreatedCount > 0 && (
                  <div className="text-xs text-amber-950 font-bold">
                    تم إرسال توصية حصة علاجية (25 دقيقة) إلى المخطط اليومي بناءً على مستواك في هذا الاختبار.
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-300 text-xs">
              <div className="space-y-2">
                <div className="font-bold text-slate-900">الأداء حسب المادة:</div>
                <div className="space-y-1.5 tabular-nums">
                  {resultBreakdown.bySubject.map((sub) => (
                    <div
                      key={sub.subjectCode}
                      className="flex items-center justify-between bg-slate-100 border border-slate-300 rounded-xl px-3 py-2"
                    >
                      <span className="text-slate-950 font-semibold">{sub.subjectNameAr}</span>
                      <span
                        className={`font-mono font-bold ${
                          sub.percentage >= 70 ? 'text-emerald-950' : 'text-amber-950'
                        }`}
                      >
                        {sub.correct}/{sub.total} ({sub.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {resultBreakdown.byErrorType.length > 0 && (
                <div className="space-y-2">
                  <div className="font-bold text-slate-900">الأداء حسب تصنيف الخطأ المستهدف:</div>
                  <div className="space-y-1.5 tabular-nums">
                    {resultBreakdown.byErrorType.map((err) => (
                      <div
                        key={err.errorType}
                        className="flex items-center justify-between bg-slate-100 border border-slate-300 rounded-xl px-3 py-2"
                      >
                        <span className="text-slate-950 font-semibold">{err.label}</span>
                        <span className="font-mono font-bold text-blue-900">
                          {err.correct}/{err.total} متقن
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Active Question Card */}
        {currentItem && (
          <div
            data-printable-card="true"
            className="p-5 lg:p-6 rounded-2xl bg-slate-200 border border-slate-300 space-y-4 avoid-page-break"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-900">
              <div className="flex flex-wrap items-center gap-2 font-semibold">
                <span className="text-blue-900 font-bold">سؤال {safeIdx + 1}</span>
                <span>·</span>
                <span className="text-slate-950">{currentItem.subjectNameAr}</span>
                <span>·</span>
                <span>{currentItem.question.targetedLearningOutcome}</span>
              </div>
              <span className="text-amber-950 font-semibold">
                {currentItem.selectionReasonAr}
              </span>
            </div>

            <div className="text-base font-semibold text-slate-950 leading-relaxed">
              <MixedTextRenderer text={currentItem.question.questionText} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {currentItem.question.options.map((opt) => {
                const isChosen = answers[currentItem.question.id] === opt.key;
                const isCorrect = currentItem.question.correctKey === opt.key;

                let btnStyle = 'bg-slate-100 border-slate-300 text-slate-950 hover:border-slate-300';
                if (examSubmitted) {
                  if (isCorrect) {
                    btnStyle = 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold';
                  } else if (isChosen && !isCorrect) {
                    btnStyle = 'bg-rose-100 border-rose-500 text-rose-900';
                  }
                } else if (isChosen) {
                  btnStyle = 'bg-blue-100 border-blue-500 text-slate-950 font-bold';
                }

                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={examSubmitted}
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentItem.question.id]: opt.key
                      }))
                    }
                    className={`min-h-[44px] text-right p-3.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${btnStyle}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold">({opt.key})</span>
                      <MixedTextRenderer text={opt.text} className="inline" />
                    </div>
                    {examSubmitted && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-950 shrink-0" />
                    )}
                    {examSubmitted && isChosen && !isCorrect && (
                      <AlertCircle className="w-4 h-4 text-rose-900 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Navigation within questions */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safeIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 border border-slate-300 text-slate-950 disabled:opacity-40 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                السؤال السابق
              </button>
              <button
                type="button"
                disabled={safeIdx >= questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 disabled:opacity-40 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                السؤال التالي
              </button>
            </div>

            {/* Post-submit Explanation + Quick Mistake Capture for newly missed questions */}
            {examSubmitted && (
              <div className="space-y-3 pt-3 border-t border-slate-300">
                <div className="p-4 rounded-xl bg-blue-100 border border-blue-300 text-xs text-blue-900 space-y-2">
                  <div className="font-bold text-blue-900 flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    <span>خطوات الحل والتفسير:</span>
                  </div>
                  {currentItem.question.solutionSteps &&
                  currentItem.question.solutionSteps.length > 0 ? (
                    <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                      {currentItem.question.solutionSteps.map((st, idx) => (
                        <li key={idx}>
                          <MixedTextRenderer text={st} className="inline" />
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <MixedTextRenderer text={currentItem.question.explanation} />
                  )}
                </div>

                {answers[currentItem.question.id] !== currentItem.question.correctKey && (
                  <div className="p-4 rounded-xl bg-rose-100 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="font-bold text-rose-900">
                        توثيق هذا السؤال في دفتر الأخطاء للمراجعة المتباعدة
                      </div>
                      <select
                        aria-label="تصنيف سبب الخطأ"
                        value={capturedNewMap[currentItem.question.id] || 'CONCEPTUAL'}
                        onChange={(e) =>
                          setCapturedNewMap((prev) => ({
                            ...prev,
                            [currentItem.question.id]: e.target.value as MistakeErrorType
                          }))
                        }
                        className="min-h-[40px] bg-slate-100 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-950"
                      >
                        {Object.entries(MISTAKE_ERROR_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {capturedSavedIds[currentItem.question.id] ? (
                      <span className="text-emerald-950 font-bold inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تم الحفظ في دفتر الأخطاء</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSaveNewMistakeFromExam(currentItem.question.id)}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer whitespace-nowrap"
                      >
                        حفظ في دفتر الأخطاء
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Submit & Confirmation Controls */}
        {!examSubmitted ? (
          <div className="pt-4 border-t border-slate-300 space-y-3">
            {confirmSubmitOpen && (
              <div
                role="dialog"
                aria-label="تأكيد تسليم الاختبار التجريبي الذكي"
                className="p-4 rounded-2xl bg-amber-100 border border-amber-500/50 text-xs text-amber-950 space-y-3"
              >
                <div className="font-bold text-sm text-amber-950">
                  تأكيد تسليم الاختبار التجريبي الذكي
                </div>
                <p className="tabular-nums">
                  {unansweredCount > 0
                    ? `يوجد لديك ${unansweredCount} سؤال غير مجاب من أصل ${questions.length}. هل تريد التسليم الآن؟`
                    : `أجبت عن جميع الأسئلة (${questions.length}). هل تريد تسليم الورقة الآن؟`}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={finalizeSubmit}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                  >
                    تأكيد التسليم النهائي
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSubmitOpen(false)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 font-bold cursor-pointer"
                  >
                    الرجوع للمراجعة
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-800 tabular-nums">
                الأسئلة المجابة: {questions.length - unansweredCount} من {questions.length}
              </div>
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                تسليم الاختبار الذكي
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-4 border-t border-slate-300 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleGenerateAndStart}
              className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إنشاء اختبار ذكي جديد</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSmartExam(null)}
              className="min-h-[44px] bg-slate-200 hover:bg-slate-300 text-slate-950 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              العودة لإعدادات المولّد
            </button>
          </div>
        )}
      </div>
    );
  }

  // =======================================================
  // SMART EXAM GENERATOR DECK
  // =======================================================
  const isAllSubjectsSelected = selectedSubjects.includes('ALL');

  return (
    <div className="space-y-6">
      {/* Live Student Mistake Profile Across All Subjects */}
      <div className="bg-slate-100 border border-slate-300 rounded-3xl p-6 space-y-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-300">
          <div className="space-y-1">
            <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
              <Target className="w-4 h-4" />
              <span>مولّد الاختبارات التجريبية الذكية من أخطائك</span>
            </div>
            <h3 className="text-xl font-bold text-slate-950">
              تحليل الأخطاء المتراكمة عبر جميع المواد
            </h3>
            <p className="text-xs text-slate-950 leading-relaxed max-w-2xl">
              يرتّب المولّد الأسئلة تلقائياً بإعطاء الأولوية القصوى للأخطاء المفاهيمية غير المتقنة والأخطاء المستحقة للمراجعة المتباعدة، مع إمكانية تعزيز الفروع الأضعف بأسئلة مراجَعة إضافية.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums shrink-0">
            <div className="p-3 rounded-2xl bg-slate-200 border border-slate-300">
              <div className="text-slate-900">أخطاء غير متقنة</div>
              <div className="text-lg font-bold text-rose-900 font-mono mt-0.5">
                {profile.unresolvedMistakes}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-200 border border-slate-300">
              <div className="text-slate-900">مستحقة الآن</div>
              <div className="text-lg font-bold text-amber-950 font-mono mt-0.5">
                {profile.dueMistakes}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-200 border border-slate-300">
              <div className="text-slate-900">محاولات خاطئة</div>
              <div className="text-lg font-bold text-blue-900 font-mono mt-0.5">
                {profile.wrongAttemptsCount}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-200 border border-slate-300">
              <div className="text-slate-900">بنك الأسئلة المراجَع</div>
              <div className="text-lg font-bold text-emerald-950 font-mono mt-0.5">
                {profile.totalReviewedQuestions}
              </div>
            </div>
          </div>
        </div>

        {/* Subject Matrix (All Subjects) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-950 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-blue-900" />
              <span>نطاق المواد المشمولة في الاختبار:</span>
            </label>
            <button
              type="button"
              onClick={() => toggleSubject('ALL')}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isAllSubjectsSelected
                  ? 'bg-emerald-700 border-emerald-400 text-white'
                  : 'bg-slate-200 border-slate-300 text-slate-950 hover:text-slate-950'
              }`}
            >
              جميع المواد ({ALL_MATH_COPILOT_SUBJECTS.length})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs tabular-nums">
            {profile.bySubject.map((sub) => {
              const isSelected = !isAllSubjectsSelected && selectedSubjects.includes(sub.subjectCode);
              return (
                <button
                  key={sub.subjectCode}
                  type="button"
                  onClick={() => toggleSubject(sub.subjectCode)}
                  className={`min-h-[68px] p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex flex-col justify-between gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    isSelected
                      ? 'bg-blue-100 border-blue-400 text-slate-950'
                      : isAllSubjectsSelected
                      ? 'bg-slate-200 border-emerald-500/50 text-slate-950 hover:border-emerald-400'
                      : 'bg-slate-200 border-slate-300 text-slate-900 hover:text-slate-950 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-950">{sub.subjectNameAr}</span>
                    <span
                      className={`font-mono font-bold ${
                        sub.unresolvedMistakes > 0 ? 'text-rose-900' : 'text-slate-900'
                      }`}
                    >
                      {sub.unresolvedMistakes} غير متقن
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-900 flex items-center justify-between gap-2">
                    <span>
                      محاولات خاطئة: {sub.wrongAttempts} · إجمالي الأخطاء: {sub.totalMistakes}
                    </span>
                    <span className="text-slate-900">
                      {sub.availableReviewedQuestions > 0
                        ? `${sub.availableReviewedQuestions} سؤال مراجَع`
                        : 'قيد المراجعة الفنية'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scope & Error Root Cause Filters */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 border-t border-slate-300 text-xs">
          <div className="space-y-3">
            <div className="font-bold text-slate-950 flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-amber-950" />
              <span>أسلوب اختيار الأسئلة:</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScope('mistakes_plus_reinforcement')}
                className={`min-h-[64px] p-3.5 rounded-2xl border text-right cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  scope === 'mistakes_plus_reinforcement'
                    ? 'bg-emerald-100 border-emerald-400 text-slate-950'
                    : 'bg-slate-200 border-slate-300 text-slate-950 hover:border-slate-500'
                }`}
              >
                <div className="font-bold">أخطائي + تعزيز النقاط الضعيفة</div>
                <div className="text-[11px] text-slate-900 mt-1">
                  يبدأ بأخطائك الأعلى خطورة ثم يكمل من الفروع الأضعف.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setScope('mistakes_only')}
                className={`min-h-[64px] p-3.5 rounded-2xl border text-right cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  scope === 'mistakes_only'
                    ? 'bg-emerald-100 border-emerald-400 text-slate-950'
                    : 'bg-slate-200 border-slate-300 text-slate-950 hover:border-slate-500'
                }`}
              >
                <div className="font-bold">أخطائي السابقة فقط</div>
                <div className="text-[11px] text-slate-900 mt-1">
                  يختبرك حصرياً في المسائل التي أخطأت فيها سابقاً.
                </div>
              </button>
            </div>

            <label className="flex items-center gap-2.5 text-slate-950 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={includeResolved}
                onChange={(e) => setIncludeResolved(e.target.checked)}
                className="w-4 h-4 rounded border-slate-500 bg-slate-200 text-emerald-950"
              />
              <span>تضمين الأخطاء المكتملة سابقاً للتحقق من ثبات الإتقان</span>
            </label>
          </div>

          <div className="space-y-3">
            <div className="font-bold text-slate-950">
              التركيز على أسباب أخطاء محددة (اختياري — اتركه فارغاً ليشمل الكل):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 tabular-nums">
              {profile.byErrorType.map((err) => {
                const active = selectedErrorTypes.includes(err.errorType);
                return (
                  <button
                    key={err.errorType}
                    type="button"
                    onClick={() => toggleErrorType(err.errorType)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-right flex items-center justify-between gap-2 cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                      active
                        ? 'bg-blue-600/35 border-blue-400 text-slate-950 font-bold'
                        : 'bg-slate-200 border-slate-300 text-slate-950 hover:border-slate-500'
                    }`}
                  >
                    <span className="truncate">{err.label}</span>
                    <span className="font-mono text-slate-900 shrink-0">{err.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Length, Timer, and Start CTA */}
        <div className="pt-4 border-t border-slate-300 flex flex-col lg:flex-row lg:items-end justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="space-y-1.5">
              <label htmlFor="smart-exam-count" className="block text-slate-900 font-bold">
                عدد الأسئلة:
              </label>
              <select
                id="smart-exam-count"
                value={maxQuestions}
                onChange={(e) => setMaxQuestions(Number(e.target.value))}
                className="min-h-[40px] bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 font-mono"
              >
                <option value={3}>3 أسئلة (سريع)</option>
                <option value={5}>5 أسئلة</option>
                <option value={8}>8 أسئلة (قياسي)</option>
                <option value={12}>12 سؤالاً (شامل)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="smart-exam-duration" className="block text-slate-900 font-bold">
                المؤقت الزمني:
              </label>
              <select
                id="smart-exam-duration"
                value={selectedDuration}
                onChange={(e) => setSelectedDuration(Number(e.target.value))}
                className="min-h-[40px] bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 font-mono"
              >
                <option value={10}>10 دقائق</option>
                <option value={15}>15 دقيقة</option>
                <option value={25}>25 دقيقة</option>
                <option value={0}>بدون مؤقت</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onNavigateToPractice && profile.totalMistakes === 0 && (
              <button
                type="button"
                onClick={onNavigateToPractice}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 font-bold cursor-pointer whitespace-nowrap"
              >
                الانتقال لحلقة التدريب وتسجيل أخطاء
              </button>
            )}

            <button
              type="button"
              onClick={handleGenerateAndStart}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-lg shadow-emerald-600/25"
            >
              <Play className="w-4 h-4" />
              <span>إنشاء وبدء الاختبار الذكي</span>
            </button>
          </div>
        </div>

        {profile.totalMistakes === 0 && profile.wrongAttemptsCount === 0 && (
          <div className="p-3.5 rounded-2xl bg-slate-200 border border-slate-300 text-xs text-slate-900 leading-relaxed">
            لم تُسجّل أخطاء بعد في دفترك؛ في وضع «أخطائي + تعزيز النقاط الضعيفة» سيتم إنشاء اختبار تشخيصي من الأسئلة المراجَعة المتاحة لتحديد مستواك وبدء بناء ملف أخطائك.
          </div>
        )}

        {generationNotice && (
          <div className="p-3.5 rounded-2xl bg-amber-100 border border-amber-500/40 text-xs text-amber-950 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-950 shrink-0" />
            <span>{generationNotice}</span>
          </div>
        )}
      </div>
    </div>
  );
};
