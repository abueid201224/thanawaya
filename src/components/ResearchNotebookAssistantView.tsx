import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FlipHorizontal2,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mic,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import { MathRenderer, MixedTextRenderer } from './MathRenderer';
import { nativeDesktop } from '../services/nativeDesktopBridge';
import {
  ASSISTANT_SUBJECT_OPTIONS,
  FLASHCARDS_UPDATED_EVENT,
  analyzeUploadedDocument,
  buildSearchableCorpus,
  discoverOfficialSources,
  fetchTrustedSourcesDirectory,
  fileToBase64,
  generatePedagogicalStudyPack,
  loadAnalyzedDocuments,
  loadNotebookFlashcards,
  runSemanticSearch,
  saveAnalyzedDocuments,
  saveNotebookFlashcards,
  type AssistantSubjectCode,
  type DiscoverSourcesResult,
  type DocumentAnalysisResult,
  type NotebookFlashcard,
  type RankedSemanticMatch,
  type StudyPackGenerationResult,
  type SubjectTrustedResourceDirectory
} from '../services/researchAssistantService';

export type AssistantTab = 'sources_search' | 'doc_analyzer' | 'study_generator' | 'flashcards_notebook';

export interface ResearchNotebookAssistantViewProps {
  onOpenApiKeySettings?: () => void;
  initialTab?: AssistantTab;
}

const SUPPORTED_DOC_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.pptx'];
const SUPPORTED_MEDIA_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.mp3', '.wav', '.ogg', '.webm'];

const STARTER_FLASHCARDS: NotebookFlashcard[] = [
  {
    id: 'starter_fc_1',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    topic: 'مشتقات الدوال المثلثية',
    front: 'ما مشتقة الدالة $y = \\tan(3x)$ بالنسبة إلى $x$؟',
    back: 'المشتقة هي $y\' = 3\\sec^2(3x)$ مع ضرورة ضرب الناتج في مشتقة الزاوية.',
    hint: 'تذكر قاعدة السلسلة: مشتقة $\\tan u$ هي $\\sec^2 u \\cdot u\'$.',
    formulaLatex: '\\frac{d}{dx}(\\tan(3x)) = 3\\sec^2(3x)',
    masteryStatus: 'learning',
    createdAt: '2026-09-01T00:00:00.000Z',
    sourceLabel: 'نوتبوك المنهج الرسمي'
  },
  {
    id: 'starter_fc_2',
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    topic: 'قانون فاراداي للحث الكهرومغناطيسي',
    front: 'ما العوامل التي تتوقف عليها القوة الدافعة المستحثة المتوسطة في ملف؟',
    back: 'عدد اللفات $N$ والمعدل الزمني للتغير في الفيض المغناطيسي $\\frac{\\Delta \\Phi_m}{\\Delta t}$ مع إشارة لنز السالبة.',
    hint: 'تُقاس $\\Phi_m$ بالويبر وتعتمد على $B \\cdot A \\cdot \\sin\\theta$.',
    formulaLatex: 'emf = -N \\frac{\\Delta \\Phi_m}{\\Delta t}',
    masteryStatus: 'learning',
    createdAt: '2026-09-01T00:00:00.000Z',
    sourceLabel: 'نوتبوك المنهج الرسمي'
  }
];

function formatSubjectName(code: AssistantSubjectCode): string {
  return ASSISTANT_SUBJECT_OPTIONS.find((item) => item.code === code)?.nameAr || 'التفاضل والتكامل';
}

