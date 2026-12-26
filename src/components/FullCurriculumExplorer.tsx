import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  FastForward,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  Layers,
  Check,
  X,
  Target,
  NotebookPen,
  ExternalLink,
  HelpCircle,
  ShieldCheck,
  HardDrive,
  MessageCircle
} from 'lucide-react';
import { CurriculumUnit } from '../types';
import { buildOfficialResourcesWhatsAppUrl } from '../services/whatsAppEducationalService';
import { MixedTextRenderer } from './MathRenderer';
import { getReviewedQuestionsForStudent, getSafeHintLadder } from '../services/contentGate';
import {
  CURRICULUM_FLASHCARDS,
  CURRICULUM_STUDY_NOTES,
  CURRICULUM_SUBJECT_CATALOG,
  CURRICULUM_SUMMARY_CAPSULES,
  type CurriculumSubjectKey
} from '../data/curriculumStudyPackData';
import {
  curriculumStudyHubService,
  type FlashcardMasteryStatus,
  type FlashcardProgressRecord,
  type PersonalCurriculumNote
} from '../services/curriculumStudyHubService';
import {
  FlashcardsPanel,
  StudyNotesPanel,
  SummaryCapsulesPanel
} from './CurriculumStudyHubPanels';

interface FullCurriculumExplorerProps {
  units: CurriculumUnit[];
  onOpenSkipExam: (unit: CurriculumUnit) => void;
  onUpdateUnitResources: (unitId: string) => void;
}

type WorkspaceMode = 'curriculum' | 'notes' | 'summaries' | 'flashcards';

