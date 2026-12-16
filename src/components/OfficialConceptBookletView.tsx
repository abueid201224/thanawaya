import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  Copy,
  Check,
  Bookmark,
  Download,
  Highlighter,
  StickyNote,
  FileText,
  Grid,
  Eye,
  EyeOff,
  CheckCircle2,
  RotateCcw,
  Plus,
  Pencil,
  Trash2,
  Lightbulb
} from 'lucide-react';
import { MathRenderer, MixedTextRenderer } from './MathRenderer';
import { ConceptBookletPdfViewer } from './ConceptBookletPdfViewer';
import { BookletPrintModal } from './BookletPrintModal';
import { BookletStandardPrintDocument, PrintSettings } from './BookletStandardPrintDocument';
import { INITIAL_BOOKLET_ANNOTATIONS } from '../data/conceptBookletPages';
import { HighlightAnnotation, StickyNoteAnnotation } from '../types/bookletAnnotations';
import { documentExportService } from '../services/documentExportService';
import {
  CONCEPT_NOTE_CATEGORY_LABELS,
  ConceptCardNote,
  ConceptCardState,
  ConceptMasteryStatus,
  ConceptNoteCategory,
  conceptBookletNotesService
} from '../services/conceptBookletNotesService';

export interface ConceptEntry {
  id: string;
  subjectCode: 'CALCULUS' | 'ALGEBRA' | 'SOLID_GEO' | 'STATICS' | 'DYNAMICS';
  subjectNameAr: string;
  chapter: string;
  title: string;
  latexFormula: string;
  explanation: string;
  examFrequency: string;
  examTip: string;
  isComplexFormula?: boolean;
}

type CardInspectorTab = 'explanation' | 'tips' | 'notes';
type QuickFilterMode = 'all' | 'bookmarked' | 'with_notes' | 'needs_review';

