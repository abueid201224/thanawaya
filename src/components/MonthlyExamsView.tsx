import React, { useState, useEffect, useRef } from 'react';
import {
  FileCheck2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  ArrowRight,
  Target,
  Zap,
  BookmarkPlus
} from 'lucide-react';
import { CurriculumUnit, MistakeErrorType, MonthlyExam, PracticeQuestion } from '../types';
import { MixedTextRenderer } from './MathRenderer';
import { getReviewedQuestionsForStudent } from '../services/contentGate';
import { studyPersistenceService } from '../services/studyPersistenceService';
import {
  ORDERED_ERROR_TAXONOMY,
  inferMistakeErrorType
} from '../services/errorTaxonomyService';
import { SmartMistakeExamPanel } from './SmartMistakeExamPanel';
import { CalculusSpeedDrillPanel } from './CalculusSpeedDrillPanel';

interface MonthlyExamsViewProps {
  exams: MonthlyExam[];
  units?: CurriculumUnit[];
  initialMode?: 'monthly' | 'smart_mistakes' | 'speed_drills';
  onCompleteExam: (examId: string, score: number) => void;
  onNavigateToPractice?: () => void;
}

export const MonthlyExamsView: React.FC<MonthlyExamsViewProps> = ({
  exams,
  units = [],
  initialMode = 'monthly',
  onCompleteExam,
  onNavigateToPractice
}) => {
  const [viewMode, setViewMode] = useState<'monthly' | 'smart_mistakes' | 'speed_drills'>(initialMode);
  const [activeExam, setActiveExam] = useState<MonthlyExam | null>(null);
  const [activeReviewedQuestions, setActiveReviewedQuestions] = useState<PracticeQuestion[]>([]);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [scoreResult, setScoreResult] = useState<number | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [timerLiveMsg, setTimerLiveMsg] = useState<string>('');
  const [persistNotice, setPersistNotice] = useState<string>('');
  const [mistakeTypeByQ, setMistakeTypeByQ] = useState<Record<string, MistakeErrorType>>({});
  const [savedMistakeIds, setSavedMistakeIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode]);

  const handleStartExam = (exam: MonthlyExam) => {
    const reviewedQs = getReviewedQuestionsForStudent(exam.questions);
    if (reviewedQs.length === 0) return;
    setActiveExam(exam);
    setActiveReviewedQuestions(reviewedQs);
    setAnswers({});
    setExamSubmitted(false);
    setConfirmDialogOpen(false);
    setScoreResult(null);
    setPersistNotice('');
    setMistakeTypeByQ({});
    setSavedMistakeIds({});
    setSecondsRemaining(exam.durationMinutes * 60);
    setTimerLiveMsg('');
  };

  const handleSelectAnswer = (qId: string, optKey: string) => {
    if (examSubmitted) return;
    setAnswers((prev) => ({ ...prev, [qId]: optKey }));
  };

  const finalizeSubmit = () => {
    if (!activeExam) return;

    let total = 0;
    let allSaved = true;
    activeReviewedQuestions.forEach((q) => {
      const chosen = answers[q.id] || '';
      if (chosen === q.correctKey) {
        total += 1;
      }
      const res = studyPersistenceService.recordAttempt({
        question: q,
        unitId: activeExam.id,
        subjectCode: activeExam.subjectCode,
        mode: 'test',
        selectedKey: chosen
      });
      if (!res.ok) allSaved = false;
    });

    const scoreAwarded = Math.round(
      (total / (activeReviewedQuestions.length || 1)) * activeExam.totalMarks
    );
    setScoreResult(scoreAwarded);
    setExamSubmitted(true);
    setConfirmDialogOpen(false);
    setPersistNotice(allSaved ? 'تم الحفظ' : 'تعذر التحقق من حفظ بعض المحاولات محلياً');
    const inferredDefaults: Record<string, MistakeErrorType> = {};
    activeReviewedQuestions.forEach((q) => {
      const chosen = answers[q.id] || '';
      if (chosen !== q.correctKey) {
        inferredDefaults[q.id] = inferMistakeErrorType({
          question: q,
          selectedKey: chosen || 'غير مجاب'
        });
      }
    });
    setMistakeTypeByQ(inferredDefaults);
    onCompleteExam(activeExam.id, scoreAwarded);
  };

  const handleSaveExamMistake = (q: PracticeQuestion) => {
    if (!activeExam) return;
    const chosen = answers[q.id] || 'غير مجاب';
    const errorType =
      mistakeTypeByQ[q.id] || inferMistakeErrorType({ question: q, selectedKey: chosen });
    const res = studyPersistenceService.captureMistake({
      question: q,
      unitId: activeExam.id,
      subjectCode: activeExam.subjectCode,
      subjectNameAr: activeExam.monthName,
      selectedKey: chosen,
      errorType,
      studentNote: `أُضيف من مراجعة ${activeExam.title}`
    });
    if (res.ok) {
      setSavedMistakeIds((prev) => ({ ...prev, [q.id]: true }));
    }
  };

  const finalizeSubmitRef = useRef(finalizeSubmit);
  finalizeSubmitRef.current = finalizeSubmit;

  useEffect(() => {
    if (!activeExam || examSubmitted) return;
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finalizeSubmitRef.current();
          return 0;
        }
        const next = prev - 1;
        if (next === 10 * 60) {
          setTimerLiveMsg('تبقى 10 دقائق على انتهاء الاختبار.');
        } else if (next === 5 * 60) {
          setTimerLiveMsg('تبقى 5 دقائق على انتهاء الاختبار.');
        } else if (next === 60) {
          setTimerLiveMsg('تبقى دقيقة واحدة على انتهاء الاختبار.');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeExam, examSubmitted]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60).toString().padStart(2, '0');
    const rem = (secs % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const unansweredCount = activeReviewedQuestions.filter((q) => !answers[q.id]).length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-3xl bg-slate-100 border border-slate-300 p-6 lg:p-7 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-purple-950 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-purple-950" />
              <span>الاختبارات التقييمية والذكية</span>
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-950 tracking-tight">
              اختبارات شهرية واختبارات ذكية مبنية على أخطائك
            </h2>
            <p className="text-slate-950 text-sm leading-relaxed">
              في وضع الاختبار لا تظهر أي تلميحات أو تصحيح فوري أثناء الحل؛ تُعرض النتيجة والحلول بعد تسليم الورقة فقط.
            </p>
          </div>

          <div className="bg-slate-200 border border-slate-300 rounded-2xl p-4 min-w-[260px] text-xs space-y-2 tabular-nums">
            <div className="flex justify-between text-slate-950">
              <span>الاختبارات الشهرية:</span>
              <span className="font-bold text-slate-950 font-mono">{exams.length}</span>
            </div>
            <div className="flex justify-between text-slate-950">
              <span>المعتمدة بأسئلة مراجَعة:</span>
              <span className="font-bold text-emerald-950 font-mono">
                {exams.filter((e) => getReviewedQuestionsForStudent(e.questions).length > 0).length}
              </span>
            </div>
            <div className="flex justify-between text-slate-950">
              <span>الاختبارات المكتملة:</span>
              <span className="font-bold text-blue-900 font-mono">
                {exams.filter((e) => e.isCompleted).length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      {!activeExam && (
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 border border-slate-300 rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'monthly'
                ? 'bg-blue-600 text-white'
                : 'text-slate-900 hover:text-slate-950'
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            <span>الاختبارات الشهرية التقييمية</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('smart_mistakes')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'smart_mistakes'
                ? 'bg-emerald-700 text-white'
                : 'text-slate-900 hover:text-slate-950'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>اختبار تجريبي ذكي من أخطائك (كل المواد)</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('speed_drills')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'speed_drills'
                ? 'bg-amber-700 text-white'
                : 'text-slate-900 hover:text-slate-950'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>اختبارات سرعة التفاضل والتكامل (5 دقائق)</span>
          </button>
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {timerLiveMsg}
      </div>

      {viewMode === 'speed_drills' && !activeExam ? (
        <CalculusSpeedDrillPanel units={units} exams={exams} theme="light" />
      ) : viewMode === 'smart_mistakes' && !activeExam ? (
        <SmartMistakeExamPanel
          units={units}
          exams={exams}
          onNavigateToPractice={onNavigateToPractice}
        />
      ) : !activeExam ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {exams.map((exam) => {
            const reviewedCount = getReviewedQuestionsForStudent(exam.questions).length;
            const isAvailable = reviewedCount > 0;

            return (
              <div
                key={exam.id}
                data-printable-card="true"
                className="rounded-2xl border border-slate-300 bg-slate-100 p-5 space-y-4 hover:border-slate-500 transition-all flex flex-col justify-between shadow-lg avoid-page-break"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-purple-950 font-bold">{exam.monthName}</span>
                    <span className="text-slate-900 font-mono tabular-nums">
                      {exam.durationMinutes} دقيقة
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-slate-950 leading-snug">{exam.title}</h4>
                  <p className="text-xs text-slate-950 leading-relaxed">
                    {isAvailable
                      ? `يحتوي على ${reviewedCount} أسئلة مراجَعة ومعتمدة.`
                      : 'هذا الاختبار قيد المراجعة الفنية حالياً ولا يظهر للطلاب قبل اعتماده.'}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-xs tabular-nums">
                    <span className="text-slate-900">الدرجة الكلية:</span>
                    <span className="font-bold text-amber-950 font-mono">{exam.totalMarks} درجة</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-300 flex items-center justify-between">
                  {exam.isCompleted ? (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-950 font-bold tabular-nums">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>تم التسليم ({exam.scoreAwarded ?? 0}/{exam.totalMarks})</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-900">
                      {isAvailable ? 'جاهز للتأدية' : 'قيد المراجعة'}
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleStartExam(exam)}
                    className="min-h-[40px] bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{exam.isCompleted ? 'إعادة الاختبار' : 'بدء الامتحان'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Active Monthly Exam Interface */
        <div className="bg-slate-100 border border-slate-300 rounded-3xl p-6 lg:p-8 space-y-6 shadow-2xl">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-300">
            <div>
              <button
                type="button"
                onClick={() => setActiveExam(null)}
                className="min-h-[40px] text-xs text-blue-900 hover:underline flex items-center gap-1 mb-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg px-1"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>العودة لقائمة الامتحانات الشهرية</span>
              </button>
              <h3 className="text-lg font-bold text-slate-950">{activeExam.title}</h3>
            </div>

            <div className="flex items-center gap-3 font-mono tabular-nums">
              <div className="flex items-center gap-1.5 bg-slate-200 border border-slate-600 rounded-xl px-3.5 py-2 text-amber-950 text-sm font-bold">
                <Clock className="w-4 h-4 text-amber-950" />
                <span>{formatTimer(secondsRemaining)}</span>
              </div>
              <div className="text-sm font-bold text-slate-950">{activeExam.totalMarks} درجة</div>
            </div>
          </div>

          {/* Exam Questions (Zero feedback until submission) */}
          <div className="space-y-6">
            {activeReviewedQuestions.map((q, idx) => {
              const selectedOpt = answers[q.id];

              return (
                <div
                  key={q.id}
                  data-printable-card="true"
                  className="p-5 rounded-2xl bg-slate-200 border border-slate-300 space-y-3 avoid-page-break"
                >
                  <div className="flex items-center justify-between text-xs text-slate-900">
                    <span className="font-bold text-blue-900">سؤال {idx + 1}</span>
                    <span>{q.targetedLearningOutcome}</span>
                  </div>

                  <div className="text-sm font-semibold text-slate-950 leading-relaxed">
                    <MixedTextRenderer text={q.questionText} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {q.options.map((opt) => {
                      const isChosen = selectedOpt === opt.key;
                      const isCorrect = q.correctKey === opt.key;

                      let btnStyle = 'bg-slate-100 border-slate-300 text-slate-900';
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
                          onClick={() => handleSelectAnswer(q.id, opt.key)}
                          className={`min-h-[44px] text-right p-3 rounded-xl border transition-all text-xs flex items-center justify-between cursor-pointer ${btnStyle}`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold">({opt.key})</span>
                            <MixedTextRenderer text={opt.text} className="inline" />
                          </div>
                          {examSubmitted && isCorrect && (
                            <span className="inline-flex items-center gap-1 text-emerald-950 shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>صحيح</span>
                            </span>
                          )}
                          {examSubmitted && isChosen && !isCorrect && (
                            <span className="inline-flex items-center gap-1 text-rose-900 shrink-0">
                              <AlertCircle className="w-4 h-4" />
                              <span>خطأ</span>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {examSubmitted && (
                    <div className="space-y-2.5">
                      <div className="p-3 bg-blue-100 border border-blue-300 rounded-xl text-xs text-blue-900 space-y-1">
                        <div className="font-bold text-blue-900">خطوات الحل:</div>
                        <MixedTextRenderer text={q.explanation} />
                      </div>

                      {selectedOpt !== q.correctKey && (
                        <div className="p-3 bg-slate-100 border border-slate-300 rounded-xl flex flex-wrap items-center justify-between gap-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                            <span className="font-bold text-amber-950">تصنيف الخطأ:</span>
                            <select
                              aria-label={`تصنيف خطأ السؤال ${idx + 1}`}
                              value={mistakeTypeByQ[q.id] || 'FORMULA_SELECTION'}
                              onChange={(e) =>
                                setMistakeTypeByQ((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value as MistakeErrorType
                                }))
                              }
                              className="min-h-[38px] bg-slate-200 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-950"
                            >
                              {ORDERED_ERROR_TAXONOMY.map((def) => (
                                <option key={def.id} value={def.id}>
                                  {def.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                          {savedMistakeIds[q.id] ? (
                            <span className="inline-flex items-center gap-1.5 text-emerald-950 font-bold px-3 py-1.5 rounded-lg bg-emerald-100 border border-emerald-600/50">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>تم الحفظ في دفتر الأخطاء</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSaveExamMistake(q)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" />
                              <span>حفظ في دفتر الأخطاء</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Exam Controls & Unanswered Confirmation Dialog */}
          <div className="pt-4 border-t border-slate-300 space-y-3">
            {!examSubmitted && confirmDialogOpen && (
              <div
                role="dialog"
                aria-label="تأكيد تسليم الامتحان"
                className="p-4 rounded-2xl bg-amber-100 border border-amber-500/50 text-xs text-amber-950 space-y-3"
              >
                <div className="font-bold text-sm text-amber-950">تأكيد تسليم ورقة الامتحان</div>
                <p className="tabular-nums">
                  {unansweredCount > 0
                    ? `يوجد لديك ${unansweredCount} سؤال غير مجاب من أصل ${activeReviewedQuestions.length}. هل أنت متأكد من التسليم الآن؟`
                    : `أجبت عن جميع الأسئلة (${activeReviewedQuestions.length}). هل تريد تسليم الامتحان الآن؟`}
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
                    onClick={() => setConfirmDialogOpen(false)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 font-bold cursor-pointer"
                  >
                    الرجوع للمراجعة
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {examSubmitted && scoreResult !== null ? (
                <div className="flex items-center gap-3 text-sm font-bold text-emerald-950 tabular-nums">
                  <span>
                    نتيجتك: {scoreResult} من {activeExam.totalMarks} درجة (
                    {Math.round((scoreResult / activeExam.totalMarks) * 100)}%)
                  </span>
                  {persistNotice && (
                    <span className="text-xs text-slate-900">• {persistNotice}</span>
                  )}
                </div>
              ) : (
                <div className="text-xs text-slate-800 tabular-nums">
                  الأسئلة المجابة: {activeReviewedQuestions.length - unansweredCount} من{' '}
                  {activeReviewedQuestions.length}
                </div>
              )}

              {!examSubmitted ? (
                <button
                  type="button"
                  onClick={() => setConfirmDialogOpen(true)}
                  className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  تسليم ورقة الامتحان
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveExam(null)}
                  className="min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  العودة لقائمة الامتحانات
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
