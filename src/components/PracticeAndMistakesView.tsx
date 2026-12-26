import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Eye,
  BookmarkCheck,
  Clock,
  RefreshCw,
  ArrowLeft,
  SlidersHorizontal,
  ClipboardCheck,
  Check,
  Layers,
  Zap,
  Plus,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import type {
  CurriculumUnit,
  InterleavedQuestionItem,
  InterleavingBucket,
  MistakeEntry,
  MistakeErrorType,
  MonthlyExam,
  PracticeQuestion,
  SpacedReviewIntervalDays
} from '../types';
import { MathRenderer, MixedTextRenderer } from './MathRenderer';
import {
  getReviewedUnitsForStudent,
  getSafeHintLadder,
  getUnreviewedQuestionCount
} from '../services/contentGate';
import {
  DEFAULT_SPACED_INTERVALS,
  MISTAKE_ERROR_LABELS,
  generateInterleavedSession,
  studyPersistenceService
} from '../services/studyPersistenceService';
import {
  ERROR_TAXONOMY_DEFINITIONS,
  ORDERED_ERROR_TAXONOMY,
  analyzeMistakeTaxonomyOverview,
  getRecommendedSpacedDaysForErrorType,
  inferMistakeErrorType,
  isTimeShortageMistake,
  resolveLinkedConceptForMistake,
  sortMistakesByDiagnosticPriority
} from '../services/errorTaxonomyService';
import { createFlashcardsFromMistakes } from '../services/researchAssistantService';
import { CalculusSpeedDrillPanel } from './CalculusSpeedDrillPanel';

interface PracticeAndMistakesViewProps {
  units: CurriculumUnit[];
  exams?: MonthlyExam[];
  onDataChanged?: () => void;
  onOpenSmartMistakeExam?: () => void;
  onOpenConceptCard?: (conceptId: string) => void;
  onOpenResearchNotebook?: () => void;
  onOpenSpeedDrills?: () => void;
}

const MANUAL_SUBJECT_NAMES: Record<string, string> = {
  ARABIC: 'اللغة العربية',
  ENGLISH: 'اللغة الإنجليزية',
  CALCULUS: 'التفاضل والتكامل',
  STATICS: 'الاستاتيكا',
  DYNAMICS: 'الديناميكا',
  ALGEBRA: 'الجبر',
  SOLID_GEO: 'الهندسة الفراغية',
  PHYSICS: 'الفيزياء',
  CHEMISTRY: 'الكيمياء'
};

type HubTab = 'practice' | 'interleaved' | 'speed_drill' | 'mistakes' | 'spaced' | 'test';

const INTERLEAVING_BUCKET_META: Record<
  InterleavingBucket,
  { label: string; badgeClass: string }
> = {
  current_unit: {
    label: 'الوحدة الحالية (50%)',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200'
  },
  spaced_mistake: {
    label: 'مراجعة خطأ مستحق (30%)',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300'
  },
  cumulative_high_weight: {
    label: 'مراجعة تراكمية عالية الوزن (20%)',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-200'
  }
};

interface ReviewedQuestionItem {
  unit: CurriculumUnit;
  question: PracticeQuestion;
}