const CONCEPTS_BANK: ConceptEntry[] = [
  // CALCULUS
  {
    id: 'conc_calc_1',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    chapter: 'اشتقاق الدوال المثلثية والمشتقات العليا',
    title: 'مشتقات الدوال المثلثية والقواطع',
    latexFormula:
      '\\frac{d}{dx}(\\tan u) = \\sec^2 u \\cdot \\frac{du}{dx}, \\quad \\frac{d}{dx}(\\sec u) = \\sec u \\tan u \\cdot \\frac{du}{dx}',
    explanation:
      'تذكر دائماً ضرب الناتج في مشتقة الزاوية du/dx. وإذا كانت الدالة تبدأ بحرف التاء (جتا، ظتا، قتا) فإن مشتقتها سالبة.',
    examFrequency: 'أساسي في السؤال 1 أو 2 بكل الامتحانات',
    examTip:
      'في حالة المشتقات العليا للظا أو القا، استخدم المتطابقة: $\\sec^2 u = 1 + \\tan^2 u$ لتبسيط الناتج.',
    isComplexFormula: true
  },
  {
    id: 'conc_calc_2',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    chapter: 'تطبيقات القيم العظمى والصغرى',
    title: 'تحديد فترات التزايد والتناقص والنقاط الحرجة',
    latexFormula:
      "f'(x) = 0 \\quad \\text{أو} \\quad f'(x) \\text{ غير معرفة بشرط } x \\in \\text{مجال } f",
    explanation:
      'النقطة الحرجة تتطلب أولاً أن تنتمي إلى مجال الدالة الأصلي. فحص الإشارة على خط أعداد المشتقة الأولى يحدد العظمى والصغرى.',
    examFrequency: 'مسألة مقالية مؤكدة (3 درجات)',
    examTip:
      'فخ امتحاني: لا تنسَ فحص أطراف الفترة المغلقة $[a, b]$ عند طلب القيم القصوى المطلقة.'
  },
  {
    id: 'conc_calc_3',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    chapter: 'التكامل المحدد والمساحات والحجوم',
    title: 'حجم الجسم الدوراني حول محور السينات والصادات',
    latexFormula:
      'V_x = \\pi \\int_{a}^{b} [y_1^2 - y_2^2] \\, dx, \\qquad V_y = \\pi \\int_{c}^{d} [x_1^2 - x_2^2] \\, dy',
    explanation:
      'الحجم الدوراني يتطلب ضرب التكامل في الثابت $\\pi$. تأكد من تربيع كل دالة على حدة وليس تربيع الفرق بينهما.',
    examFrequency: 'امتحانات 2021، 2022، 2024 دور أول',
    examTip:
      'خطأ شائع: نسيان معامل $\\pi$ في بداية القانون يضيع درجة السؤال في نموذج الإجابة.',
    isComplexFormula: true
  },
  // STATICS
  {
    id: 'conc_stat_1',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    chapter: 'الاحتكاك والاتزان على مستوى مائل',
    title: 'قوة الاحتكاك النهائي وشروط وشك الانزلاق',
    latexFormula:
      'F_s = \\mu_s R, \\quad \\lambda = \\text{زاوية الاحتكاك}, \\quad \\mu_s = \\tan \\lambda',
    explanation:
      'إذا كان الجسم متزناً على وشك الانزلاق تحت تأثير وزنه فقط على مستوى مائل فإن زاوية ميل المستوى $\\theta = \\lambda$.',
    examFrequency: 'تكرر في جميع امتحانات الثانوية العامة دون استثناء',
    examTip:
      'قوة الاحتكاك $F$ تكون دائماً في عكس اتجاه الحركة المحتملة أو وشك الحركة.'
  },
  {
    id: 'conc_stat_2',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    chapter: 'العزوم في المستوى والفراغ',
    title: 'عزم قوة حول نقطة باستخدام الضرب الاتجاهي',
    latexFormula:
      '\\vec{M}_O = \\vec{r} \\times \\vec{F} = \\begin{vmatrix} \\hat{i} & \\hat{j} & \\hat{k} \\\\ x & y & z \\\\ F_x & F_y & F_z \\end{vmatrix}',
    explanation:
      'متجه الموضع $\\vec{r}$ يبدأ من النقطة المراد أخذ العزم حولها إلى أي نقطة تقع على خط عمل القوة (نقطة التأثير - نقطة العزم).',
    examFrequency: 'امتحانات 2022، 2023، 2025 تجريبي',
    examTip:
      'طول العمود الساقط من النقطة على خط عمل القوة = $|\\vec{M}_O| / |\\vec{F}|$.',
    isComplexFormula: true
  },
  {
    id: 'conc_stat_3',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    chapter: 'مركز الثقل وطريقة الكتل السالبة',
    title: 'إحداثيات مركز الثقل لمجموعة كتل نقطية وصفائح',
    latexFormula:
      'X_{G} = \\frac{\\sum m_i x_i}{\\sum m_i}, \\qquad Y_{G} = \\frac{\\sum m_i y_i}{\\sum m_i}',
    explanation:
      'عند اقتطاع جزء من صفيحة منتظمة (مثل قرص أو مربع)، تعامل مساحة الجزء المقتطع ككتلة سالبة في المعادلة.',
    examFrequency: 'مسألة ثابتة في نهاية ورقة الاستاتيكا',
    examTip:
      'اختر نقطة الأصل (0, 0) عند أحد رؤوس الصفيحة لتسهيل حساب الإحداثيات الموجبة.',
    isComplexFormula: true
  },
  // DYNAMICS
  {
    id: 'conc_dyn_1',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    chapter: 'تفاضل وتكامل الدوال المتجهة',
    title: 'العجلة كدالة في الموضع أو الزمن',
    latexFormula:
      'a = \\frac{dv}{dt}, \\qquad a = v \\frac{dv}{dx} \\quad (\\text{عندما تكون السرعة دالة في } x)',
    explanation:
      'عندما تعطى السرعة $v$ كدالة في المسافة $x$، يجب استخدام الصورة $a = v \\frac{dv}{dx}$ وليس التفاضل بالنسبة للزمن مباشرة.',
    examFrequency: 'امتحانات 2021 دور أول، 2023 دور ثان، 2024 دور أول',
    examTip:
      'التكامل المماثل: $\\int_{x_0}^{x} a \\, dx = \\int_{v_0}^{v} v \\, dv = \\frac{1}{2}(v^2 - v_0^2)$.',
    isComplexFormula: true
  },
  {
    id: 'conc_dyn_2',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    chapter: 'قوانين نيوتن وحركة المصاعد والبكرات',
    title: 'الوزن الظاهري وضغط الجسم على أرضية المصعد',
    latexFormula:
      'N = m(g + a) \\quad (\\text{صاعد بعجلة }), \\qquad N = m(g - a) \\quad (\\text{هابط بعجلة })',
    explanation:
      'إذا كان الوزن الظاهري $N > mg$ فالحركة صاعدة بتسارع أو هابطة بتقصير. انتبه إلى ضبط وحدات الكتلة (كجم) والعجلة ($m/s^2$).',
    examFrequency: 'تكرر بنسبة 100% في جميع دورات الامتحانات',
    examTip:
      'إذا كان المطلوب قراءة الميزان بالثقل كيلوجرام (ث.كجم): اقسم الناتج بالنيوتن على 9.8.'
  },
  // ALGEBRA & SOLID GEOMETRY
  {
    id: 'conc_alg_1',
    subjectCode: 'ALGEBRA',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    chapter: 'الأعداد المركبة والجذور التكعيبية للواحد',
    title: 'خواص الجذور التكعيبية للواحد الصحيح (أوميجا)',
    latexFormula:
      '1 + \\omega + \\omega^2 = 0, \\quad \\omega^3 = 1, \\quad \\omega - \\omega^2 = \\pm \\sqrt{3}i',
    explanation:
      'أي مجموع لحدين يساوي سالب الحد الثالث: $1 + \\omega = -\\omega^2$. واستخدم $\\omega^4 = \\omega$ و $\\omega^5 = \\omega^2$.',
    examFrequency: 'امتحانات 2021، 2023، 2024 دور أول',
    examTip:
      'في الكسور المتماثلة، اضرب الحد المطلق في البسط في $\\omega^3$ لأخذ عامل مشترك والاختصار السريع.'
  },
  {
    id: 'conc_geo_1',
    subjectCode: 'SOLID_GEO',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    chapter: 'معادلة الخط المستقيم والمستوى في الفراغ',
    title: 'معادلة المستوى والبعد العمودي لنقطة عن مستوى',
    latexFormula:
      '\\vec{n} \\cdot \\vec{r} = \\vec{n} \\cdot \\vec{A} = d, \\qquad D = \\frac{|a x_1 + b y_1 + c z_1 + d|}{\\sqrt{a^2 + b^2 + c^2}}',
    explanation:
      '$\\vec{n} = (a, b, c)$ هو متجه الاتجاه العمودي على المستوى. البعد $D$ يعطي دائماً قيمة موجبة بفضل القيمة المطلقة.',
    examFrequency: 'مسألة مقالية أو بابل شيت مؤكدة في كل نموذج',
    examTip:
      'لإيجاد قياس الزاوية بين مستقيم ومستوى: استخدم قانون الجيب $\\sin\\theta = \\frac{|\\vec{d} \\cdot \\vec{n}|}{|\\vec{d}| |\\vec{n}|}$.',
    isComplexFormula: true
  }
];

