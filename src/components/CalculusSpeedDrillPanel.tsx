import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Zap,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCcw,
  ArrowRight,
  BookmarkCheck
} from 'lucide-react';
import type { CurriculumUnit, MistakeErrorType, MonthlyExam } from '../types';
import { MixedTextRenderer } from './MathRenderer';
import {
  MISTAKE_ERROR_LABELS,
  studyPersistenceService
} from '../services/studyPersistenceService';
import {
  CALCULUS_DRILL_FOCUS_LABELS,
  CalculusDrillFocus,
  SPEED_DRILL_DURATION_SECONDS,
  SpeedDrillEvaluation,
  SpeedDrillHistoryRecord,
  SpeedDrillSession,
  calculusSpeedDrillHistoryService,
  collectCalculusSpeedQuestions,
  createSpeedDrillSession,
  evaluateSpeedDrill
} from '../services/calculusSpeedDrillService';
import {
  evaluateAndRecordSpeedDrillRecommendation,
  type SmartRemedialRecommendation
} from '../services/remedialRecommendationService';

interface CalculusSpeedDrillPanelProps {
  units: CurriculumUnit[];
  exams: MonthlyExam[];
  theme?: 'dark' | 'light';
}

export const CalculusSpeedDrillPanel: React.FC<CalculusSpeedDrillPanelProps> = ({
  units,
  exams,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';

  const [focus, setFocus] = useState<CalculusDrillFocus>('all');
  const [questionCountChoice, setQuestionCountChoice] = useState<number>(0); // 0 = all available reviewed
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [historyRecords, setHistoryRecords] = useState<SpeedDrillHistoryRecord[]>(() =>
    calculusSpeedDrillHistoryService.getRecords()
  );

  // Active drill state
  const [session, setSession] = useState<SpeedDrillSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionTimingsSec, setQuestionTimingsSec] = useState<Record<string, number>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number>(SPEED_DRILL_DURATION_SECONDS);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<SpeedDrillEvaluation | null>(null);
  const [savedMistakeIds, setSavedMistakeIds] = useState<Record<string, boolean>>({});
  const [mistakeTypeMap, setMistakeTypeMap] = useState<Record<string, MistakeErrorType>>({});
  const [generatedRemedial, setGeneratedRemedial] = useState<SmartRemedialRecommendation | null>(null);

  const submittedRef = useRef<boolean>(false);
  const answersRef = useRef<Record<string, string>>({});
  const timingsRef = useRef<Record<string, number>>({});
  const remainingRef = useRef<number>(SPEED_DRILL_DURATION_SECONDS);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, [session?.id]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    timingsRef.current = questionTimingsSec;
  }, [questionTimingsSec]);

  useEffect(() => {
    remainingRef.current = secondsRemaining;
  }, [secondsRemaining]);

  const availablePool = useMemo(
    () => collectCalculusSpeedQuestions(units, exams, focus),
    [units, exams, focus]
  );

  const personalBest = useMemo(() => {
    if (historyRecords.length === 0) return null;
    return [...historyRecords].sort((a, b) => {
      if (b.accuracyPercent !== a.accuracyPercent) {
        return b.accuracyPercent - a.accuracyPercent;
      }
      return a.totalElapsedSec - b.totalElapsedSec;
    })[0];
  }, [historyRecords]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(Math.max(0, secs) / 60)
      .toString()
      .padStart(2, '0');
    const rem = (Math.max(0, secs) % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const finalizeDrill = useCallback(() => {
    if (!session || submittedRef.current) return;
    submittedRef.current = true;

    const totalElapsedSec = Math.max(
      1,
      SPEED_DRILL_DURATION_SECONDS - remainingRef.current
    );
    const evalResult = evaluateSpeedDrill({
      questions: session.questions,
      answers: answersRef.current,
      questionTimingsSec: timingsRef.current,
      totalElapsedSec
    });

    for (const item of session.questions) {
      const chosen = answersRef.current[item.question.id] || '';
      studyPersistenceService.recordAttempt({
        question: item.question,
        unitId: item.sourceId,
        subjectCode: 'CALCULUS',
        mode: 'test',
        selectedKey: chosen
      });
    }

    const record: SpeedDrillHistoryRecord = {
      id: session.id,
      dateIso: new Date().toISOString(),
      focus: session.focus,
      totalQuestions: evalResult.totalQuestions,
      correctCount: evalResult.correctCount,
      accuracyPercent: evalResult.accuracyPercent,
      totalElapsedSec: evalResult.totalElapsedSec,
      avgSecondsPerQuestion: evalResult.avgSecondsPerQuestion
    };

    const saved = calculusSpeedDrillHistoryService.saveRecord(record);
    if (saved.ok && saved.data) {
      setHistoryRecords(saved.data);
    }

    const remedial = evaluateAndRecordSpeedDrillRecommendation({
      focusLabelAr: CALCULUS_DRILL_FOCUS_LABELS[session.focus],
      accuracyPercent: evalResult.accuracyPercent,
      avgSecondsPerQuestion: evalResult.avgSecondsPerQuestion,
      targetPerQuestionSec: session.targetPerQuestionSec
    });
    setGeneratedRemedial(remedial);

    setEvaluation(evalResult);
    setSubmitted(true);
    setConfirmFinishOpen(false);
  }, [session]);

  const startNewDrill = () => {
    const nextSession = createSpeedDrillSession({
      units,
      exams,
      focus,
      maxQuestions: questionCountChoice > 0 ? questionCountChoice : undefined,
      shuffle: true
    });
    if (nextSession.questions.length === 0) return;

    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }

    submittedRef.current = false;
    answersRef.current = {};
    timingsRef.current = {};
    remainingRef.current = SPEED_DRILL_DURATION_SECONDS;

    setSession(nextSession);
    setCurrentIdx(0);
    setAnswers({});
    setQuestionTimingsSec({});
    setSecondsRemaining(SPEED_DRILL_DURATION_SECONDS);
    setSubmitted(false);
    setConfirmFinishOpen(false);
    setEvaluation(null);
    setSavedMistakeIds({});
    setMistakeTypeMap({});
    setGeneratedRemedial(null);
  };

  // 5-minute countdown + active question stopwatch tick
  useEffect(() => {
    if (!session || submitted) return;
    const activeQ = session.questions[currentIdx];

    const interval = setInterval(() => {
      if (activeQ) {
        setQuestionTimingsSec((prev) => {
          const next = {
            ...prev,
            [activeQ.question.id]: (prev[activeQ.question.id] || 0) + 1
          };
          timingsRef.current = next;
          return next;
        });
      }

      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          remainingRef.current = 0;
          clearInterval(interval);
          finalizeDrill();
          return 0;
        }
        const next = prev - 1;
        remainingRef.current = next;
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [session, submitted, currentIdx, finalizeDrill]);

  const handleSelectOption = useCallback(
    (questionId: string, optKey: string) => {
      if (!session || submitted) return;
      const nextAnswers = { ...answersRef.current, [questionId]: optKey };
      answersRef.current = nextAnswers;
      setAnswers(nextAnswers);

      if (autoAdvance && currentIdx < session.questions.length - 1) {
        if (autoAdvanceTimerRef.current) {
          clearTimeout(autoAdvanceTimerRef.current);
        }
        autoAdvanceTimerRef.current = setTimeout(() => {
          setCurrentIdx((idx) => Math.min(session.questions.length - 1, idx + 1));
          autoAdvanceTimerRef.current = null;
        }, 180);
      }
    },
    [session, submitted, autoAdvance, currentIdx]
  );

  // Keyboard shortcuts during active speed drill (1-4 / A-D to pick option, Enter / ArrowLeft for next)
  useEffect(() => {
    if (!session || submitted) return;
    const activeQ = session.questions[currentIdx]?.question;
    if (!activeQ) return;

    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      const keyUpper = e.key.toUpperCase();
      const indexMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
      if (keyUpper in indexMap && activeQ.options[indexMap[keyUpper]]) {
        e.preventDefault();
        handleSelectOption(activeQ.id, activeQ.options[indexMap[keyUpper]].key);
        return;
      }
      if (['A', 'B', 'C', 'D'].includes(keyUpper)) {
        const match = activeQ.options.find((o) => o.key.toUpperCase() === keyUpper);
        if (match) {
          e.preventDefault();
          handleSelectOption(activeQ.id, match.key);
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [session, submitted, currentIdx, handleSelectOption]);

  const handleSaveMissedToNotebook = (questionId: string) => {
    if (!session) return;
    const item = session.questions.find((q) => q.question.id === questionId);
    if (!item) return;

    const res = studyPersistenceService.captureMistake({
      question: item.question,
      unitId: item.sourceId,
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل والتكامل',
      selectedKey: answers[item.question.id] || 'انتهى الوقت',
      errorType: mistakeTypeMap[item.question.id] || 'ALGEBRAIC_CALC',
      studentNote: 'رُصد من اختبار السرعة (5 دقائق تفاضل وتكامل)'
    });

    if (res.ok) {
      setSavedMistakeIds((prev) => ({ ...prev, [questionId]: true }));
    }
  };

  // Surface styling tokens aligned with host theme (WCAG AA compliant)
  const cardBg = isLight
    ? 'bg-[#f4f6fa] border-slate-300 text-slate-900'
    : 'bg-slate-100 border-slate-300 text-slate-950';
  const subSurfaceBg = isLight
    ? 'bg-slate-50 border-slate-300 text-slate-900'
    : 'bg-slate-200 border-slate-300 text-slate-950';
  const mutedText = isLight ? 'text-slate-700' : 'text-slate-900';

  // =======================================================
  // ACTIVE SPEED DRILL RUNNER OR SCORECARD
  // =======================================================
  if (session) {
    const questions = session.questions;
    const safeIdx = Math.min(currentIdx, Math.max(0, questions.length - 1));
    const currentItem = questions[safeIdx];
    const unansweredCount = questions.filter((q) => !answers[q.question.id]).length;
    const elapsedTotal = SPEED_DRILL_DURATION_SECONDS - secondsRemaining;
    const isUrgent = secondsRemaining <= 60;

    return (
      <div className={`rounded-3xl border p-6 lg:p-8 space-y-6 shadow-xl ${cardBg}`}>
        {/* Top Timer & Progress Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-300">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSession(null)}
              className="min-h-[40px] text-xs text-blue-900 hover:underline flex items-center gap-1.5 cursor-pointer font-bold"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة لإعدادات اختبار السرعة</span>
            </button>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-950" />
              <span>اختبار سرعة: {CALCULUS_DRILL_FOCUS_LABELS[session.focus]}</span>
            </h3>
          </div>

          <div className="flex items-center gap-3 font-mono tabular-nums">
            {!submitted ? (
              <div
                className={`flex items-center gap-2 rounded-xl px-4 py-2 border text-sm font-bold ${
                  isUrgent
                    ? isLight
                      ? 'bg-rose-50 border-rose-600 text-rose-800'
                      : 'bg-rose-100 border-rose-400 text-rose-900'
                    : isLight
                    ? 'bg-slate-100 border-slate-300 text-slate-900'
                    : 'bg-slate-200 border-slate-600 text-amber-950'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>الوقت المتبقي: {formatTimer(secondsRemaining)}</span>
              </div>
            ) : (
              <div className={`rounded-xl px-4 py-2 border text-xs font-bold ${subSurfaceBg}`}>
                الزمن المستغرق: {formatTimer(evaluation?.totalElapsedSec || elapsedTotal)} / 05:00
              </div>
            )}
          </div>
        </div>

        {/* Question Step Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {questions.map((item, idx) => {
              const isCurrent = idx === safeIdx;
              const isAnswered = Boolean(answers[item.question.id]);
              const isCorrect =
                submitted && answers[item.question.id] === item.question.correctKey;

              let btnClass = isLight
                ? 'bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-slate-200 border-slate-300 text-slate-950';

              if (submitted) {
                btnClass = isCorrect
                  ? 'bg-emerald-700 border-emerald-500 text-white font-bold'
                  : 'bg-rose-600 border-rose-500 text-white font-bold';
              } else if (isCurrent) {
                btnClass = 'bg-blue-600 border-blue-500 text-white font-bold';
              } else if (isAnswered) {
                btnClass = isLight
                  ? 'bg-blue-50 border-blue-400 text-blue-900 font-bold'
                  : 'bg-slate-200 border-slate-500 text-slate-950 font-bold';
              }

              return (
                <button
                  key={item.question.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`min-h-[40px] min-w-[40px] px-3 rounded-xl border text-xs font-mono tabular-nums cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${btnClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {!submitted && currentItem && (
            <div className={`text-xs font-mono tabular-nums ${mutedText}`}>
              زمن السؤال الحالي: {questionTimingsSec[currentItem.question.id] || 0} ث · المستهدف ≈{' '}
              {session.targetPerQuestionSec} ث
            </div>
          )}
        </div>

        {/* Post-Drill Evaluation Banner */}
        {submitted && evaluation && (
          <div className={`p-5 rounded-2xl border space-y-4 ${subSurfaceBg}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className={`text-xs ${mutedText}`}>نتيجة اختبار السرعة (5 دقائق تفاضل وتكامل)</div>
                <div className="text-2xl font-bold tabular-nums mt-0.5">
                  {evaluation.correctCount} من {evaluation.totalQuestions} ({evaluation.accuracyPercent}%)
                </div>
                <div className={`text-xs font-bold mt-1 ${isLight ? 'text-emerald-700' : 'text-emerald-950'}`}>
                  {evaluation.speedRatingAr}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                <div className={`p-3 rounded-xl border ${cardBg}`}>
                  <div className={mutedText}>إجمالي الوقت</div>
                  <div className="text-base font-bold font-mono mt-0.5">
                    {formatTimer(evaluation.totalElapsedSec)}
                  </div>
                </div>
                <div className={`p-3 rounded-xl border ${cardBg}`}>
                  <div className={mutedText}>متوسط زمنك للسؤال</div>
                  <div
                    className={`text-base font-bold font-mono mt-0.5 ${
                      evaluation.avgSecondsPerQuestion <= session.targetPerQuestionSec
                        ? isLight
                          ? 'text-emerald-700'
                          : 'text-emerald-950'
                        : isLight
                          ? 'text-amber-700'
                          : 'text-amber-950'
                    }`}
                  >
                    {evaluation.avgSecondsPerQuestion} ث
                  </div>
                </div>
                <div className={`p-3 rounded-xl border ${cardBg}`}>
                  <div className={mutedText}>الزمن المثالي المستهدف</div>
                  <div className="text-base font-bold font-mono mt-0.5">
                    {session.targetPerQuestionSec} ث
                  </div>
                </div>
                <div className={`p-3 rounded-xl border ${cardBg}`}>
                  <div className={mutedText}>تمت الإجابة</div>
                  <div className="text-base font-bold font-mono mt-0.5">
                    {evaluation.answeredCount}/{evaluation.totalQuestions}
                  </div>
                </div>
              </div>
            </div>

            {/* Side-by-side speed comparison & Daily Planner linkage */}
            <div
              className={`rounded-xl border p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                evaluation.avgSecondsPerQuestion <= session.targetPerQuestionSec
                  ? isLight
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-emerald-100 border-emerald-600/50 text-emerald-950'
                  : isLight
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-amber-100 border-amber-600/50 text-amber-950'
              }`}
            >
              <div className="font-bold">
                مقارنة السرعة: متوسط زمنك للسؤال ({evaluation.avgSecondsPerQuestion} ث) مقابل الزمن المثالي ({session.targetPerQuestionSec} ث) —{' '}
                {evaluation.avgSecondsPerQuestion <= session.targetPerQuestionSec
                  ? `أسرع من الهدف بـ ${session.targetPerQuestionSec - evaluation.avgSecondsPerQuestion} ثانية/سؤال`
                  : `أبطأ من الهدف بـ ${evaluation.avgSecondsPerQuestion - session.targetPerQuestionSec} ثانية/سؤال`}
              </div>
              {generatedRemedial && (
                <span className="font-bold underline">
                  تم إرسال توصية حصة علاجية (25 دقيقة) إلى المخطط اليومي تلقائياً
                </span>
              )}
            </div>
          </div>
        )}

        {/* Active Rapid-Fire Question Card */}
        {currentItem && (
          <div data-printable-card="true" className={`p-5 lg:p-6 rounded-2xl border space-y-4 avoid-page-break ${subSurfaceBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-bold flex items-center gap-2">
                <span className={isLight ? 'text-blue-700' : 'text-blue-900'}>سؤال {safeIdx + 1} من {questions.length}</span>
                <span className={mutedText}>·</span>
                <span className={mutedText}>{currentItem.question.targetedLearningOutcome}</span>
              </div>
              {submitted && (
                <span className={`font-mono tabular-nums ${mutedText}`}>
                  الوقت المستغرق: {questionTimingsSec[currentItem.question.id] || 0} ثانية
                </span>
              )}
            </div>

            <div className="text-base font-bold leading-relaxed">
              <MixedTextRenderer text={currentItem.question.questionText} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {currentItem.question.options.map((opt, oIdx) => {
                const isChosen = answers[currentItem.question.id] === opt.key;
                const isCorrect = currentItem.question.correctKey === opt.key;

                let optStyle = isLight
                  ? 'bg-[#f4f6fa] border-slate-300 text-slate-900 hover:border-blue-500'
                  : 'bg-slate-100 border-slate-300 text-slate-950 hover:border-slate-500';

                if (submitted) {
                  if (isCorrect) {
                    optStyle = isLight
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-bold'
                      : 'bg-emerald-100 border-emerald-400 text-emerald-950 font-bold';
                  } else if (isChosen && !isCorrect) {
                    optStyle = isLight
                      ? 'bg-rose-50 border-rose-600 text-rose-950 font-bold'
                      : 'bg-rose-100 border-rose-400 text-rose-900 font-bold';
                  }
                } else if (isChosen) {
                  optStyle = isLight
                    ? 'bg-blue-600 border-blue-600 text-white font-bold'
                    : 'bg-blue-600/40 border-blue-400 text-slate-950 font-bold';
                }

                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={submitted}
                    onClick={() => handleSelectOption(currentItem.question.id, opt.key)}
                    className={`min-h-[48px] p-3.5 rounded-xl border text-right flex items-center justify-between gap-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${optStyle}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold">
                        [{oIdx + 1}] ({opt.key})
                      </span>
                      <MixedTextRenderer text={opt.text} className="inline" />
                    </div>
                    {submitted && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-950 shrink-0" />
                    )}
                    {submitted && isChosen && !isCorrect && (
                      <AlertCircle className="w-4 h-4 text-rose-900 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {!submitted && (
              <div className={`text-[11px] ${mutedText}`}>
                تلميح اختصار: استخدم المفاتيح 1–4 أو A–D للإجابة السريعة.
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safeIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap ${cardBg}`}
              >
                السابق
              </button>
              <button
                type="button"
                disabled={safeIdx >= questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                التالي
              </button>
            </div>

            {/* Post-Drill Solution & Mistake Capture */}
            {submitted && (
              <div className="space-y-3 pt-3 border-t border-slate-300 text-xs">
                <div className={`p-4 rounded-xl border space-y-1.5 ${cardBg}`}>
                  <div className="font-bold text-blue-900">خطوات الحل السريع:</div>
                  {currentItem.question.solutionSteps &&
                  currentItem.question.solutionSteps.length > 0 ? (
                    <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                      {currentItem.question.solutionSteps.map((step, i) => (
                        <li key={i}>
                          <MixedTextRenderer text={step} className="inline" />
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <MixedTextRenderer text={currentItem.question.explanation} />
                  )}
                </div>

                {answers[currentItem.question.id] !== currentItem.question.correctKey && (
                  <div className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${cardBg}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <BookmarkCheck className="w-4 h-4 text-rose-900" />
                      <span className="font-bold">إضافة السؤال لدفتر الأخطاء:</span>
                      <select
                        aria-label="سبب الخطأ"
                        value={mistakeTypeMap[currentItem.question.id] || 'ALGEBRAIC_CALC'}
                        onChange={(e) =>
                          setMistakeTypeMap((prev) => ({
                            ...prev,
                            [currentItem.question.id]: e.target.value as MistakeErrorType
                          }))
                        }
                        className={`min-h-[38px] rounded-lg border px-2.5 py-1 text-xs ${subSurfaceBg}`}
                      >
                        {Object.entries(MISTAKE_ERROR_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {savedMistakeIds[currentItem.question.id] ? (
                      <span className="font-bold text-emerald-950">تم الحفظ في دفتر الأخطاء</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSaveMissedToNotebook(currentItem.question.id)}
                        className="min-h-[38px] px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer whitespace-nowrap"
                      >
                        حفظ الخطأ
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Finish / Restart Footer */}
        {!submitted ? (
          <div className="space-y-3 pt-2">
            {confirmFinishOpen && (
              <div
                role="dialog"
                aria-label="تأكيد إنهاء اختبار السرعة"
                className="p-4 rounded-2xl bg-amber-100 border border-amber-500/50 text-xs space-y-3"
              >
                <div className="font-bold text-sm">إنهاء وتسليم اختبار السرعة</div>
                <p className="tabular-nums">
                  {unansweredCount > 0
                    ? `لا يزال لديك ${unansweredCount} سؤال دون إجابة من أصل ${questions.length}. هل تريد الإنهاء وحساب سرعتك الآن؟`
                    : `أجبت عن جميع الأسئلة (${questions.length}). هل تريد اعتماد النتيجة وحساب الزمن الآن؟`}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={finalizeDrill}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                  >
                    تأكيد وإنهاء الجولة
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmFinishOpen(false)}
                    className={`min-h-[40px] px-4 py-2 rounded-xl border font-bold cursor-pointer ${cardBg}`}
                  >
                    استكمال الحل
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className={`text-xs tabular-nums ${mutedText}`}>
                المجاب: {questions.length - unansweredCount} من {questions.length}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (unansweredCount === 0) {
                    finalizeDrill();
                  } else {
                    setConfirmFinishOpen(true);
                  }
                }}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                إنهاء وحساب السرعة
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={startNewDrill}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>جولة سرعة جديدة (05:00)</span>
            </button>
            <button
              type="button"
              onClick={() => setSession(null)}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer whitespace-nowrap ${cardBg}`}
            >
              تغيير التركيز أو عدد الأسئلة
            </button>
          </div>
        )}
      </div>
    );
  }

  // =======================================================
  // PRE-DRILL SETUP DECK
  // =======================================================
  return (
    <div className={`rounded-3xl border p-6 space-y-6 shadow-xl ${cardBg}`}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-300">
        <div className="space-y-1">
          <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            <span>اختبارات السرعة القصيرة · 5 دقائق (05:00)</span>
          </div>
          <h3 className="text-xl font-bold">
            تدريب سرعة التفاضل والتكامل لرفع معدل الإجابة الدقيقة
          </h3>
          <p className={`text-xs leading-relaxed max-w-2xl ${mutedText}`}>
            سؤال واحد في كل شاشة مع عداد تنازلي صارم مدته 5 دقائق، وحساب تلقائي لزمن كل سؤال ومتوسط سرعتك دون أي تلميحات أثناء الجولة.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs tabular-nums shrink-0">
          <div className={`p-3 rounded-2xl border ${subSurfaceBg}`}>
            <div className={mutedText}>أسئلة متاحة مراجَعة</div>
            <div className="text-lg font-bold font-mono mt-0.5">{availablePool.length}</div>
          </div>
          <div className={`p-3 rounded-2xl border ${subSurfaceBg}`}>
            <div className={mutedText}>أفضل سجل سرعة</div>
            <div className="text-lg font-bold font-mono text-emerald-950 mt-0.5">
              {personalBest
                ? `${personalBest.accuracyPercent}% · ${formatTimer(personalBest.totalElapsedSec)}`
                : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Focus & Drill Options */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="space-y-2.5">
          <div className="font-bold">نطاق أسئلة التفاضل والتكامل:</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              ['all', 'differentiation', 'integration'] as CalculusDrillFocus[]
            ).map((fKey) => {
              const count = collectCalculusSpeedQuestions(units, exams, fKey).length;
              const active = focus === fKey;
              return (
                <button
                  key={fKey}
                  type="button"
                  onClick={() => setFocus(fKey)}
                  className={`min-h-[56px] p-3 rounded-2xl border text-right cursor-pointer transition-colors ${
                    active
                      ? 'bg-blue-700 border-blue-700 text-white font-bold'
                      : `${subSurfaceBg} hover:border-blue-500/60`
                  }`}
                >
                  <div>{CALCULUS_DRILL_FOCUS_LABELS[fKey]}</div>
                  <div
                    className={`text-[11px] mt-1 tabular-nums ${
                      active ? 'text-blue-50 font-semibold' : mutedText
                    }`}
                  >
                    {count} سؤال مراجَع
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className="space-y-1.5">
              <label htmlFor="speed-drill-count" className="block font-bold">
                عدد أسئلة الجولة:
              </label>
              <select
                id="speed-drill-count"
                value={questionCountChoice}
                onChange={(e) => setQuestionCountChoice(Number(e.target.value))}
                className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold ${subSurfaceBg}`}
              >
                <option value={0}>كل المتاح ({availablePool.length} أسئلة)</option>
                <option value={3}>3 أسئلة (سريع جداً)</option>
                <option value={5}>5 أسئلة (قياسي)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="block font-bold">المدة القياسية:</span>
              <div className={`min-h-[40px] px-3.5 py-2 rounded-xl border font-mono font-bold flex items-center gap-1.5 ${subSurfaceBg}`}>
                <Clock className="w-4 h-4 text-amber-950" />
                <span>05:00 دقائق</span>
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
              className="w-4 h-4 rounded border-slate-500 text-emerald-800"
            />
            <span>الانتقال التلقائي للسؤال التالي فور اختيار الإجابة</span>
          </label>
        </div>
      </div>

      {/* Start Button & Recent Records */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-300">
        <div className={`text-xs tabular-nums ${mutedText}`}>
          الجولات المسجلة محلياً: {historyRecords.length}
        </div>
        <button
          type="button"
          disabled={availablePool.length === 0}
          onClick={startNewDrill}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4" />
          <span>ابدأ اختبار السرعة الآن (05:00)</span>
        </button>
      </div>

      {historyRecords.length > 0 && (
        <div className="space-y-2 pt-3 border-t border-slate-300 text-xs">
          <div className="font-bold">أحدث جولات السرعة:</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 tabular-nums">
            {historyRecords.slice(0, 3).map((rec) => (
              <div key={rec.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${subSurfaceBg}`}>
                <div>
                  <div className="font-bold">{CALCULUS_DRILL_FOCUS_LABELS[rec.focus]}</div>
                  <div className={`text-[11px] ${mutedText}`}>
                    {new Date(rec.dateIso).toLocaleDateString('ar-EG')} · متوسط {rec.avgSecondsPerQuestion} ث
                  </div>
                </div>
                <div className="text-left font-mono font-bold text-emerald-950">
                  {rec.accuracyPercent}% ({formatTimer(rec.totalElapsedSec)})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