export const PracticeAndMistakesView: React.FC<PracticeAndMistakesViewProps> = ({
  units,
  exams = [],
  onDataChanged,
  onOpenSmartMistakeExam,
  onOpenConceptCard,
  onOpenResearchNotebook,
  onOpenSpeedDrills
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('practice');

  // Strict Student Content Gate: ONLY reviewStatus === 'reviewed'
  const reviewedUnits = useMemo(
    () =>
      getReviewedUnitsForStudent(units).filter(
        (u) => u.practiceQuestions.length > 0
      ),
    [units]
  );

  const unreviewedHiddenCount = useMemo(
    () => getUnreviewedQuestionCount(units),
    [units]
  );

  const allReviewedQuestions: ReviewedQuestionItem[] = useMemo(
    () =>
      reviewedUnits.flatMap((unit) =>
        unit.practiceQuestions.map((question) => ({ unit, question }))
      ),
    [reviewedUnits]
  );

  // ============================
  // TAB 1: PRACTICE MODE STATE
  // ============================
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    reviewedUnits[0]?.id || ''
  );
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [practiceSubmitted, setPracticeSubmitted] = useState<boolean>(false);
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [showSolution, setShowSolution] = useState<boolean>(false);
  const [selectedErrorType, setSelectedErrorType] = useState<MistakeErrorType>('FORMULA_SELECTION');
  const [mistakeNoteInput, setMistakeNoteInput] = useState<string>('');
  const [saveBadgeState, setSaveBadgeState] = useState<'idle' | 'saved' | 'error'>('idle');
  const [saveErrorText, setSaveErrorText] = useState<string>('');
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  // ============================
  // TAB 1.5: INTERLEAVED (50/30/20) SESSION STATE
  // ============================
  const [interleavedUnitId, setInterleavedUnitId] = useState<string>(
    reviewedUnits[0]?.id || ''
  );
  const [interleavedSeedVersion, setInterleavedSeedVersion] = useState<number>(0);
  const [interleavedIndex, setInterleavedIndex] = useState<number>(0);
  const [interleavedSelectedMap, setInterleavedSelectedMap] = useState<Record<string, string>>({});
  const [interleavedSubmittedMap, setInterleavedSubmittedMap] = useState<Record<string, boolean>>({});
  const [interleavedStatusMsg, setInterleavedStatusMsg] = useState<string>('');

  // ============================
  // TAB 2: MISTAKE NOTEBOOK STATE
  // ============================
  const [mistakes, setMistakes] = useState<MistakeEntry[]>(() =>
    studyPersistenceService.getMistakes()
  );
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [filterErrorType, setFilterErrorType] = useState<string>('ALL');
  const [showResolvedMistakes, setShowResolvedMistakes] = useState<boolean>(false);
  const [editingMistakeId, setEditingMistakeId] = useState<string | null>(null);
  const [editErrorType, setEditErrorType] = useState<MistakeErrorType>('FORMULA_SELECTION');
  const [editNoteText, setEditNoteText] = useState<string>('');
  const [notebookSaveMessage, setNotebookSaveMessage] = useState<string>('');
  const [isManualFormOpen, setIsManualFormOpen] = useState<boolean>(false);
  const [manualSubjectCode, setManualSubjectCode] = useState<string>('CALCULUS');
  const [manualQuestionText, setManualQuestionText] = useState<string>('');
  const [manualSelectedAnswer, setManualSelectedAnswer] = useState<string>('');
  const [manualCorrectAnswer, setManualCorrectAnswer] = useState<string>('');
  const [manualErrorType, setManualErrorType] = useState<MistakeErrorType>('CONCEPTUAL');
  const [manualNote, setManualNote] = useState<string>('');
  const [manualErrorMsg, setManualErrorMsg] = useState<string>('');

  // ============================
  // TAB 3: SPACED REPETITION STATE
  // ============================
  const [spacedIntervals, setSpacedIntervals] = useState<SpacedReviewIntervalDays[]>(() =>
    studyPersistenceService.getSpacedIntervals()
  );
  const [intervalDraftText, setIntervalDraftText] = useState<string>(() =>
    studyPersistenceService.getSpacedIntervals().join(', ')
  );
  const [intervalSaveStatus, setIntervalSaveStatus] = useState<string>('');
  const [spacedAnswerMap, setSpacedAnswerMap] = useState<Record<string, string>>({});
  const [spacedOutcomeMsg, setSpacedOutcomeMsg] = useState<string>('');

  // ============================
  // TAB 4: TEST MODE STATE
  // ============================
  const [testStarted, setTestStarted] = useState<boolean>(false);
  const [testAnswers, setTestAnswers] = useState<Record<string, string>>({});
  const [testSubmitted, setTestSubmitted] = useState<boolean>(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState<boolean>(false);
  const [testSecondsLeft, setTestSecondsLeft] = useState<number>(15 * 60);
  const [timerAnnouncement, setTimerAnnouncement] = useState<string>('');
  const [testSavedStatus, setTestSavedStatus] = useState<string>('');

  const refreshMistakes = () => {
    setMistakes(studyPersistenceService.getMistakes());
    onDataChanged?.();
  };

  useEffect(() => {
    let active = true;
    studyPersistenceService.hydrateFromStore().then((hydrated) => {
      if (active && hydrated) {
        setMistakes(studyPersistenceService.getMistakes());
        const loadedIntervals = studyPersistenceService.getSpacedIntervals();
        setSpacedIntervals(loadedIntervals);
        setIntervalDraftText(loadedIntervals.join(', '));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!reviewedUnits.some((u) => u.id === selectedUnitId)) {
      setSelectedUnitId(reviewedUnits[0]?.id || '');
      setQuestionIndex(0);
    }
  }, [reviewedUnits, selectedUnitId]);

  const activeUnit =
    reviewedUnits.find((u) => u.id === selectedUnitId) || reviewedUnits[0];
  const unitQuestions = activeUnit?.practiceQuestions || [];
  const safeQuestionIndex =
    unitQuestions.length > 0 ? Math.min(questionIndex, unitQuestions.length - 1) : 0;
  const currentQuestion = unitQuestions[safeQuestionIndex];

  const resetPracticeQuestionState = () => {
    setSelectedOption(null);
    setPracticeSubmitted(false);
    setHintTier(0);
    setShowSolution(false);
    setMistakeNoteInput('');
    setSaveBadgeState('idle');
    setSaveErrorText('');
  };

  const handleSelectUnit = (unitId: string) => {
    setSelectedUnitId(unitId);
    setQuestionIndex(0);
    resetPracticeQuestionState();
  };

  const handleCheckPracticeAnswer = () => {
    if (!currentQuestion || !selectedOption || !activeUnit) return;
    setPracticeSubmitted(true);
    setSaveBadgeState('idle');
    setSaveErrorText('');

    const attemptRes = studyPersistenceService.recordAttempt({
      question: currentQuestion,
      unitId: activeUnit.id,
      subjectCode: activeUnit.subjectCode,
      mode: 'practice',
      selectedKey: selectedOption,
      hintTierUsed: hintTier
    });

    const isCorrect = selectedOption === currentQuestion.correctKey;
    if (isCorrect) {
      setLiveAnnouncement(
        attemptRes.ok
          ? 'إجابة صحيحة. تم تسجيل المحاولة بنجاح دون تحريك التركيز.'
          : 'إجابة صحيحة، لكن تعذر الحفظ المحلي للمحاولة.'
      );
      if (attemptRes.ok) {
        setSaveBadgeState('saved');
      } else {
        setSaveBadgeState('error');
        setSaveErrorText(attemptRes.error || 'تعذر الحفظ المحلي');
      }
    } else {
      const inferred = inferMistakeErrorType({
        question: currentQuestion,
        selectedKey: selectedOption
      });
      setSelectedErrorType(inferred);
      setLiveAnnouncement(
        'إجابة غير صحيحة. يمكنك استخدام التلميح المتدرج أو حفظ الخطأ في دفتر الأخطاء.'
      );
    }
    onDataChanged?.();
  };

  const handleCapturePracticeMistake = () => {
    if (!currentQuestion || !activeUnit || !selectedOption) return;
    const res = studyPersistenceService.captureMistake({
      question: currentQuestion,
      unitId: activeUnit.id,
      subjectCode: activeUnit.subjectCode,
      subjectNameAr: activeUnit.subjectNameAr,
      selectedKey: selectedOption,
      errorType: selectedErrorType,
      studentNote: mistakeNoteInput.trim()
    });

    if (res.ok) {
      setSaveBadgeState('saved');
      setSaveErrorText('');
      setLiveAnnouncement('تم الحفظ في دفتر الأخطاء وجدولة المراجعة المتباعدة.');
      refreshMistakes();
    } else {
      setSaveBadgeState('error');
      setSaveErrorText(res.error || 'تعذر حفظ الخطأ محلياً');
      setLiveAnnouncement('فشل حفظ الخطأ على القرص المحلي.');
    }
  };

  const handleJumpToQuestion = (unitId: string, questionId: string) => {
    const unit = reviewedUnits.find((u) => u.id === unitId);
    if (!unit) return;
    const idx = unit.practiceQuestions.findIndex((q) => q.id === questionId);
    setSelectedUnitId(unit.id);
    setQuestionIndex(idx >= 0 ? idx : 0);
    resetPracticeQuestionState();
    setActiveTab('practice');
  };

  const handleSaveMistakeEdit = (mistakeId: string) => {
    const res = studyPersistenceService.updateMistakeClassification(
      mistakeId,
      editErrorType,
      editNoteText
    );
    if (res.ok) {
      setEditingMistakeId(null);
      setNotebookSaveMessage('تم الحفظ');
      refreshMistakes();
    } else {
      setNotebookSaveMessage(res.error || 'تعذر التحديث');
    }
  };

  const handleSaveManualMistake = (e: React.FormEvent) => {
    e.preventDefault();
    setManualErrorMsg('');
    const res = studyPersistenceService.captureManualMistake({
      subjectCode: manualSubjectCode,
      subjectNameAr: MANUAL_SUBJECT_NAMES[manualSubjectCode] || 'الرياضيات',
      questionText: manualQuestionText,
      selectedAnswerText: manualSelectedAnswer,
      correctAnswerText: manualCorrectAnswer,
      errorType: manualErrorType,
      studentNote: manualNote
    });

    if (!res.ok) {
      setManualErrorMsg(res.error || 'تعذر حفظ الخطأ اليدوي.');
      return;
    }

    setManualQuestionText('');
    setManualSelectedAnswer('');
    setManualCorrectAnswer('');
    setManualNote('');
    setIsManualFormOpen(false);
    setNotebookSaveMessage('تم حفظ الخطأ وتصنيفه في الدفتر');
    refreshMistakes();
  };

  const handleConvertMistakesToFlashcards = (subset?: MistakeEntry[]) => {
    const sourceList = subset && subset.length > 0 ? subset : filteredMistakes;
    const result = createFlashcardsFromMistakes(sourceList);
    if (result.createdCount > 0) {
      setNotebookSaveMessage(
        `تم إنشاء ${result.createdCount} بطاقة فلاش كارد في Gemini Notebook (الإجمالي المحفوظ: ${result.totalCount}).`
      );
      setLiveAnnouncement(
        `تم تحويل ${result.createdCount} من أخطاء الدفتر إلى بطاقات فلاش كارد تعليمية.`
      );
      onDataChanged?.();
    } else if (sourceList.filter((m) => !m.resolved).length === 0) {
      setNotebookSaveMessage('لا توجد أخطاء غير متقنة حالياً لتحويلها إلى بطاقات فلاش كارد.');
    } else {
      setNotebookSaveMessage(
        `جميع الأخطاء المحددة محوّلة مسبقاً إلى بطاقات فلاش كارد (الإجمالي: ${result.totalCount}).`
      );
    }
  };

  const handleTriggerSpeedDrillRemediation = () => {
    if (onOpenSpeedDrills) {
      onOpenSpeedDrills();
      return;
    }
    setActiveTab('speed_drill');
  };

  // Spaced Repetition logic
  const dueMistakes = useMemo(() => {
    const now = new Date();
    return mistakes.filter((m) => !m.resolved && new Date(m.nextReviewAt) <= now);
  }, [mistakes]);

  const upcomingMistakes = useMemo(() => {
    const now = new Date();
    return mistakes.filter((m) => !m.resolved && new Date(m.nextReviewAt) > now);
  }, [mistakes]);

  const handleSaveIntervals = () => {
    const parsed = intervalDraftText
      .split(/[,،\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 60) as SpacedReviewIntervalDays[];

    if (parsed.length !== 4) {
      setIntervalSaveStatus('يرجى إدخال 4 فترات رقمية صحيحة بالأيام (مثال: 1, 3, 7, 14).');
      return;
    }

    const res = studyPersistenceService.saveSpacedIntervals(parsed);
    if (res.ok) {
      setSpacedIntervals(parsed);
      setIntervalSaveStatus('تم الحفظ');
    } else {
      setIntervalSaveStatus(res.error || 'تعذر الحفظ');
    }
  };

  const handleVerifySpacedCard = (entry: MistakeEntry, forceDue = false) => {
    const chosen = spacedAnswerMap[entry.id];
    if (!chosen) return;
    const questionObj = allReviewedQuestions.find(
      (item) => item.question.id === entry.questionId
    )?.question;

    if (questionObj) {
      studyPersistenceService.recordAttempt({
        question: questionObj,
        unitId: entry.unitId,
        subjectCode: entry.subjectCode,
        mode: 'spaced_review',
        selectedKey: chosen
      });
    }

    const wasCorrect = chosen === entry.correctKey;
    const res = studyPersistenceService.recordSpacedReviewOutcome(entry.id, wasCorrect);
    if (res.ok && res.data) {
      setSpacedOutcomeMsg(
        res.data.resolved
          ? 'تم إتقان هذه البطاقة وإتمام دورتها بنجاح. تم الحفظ.'
          : wasCorrect
          ? `إجابة صحيحة — المراجعة القادمة بعد ${res.data.reviewIntervalDays} يوم/أيام. تم الحفظ.`
          : `تحتاج تثبيتاً إضافياً — أُعيدت الفترة إلى ${res.data.reviewIntervalDays} يوم بهدوء. تم الحفظ.`
      );
      if (forceDue) {
        setSpacedAnswerMap((prev) => {
          const next = { ...prev };
          delete next[entry.id];
          return next;
        });
      }
      refreshMistakes();
    } else {
      setSpacedOutcomeMsg(res.error || 'تعذر حفظ نتيجة المراجعة.');
    }
  };

  const testSubmittedRef = useRef<boolean>(false);

  const finalizeTestSubmission = useCallback(() => {
    if (testSubmittedRef.current) return;
    testSubmittedRef.current = true;
    setConfirmSubmitOpen(false);
    setTestSubmitted(true);

    let allSavedOk = true;
    allReviewedQuestions.forEach(({ unit, question }) => {
      const selected = testAnswers[question.id] || '';
      const res = studyPersistenceService.recordAttempt({
        question,
        unitId: unit.id,
        subjectCode: unit.subjectCode,
        mode: 'test',
        selectedKey: selected
      });
      if (!res.ok) {
        allSavedOk = false;
      }
    });

    setTestSavedStatus(allSavedOk ? 'تم الحفظ' : 'تعذر التحقق من حفظ بعض المحاولات محلياً');
    onDataChanged?.();
  }, [allReviewedQuestions, testAnswers, onDataChanged]);

  const finalizeTestRef = useRef(finalizeTestSubmission);
  finalizeTestRef.current = finalizeTestSubmission;

  // Test Mode timer + critical minute announcements ONLY (10, 5, 1)
  useEffect(() => {
    if (!testStarted || testSubmitted) return;
    const timer = setInterval(() => {
      setTestSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finalizeTestRef.current();
          return 0;
        }
        const next = prev - 1;
        if (next === 10 * 60) {
          setTimerAnnouncement('تبقى 10 دقائق على انتهاء وقت الاختبار.');
        } else if (next === 5 * 60) {
          setTimerAnnouncement('تبقى 5 دقائق على انتهاء وقت الاختبار.');
        } else if (next === 60) {
          setTimerAnnouncement('تبقى دقيقة واحدة على انتهاء وقت الاختبار.');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [testStarted, testSubmitted]);

  const startTestMode = () => {
    testSubmittedRef.current = false;
    setTestAnswers({});
    setTestSubmitted(false);
    setConfirmSubmitOpen(false);
    setTestSecondsLeft(15 * 60);
    setTimerAnnouncement('بدأ وضع الاختبار. الإجابات والحلول مخفية حتى التسليم.');
    setTestSavedStatus('');
    setTestStarted(true);
  };

  const handleAddWrongTestQuestionsToNotebook = () => {
    let savedAll = true;
    allReviewedQuestions.forEach(({ unit, question }) => {
      const chosen = testAnswers[question.id];
      if (chosen !== question.correctKey) {
        const inferredErrorType = inferMistakeErrorType({
          question,
          selectedKey: chosen || 'غير مجاب'
        });
        const res = studyPersistenceService.captureMistake({
          question,
          unitId: unit.id,
          subjectCode: unit.subjectCode,
          subjectNameAr: unit.subjectNameAr,
          selectedKey: chosen || 'غير مجاب',
          errorType: inferredErrorType,
          studentNote: `أُضيف تلقائياً بعد تسليم وضع الاختبار (${ERROR_TAXONOMY_DEFINITIONS[inferredErrorType].shortLabelAr})`
        });
        if (!res.ok) savedAll = false;
      }
    });
    refreshMistakes();
    setTestSavedStatus(savedAll ? 'تم حفظ الأخطاء وتصنيفها تلقائياً في دفتر الأخطاء' : 'تعذر حفظ بعض الأخطاء');
  };

  const interleavedSession: InterleavedQuestionItem[] = useMemo(() => {
    const now = new Date();
    const due = mistakes.filter((m) => !m.resolved && new Date(m.nextReviewAt) <= now);
    return generateInterleavedSession({
      reviewedUnits,
      activeUnitId: interleavedUnitId || selectedUnitId,
      dueMistakes: due,
      totalQuestions: 10
    });
    // Regenerate explicitly on unit change or refresh click so mid-session checks do not shift cards
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewedUnits, interleavedUnitId, selectedUnitId, interleavedSeedVersion]);

  const safeInterleavedIndex =
    interleavedSession.length > 0
      ? Math.min(interleavedIndex, interleavedSession.length - 1)
      : 0;
  const activeInterleavedItem = interleavedSession[safeInterleavedIndex];

  const handleRestartInterleavedSession = (nextUnitId?: string) => {
    if (nextUnitId !== undefined) {
      setInterleavedUnitId(nextUnitId);
    }
    setInterleavedIndex(0);
    setInterleavedSelectedMap({});
    setInterleavedSubmittedMap({});
    setInterleavedStatusMsg('');
    setInterleavedSeedVersion((v) => v + 1);
  };

  const handleCheckInterleavedAnswer = () => {
    if (!activeInterleavedItem) return;
    const { unit, question, interleavingBucket, dueMistakeId } = activeInterleavedItem;
    const chosen = interleavedSelectedMap[question.id];
    if (!chosen) return;

    setInterleavedSubmittedMap((prev) => ({ ...prev, [question.id]: true }));
    const isCorrect = chosen === question.correctKey;

    const attemptRes = studyPersistenceService.recordAttempt({
      question,
      unitId: unit.id,
      subjectCode: unit.subjectCode,
      mode: interleavingBucket === 'spaced_mistake' ? 'spaced_review' : 'practice',
      selectedKey: chosen,
      hintTierUsed: 0
    });

    if (interleavingBucket === 'spaced_mistake' && dueMistakeId) {
      studyPersistenceService.recordSpacedReviewOutcome(dueMistakeId, isCorrect);
      setMistakes(studyPersistenceService.getMistakes());
    } else if (!isCorrect) {
      const inferred = inferMistakeErrorType({ question, selectedKey: chosen });
      studyPersistenceService.captureMistake({
        question,
        unitId: unit.id,
        subjectCode: unit.subjectCode,
        subjectNameAr: unit.subjectNameAr,
        selectedKey: chosen,
        errorType: inferred,
        studentNote: 'سُجّل من جلسة التداخل المعرفي (50/30/20)'
      });
      setMistakes(studyPersistenceService.getMistakes());
    }

    setInterleavedStatusMsg(
      isCorrect
        ? attemptRes.ok
          ? 'إجابة صحيحة — تم تسجيل التقدم في الجلسة المتداخلة.'
          : 'إجابة صحيحة، لكن تعذر تأكيد الحفظ المحلي.'
        : 'إجابة غير صحيحة — أُضيف/جُدول السؤال للمراجعة المتباعدة مع ربطه بتصنيف الخطأ.'
    );
    onDataChanged?.();
  };

  const taxonomyOverview = useMemo(
    () => analyzeMistakeTaxonomyOverview(mistakes),
    [mistakes]
  );

  const filteredMistakes = useMemo(() => {
    const filtered = mistakes.filter((m) => {
      if (!showResolvedMistakes && m.resolved) return false;
      if (filterSubject !== 'ALL' && m.subjectCode !== filterSubject) return false;
      if (filterErrorType !== 'ALL' && m.errorType !== filterErrorType) return false;
      return true;
    });
    return sortMistakesByDiagnosticPriority(filtered);
  }, [mistakes, showResolvedMistakes, filterSubject, filterErrorType]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const hints = currentQuestion ? getSafeHintLadder(currentQuestion) : ['', '', ''];
  const unansweredTestCount = allReviewedQuestions.filter(
    ({ question }) => !testAnswers[question.id]
  ).length;
  const testCorrectCount = allReviewedQuestions.filter(
    ({ question }) => testAnswers[question.id] === question.correctKey
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="rounded-2xl border border-slate-200 bg-[#f4f6fa] p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
              حلقة التدريب المراجَع ودفتر الأخطاء والمراجعة المتباعدة
            </h2>
            <p className="text-sm text-slate-900 leading-relaxed">
              تظهر هنا الأسئلة المراجَعة تربوياً فقط ({allReviewedQuestions.length} سؤالاً معتمداً).
              {unreviewedHiddenCount > 0 && (
                <span className="text-slate-800">
                  {' '}• تم حجب {unreviewedHiddenCount} سؤالاً قيد المراجعة تلقائياً عن شاشة الطالب.
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 tabular-nums">
            <div>
              <div className="text-slate-800">في دفتر الأخطاء</div>
              <div className="text-lg font-bold text-slate-900">
                {mistakes.filter((m) => !m.resolved).length}
              </div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <div className="text-slate-800">مستحق للمراجعة اليوم</div>
              <div className="text-lg font-bold text-blue-700">{dueMistakes.length}</div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs (Wrapped cleanly, >= 40px target, zero clipping) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
          {[
            { id: 'practice' as HubTab, label: 'التدريب الموجّه', icon: BookOpen },
            { id: 'interleaved' as HubTab, label: 'جلسة تداخل معرفي (50/30/20)', icon: Layers },
            { id: 'speed_drill' as HubTab, label: 'سرعة التفاضل والتكامل (5 دقائق)', icon: Zap },
            {
              id: 'mistakes' as HubTab,
              label: `دفتر الأخطاء (${mistakes.filter((m) => !m.resolved).length})`,
              icon: BookmarkCheck
            },
            {
              id: 'spaced' as HubTab,
              label: `المراجعة المتباعدة (${dueMistakes.length})`,
              icon: RefreshCw
            },
            { id: 'test' as HubTab, label: 'وضع الاختبار', icon: ClipboardCheck }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live region for polite announcements without stealing focus */}
      <div aria-live="polite" className="sr-only">
        {liveAnnouncement} {timerAnnouncement}
      </div>

      {/* ======================================================== */}
      {/* TAB 1: PRACTICE MODE */}
      {/* ======================================================== */}
      {activeTab === 'practice' && (
        <div className="space-y-4">
          {reviewedUnits.length === 0 || !currentQuestion ? (
            <div className="rounded-2xl border border-slate-200 bg-[#f4f6fa] p-8 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-800 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">
                لا توجد أسئلة مراجَعة متاحة حالياً
              </h3>
              <p className="text-sm text-slate-900">
                يتم عرض الأسئلة التي اجتازت المراجعة الفنية والتحقق فقط.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-[#f4f6fa] p-6 space-y-5 shadow-xs">
              {/* Unit & Question Selector */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <label
                    htmlFor="practice-unit-select"
                    className="block text-xs font-bold text-slate-900"
                  >
                    الوحدة المراجَعة:
                  </label>
                  <select
                    id="practice-unit-select"
                    value={activeUnit.id}
                    onChange={(e) => handleSelectUnit(e.target.value)}
                    className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  >
                    {reviewedUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.subjectNameAr} — {u.title} ({u.practiceQuestions.length})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-900 tabular-nums">
                  <span className="font-bold text-slate-800">
                    سؤال {questionIndex + 1} من {unitQuestions.length}
                  </span>
                  <span>•</span>
                  <span>الإصدار v{currentQuestion.questionVersion}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>مراجَع</span>
                  </span>
                </div>
              </div>

              {/* Question Prompt */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs text-slate-900 font-semibold">
                  ناتج التعلم: {currentQuestion.targetedLearningOutcome}
                  {currentQuestion.examSource ? ` • ${currentQuestion.examSource}` : ''}
                </div>
                <div className="text-base font-bold text-slate-900">
                  <MixedTextRenderer text={currentQuestion.questionText} />
                </div>
              </div>

              {/* Options (>= 40px touch target, icon+text state) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt) => {
                  const isChosen = selectedOption === opt.key;
                  const isCorrectOpt = opt.key === currentQuestion.correctKey;

                  let style =
                    'bg-[#f4f6fa] border-slate-300 text-slate-800 hover:border-blue-500';
                  if (practiceSubmitted) {
                    if (isCorrectOpt) {
                      style = 'bg-emerald-50 border-emerald-600 text-emerald-950 font-bold';
                    } else if (isChosen && !isCorrectOpt) {
                      style = 'bg-rose-50 border-rose-600 text-rose-950 font-bold';
                    }
                  } else if (isChosen) {
                    style = 'bg-blue-50 border-blue-600 text-blue-950 font-bold ring-2 ring-blue-600/20';
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={practiceSubmitted}
                      onClick={() => setSelectedOption(opt.key)}
                      className={`min-h-[48px] p-4 rounded-xl border text-right flex items-center justify-between gap-3 transition-colors cursor-pointer ${style}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-300 text-slate-800 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                          {opt.key}
                        </span>
                        <div className="text-sm min-w-0">
                          <MixedTextRenderer text={opt.text} />
                        </div>
                      </div>
                      {practiceSubmitted && isCorrectOpt && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                      )}
                      {practiceSubmitted && isChosen && !isCorrectOpt && (
                        <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Practice Action Bar: Check Answer, 3-tier Hint Ladder, Show Solution */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!selectedOption || practiceSubmitted}
                    onClick={handleCheckPracticeAnswer}
                    className="min-h-[40px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    تحقق من الإجابة
                  </button>

                  <button
                    type="button"
                    disabled={hintTier >= 3}
                    onClick={() => setHintTier((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : 3))}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-900 border border-amber-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-700" />
                    <span>
                      {hintTier === 0
                        ? 'تلميح 1: الفكرة'
                        : hintTier === 1
                        ? 'تلميح 2: القاعدة'
                        : hintTier === 2
                        ? 'تلميح 3: أول خطوة'
                        : 'اكتملت التلميحات'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSolution((prev) => !prev)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{showSolution ? 'إخفاء الحل' : 'أظهر الحل'}</span>
                  </button>
                </div>

                {/* Next / Prev Question */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={questionIndex === 0}
                    onClick={() => {
                      setQuestionIndex((i) => Math.max(0, i - 1));
                      resetPracticeQuestionState();
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f6fa] border border-slate-300 text-slate-700 disabled:opacity-40 text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    السابق
                  </button>
                  <button
                    type="button"
                    disabled={questionIndex >= unitQuestions.length - 1}
                    onClick={() => {
                      setQuestionIndex((i) => Math.min(unitQuestions.length - 1, i + 1));
                      resetPracticeQuestionState();
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 text-slate-950 disabled:opacity-40 text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    السؤال التالي
                  </button>
                </div>
              </div>

              {/* 3-Tier Hint Ladder Output */}
              {hintTier > 0 && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-xs text-slate-800">
                  <div className="font-bold text-amber-900">التلميح المتدرج:</div>
                  {hintTier >= 1 && (
                    <div>
                      <strong>1. الفكرة:</strong> <MixedTextRenderer text={hints[0]} className="inline" />
                    </div>
                  )}
                  {hintTier >= 2 && (
                    <div>
                      <strong>2. القاعدة:</strong> <MixedTextRenderer text={hints[1]} className="inline" />
                    </div>
                  )}
                  {hintTier >= 3 && (
                    <div>
                      <strong>3. أول خطوة:</strong> <MixedTextRenderer text={hints[2]} className="inline" />
                    </div>
                  )}
                </div>
              )}

              {/* Immediate Feedback & Mistake Capture */}
              {practiceSubmitted && (
                <div
                  className={`p-4 rounded-xl border space-y-3 ${
                    selectedOption === currentQuestion.correctKey
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-rose-50 border-rose-300 text-rose-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      {selectedOption === currentQuestion.correctKey ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                          <span>إجابة صحيحة</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-5 h-5 text-rose-700" />
                          <span>إجابة غير صحيحة — الاختيار الصحيح هو ({currentQuestion.correctKey})</span>
                        </>
                      )}
                    </div>

                    {saveBadgeState === 'saved' && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-[#f4f6fa] border border-emerald-300 px-3 py-1 rounded-lg">
                        <Check className="w-3.5 h-3.5" />
                        <span>تم الحفظ</span>
                      </span>
                    )}
                    {saveBadgeState === 'error' && (
                      <span className="text-xs font-bold text-rose-800">
                        {saveErrorText}
                      </span>
                    )}
                  </div>

                  {/* Mistake Capture prompt if wrong */}
                  {selectedOption !== currentQuestion.correctKey && (
                    <div className="p-3.5 rounded-xl bg-[#f4f6fa] border border-rose-200 space-y-3 text-xs text-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          سجّل هذا السؤال في دفتر الأخطاء وحدد سبب الخطأ للمراجعة المتباعدة:
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-300 text-[11px] font-bold text-slate-800">
                          اقتراح تشخيصي تلقائي: {ERROR_TAXONOMY_DEFINITIONS[selectedErrorType].shortLabelAr}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="practice-error-type-select" className="block text-slate-700 font-semibold mb-1">تصنيف الخطأ (التصنيف الرباعي):</label>
                          <select
                            id="practice-error-type-select"
                            value={selectedErrorType}
                            onChange={(e) => setSelectedErrorType(e.target.value as MistakeErrorType)}
                            className="w-full min-h-[40px] bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold"
                          >
                            {ORDERED_ERROR_TAXONOMY.map((def) => (
                              <option key={def.id} value={def.id}>
                                {def.labelAr}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-700 font-semibold mb-1">ملاحظتك المختصرة (اختياري):</label>
                          <input
                            type="text"
                            value={mistakeNoteInput}
                            onChange={(e) => setMistakeNoteInput(e.target.value)}
                            placeholder="مثال: نسيت مشتقة الزاوية الداخلية..."
                            className="w-full min-h-[40px] bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
                          />
                        </div>
                      </div>
                      <div className={`p-2.5 rounded-lg border text-[11px] space-y-1 ${ERROR_TAXONOMY_DEFINITIONS[selectedErrorType].lightPanelClass}`}>
                        <div className="font-bold">{ERROR_TAXONOMY_DEFINITIONS[selectedErrorType].priorityBadgeAr}</div>
                        <div>{ERROR_TAXONOMY_DEFINITIONS[selectedErrorType].spacedRuleAr}</div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCapturePracticeMistake}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-300/80 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        حفظ في دفتر الأخطاء
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Step-by-Step Solution ("أظهر الحل") */}
              {showSolution && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2 text-xs text-slate-900">
                  <div className="font-bold text-blue-900 flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    <span>خطوات الحل التفصيلية:</span>
                  </div>
                  {currentQuestion.solutionSteps && currentQuestion.solutionSteps.length > 0 ? (
                    <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
                      {currentQuestion.solutionSteps.map((step, i) => (
                        <li key={i}>
                          <MixedTextRenderer text={step} className="inline" />
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <MixedTextRenderer text={currentQuestion.explanation} />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1.5: INTERLEAVED PRACTICE (50% / 30% / 20%) */}
      {/* ======================================================== */}
      {activeTab === 'interleaved' && (
        <div className="rounded-2xl border border-slate-200 bg-[#f4f6fa] p-6 space-y-5 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                جلسة التداخل المعرفي الموزونة (50% حالي • 30% أخطاء مستحقة • 20% تراكمي عالي الوزن)
              </h3>
              <p className="text-xs text-slate-900">
                تدمج الجلسة مسائل الوحدة النشطة مع أخطائك المستحقة للمراجعة وأسئلة عالية الوزن من وحدات أخرى لمنع النسيان.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="الوحدة النشطة للجلسة المتداخلة"
                value={interleavedUnitId || activeUnit?.id || ''}
                onChange={(e) => handleRestartInterleavedSession(e.target.value)}
                className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
              >
                {reviewedUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.subjectNameAr} — {u.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleRestartInterleavedSession()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث الجلسة</span>
              </button>
            </div>
          </div>

          {interleavedSession.length === 0 || !activeInterleavedItem ? (
            <div className="py-8 text-center text-sm text-slate-900">
              لا توجد أسئلة مراجَعة كافية لبناء جلسة التداخل المعرفي حالياً.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Session Distribution Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {(['current_unit', 'spaced_mistake', 'cumulative_high_weight'] as InterleavingBucket[]).map(
                    (bucket) => {
                      const count = interleavedSession.filter((i) => i.interleavingBucket === bucket).length;
                      const meta = INTERLEAVING_BUCKET_META[bucket];
                      return (
                        <span
                          key={bucket}
                          className={`px-3 py-1.5 rounded-lg border font-bold tabular-nums ${meta.badgeClass}`}
                        >
                          {meta.label}: {count}
                        </span>
                      );
                    }
                  )}
                </div>
                <span className="font-bold text-slate-700 tabular-nums">
                  بطاقة {safeInterleavedIndex + 1} من {interleavedSession.length}
                </span>
              </div>

              {/* Active Interleaved Card */}
              {(() => {
                const { unit, question, interleavingBucket } = activeInterleavedItem;
                const bucketMeta = INTERLEAVING_BUCKET_META[interleavingBucket];
                const chosen = interleavedSelectedMap[question.id];
                const isSubmitted = Boolean(interleavedSubmittedMap[question.id]);

                return (
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800">
                        {unit.subjectNameAr} • {unit.title}
                      </span>
                      <span className={`px-2.5 py-1 rounded-lg border font-bold ${bucketMeta.badgeClass}`}>
                        {bucketMeta.label}
                      </span>
                    </div>

                    <div className="text-base font-bold text-slate-900">
                      <MixedTextRenderer text={question.questionText} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {question.options.map((opt) => {
                        const isOptChosen = chosen === opt.key;
                        const isOptCorrect = opt.key === question.correctKey;
                        let style = 'bg-[#f4f6fa] border-slate-300 text-slate-800 hover:border-blue-500';
                        if (isSubmitted) {
                          if (isOptCorrect) style = 'bg-emerald-50 border-emerald-600 text-emerald-950 font-bold';
                          else if (isOptChosen && !isOptCorrect) style = 'bg-rose-50 border-rose-600 text-rose-950 font-bold';
                        } else if (isOptChosen) {
                          style = 'bg-blue-50 border-blue-600 text-blue-950 font-bold ring-2 ring-blue-600/20';
                        }

                        return (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={isSubmitted}
                            onClick={() =>
                              setInterleavedSelectedMap((prev) => ({ ...prev, [question.id]: opt.key }))
                            }
                            className={`min-h-[44px] p-3.5 rounded-xl border text-right flex items-center gap-3 cursor-pointer ${style}`}
                          >
                            <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                              {opt.key}
                            </span>
                            <div className="text-sm">
                              <MixedTextRenderer text={opt.text} />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        disabled={!chosen || isSubmitted}
                        onClick={handleCheckInterleavedAnswer}
                        className="min-h-[40px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                      >
                        تحقق من الإجابة
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safeInterleavedIndex === 0}
                          onClick={() => {
                            setInterleavedIndex((i) => Math.max(0, i - 1));
                            setInterleavedStatusMsg('');
                          }}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f6fa] border border-slate-300 text-slate-700 disabled:opacity-40 text-xs font-bold cursor-pointer"
                        >
                          السابق
                        </button>
                        <button
                          type="button"
                          disabled={safeInterleavedIndex >= interleavedSession.length - 1}
                          onClick={() => {
                            setInterleavedIndex((i) => Math.min(interleavedSession.length - 1, i + 1));
                            setInterleavedStatusMsg('');
                          }}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 text-slate-950 disabled:opacity-40 text-xs font-bold cursor-pointer"
                        >
                          البطاقة التالية
                        </button>
                      </div>
                    </div>

                    {isSubmitted && (
                      <div className="p-3.5 rounded-xl bg-[#f4f6fa] border border-slate-200 text-xs text-slate-800 space-y-1.5">
                        {interleavedStatusMsg && (
                          <div className="font-bold text-blue-900">{interleavedStatusMsg}</div>
                        )}
                        <MixedTextRenderer text={question.explanation} />
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1.8: CALCULUS 5-MINUTE SPEED DRILLS */}
      {/* ======================================================== */}
      {activeTab === 'speed_drill' && (
        <CalculusSpeedDrillPanel units={units} exams={exams} theme="light" />
      )}

      {/* ======================================================== */}
      {/* TAB 2: MISTAKE NOTEBOOK (دفتر الأخطاء — التصنيف الرباعي) */}
      {/* ======================================================== */}
      {activeTab === 'mistakes' && (
        <div className="rounded-2xl border border-slate-200 bg-[#f4f6fa] p-6 space-y-6 shadow-xs">
          {/* 4-Category Cognitive Diagnostic Dashboard */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-indigo-800 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-700" />
                  <span>التشخيص الذكي لأسباب الأخطاء (التصنيف الرباعي المعتَمَد)</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {taxonomyOverview.dominantCategory
                    ? `السبب الأكثر تكراراً حالياً: ${taxonomyOverview.dominantCategory.shortLabelAr} · مستحق للمراجعة اليوم: ${taxonomyOverview.totalDue} · بطاقات مفاهيم مرتبطة: ${taxonomyOverview.linkedConceptsCount}`
                    : 'سجّل أخطاءك من التدريبات أو يدوياً ليتم تحليل السبب الجذري وربطها ببطاقات كتيب المفاهيم.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsManualFormOpen((v) => !v);
                    setManualErrorMsg('');
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-300/80 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isManualFormOpen ? 'إغلاق نموذج الإضافة' : 'تسجيل خطأ جديد يدوياً'}</span>
                </button>

                {onOpenSmartMistakeExam && (
                  <button
                    type="button"
                    onClick={onOpenSmartMistakeExam}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    إنشاء اختبار ذكي من أخطائي
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleConvertMistakesToFlashcards()}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>إنشاء بطاقات فلاش كارد من أخطائي</span>
                </button>

                {onOpenResearchNotebook && (
                  <button
                    type="button"
                    onClick={onOpenResearchNotebook}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#f4f6fa] hover:bg-purple-50 border border-purple-300 text-purple-900 text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    فتح فلاش كارد Notebook
                  </button>
                )}
              </div>
            </div>

            {/* 4 Clickable Error Taxonomy Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {taxonomyOverview.breakdown.map((item) => {
                const isSelectedFilter = filterErrorType === item.definition.id;
                return (
                  <button
                    key={item.definition.id}
                    type="button"
                    onClick={() =>
                      setFilterErrorType((prev) =>
                        prev === item.definition.id ? 'ALL' : item.definition.id
                      )
                    }
                    className={`text-right p-3.5 rounded-xl border transition-all space-y-2 cursor-pointer flex flex-col justify-between ${
                      isSelectedFilter
                        ? 'bg-[#f4f6fa] border-blue-600 ring-2 ring-blue-600/20 shadow-xs'
                        : 'bg-[#f4f6fa] border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded-md border font-bold ${item.definition.lightBadgeClass}`}
                        >
                          {item.definition.priorityBadgeAr}
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums text-sm">
                          {item.unresolvedCount}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 leading-snug">
                        {item.definition.labelAr}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-900 pt-1 border-t border-slate-100 tabular-nums">
                      <span>النسبة من غير المتقن: {item.sharePercent}%</span>
                      <span className="font-bold text-blue-700">
                        {isSelectedFilter ? 'مُصفّى' : 'تصفية'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manual Mistake Capture Panel */}
          {isManualFormOpen && (
            <form
              onSubmit={handleSaveManualMistake}
              className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  تسجيل خطأ خارجي أو مسألة كتاب المدرسة في دفتر الأخطاء
                </h3>
                <span className="text-[11px] font-semibold text-slate-900">
                  يُربط تلقائياً بأقرب بطاقة قانون في كتيب المفاهيم
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="manual-mistake-subject-select" className="block font-bold text-slate-800 mb-1">المادة / الفرع:</label>
                  <select
                    id="manual-mistake-subject-select"
                    value={manualSubjectCode}
                    onChange={(e) => setManualSubjectCode(e.target.value)}
                    className="w-full min-h-[40px] bg-[#f4f6fa] border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                  >
                    {Object.entries(MANUAL_SUBJECT_NAMES).map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">إجابتك أو خطؤك (اختياري):</label>
                  <input
                    type="text"
                    value={manualSelectedAnswer}
                    onChange={(e) => setManualSelectedAnswer(e.target.value)}
                    placeholder="مثال: نسيت الضرب في مشتقة الزاوية"
                    className="w-full min-h-[40px] bg-[#f4f6fa] border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">الإجابة / الصيغة الصحيحة (اختياري):</label>
                  <input
                    type="text"
                    value={manualCorrectAnswer}
                    onChange={(e) => setManualCorrectAnswer(e.target.value)}
                    placeholder="مثال: sec^2(2x) * 2"
                    className="w-full min-h-[40px] bg-[#f4f6fa] border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">نص المسألة أو القانون الذي أخطأت فيه:</label>
                <textarea
                  rows={2}
                  required
                  value={manualQuestionText}
                  onChange={(e) => setManualQuestionText(e.target.value)}
                  placeholder="اكتب نص السؤال أو القانون (مثلاً: حساب الحجم الدوراني حول محور السينات أو اتزان جسم على مستوى مائل)..."
                  className="w-full bg-[#f4f6fa] border border-slate-300 rounded-xl p-3 text-slate-900"
                />
              </div>

              <div className="space-y-2">
                <label className="block font-bold text-slate-800">حدد سبب الخطأ (التصنيف الرباعي):</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {ORDERED_ERROR_TAXONOMY.map((def) => {
                    const isPicked = manualErrorType === def.id;
                    return (
                      <button
                        key={def.id}
                        type="button"
                        onClick={() => setManualErrorType(def.id)}
                        className={`p-3 rounded-xl border text-right space-y-1 cursor-pointer transition-colors ${
                          isPicked
                            ? 'bg-[#f4f6fa] border-blue-600 ring-2 ring-blue-600/20'
                            : 'bg-white/80 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <div className="font-bold text-slate-900">{def.labelAr}</div>
                        <div className="text-[11px] text-slate-900">{def.diagnosticSummaryAr}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">ملاحظة التصحيح لنفسك (اختياري):</label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="قاعدة ذهبية تتذكرها عند حل سؤال مشابه..."
                  className="w-full min-h-[40px] bg-[#f4f6fa] border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>

              {manualErrorMsg && (
                <div className="text-rose-700 font-bold">{manualErrorMsg}</div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold cursor-pointer"
                >
                  حفظ الخطأ وجدولة مراجعته
                </button>
                <button
                  type="button"
                  onClick={() => setIsManualFormOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f6fa] border border-slate-300 text-slate-800 font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}

          {/* Filters Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <SlidersHorizontal className="w-4 h-4" />
                <span>تصفية الدفتر:</span>
              </span>
              <select
                aria-label="تصفية حسب المادة"
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
              >
                <option value="ALL">جميع المواد</option>
                <option value="ARABIC">اللغة العربية</option>
                <option value="ENGLISH">اللغة الإنجليزية</option>
                <option value="CALCULUS">التفاضل والتكامل</option>
                <option value="STATICS">الاستاتيكا</option>
                <option value="DYNAMICS">الديناميكا</option>
                <option value="ALGEBRA">الجبر</option>
                <option value="SOLID_GEO">الهندسة الفراغية</option>
                <option value="PHYSICS">الفيزياء</option>
                <option value="CHEMISTRY">الكيمياء</option>
              </select>

              <select
                aria-label="تصفية حسب نوع الخطأ"
                value={filterErrorType}
                onChange={(e) => setFilterErrorType(e.target.value)}
                className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
              >
                <option value="ALL">جميع تصنيفات الأخطاء</option>
                {ORDERED_ERROR_TAXONOMY.map((def) => (
                  <option key={def.id} value={def.id}>
                    {def.labelAr}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowResolvedMistakes((v) => !v)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer ${
                  showResolvedMistakes
                    ? 'bg-slate-100 text-slate-950 border-slate-300'
                    : 'bg-slate-50 text-slate-700 border-slate-300'
                }`}
              >
                {showResolvedMistakes ? 'عرض غير المتقنة فقط' : 'إظهار المتقنة أيضاً'}
              </button>
            </div>

            {notebookSaveMessage && (
              <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>{notebookSaveMessage}</span>
              </span>
            )}
          </div>

          {filteredMistakes.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-slate-900 text-sm">
              <BookmarkCheck className="w-8 h-8 text-slate-800 mx-auto" />
              <div className="font-bold text-slate-800">لا توجد أخطاء مسجلة في هذا التصنيف</div>
              <p className="text-xs">
                عند حدوث أي خطأ أثناء التدريب أو وضع الاختبار، يمكنك إضافته هنا لتتبع نوع الخطأ ومراجعته.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMistakes.map((entry) => {
                const isEditing = editingMistakeId === entry.id;
                const taxonomyDef =
                  ERROR_TAXONOMY_DEFINITIONS[entry.errorType] ||
                  ERROR_TAXONOMY_DEFINITIONS.CONCEPTUAL;
                const linkedConcept = resolveLinkedConceptForMistake(entry);
                const isManualEntry = entry.unitId.startsWith('manual_');
                const recommendedDays = getRecommendedSpacedDaysForErrorType(entry.errorType);
                const hasTimeShortage = isTimeShortageMistake(entry);

                return (
                  <div
                    key={entry.id}
                    data-printable-card="true"
                    className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-3 avoid-page-break"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-bold text-slate-900">
                        <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${taxonomyDef.lightBadgeClass}`}>
                          {taxonomyDef.shortLabelAr}
                        </span>
                        <span>{entry.subjectNameAr}</span>
                        <span aria-hidden="true" className="text-slate-800">·</span>
                        <span className="text-slate-700 font-semibold">{taxonomyDef.priorityBadgeAr}</span>
                        <span aria-hidden="true" className="text-slate-800">·</span>
                        <span className="font-mono text-slate-900">v{entry.questionVersion}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 tabular-nums">
                        {entry.resolved ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                            <span>مكتمل المراجعة</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-4 h-4 text-blue-700" />
                            <span>فترة المراجعة: كل {entry.reviewIntervalDays} يوم (موصى به: {recommendedDays} يوم)</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                      <MixedTextRenderer text={entry.questionText} />
                    </div>

                    <div className="text-xs text-slate-700">
                      إجابتك المسجلة: <strong className="font-mono" dir="ltr">{entry.selectedKey}</strong> • الإجابة الصحيحة:{' '}
                      <strong className="font-mono text-emerald-800" dir="ltr">{entry.correctKey}</strong>
                    </div>

                    {entry.conceptualHint && !isEditing && (
                      <div className="text-xs bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-950 flex items-start gap-2">
                        <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">
                            {recommendedDays === 1
                              ? 'توجيه مفاهيمي (مراجعة 24 ساعة): '
                              : 'توجيه تثبيت المهارة (دورة 3 أيام): '}
                          </span>
                          <MixedTextRenderer text={entry.conceptualHint} inline />
                        </div>
                      </div>
                    )}

                    {/* Remediation Action & Spaced Rule */}
                    {!isEditing && (
                      <div className={`text-xs rounded-lg border p-2.5 space-y-1.5 ${taxonomyDef.lightPanelClass}`}>
                        <div>
                          <span className="font-bold">خطة المعالجة المقترحة: </span>
                          <span>{taxonomyDef.remediationActionAr}</span>
                        </div>
                        <div className="text-[11px] font-semibold opacity-90">
                          قاعدة الجدولة الذكية: {taxonomyDef.spacedRuleAr}
                        </div>
                      </div>
                    )}

                    {/* Time Shortage Detection -> Immediate 5-Min Speed Drill Trigger */}
                    {hasTimeShortage && !isEditing && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 font-bold">
                          <Zap className="w-4 h-4 text-amber-700 shrink-0" />
                          <span>تم رصد تأخر أو ضيق في الوقت عند حل هذه المسألة — يُنصح بتدريب السرعة الآن.</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleTriggerSpeedDrillRemediation}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>فتح اختبار سرعة 5 دقائق</span>
                        </button>
                      </div>
                    )}

                    {/* Linked Official Concept Booklet Card Preview */}
                    {linkedConcept && !isEditing && (
                      <div className="rounded-xl border border-emerald-300 bg-[#f4f6fa] p-3.5 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="text-[11px] font-bold text-emerald-800">
                              بطاقة القانون المرتبطة في كتيب المفاهيم الرسمي · {linkedConcept.subjectNameAr}
                            </div>
                            <div className="font-bold text-slate-900">{linkedConcept.title}</div>
                          </div>
                          {onOpenConceptCard && (
                            <button
                              type="button"
                              onClick={() => onOpenConceptCard(linkedConcept.id)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>فتح في كتيب المفاهيم</span>
                            </button>
                          )}
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-100 text-center overflow-x-auto">
                          <MathRenderer
                            latex={linkedConcept.latexFormula}
                            block={true}
                            className="text-sm text-emerald-950 font-bold"
                          />
                        </div>
                        <div className="text-[11px] text-slate-700 leading-relaxed">
                          <MixedTextRenderer text={linkedConcept.examTip} />
                        </div>
                      </div>
                    )}

                    {entry.studentNote && !isEditing && (
                      <div className="text-xs bg-[#f4f6fa] border border-slate-200 rounded-lg p-2.5 text-slate-800">
                        <span className="font-semibold">ملاحظتك: </span>
                        <MixedTextRenderer text={entry.studentNote} inline />
                      </div>
                    )}

                    {isEditing ? (
                      <div className="p-3 rounded-xl bg-[#f4f6fa] border border-slate-300 space-y-2 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            aria-label="تصنيف الخطأ"
                            value={editErrorType}
                            onChange={(e) => setEditErrorType(e.target.value as MistakeErrorType)}
                            className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5"
                          >
                            {ORDERED_ERROR_TAXONOMY.map((def) => (
                              <option key={def.id} value={def.id}>
                                {def.labelAr}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={editNoteText}
                            onChange={(e) => setEditNoteText(e.target.value)}
                            placeholder="حدّث ملاحظتك حول الخطأ"
                            className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveMistakeEdit(entry.id)}
                            className="min-h-[40px] px-4 py-1.5 rounded-lg bg-blue-600 text-white font-bold cursor-pointer"
                          >
                            حفظ التعديل
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMistakeId(null)}
                            className="min-h-[40px] px-4 py-1.5 rounded-lg bg-slate-200 text-slate-800 font-bold cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {!isManualEntry && (
                          <button
                            type="button"
                            onClick={() => handleJumpToQuestion(entry.unitId, entry.questionId)}
                            className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>إعادة حل المسألة</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMistakeId(entry.id);
                            setEditErrorType(entry.errorType);
                            setEditNoteText(entry.studentNote || '');
                            setNotebookSaveMessage('');
                          }}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f6fa] border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                        >
                          تعديل التصنيف والملاحظة
                        </button>
                        {!entry.resolved && (
                          <button
                            type="button"
                            onClick={() => handleConvertMistakesToFlashcards([entry])}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-300 text-purple-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>تحويل لفلاش كارد</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: SPACED REPETITION (1/3/7/14) */}
      {/* ======================================================== */}
      {activeTab === 'spaced' && (
        <div className="rounded-2xl border border-slate-200 bg-[#f4f6fa] p-6 space-y-5 shadow-xs">
          {/* Configurable Intervals */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4 text-xs">
            <div className="space-y-1.5 flex-1">
              <label htmlFor="spaced-intervals-input" className="block font-bold text-slate-900">
                فترات المراجعة المتباعدة القابلة للتعديل (بالأيام — افتراضي {DEFAULT_SPACED_INTERVALS.join('، ')}):
              </label>
              <input
                id="spaced-intervals-input"
                type="text"
                value={intervalDraftText}
                onChange={(e) => setIntervalDraftText(e.target.value)}
                dir="ltr"
                className="w-full md:w-64 min-h-[40px] bg-[#f4f6fa] border border-slate-300 rounded-xl px-3 py-2 font-mono text-left"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSaveIntervals}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 text-slate-950 font-bold cursor-pointer whitespace-nowrap"
              >
                حفظ الفترات
              </button>
              {intervalSaveStatus && (
                <span className="font-bold text-emerald-700">{intervalSaveStatus}</span>
              )}
            </div>
          </div>

          {spacedOutcomeMsg && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
              <span>{spacedOutcomeMsg}</span>
            </div>
          )}

          {/* Due Cards */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              البطاقات المستحقة للمراجعة الآن ({dueMistakes.length})
            </h3>
            {dueMistakes.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900">
                لا توجد بطاقات متأخرة الآن. يمكنك المراجعة المبكرة للبطاقات المجدولة أدناه عند رغبتك.
              </div>
            ) : (
              dueMistakes.map((card) => {
                const fullQ = allReviewedQuestions.find(
                  (item) => item.question.id === card.questionId
                )?.question;
                return (
                  <div
                    key={card.id}
                    data-printable-card="true"
                    className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3 avoid-page-break"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{card.subjectNameAr}</span>
                        <span className="px-2 py-0.5 rounded bg-[#f4f6fa] border border-slate-200 font-semibold text-slate-700">
                          {MISTAKE_ERROR_LABELS[card.errorType]}
                        </span>
                      </div>
                      <span className="tabular-nums">
                        المرحلة الحالية: {card.reviewIntervalDays} يوم • مراجعات سابقة: {card.reviewCount}
                      </span>
                    </div>
                    {card.conceptualHint && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                        <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <MixedTextRenderer text={card.conceptualHint} inline />
                      </div>
                    )}
                    <div className="text-sm font-bold text-slate-900">
                      <MixedTextRenderer text={card.questionText} />
                    </div>
                    {fullQ && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {fullQ.options.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() =>
                              setSpacedAnswerMap((prev) => ({ ...prev, [card.id]: opt.key }))
                            }
                            className={`min-h-[40px] p-2.5 rounded-lg border text-right flex items-center gap-2 cursor-pointer ${
                              spacedAnswerMap[card.id] === opt.key
                                ? 'bg-blue-600 text-white border-blue-600 font-bold'
                                : 'bg-[#f4f6fa] text-slate-800 border-slate-300'
                            }`}
                          >
                            <span className="font-mono font-bold">({opt.key})</span>
                            <MixedTextRenderer text={opt.text} className="inline" />
                          </button>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={!spacedAnswerMap[card.id]}
                      onClick={() => handleVerifySpacedCard(card)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                    >
                      تأكيد المراجعة وتحديث الفترة
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Upcoming Cards (calm schedule view + optional early review) */}
          {upcomingMistakes.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                بطاقات مجدولة قادمة ({upcomingMistakes.length}) — الدورة النشطة: {spacedIntervals.join(' / ')} يوم
              </h3>
              <div className="space-y-2">
                {upcomingMistakes.map((card) => (
                  <div
                    key={card.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-bold text-slate-800 truncate">
                        <MixedTextRenderer text={card.questionText} className="inline" />
                      </div>
                      <div className="text-slate-900 tabular-nums">
                        {card.subjectNameAr} • الفاصل الحالي: {card.reviewIntervalDays} يوم • موعد المراجعة:{' '}
                        {new Date(card.nextReviewAt).toLocaleDateString('ar-EG')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJumpToQuestion(card.unitId, card.questionId)}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#f4f6fa] border border-slate-300 text-slate-800 font-bold whitespace-nowrap cursor-pointer"
                    >
                      مراجعة مبكرة
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: TEST MODE (NO FEEDBACK UNTIL SUBMISSION) */}
      {/* ======================================================== */}
      {activeTab === 'test' && (
        <div className="rounded-2xl border border-slate-200 bg-[#f4f6fa] p-6 space-y-5 shadow-xs">
          {!testStarted ? (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                وضع الاختبار التقييمي المحاكي للامتحان
              </h3>
              <p className="text-sm text-slate-900 leading-relaxed">
                يتضمن هذا الوضع {allReviewedQuestions.length} أسئلة مراجَعة بدون تلميحات أو تصحيح فوري أثناء الحل؛
                يظهر التقييم والحلول التفصيلية فقط بعد الضغط على تسليم الاختبار.
              </p>
              <button
                type="button"
                disabled={allReviewedQuestions.length === 0}
                onClick={startTestMode}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                بدء الاختبار الآن (15 دقيقة)
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Calm Header Timer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  {testSubmitted
                    ? `النتيجة: ${testCorrectCount} من ${allReviewedQuestions.length}`
                    : `الأسئلة المجابة: ${allReviewedQuestions.length - unansweredTestCount} من ${allReviewedQuestions.length}`}
                </div>
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-900 font-mono text-sm font-bold tabular-nums">
                  <Clock className="w-4 h-4 text-slate-700" />
                  <span>{formatTimer(testSecondsLeft)}</span>
                </div>
              </div>

              {/* Questions List */}
              <div className="space-y-4">
                {allReviewedQuestions.map(({ unit, question }, idx) => {
                  const chosen = testAnswers[question.id];
                  const isCorrect = chosen === question.correctKey;

                  return (
                    <div
                      key={question.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-900">
                        <span className="font-bold text-slate-800">
                          سؤال {idx + 1} • {unit.subjectNameAr}
                        </span>
                        <span>{question.targetedLearningOutcome}</span>
                      </div>

                      <div className="text-sm font-bold text-slate-900">
                        <MixedTextRenderer text={question.questionText} />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        {question.options.map((opt) => {
                          const isOptChosen = chosen === opt.key;
                          const isOptCorrect = opt.key === question.correctKey;

                          let btnClass = 'bg-[#f4f6fa] border-slate-300 text-slate-800';
                          if (testSubmitted) {
                            if (isOptCorrect) {
                              btnClass = 'bg-emerald-50 border-emerald-600 text-emerald-950 font-bold';
                            } else if (isOptChosen && !isOptCorrect) {
                              btnClass = 'bg-rose-50 border-rose-600 text-rose-950 font-bold';
                            }
                          } else if (isOptChosen) {
                            btnClass = 'bg-blue-600 border-blue-600 text-white font-bold';
                          }

                          return (
                            <button
                              key={opt.key}
                              type="button"
                              disabled={testSubmitted}
                              onClick={() =>
                                setTestAnswers((prev) => ({
                                  ...prev,
                                  [question.id]: opt.key
                                }))
                              }
                              className={`min-h-[42px] p-3 rounded-xl border text-right flex items-center justify-between gap-2 cursor-pointer ${btnClass}`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold">({opt.key})</span>
                                <MixedTextRenderer text={opt.text} className="inline" />
                              </div>
                              {testSubmitted && isOptCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                              )}
                              {testSubmitted && isOptChosen && !isOptCorrect && (
                                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {testSubmitted && (
                        <div className="p-3 rounded-xl bg-[#f4f6fa] border border-slate-200 text-xs text-slate-800 space-y-1">
                          <div className="font-bold flex items-center gap-1.5">
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                                <span className="text-emerald-800">إجابة صحيحة</span>
                              </>
                            ) : (
                              <>
                                <AlertCircle className="w-4 h-4 text-rose-700" />
                                <span className="text-rose-800">
                                  إجابة غير صحيحة — الصحيح ({question.correctKey})
                                </span>
                              </>
                            )}
                          </div>
                          <MixedTextRenderer text={question.explanation} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Submit / Confirmation / Post-Submit Actions */}
              {!testSubmitted ? (
                <div className="space-y-3 pt-2">
                  {!confirmSubmitOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                    >
                      إنهاء وتسليم الاختبار
                    </button>
                  ) : (
                    <div
                      role="dialog"
                      aria-label="تأكيد تسليم الاختبار"
                      className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3 text-xs text-slate-900"
                    >
                      <div className="font-bold text-sm">
                        تأكيد تسليم الاختبار
                      </div>
                      <p className="tabular-nums">
                        {unansweredTestCount > 0
                          ? `الأسئلة غير المجابة: ${unansweredTestCount} من أصل ${allReviewedQuestions.length} سؤالاً. هل تريد التسليم الآن؟`
                          : `تمت الإجابة على جميع الأسئلة (${allReviewedQuestions.length}). هل تريد تسليم الاختبار وعرض النتيجة؟`}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={finalizeTestSubmission}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 text-white font-bold cursor-pointer"
                        >
                          تأكيد التسليم
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmSubmitOpen(false)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f6fa] border border-slate-300 text-slate-800 font-bold cursor-pointer"
                        >
                          العودة لإكمال الإجابات
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center gap-2">
                    {testCorrectCount < allReviewedQuestions.length && (
                      <button
                        type="button"
                        onClick={handleAddWrongTestQuestionsToNotebook}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        حفظ الأسئلة غير الصحيحة في دفتر الأخطاء
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={startTestMode}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f6fa] border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                    >
                      إعادة الاختبار
                    </button>
                  </div>
                  {testSavedStatus && (
                    <span className="text-xs font-bold text-emerald-800 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{testSavedStatus}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PracticeAndMistakesView;