export const OfficialConceptBookletView: React.FC = () => {
  const [displayMode, setDisplayMode] = useState<'cards' | 'pdf_overlay'>('cards');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [quickFilter, setQuickFilter] = useState<QuickFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Interactive recall & per-card inspector state
  const [globalRecallMode, setGlobalRecallMode] = useState<boolean>(false);
  const [revealedCardIds, setRevealedCardIds] = useState<Record<string, boolean>>({});
  const [cardActiveTab, setCardActiveTab] = useState<Record<string, CardInspectorTab>>({});
  const [spotlightConceptId, setSpotlightConceptId] = useState<string | null>(null);

  // Persistent personal notes & card bookmarks/mastery
  const [allNotes, setAllNotes] = useState<ConceptCardNote[]>(() =>
    conceptBookletNotesService.getAllNotes()
  );
  const [cardState, setCardState] = useState<ConceptCardState>(() =>
    conceptBookletNotesService.getCardState()
  );

  // Per-card inline note editor state
  const [noteDraftText, setNoteDraftText] = useState<Record<string, string>>({});
  const [noteDraftCategory, setNoteDraftCategory] = useState<Record<string, ConceptNoteCategory>>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteContent, setEditNoteContent] = useState<string>('');
  const [editNoteCategory, setEditNoteCategory] = useState<ConceptNoteCategory>('quick_note');
  const [noteFeedbackByCard, setNoteFeedbackByCard] = useState<Record<string, string>>({});

  // Print Utility State
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [activePageForPrint, setActivePageForPrint] = useState<number>(4);
  const [printSettings, setPrintSettings] = useState<PrintSettings>({
    scope: 'all',
    currentPageNumber: 4,
    includeHighlights: true,
    includeStickyNotes: true,
    includeStudentInfo: true,
    studentName: '',
    seatingNumber: '',
    schoolName: '',
    includeOfficialSeal: true
  });

  const getStoredAnnotations = (): {
    highlights: HighlightAnnotation[];
    stickyNotes: StickyNoteAnnotation[];
  } => {
    try {
      const saved = localStorage.getItem('thanaweya_booklet_annotations_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          highlights: parsed.highlights || INITIAL_BOOKLET_ANNOTATIONS.highlights,
          stickyNotes: parsed.stickyNotes || INITIAL_BOOKLET_ANNOTATIONS.stickyNotes
        };
      }
    } catch (e) {
      console.error('Error reading booklet annotations:', e);
    }
    return INITIAL_BOOKLET_ANNOTATIONS;
  };

  React.useEffect(() => {
    const handleOpenPrint = () => {
      handleOpenPrintModal(displayMode === 'cards' ? 'cards' : 'all');
    };
    const handleClose = () => {
      setIsPrintModalOpen(false);
    };

    window.addEventListener('open-booklet-print-modal', handleOpenPrint);
    window.addEventListener('close-all-modals', handleClose);
    return () => {
      window.removeEventListener('open-booklet-print-modal', handleOpenPrint);
      window.removeEventListener('close-all-modals', handleClose);
    };
  }, [displayMode]);

  const handleOpenPrintModal = (targetScope: PrintSettings['scope'] = 'all', pageNum: number = 4) => {
    setActivePageForPrint(pageNum);
    setPrintSettings((prev) => ({
      ...prev,
      scope: targetScope,
      currentPageNumber: pageNum
    }));
    setIsPrintModalOpen(true);
  };

  const handleConfirmPrint = (newSettings: PrintSettings, mode?: 'pdf_download' | 'print') => {
    setPrintSettings(newSettings);
    setIsPrintModalOpen(false);

    if (mode === 'pdf_download') {
      setTimeout(async () => {
        const container = document.querySelector('.booklet-print-container') as HTMLElement;
        if (container) {
          const prevDisplay = container.style.display;
          const prevVis = container.style.visibility;
          container.style.display = 'block';
          container.style.visibility = 'visible';

          await documentExportService.exportElementToPdf(
            container,
            newSettings.scope === 'cards'
              ? 'official_concept_cards_with_notes.pdf'
              : `official_concept_booklet_page_${newSettings.currentPageNumber}.pdf`,
            { title: 'كتيب المفاهيم الرسمي A4', scale: 2 }
          );

          container.style.display = prevDisplay;
          container.style.visibility = prevVis;
        } else {
          window.print();
        }
      }, 200);
    } else {
      setTimeout(() => {
        window.print();
      }, 150);
    }
  };

  const handleCopyFormula = (id: string, formula: string) => {
    navigator.clipboard.writeText(formula);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleToggleBookmark = (id: string) => {
    const res = conceptBookletNotesService.toggleBookmark(id);
    if (res.ok && res.data) {
      setCardState(res.data);
      if (spotlightConceptId === id && !res.data.bookmarkedIds.includes(id)) {
        setSpotlightConceptId(null);
      }
    }
  };

  const handleBookmarkComplexFormulas = () => {
    const complexIds = CONCEPTS_BANK.filter((c) => c.isComplexFormula).map((c) => c.id);
    const res = conceptBookletNotesService.bookmarkMany(complexIds);
    if (res.ok && res.data) {
      setCardState(res.data);
      if (!spotlightConceptId && complexIds.length > 0) {
        setSpotlightConceptId(complexIds[0]);
      }
    }
  };

  const handleSetMastery = (id: string, target: ConceptMasteryStatus) => {
    const current = cardState.masteryMap[id];
    const nextVal = current === target ? null : target;
    const res = conceptBookletNotesService.setMastery(id, nextVal);
    if (res.ok && res.data) {
      setCardState(res.data);
    }
  };

  const handleToggleGlobalRecall = () => {
    const next = !globalRecallMode;
    setGlobalRecallMode(next);
    setRevealedCardIds({});
  };

  const handleAddNote = (conceptId: string) => {
    const text = noteDraftText[conceptId] || '';
    const category = noteDraftCategory[conceptId] || 'quick_note';
    const res = conceptBookletNotesService.addNote({
      conceptId,
      category,
      content: text
    });
    if (!res.ok) {
      setNoteFeedbackByCard((prev) => ({
        ...prev,
        [conceptId]: res.error || 'تعذر حفظ الملاحظة.'
      }));
      return;
    }
    setAllNotes(conceptBookletNotesService.getAllNotes());
    setNoteDraftText((prev) => ({ ...prev, [conceptId]: '' }));
    setNoteFeedbackByCard((prev) => ({ ...prev, [conceptId]: 'تم الحفظ' }));
    setTimeout(() => {
      setNoteFeedbackByCard((prev) => ({ ...prev, [conceptId]: '' }));
    }, 2500);
  };

  const handleSaveEditNote = (conceptId: string, noteId: string) => {
    const res = conceptBookletNotesService.updateNote({
      noteId,
      category: editNoteCategory,
      content: editNoteContent
    });
    if (!res.ok) {
      setNoteFeedbackByCard((prev) => ({
        ...prev,
        [conceptId]: res.error || 'تعذر تحديث الملاحظة.'
      }));
      return;
    }
    setAllNotes(conceptBookletNotesService.getAllNotes());
    setEditingNoteId(null);
    setEditNoteContent('');
    setNoteFeedbackByCard((prev) => ({ ...prev, [conceptId]: 'تم التحديث' }));
    setTimeout(() => {
      setNoteFeedbackByCard((prev) => ({ ...prev, [conceptId]: '' }));
    }, 2500);
  };

  const handleDeleteNote = (conceptId: string, noteId: string) => {
    const res = conceptBookletNotesService.deleteNote(noteId);
    if (res.ok) {
      setAllNotes(conceptBookletNotesService.getAllNotes());
      if (editingNoteId === noteId) {
        setEditingNoteId(null);
      }
      setNoteFeedbackByCard((prev) => ({ ...prev, [conceptId]: 'تم الحذف' }));
      setTimeout(() => {
        setNoteFeedbackByCard((prev) => ({ ...prev, [conceptId]: '' }));
      }, 2000);
    }
  };

  const notesByConcept = useMemo(() => {
    const map = new Map<string, ConceptCardNote[]>();
    for (const note of allNotes) {
      const list = map.get(note.conceptId) || [];
      list.push(note);
      map.set(note.conceptId, list);
    }
    return map;
  }, [allNotes]);

  const filteredConcepts = useMemo(() => {
    return CONCEPTS_BANK.filter((c) => {
      const matchesSubject = selectedSubject === 'ALL' || c.subjectCode === selectedSubject;
      if (!matchesSubject) return false;

      if (quickFilter === 'bookmarked' && !cardState.bookmarkedIds.includes(c.id)) {
        return false;
      }
      if (quickFilter === 'with_notes' && (notesByConcept.get(c.id)?.length || 0) === 0) {
        return false;
      }
      if (quickFilter === 'needs_review' && cardState.masteryMap[c.id] !== 'needs_review') {
        return false;
      }

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;

      const cardNotesText = (notesByConcept.get(c.id) || [])
        .map((n) => n.content.toLowerCase())
        .join(' ');

      return (
        c.title.toLowerCase().includes(q) ||
        c.explanation.toLowerCase().includes(q) ||
        c.chapter.toLowerCase().includes(q) ||
        c.latexFormula.toLowerCase().includes(q) ||
        cardNotesText.includes(q)
      );
    });
  }, [selectedSubject, quickFilter, searchQuery, cardState, notesByConcept]);

  const masteredCount = useMemo(
    () =>
      CONCEPTS_BANK.filter((c) => cardState.masteryMap[c.id] === 'mastered').length,
    [cardState]
  );

  return (
    <div className="space-y-6">
      <div className="no-print space-y-6">
        {/* Top Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-emerald-950/70 via-slate-900 to-blue-950/70 border border-emerald-800/40 p-6 lg:p-7 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold text-emerald-300 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>كتيب المفاهيم الرسمي التفاعلي لوزارة التربية والتعليم</span>
              </div>
              <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
                القوانين والمتطابقات الرسمية والبطاقات التفاعلية
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                مرجع شامل مصنف حسب فروع الرياضيات الأربعة مع وضع اختبار الحفظ الذاتي وتدوين ملاحظاتك الشخصية مباشرة على كل بطاقة قانون.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {displayMode === 'cards' ? (
                <button
                  type="button"
                  onClick={() => handleOpenPrintModal('cards')}
                  className="min-h-[42px] bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shadow-lg shadow-emerald-600/25"
                  title="طباعة أو تصدير البطاقات وملاحظاتك الشخصية إلى PDF (Ctrl+P)"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير البطاقات وملاحظاتي (PDF)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenPrintModal('all')}
                  className="min-h-[42px] bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shadow-lg shadow-emerald-600/25"
                  title="تصدير الكتيب بالكامل إلى PDF أو الطباعة المعيارية A4 (Ctrl+P)"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير الكتيب كاملاً (PDF)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleOpenPrintModal('current', 4)}
                className="min-h-[42px] bg-slate-950 hover:bg-slate-800 text-slate-200 hover:text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-800 whitespace-nowrap"
                title="تصدير الصفحة الحالية إلى PDF أو طباعتها"
              >
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>طباعة صفحة الكتيب الحالية</span>
              </button>
            </div>
          </div>
        </div>

        {/* View Mode Switcher Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800/80">
            <button
              type="button"
              onClick={() => setDisplayMode('cards')}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                displayMode === 'cards'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>البطاقات التفاعلية وملاحظاتي</span>
            </button>

            <button
              type="button"
              onClick={() => setDisplayMode('pdf_overlay')}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                displayMode === 'pdf_overlay'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>وثيقة الكتيب الرسمي A4 (تظليل وملصقات)</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300 px-3 py-1 tabular-nums">
            <StickyNote className="w-4 h-4 text-amber-400 shrink-0" />
            <span>ملاحظاتك: {allNotes.length}</span>
            <span className="text-slate-600">·</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              متقن: {masteredCount}/{CONCEPTS_BANK.length}
            </span>
          </div>
        </div>

        {/* PDF DOCUMENT VIEWER WITH ANNOTATION OVERLAY */}
        {displayMode === 'pdf_overlay' && (
          <ConceptBookletPdfViewer
            onOpenPrintModal={(page) => handleOpenPrintModal('current', page)}
          />
        )}

        {/* INTERACTIVE CARDS AND PERSONAL NOTES MODE */}
        {displayMode === 'cards' && (
          <>
            {/* Interactive Toolbar: Subject Tabs + Quick Filter + Recall Toggle + Search */}
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3 text-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                {/* Subject Filter */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                  {[
                    { code: 'ALL', label: 'جميع القوانين' },
                    { code: 'CALCULUS', label: 'التفاضل والتكامل' },
                    { code: 'STATICS', label: 'الاستاتيكا' },
                    { code: 'DYNAMICS', label: 'الديناميكا' },
                    { code: 'ALGEBRA', label: 'الجبر' },
                    { code: 'SOLID_GEO', label: 'الهندسة الفراغية' }
                  ].map((tab) => {
                    const count =
                      tab.code === 'ALL'
                        ? CONCEPTS_BANK.length
                        : CONCEPTS_BANK.filter((c) => c.subjectCode === tab.code).length;
                    return (
                      <button
                        key={tab.code}
                        type="button"
                        onClick={() => setSelectedSubject(tab.code)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap font-bold tabular-nums ${
                          selectedSubject === tab.code
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
                        }`}
                      >
                        {tab.label} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Search Input */}
                <div className="relative min-w-[260px]">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                  <input
                    id="contextual-search-input"
                    data-search-input="true"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث في القوانين أو في ملاحظاتك... (Ctrl+F)"
                    title="البحث السريع في القوانين والملاحظات (Ctrl+F)"
                    className="w-full min-h-[40px] bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Secondary Bar: Quick Filters & Active Recall Self-Quiz Mode */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: 'عرض الكل' },
                      {
                        id: 'bookmarked',
                        label: `المفضلة (${cardState.bookmarkedIds.length})`
                      },
                      {
                        id: 'with_notes',
                        label: `بها ملاحظاتي (${
                          CONCEPTS_BANK.filter(
                            (c) => (notesByConcept.get(c.id)?.length || 0) > 0
                          ).length
                        })`
                      },
                      {
                        id: 'needs_review',
                        label: `تحتاج مراجعة (${
                          CONCEPTS_BANK.filter(
                            (c) => cardState.masteryMap[c.id] === 'needs_review'
                          ).length
                        })`
                      }
                    ] as Array<{ id: QuickFilterMode; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setQuickFilter(f.id)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border font-semibold whitespace-nowrap cursor-pointer tabular-nums transition-colors ${
                        quickFilter === f.id
                          ? 'bg-blue-600/25 border-blue-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleToggleGlobalRecall}
                  className={`min-h-[40px] px-4 py-2 rounded-xl border font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
                    globalRecallMode
                      ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                      : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-amber-500/50'
                  }`}
                >
                  {globalRecallMode ? (
                    <>
                      <Eye className="w-4 h-4 text-amber-300" />
                      <span>إظهار جميع الصيغ</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4 text-amber-300" />
                      <span>اختبر حفظك للقوانين (إخفاء الصيغ)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Instant Quick-Access Dock for Bookmarked Complex Equations */}
            {(() => {
              const bookmarkedConcepts = CONCEPTS_BANK.filter((c) =>
                cardState.bookmarkedIds.includes(c.id)
              );
              const complexMissingCount = CONCEPTS_BANK.filter(
                (c) => c.isComplexFormula && !cardState.bookmarkedIds.includes(c.id)
              ).length;
              const spotlightConcept = bookmarkedConcepts.find(
                (c) => c.id === spotlightConceptId
              );

              return (
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-bold text-slate-100">
                      <Bookmark className="w-4 h-4 text-amber-400" />
                      <span>الوصول الفوري للمعادلات المحفوظة ({bookmarkedConcepts.length})</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {complexMissingCount > 0 && (
                        <button
                          type="button"
                          onClick={handleBookmarkComplexFormulas}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 font-bold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          حفظ المعادلات المعقدة تلقائياً ({complexMissingCount})
                        </button>
                      )}
                      {bookmarkedConcepts.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQuickFilter((prev) =>
                              prev === 'bookmarked' ? 'all' : 'bookmarked'
                            )
                          }
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer whitespace-nowrap"
                        >
                          {quickFilter === 'bookmarked' ? 'إظهار جميع البطاقات' : 'عرض المحفوظة فقط'}
                        </button>
                      )}
                    </div>
                  </div>

                  {bookmarkedConcepts.length === 0 ? (
                    <p className="text-slate-400">
                      اضغط على زر «حفظ سريع» في أي بطاقة معادلة معقدة للوصول الفوري إليها من هذا الشريط في أي وقت.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {bookmarkedConcepts.map((bc) => {
                        const isSpotlit = spotlightConceptId === bc.id;
                        return (
                          <button
                            key={bc.id}
                            type="button"
                            onClick={() =>
                              setSpotlightConceptId((prev) => (prev === bc.id ? null : bc.id))
                            }
                            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-right font-bold cursor-pointer transition-colors flex items-center gap-2 ${
                              isSpotlit
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-amber-500/50'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5 shrink-0" />
                            <span>{bc.title}</span>
                            <span
                              className={`text-[11px] font-medium ${
                                isSpotlit ? 'text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              · {bc.subjectNameAr}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {spotlightConcept && (
                    <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-amber-300 font-semibold">
                            معاينة فورية · {spotlightConcept.subjectNameAr} · {spotlightConcept.chapter}
                          </div>
                          <div className="text-sm font-bold text-white mt-0.5">
                            {spotlightConcept.title}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyFormula(spotlightConcept.id, spotlightConcept.latexFormula)
                            }
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:text-white font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            {copiedId === spotlightConcept.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span>تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ المعادلة</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBookmark(spotlightConcept.id)}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-rose-300 hover:bg-slate-800 font-bold cursor-pointer whitespace-nowrap"
                          >
                            إزالة من المحفوظات
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-center overflow-x-auto">
                        <MathRenderer
                          latex={spotlightConcept.latexFormula}
                          block={true}
                          className="text-base sm:text-lg text-emerald-300 font-bold"
                        />
                      </div>

                      <div className="text-xs text-slate-300 leading-relaxed">
                        <MixedTextRenderer text={spotlightConcept.examTip} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Interactive Concepts Grid Cards */}
            {filteredConcepts.length === 0 ? (
              <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2 text-slate-300">
                <div className="font-bold text-base text-white">
                  لا توجد بطاقات مطابقة للتصفية الحالية
                </div>
                <p className="text-xs text-slate-400">
                  جرّب مسح نص البحث أو العودة إلى «عرض الكل».
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 printable-content">
                {filteredConcepts.map((item) => {
                  const isBookmarked = cardState.bookmarkedIds.includes(item.id);
                  const isCopied = copiedId === item.id;
                  const mastery = cardState.masteryMap[item.id];
                  const cardNotes = notesByConcept.get(item.id) || [];
                  const activeTab: CardInspectorTab = cardActiveTab[item.id] || 'explanation';
                  const isFormulaHidden =
                    globalRecallMode ? !revealedCardIds[item.id] : revealedCardIds[item.id] === false;

                  return (
                    <div
                      key={item.id}
                      className={`p-5 rounded-2xl bg-slate-900 border transition-all space-y-4 shadow-xl flex flex-col justify-between ${
                        mastery === 'mastered'
                          ? 'border-emerald-700/60'
                          : mastery === 'needs_review'
                          ? 'border-amber-600/60'
                          : 'border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-4">
                        {/* Header row: clean unboxed metadata + action toolbar */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="text-xs text-slate-400 font-medium flex flex-wrap items-center gap-1.5">
                              <span className="text-emerald-400 font-bold">
                                {item.subjectNameAr}
                              </span>
                              <span>·</span>
                              <span className="truncate">{item.chapter}</span>
                            </div>
                            <h4 className="text-base font-bold text-white leading-snug">
                              {item.title}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1.5 no-print shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleBookmark(item.id)}
                              title={isBookmarked ? 'إزالة من الوصول السريع' : 'حفظ سريع للمعادلة'}
                              aria-label={isBookmarked ? 'إزالة من الوصول السريع' : 'حفظ سريع للمعادلة'}
                              className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                                isBookmarked
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                                  : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-amber-500/50 hover:text-amber-200'
                              }`}
                            >
                              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-300' : ''}`} />
                              <span>{isBookmarked ? 'محفوظة' : 'حفظ سريع'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setRevealedCardIds((prev) => ({
                                  ...prev,
                                  [item.id]: isFormulaHidden ? true : false
                                }))
                              }
                              title={isFormulaHidden ? 'كشف القانون' : 'إخفاء للتسميع الذاتي'}
                              aria-label={isFormulaHidden ? 'كشف القانون' : 'إخفاء للتسميع الذاتي'}
                              className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-all cursor-pointer flex items-center justify-center"
                            >
                              {isFormulaHidden ? (
                                <Eye className="w-4 h-4 text-amber-300" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyFormula(item.id, item.latexFormula)}
                              title="نسخ صيغة LaTeX"
                              aria-label="نسخ صيغة LaTeX"
                              className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-all cursor-pointer flex items-center justify-center"
                            >
                              {isCopied ? (
                                <Check className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Interactive Formula Stage */}
                        {isFormulaHidden ? (
                          <div className="p-5 rounded-xl bg-slate-950 border border-dashed border-amber-500/50 text-center space-y-3">
                            <p className="text-xs text-slate-300">
                              استرجع الصيغة الرياضية في ذهنك أو على ورقة مسودة أولاً
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedCardIds((prev) => ({
                                  ...prev,
                                  [item.id]: true
                                }))
                              }
                              className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Eye className="w-4 h-4" />
                              <span>كشف القانون والتحقق</span>
                            </button>
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center overflow-x-auto">
                            <MathRenderer
                              latex={item.latexFormula}
                              block={true}
                              className="text-base sm:text-lg text-emerald-300 font-bold"
                            />
                          </div>
                        )}

                        {/* Interactive Card Sub-Tabs */}
                        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs no-print">
                          <button
                            type="button"
                            onClick={() =>
                              setCardActiveTab((prev) => ({ ...prev, [item.id]: 'explanation' }))
                            }
                            className={`min-h-[38px] flex-1 px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors ${
                              activeTab === 'explanation'
                                ? 'bg-slate-800 text-white'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            الشرح والتكرار
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setCardActiveTab((prev) => ({ ...prev, [item.id]: 'tips' }))
                            }
                            className={`min-h-[38px] flex-1 px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                              activeTab === 'tips'
                                ? 'bg-slate-800 text-white'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                            <span>نصيحة الموجه</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setCardActiveTab((prev) => ({ ...prev, [item.id]: 'notes' }))
                            }
                            className={`min-h-[38px] flex-1 px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors flex items-center justify-center gap-1.5 tabular-nums ${
                              activeTab === 'notes'
                                ? 'bg-emerald-700 text-white'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            <StickyNote className="w-3.5 h-3.5" />
                            <span>ملاحظاتي ({cardNotes.length})</span>
                          </button>
                        </div>

                        {/* Tab Panel Content */}
                        {activeTab === 'explanation' && (
                          <div className="space-y-2.5 text-xs">
                            <p className="text-slate-200 leading-relaxed">{item.explanation}</p>
                            <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                              <span>الورود في الامتحانات السابقة:</span>
                              <span className="text-amber-300 font-semibold">
                                {item.examFrequency}
                              </span>
                            </div>
                          </div>
                        )}

                        {activeTab === 'tips' && (
                          <div className="p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-800/40 text-xs text-emerald-100 space-y-1.5 leading-relaxed">
                            <div className="font-bold text-emerald-300">
                              تنبيه الموجه وفخاخ الحل:
                            </div>
                            <MixedTextRenderer text={item.examTip} />
                          </div>
                        )}

                        {activeTab === 'notes' && (
                          <div className="space-y-3 text-xs">
                            {/* New Personal Note Composer */}
                            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-slate-200">
                                  إضافة ملاحظة شخصية على هذه البطاقة
                                </span>
                                <select
                                  aria-label="تصنيف الملاحظة الشخصية"
                                  value={noteDraftCategory[item.id] || 'quick_note'}
                                  onChange={(e) =>
                                    setNoteDraftCategory((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value as ConceptNoteCategory
                                    }))
                                  }
                                  className="min-h-[36px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] text-slate-200"
                                >
                                  {Object.entries(CONCEPT_NOTE_CATEGORY_LABELS).map(
                                    ([k, label]) => (
                                      <option key={k} value={k}>
                                        {label}
                                      </option>
                                    )
                                  )}
                                </select>
                              </div>

                              <textarea
                                rows={2}
                                value={noteDraftText[item.id] || ''}
                                onChange={(e) =>
                                  setNoteDraftText((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value
                                  }))
                                }
                                placeholder="اكتب تلخيصك الخاص، خطأً شائعاً تتجنبه، أو ربطاً بمسألة امتحانية..."
                                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-y"
                              />

                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleAddNote(item.id)}
                                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>حفظ الملاحظة</span>
                                </button>

                                {noteFeedbackByCard[item.id] && (
                                  <span className="text-emerald-400 font-bold">
                                    {noteFeedbackByCard[item.id]}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Saved Personal Notes List */}
                            {cardNotes.length === 0 ? (
                              <p className="text-[11px] text-slate-400 text-center py-2">
                                لا توجد ملاحظات شخصية مسجلة على هذه البطاقة بعد.
                              </p>
                            ) : (
                              <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                                {cardNotes.map((note) => {
                                  const isEditing = editingNoteId === note.id;
                                  return (
                                    <div
                                      key={note.id}
                                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                                    >
                                      {isEditing ? (
                                        <div className="space-y-2">
                                          <select
                                            value={editNoteCategory}
                                            onChange={(e) =>
                                              setEditNoteCategory(
                                                e.target.value as ConceptNoteCategory
                                              )
                                            }
                                            className="min-h-[36px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] text-slate-200"
                                          >
                                            {Object.entries(CONCEPT_NOTE_CATEGORY_LABELS).map(
                                              ([k, label]) => (
                                                <option key={k} value={k}>
                                                  {label}
                                                </option>
                                              )
                                            )}
                                          </select>
                                          <textarea
                                            rows={2}
                                            value={editNoteContent}
                                            onChange={(e) => setEditNoteContent(e.target.value)}
                                            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                                          />
                                          <div className="flex items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() => handleSaveEditNote(item.id, note.id)}
                                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold cursor-pointer"
                                            >
                                              حفظ التعديل
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setEditingNoteId(null)}
                                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-bold cursor-pointer"
                                            >
                                              إلغاء
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <>
                                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                                            <div className="flex items-center gap-1.5">
                                              <span className="font-bold text-amber-300">
                                                {CONCEPT_NOTE_CATEGORY_LABELS[note.category]}
                                              </span>
                                              <span>·</span>
                                              <span className="tabular-nums">
                                                {new Date(note.updatedAt).toLocaleDateString('ar-EG')}
                                              </span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingNoteId(note.id);
                                                  setEditNoteContent(note.content);
                                                  setEditNoteCategory(note.category);
                                                }}
                                                title="تعديل الملاحظة"
                                                aria-label="تعديل الملاحظة"
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                              >
                                                <Pencil className="w-3.5 h-3.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteNote(item.id, note.id)}
                                                title="حذف الملاحظة"
                                                aria-label="حذف الملاحظة"
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                          </div>
                                          <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
                                            {note.content}
                                          </p>
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Card Footer: Mastery Confidence Controls & Personal Note Preview */}
                      <div className="pt-3 border-t border-slate-800 space-y-2.5 text-xs no-print">
                        {activeTab !== 'notes' && cardNotes.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setCardActiveTab((prev) => ({ ...prev, [item.id]: 'notes' }))
                            }
                            className="w-full text-right p-2.5 rounded-xl bg-amber-950/20 border border-amber-700/40 text-[11px] text-amber-200 hover:bg-amber-950/35 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="truncate">
                              ملاحظتك ({cardNotes.length}): {cardNotes[0].content}
                            </span>
                            <span className="text-amber-300 font-bold shrink-0">عرض الكل</span>
                          </button>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-400">تقييمك لهذه البطاقة:</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSetMastery(item.id, 'mastered')}
                              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                                mastery === 'mastered'
                                  ? 'bg-emerald-600 border-emerald-500 text-white'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>متقن</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSetMastery(item.id, 'needs_review')}
                              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                                mastery === 'needs_review'
                                  ? 'bg-amber-600 border-amber-500 text-white'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                              }`}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>تحتاج مراجعة</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Print-to-PDF Configuration Modal */}
      <BookletPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        currentPageNumber={activePageForPrint}
        currentPageTitle={`صفحة ${activePageForPrint}`}
        onConfirmPrint={handleConfirmPrint}
      />

      {/* Standardized A4 PDF Print Document (Visible only when printing) */}
      <BookletStandardPrintDocument
        settings={printSettings}
        highlights={getStoredAnnotations().highlights}
        stickyNotes={getStoredAnnotations().stickyNotes}
        cardsList={filteredConcepts}
        cardNotes={allNotes}
      />
    </div>
  );
};