export const ResearchNotebookAssistantView: React.FC<ResearchNotebookAssistantViewProps> = ({
  onOpenApiKeySettings,
  initialTab
}) => {
  const [activeTab, setActiveTab] = useState<AssistantTab>(initialTab || 'sources_search');
  const [selectedSubject, setSelectedSubject] = useState<AssistantSubjectCode>('ALL');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Trusted sources & grounded search state
  const [trustedDirectory, setTrustedDirectory] = useState<SubjectTrustedResourceDirectory[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [sourceQuery, setSourceQuery] = useState('');
  const [sourceSearchLoading, setSourceSearchLoading] = useState(false);
  const [sourceSearchError, setSourceSearchError] = useState<string | null>(null);
  const [discoveredResult, setDiscoveredResult] = useState<DiscoverSourcesResult | null>(null);

  // Semantic & multimodal search state (gemini-embedding-2)
  const [semanticQuery, setSemanticQuery] = useState('');
  const [semanticMediaFile, setSemanticMediaFile] = useState<File | null>(null);
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [semanticMatches, setSemanticMatches] = useState<RankedSemanticMatch[]>([]);
  const [semanticMeta, setSemanticMeta] = useState<{
    embeddingModel: string;
    corpusCount: number;
    cachedHits: number;
    queryMode: string;
  } | null>(null);

  // Document analyzer state (PDF, Word, Excel, PowerPoint)
  const [selectedDocFile, setSelectedDocFile] = useState<File | null>(null);
  const [docQuestion, setDocQuestion] = useState('');
  const [docMode, setDocMode] = useState<'full' | 'summary' | 'structured' | 'qa'>('full');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [analyzedDocs, setAnalyzedDocs] = useState<DocumentAnalysisResult[]>(() =>
    loadAnalyzedDocuments()
  );
  const [activeDocAnalysis, setActiveDocAnalysis] = useState<DocumentAnalysisResult | null>(() => {
    const saved = loadAnalyzedDocuments();
    return saved[0] || null;
  });

  // Pedagogical study pack generator state
  const [studyTopic, setStudyTopic] = useState('');
  const [studyContext, setStudyContext] = useState('');
  const [packLoading, setPackLoading] = useState(false);
  const [packError, setPackError] = useState<string | null>(null);
  const [studyPack, setStudyPack] = useState<StudyPackGenerationResult | null>(null);
  const [revealedExerciseHints, setRevealedExerciseHints] = useState<Record<number, number>>({});
  const [selectedQuizAnswers, setSelectedQuizAnswers] = useState<Record<number, number>>({});

  // Gemini Notebook Flashcards state
  const [flashcards, setFlashcards] = useState<NotebookFlashcard[]>(() => {
    const stored = loadNotebookFlashcards();
    return stored.length > 0 ? stored : STARTER_FLASHCARDS;
  });
  const [flashcardSubjectFilter, setFlashcardSubjectFilter] = useState<AssistantSubjectCode>('ALL');
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [showCardHint, setShowCardHint] = useState(false);
  const [newCardFront, setNewCardFront] = useState('');
  const [newCardBack, setNewCardBack] = useState('');
  const [newCardHint, setNewCardHint] = useState('');
  const [newCardLatex, setNewCardLatex] = useState('');

  useEffect(() => {
    saveNotebookFlashcards(flashcards);
  }, [flashcards]);

  // Sync flashcards when updated externally (e.g. from Practice & Mistake Notebook)
  useEffect(() => {
    const handleFlashcardsUpdated = () => {
      const stored = loadNotebookFlashcards();
      if (stored && stored.length > 0) {
        setFlashcards(stored);
      }
    };
    window.addEventListener(FLASHCARDS_UPDATED_EVENT, handleFlashcardsUpdated);
    window.addEventListener('thanaweya-backup-restored', handleFlashcardsUpdated);
    return () => {
      window.removeEventListener(FLASHCARDS_UPDATED_EVENT, handleFlashcardsUpdated);
      window.removeEventListener('thanaweya-backup-restored', handleFlashcardsUpdated);
    };
  }, []);

  useEffect(() => {
    saveAnalyzedDocuments(analyzedDocs);
  }, [analyzedDocs]);

  useEffect(() => {
    let active = true;
    setDirectoryLoading(true);
    fetchTrustedSourcesDirectory(selectedSubject)
      .then((subjects) => {
        if (active) setTrustedDirectory(subjects);
      })
      .catch(() => {
        if (active) setTrustedDirectory([]);
      })
      .finally(() => {
        if (active) setDirectoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSubject]);

  const filteredFlashcards = useMemo(() => {
    if (flashcardSubjectFilter === 'ALL') return flashcards;
    return flashcards.filter((c) => c.subjectCode === flashcardSubjectFilter);
  }, [flashcards, flashcardSubjectFilter]);

  const currentCard =
    filteredFlashcards.length > 0
      ? filteredFlashcards[Math.min(activeCardIndex, filteredFlashcards.length - 1)]
      : null;

  useEffect(() => {
    setActiveCardIndex(0);
    setIsCardFlipped(false);
    setShowCardHint(false);
  }, [flashcardSubjectFilter]);

  const subjectForAiOps: AssistantSubjectCode =
    selectedSubject === 'ALL' ? 'CALCULUS' : selectedSubject;

  const handleDiscoverSources = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceQuery.trim()) return;
    setSourceSearchLoading(true);
    setSourceSearchError(null);

    const trustedUrls = trustedDirectory
      .flatMap((dir) => dir.portals.filter((p) => p.supportsDirectIndexing).map((p) => p.url))
      .slice(0, 3);

    try {
      const res = await discoverOfficialSources({
        subjectCode: selectedSubject,
        subjectNameAr: formatSubjectName(selectedSubject),
        topicQuery: sourceQuery.trim(),
        trustedUrls
      });
      setDiscoveredResult(res);
    } catch (err: unknown) {
      setSourceSearchError(
        err instanceof Error ? err.message : 'تعذر البحث في المصادر الرسمية حالياً.'
      );
    } finally {
      setSourceSearchLoading(false);
    }
  };

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semanticQuery.trim() && !semanticMediaFile) return;

    setSemanticLoading(true);
    setSemanticError(null);
    try {
      let mediaBase64: string | undefined;
      if (semanticMediaFile) {
        mediaBase64 = await fileToBase64(semanticMediaFile);
      }

      const corpus = buildSearchableCorpus(
        analyzedDocs,
        flashcards,
        trustedDirectory,
        selectedSubject
      );

      const response = await runSemanticSearch({
        queryText: semanticQuery.trim(),
        queryMediaBase64: mediaBase64,
        queryMediaMimeType: semanticMediaFile?.type || undefined,
        queryMediaFileName: semanticMediaFile?.name || undefined,
        items: corpus,
        topK: 8
      });

      setSemanticMatches(response.matches);
      setSemanticMeta({
        embeddingModel: response.embeddingModel,
        corpusCount: response.corpusCount,
        cachedHits: response.cachedHits,
        queryMode: response.queryMode
      });
    } catch (err: unknown) {
      setSemanticError(err instanceof Error ? err.message : 'تعذر إتمام البحث الدلالي حالياً.');
    } finally {
      setSemanticLoading(false);
    }
  };

  const handleAnalyzeDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocFile) {
      setDocError('يرجى اختيار ملف بصيغة PDF أو Word (.docx) أو Excel (.xlsx) أو PowerPoint (.pptx).');
      return;
    }

    const lowerName = selectedDocFile.name.toLowerCase();
    const hasValidExt = SUPPORTED_DOC_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      setDocError('صيغة الملف غير مدعومة. الصيغ المقبولة: .pdf, .docx, .xlsx, .pptx فقط.');
      return;
    }

    setDocLoading(true);
    setDocError(null);
    try {
      const base64Data = await fileToBase64(selectedDocFile);
      const analysis = await analyzeUploadedDocument({
        fileName: selectedDocFile.name,
        mimeType: selectedDocFile.type || '',
        base64Data,
        subjectCode: subjectForAiOps,
        subjectNameAr: formatSubjectName(subjectForAiOps),
        question: docQuestion.trim() || undefined,
        analysisMode: docMode
      });
      setActiveDocAnalysis(analysis);
      setAnalyzedDocs((prev) => [analysis, ...prev.filter((d) => d.fileName !== analysis.fileName)]);
    } catch (err: unknown) {
      setDocError(err instanceof Error ? err.message : 'تعذر تحليل الملف المرفق.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleTransferDocToStudyGenerator = (doc: DocumentAnalysisResult) => {
    setStudyTopic(doc.suggestedTopics[0] || doc.fileName.replace(/\.[^.]+$/, ''));
    const composedContext = [
      `ملخص المستند (${doc.fileName}):`,
      ...doc.summaryPoints.map((p) => `- ${p}`),
      doc.qaAnswer ? `ملاحظات التحليل: ${doc.qaAnswer}` : '',
      ...doc.extractedFormulas.map((f) => `${f.title}: $${f.latex}$ (${f.note})`),
      ...doc.structuredEntities.map((ent) => `${ent.label}: ${ent.value}`)
    ]
      .filter(Boolean)
      .join('\n');
    setStudyContext(composedContext);
    setActiveTab('study_generator');
  };

  const handleGenerateStudyPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studyTopic.trim() || !studyContext.trim()) {
      setPackError('يرجى إدخال عنوان الدرس وتوفير نص أو ملخص مستند لبناء الحقيبة التعليمية.');
      return;
    }

    setPackLoading(true);
    setPackError(null);
    setRevealedExerciseHints({});
    setSelectedQuizAnswers({});
    try {
      const pack = await generatePedagogicalStudyPack({
        subjectCode: subjectForAiOps,
        subjectNameAr: formatSubjectName(subjectForAiOps),
        topic: studyTopic.trim(),
        sourceContext: studyContext.trim(),
        flashcardsCount: 6,
        quizCount: 4,
        exercisesCount: 3
      });
      setStudyPack(pack);

      if (pack.flashcards.length > 0) {
        const nowIso = new Date().toISOString();
        const newNotebookCards: NotebookFlashcard[] = pack.flashcards.map((fc) => ({
          ...fc,
          masteryStatus: 'learning',
          createdAt: nowIso,
          sourceLabel: 'جيمناي نوتبوك — توليد ذكي'
        }));
        setFlashcards((prev) => [...newNotebookCards, ...prev]);
      }
    } catch (err: unknown) {
      setPackError(
        err instanceof Error ? err.message : 'تعذر توليد الحقيبة التعليمية والفلاش كارد حالياً.'
      );
    } finally {
      setPackLoading(false);
    }
  };

  const handleToggleMastery = (cardId: string) => {
    setFlashcards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? {
              ...card,
              masteryStatus: card.masteryStatus === 'mastered' ? 'learning' : 'mastered'
            }
          : card
      )
    );
  };

  const handleDeleteCard = (cardId: string) => {
    setFlashcards((prev) => prev.filter((c) => c.id !== cardId));
    setIsCardFlipped(false);
    setActiveCardIndex((idx) => Math.max(0, idx - 1));
  };

  const handleAddManualCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardFront.trim() || !newCardBack.trim()) return;
    const card: NotebookFlashcard = {
      id: `manual_fc_${Date.now()}`,
      subjectCode: subjectForAiOps,
      subjectNameAr: formatSubjectName(subjectForAiOps),
      topic: studyTopic.trim() || 'ملاحظات الطالب',
      front: newCardFront.trim(),
      back: newCardBack.trim(),
      hint: newCardHint.trim() || 'راجع القانون الأساسي للدرس.',
      formulaLatex: newCardLatex.trim() || undefined,
      masteryStatus: 'learning',
      createdAt: new Date().toISOString(),
      sourceLabel: 'إضافة يدوية — نوتبوك'
    };
    setFlashcards((prev) => [card, ...prev]);
    setNewCardFront('');
    setNewCardBack('');
    setNewCardHint('');
    setNewCardLatex('');
    setActiveCardIndex(0);
    setIsCardFlipped(false);
  };

  const masteredCount = flashcards.filter((c) => c.masteryStatus === 'mastered').length;

  return (
    <div dir="rtl" className="space-y-6 pb-8">
      {/* Header Banner */}
      <section className="rounded-2xl bg-slate-100 text-slate-950 p-5 sm:p-6 border border-slate-300 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-cyan-950 text-xs font-bold">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>المساعد البحثي الذكي وجيمناي نوتبوك — الثانوية العامة 2026 / 2027</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
              المصادر الرسمية، تحليل المستندات، البحث الدلالي، والفلاش كارد
            </h1>
            <p className="text-sm text-slate-900 max-w-3xl leading-relaxed">
              ابحث في بوابات الوزارة وبنك المعرفة، حلل ملفات PDF وWord وExcel وPowerPoint، نفّذ
              بحثاً دلالياً ومتعدد الوسائط، وأنشئ ملخصات وتدريبات وفلاش كارد تفاعلية وفق الخبرة
              التربوية المصرية.
            </p>
          </div>

          {/* Subject Selector + Quick Stats */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="bg-slate-200 border border-slate-300 rounded-xl px-3.5 py-2 text-right">
              <label
                htmlFor="assistant-subject-select"
                className="block text-[11px] font-bold text-cyan-950 mb-1"
              >
                المادة الدراسية المستهدفة
              </label>
              <select
                id="assistant-subject-select"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value as AssistantSubjectCode)}
                className="bg-slate-100 text-slate-950 text-xs font-bold rounded-lg px-2.5 py-1.5 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                {ASSISTANT_SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="bg-slate-200 border border-slate-300 rounded-xl px-3 py-2">
                <div className="text-lg font-extrabold font-mono tabular-nums text-cyan-950">
                  {analyzedDocs.length}
                </div>
                <div className="text-[11px] font-semibold text-slate-900">ملفات محللة</div>
              </div>
              <div className="bg-slate-200 border border-slate-300 rounded-xl px-3 py-2">
                <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-950">
                  {masteredCount}/{flashcards.length}
                </div>
                <div className="text-[11px] font-semibold text-slate-900">فلاش كارد متقنة</div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Navigation Tabs */}
        <div className="mt-5 pt-4 border-t border-slate-300 grid grid-cols-2 lg:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('sources_search')}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'sources_search'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'bg-slate-200 text-slate-950 hover:bg-slate-300 border border-slate-300'
            }`}
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>المصادر والبحث الدلالي</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('doc_analyzer')}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'doc_analyzer'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'bg-slate-200 text-slate-950 hover:bg-slate-300 border border-slate-300'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>تحليل PDF / Office</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('study_generator')}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'study_generator'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'bg-slate-200 text-slate-950 hover:bg-slate-300 border border-slate-300'
            }`}
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span>ملخصات وتدريبات واختبار</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('flashcards_notebook')}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'flashcards_notebook'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'bg-slate-200 text-slate-950 hover:bg-slate-300 border border-slate-300'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>جيمناي نوتبوك ({flashcards.length})</span>
          </button>
        </div>
      </section>

      {/* TAB 1: TRUSTED SOURCES + WEB SEARCH + EMBEDDING SEMANTIC SEARCH */}
      {activeTab === 'sources_search' && (
        <div className="space-y-6">
          {/* Curated Trusted Official Sources & Missing Resource Alert */}
          <section className="rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-700" />
                  <span>دليل المصادر المصرية المعتمدة وتنبيهات توفير الكتب</span>
                </h2>
                <p className="text-xs text-slate-900 mt-1">
                  يوضح حالة إتاحة كل مادة في بوابة وزارة التربية والتعليم وبنك المعرفة وينبهك فوراً
                  عند الحاجة لرفع ملفك الخاص.
                </p>
              </div>
              {directoryLoading && (
                <span className="text-xs text-blue-700 font-bold flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري التحديث...</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {trustedDirectory.map((dir) => {
                const needsAttention =
                  dir.bookStatus === 'student_upload_required' ||
                  dir.bookStatus === 'login_or_upload_recommended';

                return (
                  <div
                    key={dir.subjectCode}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {dir.subjectNameAr}
                        </h3>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${
                            dir.bookStatus === 'portal_available'
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                              : 'bg-amber-50 text-amber-950 border-amber-300'
                          }`}
                        >
                          {dir.bookStatus === 'portal_available'
                            ? 'متاح على البوابة'
                            : 'يتطلب دخولاً أو رفع ملف'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {dir.availabilityNoteAr}
                      </p>

                      {needsAttention && (
                        <div className="rounded-lg bg-amber-50 border border-amber-300 p-2.5 text-xs text-amber-950 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                          <span className="leading-relaxed font-medium">
                            {dir.missingResourcePromptAr}
                          </span>
                        </div>
                      )}

                      <div className="space-y-1.5 pt-1">
                        {dir.portals.map((portal) => (
                          <button
                            key={portal.id}
                            type="button"
                            onClick={() => nativeDesktop.openExternalUrl(portal.url)}
                            className="w-full min-h-[40px] text-right px-3 py-2 rounded-lg bg-[#f4f6fa] hover:bg-blue-50 border border-slate-200 hover:border-blue-300 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">
                                {portal.titleAr}
                              </div>
                              <div className="text-[11px] font-mono text-slate-900 truncate">
                                {portal.domain} —{' '}
                                {portal.accessType === 'login_required'
                                  ? 'يتطلب حساب EKB'
                                  : 'رابط عام مباشر'}
                              </div>
                            </div>
                            <ExternalLink className="w-4 h-4 text-blue-700 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (dir.subjectCode !== 'ALL') {
                          setSelectedSubject(dir.subjectCode);
                        }
                        setActiveTab('doc_analyzer');
                      }}
                      className="min-h-[40px] w-full rounded-lg bg-slate-100 hover:bg-slate-300/80 text-slate-950 text-xs font-bold px-3 py-2 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع ملف هذه المادة للتحليل (PDF / Office)</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Two-column AI Discovery & Embedding Semantic Search */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Official Grounded Search */}
            <section className="rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Search className="w-5 h-5 text-blue-700" />
                  <span>البحث الحي الموثّق في بوابات التعليم المصرية</span>
                </h2>
                <p className="text-xs text-slate-900 mt-1">
                  يبحث في الروابط الرسمية عبر البحث المباشر ويستخرج نواتج التعلم، أو ينبّهك لتوفير
                  الملف إن كان محمياً.
                </p>
              </div>

              <form onSubmit={handleDiscoverSources} className="space-y-3">
                <input
                  type="text"
                  value={sourceQuery}
                  onChange={(e) => setSourceQuery(e.target.value)}
                  placeholder="مثال: تكامل الدوال الأسية واللوغاريتمية أو الاتزان الأيوني..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-[#f4f6fa] text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={sourceSearchLoading || !sourceQuery.trim()}
                  className="w-full min-h-[42px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-bold px-4 py-2.5 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {sourceSearchLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جاري البحث والتحقق من المصادر الرسمية...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>بحث موثّق في المصادر الرسمية</span>
                    </>
                  )}
                </button>
              </form>

              {sourceSearchError && (
                <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 text-xs text-rose-900 space-y-2">
                  <div className="font-bold">{sourceSearchError}</div>
                  {onOpenApiKeySettings && (
                    <button
                      type="button"
                      onClick={onOpenApiKeySettings}
                      className="underline font-bold text-rose-800 cursor-pointer"
                    >
                      فتح إعدادات مفتاح Gemini API
                    </button>
                  )}
                </div>
              )}

              {discoveredResult && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  {discoveredResult.missingResourceAlert && (
                    <div className="rounded-lg bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div className="space-y-1.5">
                        <div className="font-bold">تنبيه توفير المورد:</div>
                        <p className="leading-relaxed">{discoveredResult.missingResourceAlert}</p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('doc_analyzer')}
                          className="text-amber-900 underline font-bold cursor-pointer"
                        >
                          الانتقال لرفع الملف الآن
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-line">
                    <MixedTextRenderer text={discoveredResult.answerMarkdown} />
                  </div>

                  {discoveredResult.citations.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-200">
                      <div className="text-xs font-extrabold text-slate-900">
                        الروابط المستشهد بها:
                      </div>
                      {discoveredResult.citations.map((cit, i) => (
                        <button
                          key={`${cit.url}_${i}`}
                          type="button"
                          onClick={() => nativeDesktop.openExternalUrl(cit.url)}
                          className="w-full min-h-[40px] text-right px-3 py-2 rounded-lg bg-[#f4f6fa] hover:bg-blue-50 border border-slate-200 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{cit.title}</div>
                            <div className="text-[11px] font-mono text-slate-800 truncate">
                              {cit.url}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                              cit.isTrustedOfficial
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                : 'bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                          >
                            {cit.isTrustedOfficial ? 'مصدر رسمي' : 'مصدر مرجعي'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setStudyTopic(discoveredResult.query);
                      setStudyContext(discoveredResult.answerMarkdown);
                      setActiveTab('study_generator');
                    }}
                    className="min-h-[40px] w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-2 cursor-pointer"
                  >
                    إعداد ملخص واختبار وفلاش كارد من نتائج هذا البحث
                  </button>
                </div>
              )}
            </section>

            {/* Semantic & Multimodal Search (gemini-embedding-2 + cosine similarity) */}
            <section className="rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-cyan-700" />
                  <span>البحث الدلالي ومتعدد الوسائط (Cosine Similarity)</span>
                </h2>
                <p className="text-xs text-slate-900 mt-1">
                  يقارن استفسارك النصي أو صورة المسألة أو المقطع الصوتي دلالياً مع مستنداتك
                  المحللة وبطاقات المفاهيم ووحدات المنهج.
                </p>
              </div>

              <form onSubmit={handleSemanticSearch} className="space-y-3">
                <input
                  type="text"
                  value={semanticQuery}
                  onChange={(e) => setSemanticQuery(e.target.value)}
                  placeholder="ابحث بالمعنى: مثال (مساحة محصورة بين منحنيين أو اتزان سلم خشن)..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-[#f4f6fa] text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-600"
                />

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <label className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 cursor-pointer">
                    <ImageIcon className="w-4 h-4 text-cyan-700 shrink-0" />
                    <Mic className="w-4 h-4 text-cyan-700 shrink-0" />
                    <span className="truncate">
                      {semanticMediaFile
                        ? `مرفق وسائط: ${semanticMediaFile.name}`
                        : 'اختياري: أرفق صورة مسألة أو مقطعاً صوتياً للمطابقة'}
                    </span>
                    <input
                      type="file"
                      accept={SUPPORTED_MEDIA_EXTENSIONS.join(',')}
                      onChange={(e) => setSemanticMediaFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </label>
                  {semanticMediaFile && (
                    <button
                      type="button"
                      onClick={() => setSemanticMediaFile(null)}
                      className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      إزالة
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={semanticLoading || (!semanticQuery.trim() && !semanticMediaFile)}
                  className="w-full min-h-[42px] rounded-xl bg-cyan-700 hover:bg-cyan-800 disabled:bg-slate-300 text-white text-xs font-bold px-4 py-2.5 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {semanticLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جاري حساب التضمين المتجهي والمطابقة الدلالية...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>تشغيل البحث الدلالي الذكي</span>
                    </>
                  )}
                </button>
              </form>

              {semanticError && (
                <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 text-xs text-rose-900 font-bold">
                  {semanticError}
                </div>
              )}

              {semanticMeta && (
                <div className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    نطاق الفحص: <strong className="font-mono tabular-nums">{semanticMeta.corpusCount}</strong> عنصراً
                  </span>
                  <span>
                    النموذج: <strong className="font-mono">{semanticMeta.embeddingModel}</strong>
                  </span>
                </div>
              )}

              {semanticMatches.length > 0 && (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {semanticMatches.map((match) => (
                    <div
                      key={match.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-extrabold text-slate-900 truncate">
                          <MixedTextRenderer text={match.title} inline />
                        </div>
                        <span className="text-xs font-extrabold font-mono tabular-nums px-2 py-0.5 rounded bg-cyan-100 text-cyan-950 border border-cyan-300 shrink-0">
                          تطابق {match.matchPercent}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
                        <MixedTextRenderer text={match.text} />
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: DOCUMENT & FILE ANALYZER (PDF, Word, Excel, PowerPoint) */}
      {activeTab === 'doc_analyzer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upload & Config Column */}
          <section className="lg:col-span-5 rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-700" />
                <span>رفع وتحليل المستندات الدراسية</span>
              </h2>
              <p className="text-xs text-slate-900 mt-1">
                يدعم ملفات الوزارة والمذكرات بصيغ: <strong>PDF (.pdf)</strong> و{' '}
                <strong>Word (.docx)</strong> و <strong>Excel (.xlsx)</strong> و{' '}
                <strong>PowerPoint (.pptx)</strong> بحد أقصى 25 ميجابايت.
              </p>
            </div>

            <form onSubmit={handleAnalyzeDocument} className="space-y-4">
              <label className="block rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/60 hover:bg-blue-50 p-6 text-center cursor-pointer transition-colors">
                <Upload className="w-8 h-8 text-blue-700 mx-auto mb-2" />
                <div className="text-sm font-extrabold text-slate-900">
                  {selectedDocFile ? selectedDocFile.name : 'اضغط لاختيار ملف أو اسحبه هنا'}
                </div>
                <div className="text-xs text-slate-900 mt-1">
                  {selectedDocFile
                    ? `${(selectedDocFile.size / (1024 * 1024)).toFixed(2)} MB`
                    : 'PDF, DOCX, XLSX, PPTX'}
                </div>
                <input
                  type="file"
                  accept=".pdf,.docx,.xlsx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                  onChange={(e) => {
                    setDocError(null);
                    setSelectedDocFile(e.target.files?.[0] || null);
                  }}
                  className="sr-only"
                />
              </label>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800">وضع التحليل المطلوب</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'full', label: 'تحليل شامل + قوانين' },
                    { id: 'summary', label: 'تلخيص النقاط الأساسية' },
                    { id: 'structured', label: 'استخراج بيانات منظمة' },
                    { id: 'qa', label: 'سؤال وجواب من الملف' }
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setDocMode(mode.id as typeof docMode)}
                      className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        docMode === mode.id
                          ? 'bg-slate-100 text-slate-950 border-slate-300'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="doc-question-input" className="block text-xs font-bold text-slate-800">
                  سؤال محدد عن محتوى الملف (اختياري)
                </label>
                <textarea
                  id="doc-question-input"
                  rows={3}
                  value={docQuestion}
                  onChange={(e) => setDocQuestion(e.target.value)}
                  placeholder="مثال: استخرج جميع شروط تطبيق قاعدة لوبيتال أو لخّص مسائل الباب الثاني..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={docLoading || !selectedDocFile}
                className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-bold px-4 py-2.5 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {docLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري قراءة وتحليل المستند...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>تحليل المستند واستخراج البيانات</span>
                  </>
                )}
              </button>
            </form>

            {docError && (
              <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 text-xs text-rose-900 font-bold">
                {docError}
              </div>
            )}

            {analyzedDocs.length > 0 && (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="text-xs font-extrabold text-slate-900">
                  الملفات المحللة المحفوظة ({analyzedDocs.length})
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {analyzedDocs.map((doc, idx) => (
                    <button
                      key={`${doc.fileName}_${idx}`}
                      type="button"
                      onClick={() => setActiveDocAnalysis(doc)}
                      className={`w-full min-h-[40px] text-right px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                        activeDocAnalysis?.fileName === doc.fileName
                          ? 'bg-blue-50 border-blue-400 text-blue-950 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">{doc.fileName}</span>
                      <span className="text-[11px] font-mono text-slate-900 shrink-0">
                        {doc.subjectCode}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Analysis Results Column */}
          <section className="lg:col-span-7 rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-5">
            {!activeDocAnalysis ? (
              <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center p-6 text-slate-900 space-y-2">
                <FileText className="w-10 h-10 text-slate-800" />
                <p className="text-sm font-bold text-slate-800">
                  لم يتم تحليل أي مستند بعد
                </p>
                <p className="text-xs max-w-md leading-relaxed">
                  ارفع كتاب الوزارة أو مذكرة المراجعة بصيغة PDF أو Word أو Excel أو PowerPoint لعرض
                  ملخص النقاط، البيانات المنظمة، والقوانين، ثم تحويلها مباشرة إلى فلاش كارد واختبار.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      نتائج تحليل: {activeDocAnalysis.fileName}
                    </h3>
                    <div className="text-xs text-slate-900 mt-0.5">
                      المادة: {activeDocAnalysis.subjectCode} — الصيغة: {activeDocAnalysis.mimeType}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTransferDocToStudyGenerator(activeDocAnalysis)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>توليد ملخص واختبار وفلاش كارد</span>
                  </button>
                </div>

                {activeDocAnalysis.missingContextAlert && (
                  <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>{activeDocAnalysis.missingContextAlert}</span>
                  </div>
                )}

                {activeDocAnalysis.qaAnswer && (
                  <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 space-y-1.5">
                    <div className="text-xs font-extrabold text-blue-950">
                      الإجابة الموثّقة من المستند:
                    </div>
                    <div className="text-xs sm:text-sm text-slate-900 leading-relaxed">
                      <MixedTextRenderer text={activeDocAnalysis.qaAnswer} />
                    </div>
                  </div>
                )}

                {activeDocAnalysis.summaryPoints.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-slate-900">
                      أهم النقاط المستخلصة:
                    </div>
                    <ul className="space-y-2">
                      {activeDocAnalysis.summaryPoints.map((pt, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-xs text-slate-800 flex items-start gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">
                            <MixedTextRenderer text={pt} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeDocAnalysis.extractedFormulas.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-slate-900">
                      القوانين والمعادلات المستخرجة:
                    </div>
                    <div className="grid grid-cols-1 gap-2.5">
                      {activeDocAnalysis.extractedFormulas.map((formula, idx) => (
                        <div
                          key={idx}
                          data-printable-card="true"
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 avoid-page-break"
                        >
                          <div className="text-xs font-bold text-slate-900">
                            <MixedTextRenderer text={formula.title} inline />
                          </div>
                          <div className="bg-[#f4f6fa] rounded-lg border border-slate-200 p-2 overflow-x-auto">
                            <MathRenderer latex={formula.latex} block />
                          </div>
                          {formula.note && (
                            <p className="text-[11px] text-slate-900">
                              <MixedTextRenderer text={formula.note} inline />
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeDocAnalysis.structuredEntities.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-slate-900">
                      البيانات والجداول المنظمة:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeDocAnalysis.structuredEntities.map((ent, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs space-y-1"
                        >
                          <div className="text-[10px] font-bold text-cyan-800">{ent.category}</div>
                          <div className="font-extrabold text-slate-900">{ent.label}</div>
                          <div className="text-slate-700">
                            <MixedTextRenderer text={ent.value} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: EGYPTIAN PEDAGOGICAL STUDY PACK GENERATOR */}
      {activeTab === 'study_generator' && (
        <div className="space-y-6">
          <section className="rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-700" />
                <span>إعداد الملخصات والتدريبات والاختبارات (مواصفات الثانوية المصرية)</span>
              </h2>
              <p className="text-xs text-slate-900 mt-1">
                ينتج حقيبة دراسية متكاملة + إضافتها تلقائياً إلى بطاقات جيمناي نوتبوك للمراجعة.
              </p>
            </div>

            <form onSubmit={handleGenerateStudyPack} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label htmlFor="study-topic-input" className="block text-xs font-bold text-slate-800 mb-1">
                    عنوان الدرس أو المحور الدراسي
                  </label>
                  <input
                    id="study-topic-input"
                    type="text"
                    value={studyTopic}
                    onChange={(e) => setStudyTopic(e.target.value)}
                    placeholder="مثال: تطبيقات القيم العظمى والصغرى أو الحث الذاتي والمتبادل"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div className="flex items-end">
                  {activeDocAnalysis && (
                    <button
                      type="button"
                      onClick={() => handleTransferDocToStudyGenerator(activeDocAnalysis)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold text-slate-800 cursor-pointer"
                    >
                      استيراد من: {activeDocAnalysis.fileName.slice(0, 22)}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="study-context-input" className="block text-xs font-bold text-slate-800 mb-1">
                  محتوى الدرس / ملخص المصدر الرسمي المعتمد
                </label>
                <textarea
                  id="study-context-input"
                  rows={5}
                  value={studyContext}
                  onChange={(e) => setStudyContext(e.target.value)}
                  placeholder="الصق هنا نواتج التعلم، نص الدرس، أو استورده بنقرة واحدة من نتائج البحث الرسمي أو المستند المحلّل..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                disabled={packLoading || !studyTopic.trim() || !studyContext.trim()}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {packLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري إعداد الملخص والتدريبات والاختبار والفلاش كارد...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>توليد الحقيبة التعليمية + حفظ الفلاش كارد في نوتبوك</span>
                  </>
                )}
              </button>
            </form>

            {packError && (
              <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 text-xs text-rose-900 font-bold">
                {packError}
              </div>
            )}
          </section>

          {studyPack && (
            <div className="space-y-6">
              {/* Summary & Traps */}
              <section
                data-printable-card="true"
                className="rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-4 avoid-page-break"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <h3 className="text-base font-extrabold text-slate-900">
                    ملخص الدرس: <MixedTextRenderer text={studyPack.summary.title} inline />
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('flashcards_notebook')}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                    <span>فتح {studyPack.flashcards.length} بطاقات فلاش كارد في نوتبوك</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-emerald-900">الأفكار ونواتج التعلم الأساسية:</div>
                    {studyPack.summary.keyTakeaways.map((point, idx) => (
                      <div key={idx} className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-slate-900">
                        <MixedTextRenderer text={point} />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-amber-950">فخاخ الامتحانات الشائعة:</div>
                    {studyPack.summary.examTraps.map((trap, idx) => (
                      <div key={idx} className="rounded-lg bg-amber-50 border border-amber-300 p-2.5 text-xs text-amber-950">
                        <MixedTextRenderer text={trap} />
                      </div>
                    ))}
                  </div>
                </div>

                {studyPack.summary.formulas.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    {studyPack.summary.formulas.map((f, idx) => (
                      <div
                        key={idx}
                        data-printable-card="true"
                        className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5 avoid-page-break"
                      >
                        <div className="text-xs font-bold text-slate-900">
                          <MixedTextRenderer text={f.title} inline />
                        </div>
                        <div className="bg-[#f4f6fa] rounded-lg border border-slate-200 p-2 overflow-x-auto">
                          <MathRenderer latex={f.latex} block />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Guided Exercises */}
              <section className="rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-3">
                <h3 className="text-base font-extrabold text-slate-900">
                  التدريبات الموجّهة بالتلميحات المتدرجة ({studyPack.exercises.length})
                </h3>
                <div className="space-y-3">
                  {studyPack.exercises.map((ex, idx) => {
                    const step = revealedExerciseHints[idx] || 0;
                    return (
                      <div
                        key={idx}
                        data-printable-card="true"
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 avoid-page-break"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-blue-900">
                            تدريب {idx + 1} (مستوى {ex.difficulty})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedExerciseHints((prev) => ({
                                ...prev,
                                [idx]: Math.min(3, (prev[idx] || 0) + 1)
                              }))
                            }
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
                          >
                            {step === 0
                              ? 'إظهار التلميح الأول'
                              : step === 1
                                ? 'إظهار التلميح الثاني'
                                : step === 2
                                  ? 'إظهار الحل النهائي'
                                  : 'تم عرض الحل'}
                          </button>
                        </div>
                        <div className="text-sm font-bold text-slate-900 leading-relaxed">
                          <MixedTextRenderer text={ex.question} />
                        </div>
                        {step >= 1 && (
                          <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-950">
                            <strong>تلميح 1:</strong> <MixedTextRenderer text={ex.hint1} />
                          </div>
                        )}
                        {step >= 2 && (
                          <div className="rounded-lg bg-cyan-50 border border-cyan-200 p-2.5 text-xs text-cyan-950">
                            <strong>تلميح 2:</strong> <MixedTextRenderer text={ex.hint2} />
                          </div>
                        )}
                        {step >= 3 && (
                          <div className="rounded-lg bg-emerald-50 border border-emerald-300 p-2.5 text-xs text-emerald-950">
                            <strong>الحل النهائي:</strong> <MixedTextRenderer text={ex.finalAnswer} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Interactive Quiz */}
              <section className="rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-3">
                <h3 className="text-base font-extrabold text-slate-900">
                  اختبار تقييمي مطابق لنواتج التعلم ({studyPack.quizQuestions.length} أسئلة)
                </h3>
                <div className="space-y-4">
                  {studyPack.quizQuestions.map((q, qIdx) => {
                    const chosen = selectedQuizAnswers[qIdx];
                    const isAnswered = typeof chosen === 'number';
                    return (
                      <div
                        key={qIdx}
                        data-printable-card="true"
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 avoid-page-break"
                      >
                        <div className="text-[11px] font-bold text-slate-900">
                          ناتج التعلم: {q.learningOutcome}
                        </div>
                        <div className="text-sm font-extrabold text-slate-900 leading-relaxed">
                          {qIdx + 1}. <MixedTextRenderer text={q.questionText} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = chosen === optIdx;
                            const isCorrect = q.correctIndex === optIdx;
                            let btnStyle = 'bg-[#f4f6fa] border-slate-200 text-slate-900 hover:bg-slate-100';
                            if (isAnswered) {
                              if (isCorrect) {
                                btnStyle = 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold';
                              } else if (isSelected) {
                                btnStyle = 'bg-rose-100 border-rose-500 text-rose-950 font-bold';
                              }
                            }
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() =>
                                  setSelectedQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                                }
                                className={`min-h-[42px] text-right px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${btnStyle}`}
                              >
                                <MixedTextRenderer text={opt} />
                              </button>
                            );
                          })}
                        </div>
                        {isAnswered && (
                          <div className="rounded-lg bg-[#f4f6fa] border border-slate-200 p-3 text-xs text-slate-800 leading-relaxed">
                            <strong>التفسير التربوي:</strong> <MixedTextRenderer text={q.explanation} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: GEMINI NOTEBOOK INTERACTIVE FLASHCARDS */}
      {activeTab === 'flashcards_notebook' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Study Deck */}
          <section className="lg:col-span-7 rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-cyan-700" />
                  <span>بطاقات الاستذكار التفاعلية (Gemini Notebook Flashcards)</span>
                </h2>
                <p className="text-xs text-slate-900 mt-0.5">
                  انقر على البطاقة لقلبها بين السؤال والإجابة، وحدد مستوى إتقانك.
                </p>
              </div>
              <select
                aria-label="تصفية البطاقات حسب المادة"
                value={flashcardSubjectFilter}
                onChange={(e) => setFlashcardSubjectFilter(e.target.value as AssistantSubjectCode)}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900"
              >
                {ASSISTANT_SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nameAr}
                  </option>
                ))}
              </select>
            </div>

            {!currentCard ? (
              <div className="min-h-[260px] flex flex-col items-center justify-center text-center text-slate-900 space-y-2">
                <Layers className="w-9 h-9 text-slate-800" />
                <p className="text-sm font-bold text-slate-800">لا توجد بطاقات لهذه المادة بعد</p>
                <p className="text-xs">أضف بطاقة يدوياً من الجانب أو ولّد حزمة بطاقات من مستنداتك.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>
                    {currentCard.subjectNameAr} — <MixedTextRenderer text={currentCard.topic} inline />
                  </span>
                  <span className="font-mono tabular-nums">
                    {activeCardIndex + 1} / {filteredFlashcards.length}
                  </span>
                </div>

                {/* Flip Card Surface */}
                <div
                  role="button"
                  tabIndex={0}
                  data-printable-card="true"
                  onClick={() => setIsCardFlipped((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsCardFlipped((prev) => !prev);
                    }
                  }}
                  className={`min-h-[260px] rounded-2xl border-2 p-6 flex flex-col justify-between transition-colors cursor-pointer select-none avoid-page-break ${
                    isCardFlipped
                      ? 'bg-emerald-100 border-emerald-300 text-slate-950'
                      : 'bg-slate-100 border-slate-300 text-slate-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className={isCardFlipped ? 'text-emerald-950' : 'text-cyan-950'}>
                      {isCardFlipped ? 'الظهر — الإجابة النموذجية' : 'الوجه — سؤال المفهوم'}
                    </span>
                    <span className="flex items-center gap-1 text-slate-900">
                      <FlipHorizontal2 className="w-4 h-4" />
                      <span>انقر للقلب</span>
                    </span>
                  </div>

                  <div className="my-auto py-4 text-center space-y-3">
                    <div className="text-base sm:text-lg font-extrabold leading-relaxed text-slate-950">
                      <MixedTextRenderer text={isCardFlipped ? currentCard.back : currentCard.front} />
                    </div>

                    {isCardFlipped && currentCard.formulaLatex && (
                      <div className="rounded-xl bg-[#f4f6fa] text-slate-900 p-3 overflow-x-auto">
                        <MathRenderer latex={currentCard.formulaLatex} block />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-900">
                    <span>{currentCard.sourceLabel || 'جيمناي نوتبوك'}</span>
                    <span>
                      الحالة: {currentCard.masteryStatus === 'mastered' ? 'متقنة' : 'قيد المراجعة'}
                    </span>
                  </div>
                </div>

                {showCardHint && (
                  <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950">
                    <strong>تلميح المذاكرة:</strong> <MixedTextRenderer text={currentCard.hint} />
                  </div>
                )}

                {/* Deck Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCardIndex((idx) =>
                          idx <= 0 ? filteredFlashcards.length - 1 : idx - 1
                        );
                        setIsCardFlipped(false);
                        setShowCardHint(false);
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span>السابقة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCardIndex((idx) =>
                          idx >= filteredFlashcards.length - 1 ? 0 : idx + 1
                        );
                        setIsCardFlipped(false);
                        setShowCardHint(false);
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>التالية</span>
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCardHint((prev) => !prev)}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>تلميح</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleMastery(currentCard.id)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        currentCard.masteryStatus === 'mastered'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {currentCard.masteryStatus === 'mastered' ? 'متقنة ✓' : 'تحديد كمتقنة'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCard(currentCard.id)}
                      aria-label="حذف البطاقة"
                      className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Add Custom Flashcard Panel */}
          <section className="lg:col-span-5 rounded-2xl bg-[#f4f6fa] border border-slate-200 p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-700" />
                <span>إضافة بطاقة فلاش كارد جديدة يدوياً</span>
              </h3>
              <p className="text-xs text-slate-900 mt-1">
                تُحفظ تلقائياً في متصفحك وتُدرج ضمن ملف النسخ الاحتياطي JSON.
              </p>
            </div>

            <form onSubmit={handleAddManualCard} className="space-y-3">
              <div>
                <label htmlFor="fc-front-input" className="block text-xs font-bold text-slate-800 mb-1">
                  وجه البطاقة (السؤال أو المفهوم)
                </label>
                <textarea
                  id="fc-front-input"
                  rows={2}
                  value={newCardFront}
                  onChange={(e) => setNewCardFront(e.target.value)}
                  placeholder="مثال: متى تنعدم عجلة جسم يتحرك في خط مستقيم؟"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="fc-back-input" className="block text-xs font-bold text-slate-800 mb-1">
                  ظهر البطاقة (الإجابة الدقيقة)
                </label>
                <textarea
                  id="fc-back-input"
                  rows={3}
                  value={newCardBack}
                  onChange={(e) => setNewCardBack(e.target.value)}
                  placeholder="عندما تصل السرعة إلى قيمتها القصوى أو تتحرك بسرعة منتظمة حيث $a = \\frac{dv}{dt} = 0$."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="fc-hint-input" className="block text-xs font-bold text-slate-800 mb-1">
                  تلميح التذكر (اختياري)
                </label>
                <input
                  id="fc-hint-input"
                  type="text"
                  value={newCardHint}
                  onChange={(e) => setNewCardHint(e.target.value)}
                  placeholder="مثال: اشتقاق دالة السرعة بالنسبة للزمن"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="fc-latex-input" className="block text-xs font-bold text-slate-800 mb-1">
                  صيغة LaTeX منفصلة (اختياري)
                </label>
                <input
                  id="fc-latex-input"
                  type="text"
                  dir="ltr"
                  value={newCardLatex}
                  onChange={(e) => setNewCardLatex(e.target.value)}
                  placeholder="a = \frac{dv}{dt} = v\frac{dv}{dx}"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={!newCardFront.trim() || !newCardBack.trim()}
                className="w-full min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-300/80 disabled:bg-slate-300 text-slate-950 text-xs font-bold px-4 py-2 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>حفظ البطاقة في نوتبوك</span>
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};