export const FullCurriculumExplorer: React.FC<FullCurriculumExplorerProps> = ({
  units,
  onOpenSkipExam,
  onUpdateUnitResources
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('curriculum');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(units[0]?.id || null);
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [revealedHintTier, setRevealedHintTier] = useState<Record<string, number>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  // Local-first study hub state (notes, checklists, flashcard mastery & custom cards)
  const [personalNotes, setPersonalNotes] = useState<PersonalCurriculumNote[]>(() =>
    curriculumStudyHubService.getPersonalNotes('ALL')
  );
  const [customCards, setCustomCards] = useState(() =>
    curriculumStudyHubService.getCustomFlashcards('ALL')
  );
  const [flashcardProgress, setFlashcardProgress] = useState<Record<string, FlashcardProgressRecord>>(
    () => curriculumStudyHubService.getAllProgressMap()
  );
  const [checklistVersion, setChecklistVersion] = useState(0);

  const subjectTabs = useMemo(
    () => [
      { code: 'ALL', name: 'جميع المواد', badge: `${CURRICULUM_SUBJECT_CATALOG.length}` },
      ...CURRICULUM_SUBJECT_CATALOG.map((s) => ({
        code: s.code,
        name: s.shortNameAr,
        badge: s.code === 'ENGLISH' ? 'EN' : undefined,
        highlight: s.highlightTab
      }))
    ],
    []
  );

  const activeSubjectMeta = useMemo(
    () => CURRICULUM_SUBJECT_CATALOG.find((s) => s.code === selectedSubject) ?? null,
    [selectedSubject]
  );

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return units.filter((u) => {
      const matchesSubject = selectedSubject === 'ALL' || u.subjectCode === selectedSubject;
      const matchesSearch =
        !q ||
        u.title.toLowerCase().includes(q) ||
        u.description.toLowerCase().includes(q) ||
        u.subjectNameAr.toLowerCase().includes(q) ||
        u.learningOutcomes.some((lo) => lo.toLowerCase().includes(q));
      return matchesSubject && matchesSearch;
    });
  }, [units, selectedSubject, searchQuery]);

  const filteredNotes = useMemo(
    () =>
      CURRICULUM_STUDY_NOTES.filter(
        (n) => selectedSubject === 'ALL' || n.subjectCode === selectedSubject
      ),
    [selectedSubject]
  );

  const filteredPersonalNotes = useMemo(
    () =>
      personalNotes.filter(
        (n) => selectedSubject === 'ALL' || n.subjectCode === selectedSubject
      ),
    [personalNotes, selectedSubject]
  );

  const filteredCapsules = useMemo(
    () =>
      CURRICULUM_SUMMARY_CAPSULES.filter(
        (c) => selectedSubject === 'ALL' || c.subjectCode === selectedSubject
      ),
    [selectedSubject]
  );

  const allCards = useMemo(
    () => [...customCards, ...CURRICULUM_FLASHCARDS],
    [customCards]
  );

  const filteredCards = useMemo(
    () =>
      allCards.filter(
        (c) => selectedSubject === 'ALL' || c.subjectCode === selectedSubject
      ),
    [allCards, selectedSubject]
  );

  const totalMasteredCards = useMemo(
    () => allCards.filter((c) => flashcardProgress[c.id]?.status === 'mastered').length,
    [allCards, flashcardProgress]
  );

  const toggleSolution = (qId: string) => {
    setRevealedSolutions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleAdvanceHint = (qId: string) => {
    setRevealedHintTier((prev) => ({
      ...prev,
      [qId]: Math.min(3, (prev[qId] ?? 0) + 1)
    }));
  };

  const handleSyncWithScout = (unitId: string, unitTitle: string) => {
    onUpdateUnitResources(unitId);
    setSyncFeedback(`تم فحص وتحديث الروابط والمذكرات المحلية لوحدة: "${unitTitle}" بنجاح.`);
    setTimeout(() => setSyncFeedback(null), 3500);
  };

  const handleSelectSubject = (code: string) => {
    setSelectedSubject(code);
    const firstMatch = units.find((u) => code === 'ALL' || u.subjectCode === code);
    if (firstMatch) setExpandedUnitId(firstMatch.id);
  };

  // Handlers for local-first study hub
  const handleAddPersonalNote = (input: {
    subjectCode: CurriculumSubjectKey;
    title: string;
    content: string;
    tag: PersonalCurriculumNote['tag'];
  }) => {
    const res = curriculumStudyHubService.addPersonalNote(input);
    if (res.ok) setPersonalNotes(curriculumStudyHubService.getPersonalNotes('ALL'));
    return { ok: res.ok, error: res.error };
  };

  const handleUpdatePersonalNote = (input: {
    id: string;
    title: string;
    content: string;
    tag: PersonalCurriculumNote['tag'];
  }) => {
    const ok = curriculumStudyHubService.updatePersonalNote(input);
    if (ok) setPersonalNotes(curriculumStudyHubService.getPersonalNotes('ALL'));
    return ok;
  };

  const handleDeletePersonalNote = (id: string) => {
    curriculumStudyHubService.deletePersonalNote(id);
    setPersonalNotes(curriculumStudyHubService.getPersonalNotes('ALL'));
  };

  const handleSetCardMastery = (cardId: string, status: FlashcardMasteryStatus) => {
    const updated = curriculumStudyHubService.setCardMastery(cardId, status);
    setFlashcardProgress((prev) => ({ ...prev, [cardId]: updated }));
  };

  const handleToggleCardBookmark = (cardId: string) => {
    const updated = curriculumStudyHubService.toggleCardBookmark(cardId);
    setFlashcardProgress((prev) => ({ ...prev, [cardId]: updated }));
  };

  const handleResetFlashcardProgress = (cardIds: string[]) => {
    curriculumStudyHubService.resetFlashcardProgress(cardIds);
    setFlashcardProgress(curriculumStudyHubService.getAllProgressMap());
  };

  const handleAddCustomCard = (input: {
    subjectCode: CurriculumSubjectKey;
    topicTag: string;
    front: string;
    back: string;
    hint?: string;
    difficulty: 'easy' | 'medium' | 'hard';
    direction: 'rtl' | 'ltr';
  }) => {
    const res = curriculumStudyHubService.addCustomFlashcard(input);
    if (res.ok) setCustomCards(curriculumStudyHubService.getCustomFlashcards('ALL'));
    return { ok: res.ok, error: res.error };
  };

  const handleDeleteCustomCard = (cardId: string) => {
    curriculumStudyHubService.deleteCustomFlashcard(cardId);
    setCustomCards(curriculumStudyHubService.getCustomFlashcards('ALL'));
    setFlashcardProgress(curriculumStudyHubService.getAllProgressMap());
  };

  const handleToggleChecklist = (capsuleId: string, idx: number) => {
    curriculumStudyHubService.toggleChecklistItem(capsuleId, idx);
    setChecklistVersion((v) => v + 1);
  };

  const getChecklistState = (capsuleId: string) => {
    void checklistVersion;
    return curriculumStudyHubService.getChecklistState(capsuleId);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-100 via-slate-100 to-indigo-100 border border-blue-300 p-6 lg:p-7 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-900 text-xs font-bold border border-blue-400">
              <BookOpen className="w-3.5 h-3.5 text-blue-900" />
              المناهج الرسمية المحدثة 2026/2027 • إشراف نخبة المدرسين
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-950 tracking-tight leading-snug">
              بوابة المواد: العربي والإنجليزي والرياضيات والعلوم مع المذكرات والفلاش كارد
            </h2>
            <p className="text-slate-900 text-sm leading-relaxed">
              تغطية شاملة لجميع مواد الثانوية العامة من المصادر الرسمية لوزارة التربية والتعليم، شاملة المذكرات الدراسية، كبسولات ليلة الامتحان، وبطاقات الفلاش كارد التفاعلية المحفوظة محلياً على جهازك.
            </p>
          </div>

          <div className="bg-slate-100 border border-slate-300 rounded-2xl p-4 min-w-[290px] text-xs space-y-2 shadow-sm">
            <div className="flex justify-between gap-3 text-slate-900">
              <span>المواد والوحدات المحدثة:</span>
              <span className="font-bold text-slate-950 whitespace-nowrap">
                <span className="font-mono">{CURRICULUM_SUBJECT_CATALOG.length}</span> مواد •{' '}
                <span className="font-mono">{units.length}</span> وحدة
              </span>
            </div>
            <div className="flex justify-between gap-3 text-slate-900">
              <span>المذكرات والكبسولات:</span>
              <span className="font-bold text-blue-900 whitespace-nowrap">
                <span className="font-mono">{CURRICULUM_STUDY_NOTES.length}</span> مذكرة •{' '}
                <span className="font-mono">{CURRICULUM_SUMMARY_CAPSULES.length}</span> كبسولة
              </span>
            </div>
            <div className="flex justify-between gap-3 text-slate-900">
              <span>بطاقات الفلاش كارد المتقنة:</span>
              <span className="font-bold text-emerald-950 whitespace-nowrap">
                <span className="font-mono">{totalMasteredCards} / {allCards.length}</span> بطاقة
              </span>
            </div>
            <div className="flex justify-between gap-3 text-slate-900 pt-1 border-t border-slate-300">
              <span className="inline-flex items-center gap-1">
                <HardDrive className="w-3.5 h-3.5 text-slate-800" />
                حالة التخزين:
              </span>
              <span className="font-bold text-emerald-950 whitespace-nowrap">محفوظ محلياً</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sync Alert Banner if triggered */}
      {syncFeedback && (
        <div className="p-4 rounded-2xl bg-emerald-100 border border-emerald-400 text-emerald-950 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-900 shrink-0" />
            <span>{syncFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncFeedback(null)}
            aria-label="إغلاق إشعار التحديث"
            className="text-slate-800 hover:text-slate-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Subject Filter Tabs (ALL + ARABIC + ENGLISH + Math + Science) */}
      <div className="bg-slate-100 border border-slate-300 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {subjectTabs.map((s) => {
            const isActive = selectedSubject === s.code;
            const isLangHighlight = 'highlight' in s && Boolean(s.highlight);
            return (
              <button
                key={s.code}
                type="button"
                onClick={() => handleSelectSubject(s.code)}
                className={`px-3.5 py-2 rounded-xl border transition-all cursor-pointer font-bold flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-blue-700 text-white border-blue-800 shadow-md'
                    : isLangHighlight
                      ? 'bg-indigo-50 border-indigo-400 text-indigo-950 hover:bg-indigo-100'
                      : 'bg-slate-200 border-slate-300 text-slate-900 hover:bg-slate-300 hover:text-slate-950'
                }`}
              >
                <span>{s.name}</span>
                {s.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      isActive ? 'bg-blue-900 text-white' : 'bg-slate-300/80 text-slate-900'
                    }`}
                  >
                    {s.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Subject Official Metadata Strip */}
        {activeSubjectMeta && (
          <div className="rounded-xl bg-[#eaf0f7] border border-[#8fa0b5] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-lg border font-bold ${activeSubjectMeta.accentBadgeClass}`}>
                {activeSubjectMeta.nameAr}
              </span>
              <span className="text-slate-900 font-semibold">{activeSubjectMeta.categoryAr}</span>
              <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-300 font-bold text-slate-950">
                الدرجة: {activeSubjectMeta.examMarksLabel}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-950 font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                محدّث {activeSubjectMeta.updateYear}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={buildOfficialResourcesWhatsAppUrl(activeSubjectMeta.nameAr, [
                  { title: activeSubjectMeta.officialSourceName, url: activeSubjectMeta.officialSourceUrl },
                  ...filteredUnits
                    .filter((u) => u.officialSourceUrl)
                    .slice(0, 4)
                    .map((u) => ({ title: u.title, url: u.officialSourceUrl! }))
                ])}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition-colors"
                title="مشاركة رابط المنهج والمصادر الرسمية عبر واتساب"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>مشاركة على واتساب</span>
              </a>
              <a
                href={activeSubjectMeta.officialSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-900 hover:text-blue-950 font-bold underline underline-offset-2 shrink-0"
              >
                <span>{activeSubjectMeta.officialSourceName}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Workspace Mode Tabs (Curriculum / Notes / Summaries / Flashcards) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-300">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              {
                id: 'curriculum' as WorkspaceMode,
                label: `المنهج والوحدات (${filteredUnits.length})`,
                icon: BookOpen
              },
              {
                id: 'notes' as WorkspaceMode,
                label: `المذكرات الدراسية (${filteredNotes.length + filteredPersonalNotes.length})`,
                icon: NotebookPen
              },
              {
                id: 'summaries' as WorkspaceMode,
                label: `الملخصات والكبسولات (${filteredCapsules.length})`,
                icon: Sparkles
              },
              {
                id: 'flashcards' as WorkspaceMode,
                label: `الفلاش كارد (${filteredCards.length})`,
                icon: Layers
              }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = workspaceMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWorkspaceMode(tab.id)}
                  className={`px-3.5 py-2 rounded-xl border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-slate-200 border-slate-300 text-slate-900 hover:bg-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {workspaceMode === 'curriculum' && (
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-800 absolute right-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في الوحدات والدروس..."
                className="w-full bg-slate-200 border border-slate-300 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-950 placeholder-slate-700 focus:outline-none focus:border-blue-600"
              />
            </div>
          )}
        </div>
      </div>

      {/* PANEL 1: CURRICULUM UNITS & PRACTICE QUESTIONS */}
      {workspaceMode === 'curriculum' && (
        <div className="space-y-4">
          {filteredUnits.length === 0 ? (
            <div className="rounded-2xl bg-slate-100 border border-slate-300 p-8 text-center text-sm text-slate-800 font-semibold">
              لا توجد وحدات مطابقة لبحثك. جرّب مسح نص البحث أو اختيار مادة أخرى.
            </div>
          ) : (
            filteredUnits.map((unit) => {
              const isExpanded = expandedUnitId === unit.id;
              const isSkipped = unit.status === 'skipped_by_exam';
              const isCompleted = unit.status === 'completed';
              const isLtr = unit.languageDirection === 'ltr';

              return (
                <div
                  key={unit.id}
                  className={`rounded-2xl border transition-all overflow-hidden shadow-md ${
                    isSkipped
                      ? 'bg-amber-100 border-amber-500/60'
                      : isCompleted
                        ? 'bg-slate-100 border-emerald-400'
                        : 'bg-slate-100 border-slate-300'
                  }`}
                >
                  {/* Unit Card Header */}
                  <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-900 border border-blue-300 font-bold">
                          {unit.subjectNameAr}
                        </span>

                        {isSkipped && (
                          <span className="text-xs px-2.5 py-0.5 rounded-lg bg-amber-200 text-amber-950 border border-amber-500 font-bold flex items-center gap-1">
                            <FastForward className="w-3 h-3" />
                            تم التخطي ({unit.skipExamScore || 90}%)
                          </span>
                        )}

                        {isCompleted && !isSkipped && (
                          <span className="text-xs px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-950 border border-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            مكتملة ومتقنة
                          </span>
                        )}

                        {unit.status === 'in_progress' && (
                          <span className="text-xs px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-900 border border-blue-400 font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            قيد المذاكرة
                          </span>
                        )}

                        {unit.status === 'not_started' && (
                          <span className="text-xs px-2.5 py-0.5 rounded-lg bg-slate-200 text-slate-900 border border-slate-300 font-bold">
                            متاحة للدراسة
                          </span>
                        )}

                        {unit.officialSourceLabel && (
                          <span className="text-[11px] px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-950 border border-emerald-300 font-semibold flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" />
                            {unit.officialSourceLabel}
                          </span>
                        )}

                        <span className="text-[11px] text-slate-800">
                          {unit.localResourcesCount} موارد محلية • تحديث {unit.lastUpdatedDate}
                        </span>
                      </div>

                      <div dir={isLtr ? 'ltr' : 'rtl'} className="space-y-1">
                        <h3 className="text-lg font-bold text-slate-950 leading-snug">
                          {unit.title}
                        </h3>
                        <p className="text-xs text-slate-900 leading-relaxed">
                          <MixedTextRenderer text={unit.description} inline={true} />
                        </p>
                      </div>
                    </div>

                    {/* Header Action Buttons */}
                    <div className="flex items-center flex-wrap gap-2.5 shrink-0">
                      {!isSkipped && (
                        <button
                          type="button"
                          onClick={() => onOpenSkipExam(unit)}
                          className="px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-500 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                          title="خض اختبار التخطي إذا كنت قد ذاكرت هذه الوحدة مسبقاً"
                        >
                          <FastForward className="w-3.5 h-3.5" />
                          <span>تخطي باختبار إتقان</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSyncWithScout(unit.id, unit.title)}
                        className="p-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 border border-slate-300 transition-all cursor-pointer"
                        title="تحديث الروابط والمذكرات المحلية"
                        aria-label={`تحديث الروابط والمذكرات المحلية لوحدة ${unit.title}`}
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedUnitId(isExpanded ? null : unit.id)}
                        className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <span>{isExpanded ? 'إخفاء التفاصيل' : 'عرض المنهج والتدريبات'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Area: Learning Outcomes, Summary & Practice Questions */}
                  {isExpanded && (
                    <div className="border-t border-slate-300 bg-slate-200/70 p-5 lg:p-6 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" dir={isLtr ? 'ltr' : 'rtl'}>
                        <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 space-y-2">
                          <div className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                            <Target className="w-3.5 h-3.5" />
                            <span>
                              {isLtr ? 'Official Learning Outcomes:' : 'نواتج التعلم الوزارية المستهدفة:'}
                            </span>
                          </div>
                          <ul className="text-xs text-slate-900 space-y-1.5 list-disc list-inside leading-relaxed">
                            {unit.learningOutcomes.map((lo, idx) => (
                              <li key={idx}>
                                <MixedTextRenderer text={lo} inline={true} />
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-4 rounded-xl bg-[#eaf0f7] border border-[#8fa0b5] space-y-2">
                          <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {isLtr ? 'Golden Capsule & Rules:' : 'ملخص القواعد والكبسولة الذهبية:'}
                            </span>
                          </div>
                          <ul className="text-xs text-slate-950 space-y-1.5 list-disc list-inside leading-relaxed">
                            {unit.studyNotesSummary.map((note, idx) => (
                              <li key={idx}>
                                {isLtr && !/\$|\\/.test(note) ? (
                                  <span>{note}</span>
                                ) : (
                                  <MixedTextRenderer text={note} inline={true} />
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Practice Questions (Reviewed Content Gate) */}
                      <div className="space-y-3">
                        {(() => {
                          const reviewedQuestions = getReviewedQuestionsForStudent(
                            unit.practiceQuestions
                          );
                          const hiddenUnreviewedCount =
                            unit.practiceQuestions.length - reviewedQuestions.length;

                          return (
                            <>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                                  <FileText className="w-4 h-4 text-purple-900" />
                                  <span>
                                    تدريبات نواتج التعلم المراجَعة ({reviewedQuestions.length} تدريبات)
                                  </span>
                                </h4>
                                <span className="text-xs text-slate-800">
                                  {hiddenUnreviewedCount > 0
                                    ? `تم حجب ${hiddenUnreviewedCount} سؤالاً قيد المراجعة الفنية`
                                    : 'اختر إجابتك أو اطلب تلميحاً ثم اعرض الحل المعتمد'}
                                </span>
                              </div>

                              {reviewedQuestions.length === 0 ? (
                                <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 text-xs text-slate-900">
                                  أسئلة هذه الوحدة قيد المراجعة الفنية حالياً ولا تُعرض للطلاب قبل اعتمادها.
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  {reviewedQuestions.map((q) => {
                                    const isRevealed = Boolean(revealedSolutions[q.id]);
                                    const pickedKey = selectedAnswers[q.id];
                                    const hintTier = revealedHintTier[q.id] ?? 0;
                                    const hints = getSafeHintLadder(q);

                                    return (
                                      <div
                                        key={q.id}
                                        className="rounded-xl border border-slate-300 bg-slate-100 p-4 space-y-3"
                                      >
                                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                          <div className="space-y-1 flex-1" dir={isLtr ? 'ltr' : 'rtl'}>
                                            <div className="flex flex-wrap items-center gap-2 text-xs" dir="rtl">
                                              <span className="font-bold text-blue-900 font-mono">
                                                تدريب {q.questionNumber}
                                              </span>
                                              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-900 text-[10px] font-bold font-mono">
                                                مستوى {q.difficulty}
                                              </span>
                                              {q.examSource && (
                                                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-950 border border-amber-300 text-[10px] font-bold">
                                                  {q.examSource}
                                                </span>
                                              )}
                                            </div>
                                            <div className="text-sm font-bold text-slate-950 leading-relaxed pt-1">
                                              <MixedTextRenderer text={q.questionText} />
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-2 shrink-0">
                                            {hintTier < 3 && (
                                              <button
                                                type="button"
                                                onClick={() => handleAdvanceHint(q.id)}
                                                className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                              >
                                                <HelpCircle className="w-3.5 h-3.5" />
                                                <span>تلميح {hintTier + 1}/3</span>
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => toggleSolution(q.id)}
                                              className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-950 border border-slate-300 text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
                                            >
                                              {isRevealed ? 'إخفاء الحل' : 'إظهار الحل'}
                                            </button>
                                          </div>
                                        </div>

                                        {/* Hint Ladder */}
                                        {hintTier > 0 && (
                                          <div
                                            className="rounded-lg bg-amber-50 border border-amber-300 p-3 space-y-1 text-xs text-amber-950"
                                            dir={isLtr ? 'ltr' : 'rtl'}
                                          >
                                            {hints.slice(0, hintTier).map((h, hIdx) => (
                                              <div key={hIdx}>
                                                <span className="font-bold">
                                                  {isLtr ? `Hint ${hIdx + 1}: ` : `تلميح ${hIdx + 1}: `}
                                                </span>
                                                <MixedTextRenderer text={h} inline={true} />
                                              </div>
                                            ))}
                                          </div>
                                        )}

                                        {/* Interactive Options */}
                                        <div
                                          className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs"
                                          dir={isLtr ? 'ltr' : 'rtl'}
                                        >
                                          {q.options.map((opt) => {
                                            const isPicked = pickedKey === opt.key;
                                            const isCorrect = opt.key === q.correctKey;
                                            let cls =
                                              'bg-slate-200 border-slate-300 text-slate-950 hover:bg-slate-300/70';
                                            if (isRevealed && isCorrect) {
                                              cls =
                                                'bg-emerald-100 border-emerald-600 text-emerald-950 font-bold';
                                            } else if (isPicked && isCorrect) {
                                              cls =
                                                'bg-emerald-100 border-emerald-600 text-emerald-950 font-bold';
                                            } else if (isPicked && !isCorrect) {
                                              cls = 'bg-rose-100 border-rose-500 text-rose-950 font-bold';
                                            }
                                            return (
                                              <button
                                                key={opt.key}
                                                type="button"
                                                onClick={() =>
                                                  setSelectedAnswers((prev) => ({
                                                    ...prev,
                                                    [q.id]: opt.key
                                                  }))
                                                }
                                                className={`p-2.5 rounded-lg border text-start transition-colors cursor-pointer ${cls}`}
                                              >
                                                <span className="font-bold font-mono mx-1.5">
                                                  ({opt.key})
                                                </span>
                                                <MixedTextRenderer text={opt.text} inline={true} />
                                              </button>
                                            );
                                          })}
                                        </div>

                                        {/* Feedback & Solution */}
                                        {(isRevealed || pickedKey) && (
                                          <div
                                            className={`p-3.5 rounded-xl border text-xs space-y-1.5 leading-relaxed ${
                                              pickedKey && pickedKey !== q.correctKey && !isRevealed
                                                ? 'bg-rose-50 border-rose-300 text-rose-950'
                                                : 'bg-blue-100 border-blue-300 text-blue-950'
                                            }`}
                                            dir={isLtr ? 'ltr' : 'rtl'}
                                          >
                                            <div className="font-bold flex items-center gap-1.5">
                                              <Check className="w-3.5 h-3.5 text-emerald-900" />
                                              <span>
                                                {pickedKey === q.correctKey
                                                  ? isLtr
                                                    ? 'Correct! Approved explanation:'
                                                    : 'إجابة صحيحة! الشرح المعتمد:'
                                                  : isRevealed
                                                    ? isLtr
                                                      ? `Approved Solution (Correct: ${q.correctKey}):`
                                                      : `خطوات الحل المعتمدة (الإجابة الصحيحة: ${q.correctKey}):`
                                                    : isLtr
                                                      ? 'Not quite — try again or reveal the solution.'
                                                      : 'حاول مرة أخرى أو اضغط «إظهار الحل» لمعرفة الخطوات المعتمدة.'}
                                              </span>
                                            </div>
                                            {(isRevealed || pickedKey === q.correctKey) && (
                                              <>
                                                <MixedTextRenderer text={q.explanation} />
                                                {q.solutionSteps && q.solutionSteps.length > 0 && (
                                                  <ol className="list-decimal list-inside space-y-1 pt-1">
                                                    {q.solutionSteps.map((step, sIdx) => (
                                                      <li key={sIdx}>
                                                        <MixedTextRenderer text={step} inline={true} />
                                                      </li>
                                                    ))}
                                                  </ol>
                                                )}
                                              </>
                                            )}
                                            <div className="text-[11px] text-slate-800 pt-1">
                                              {isLtr ? 'Learning Outcome: ' : 'الناتج التعليمي المستهدف: '}
                                              {q.targetedLearningOutcome}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* PANEL 2: STUDY NOTES */}
      {workspaceMode === 'notes' && (
        <StudyNotesPanel
          selectedSubject={selectedSubject}
          notes={filteredNotes}
          personalNotes={filteredPersonalNotes}
          onAddPersonalNote={handleAddPersonalNote}
          onUpdatePersonalNote={handleUpdatePersonalNote}
          onDeletePersonalNote={handleDeletePersonalNote}
        />
      )}

      {/* PANEL 3: SUMMARY CAPSULES */}
      {workspaceMode === 'summaries' && (
        <SummaryCapsulesPanel
          capsules={filteredCapsules}
          getChecklistState={getChecklistState}
          onToggleChecklist={handleToggleChecklist}
        />
      )}

      {/* PANEL 4: INTERACTIVE FLASHCARDS (LOCAL STORAGE) */}
      {workspaceMode === 'flashcards' && (
        <FlashcardsPanel
          selectedSubject={selectedSubject}
          cards={filteredCards}
          progressMap={flashcardProgress}
          onSetMastery={handleSetCardMastery}
          onToggleBookmark={handleToggleCardBookmark}
          onResetProgress={handleResetFlashcardProgress}
          onAddCustomCard={handleAddCustomCard}
          onDeleteCustomCard={handleDeleteCustomCard}
        />
      )}
    </div>
  );
};
