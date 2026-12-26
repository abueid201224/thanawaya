import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Eye,
  HelpCircle,
  Layers,
  Lightbulb,
  NotebookPen,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  AlertTriangle,
  BookOpenCheck,
  X
} from 'lucide-react';
import {
  CURRICULUM_SUBJECT_CATALOG,
  type CurriculumFlashcard,
  type CurriculumStudyNote,
  type CurriculumSubjectKey,
  type CurriculumSummaryCapsule
} from '../data/curriculumStudyPackData';
import type {
  FlashcardMasteryStatus,
  FlashcardProgressRecord,
  PersonalCurriculumNote
} from '../services/curriculumStudyHubService';
import { MixedTextRenderer } from './MathRenderer';

const SUBJECT_NAME_MAP = new Map<string, string>(
  CURRICULUM_SUBJECT_CATALOG.map((s) => [s.code, s.nameAr])
);

const renderRichText = (text: string, isLtr: boolean, inline = false) => {
  const hasLatex = /\$|\\/.test(text);
  if (isLtr && !hasLatex) {
    return inline ? <span>{text}</span> : <div>{text}</div>;
  }
  return <MixedTextRenderer text={text} inline={inline} />;
};

const TAG_LABELS: Record<PersonalCurriculumNote['tag'], { label: string; cls: string }> = {
  summary: { label: 'ملخص', cls: 'bg-blue-100 text-blue-900 border-blue-300' },
  formula: { label: 'قانون/قاعدة', cls: 'bg-purple-100 text-purple-900 border-purple-300' },
  exam_trap: { label: 'فخ امتحان', cls: 'bg-amber-100 text-amber-950 border-amber-300' },
  reminder: { label: 'تذكير', cls: 'bg-emerald-100 text-emerald-950 border-emerald-300' }
};

// =========================================================================
// 1. STUDY NOTES PANEL (المذكرات الدراسية + مذكرات الطالب المحفوظة محلياً)
// =========================================================================
interface StudyNotesPanelProps {
  selectedSubject: string;
  notes: CurriculumStudyNote[];
  personalNotes: PersonalCurriculumNote[];
  onAddPersonalNote: (input: {
    subjectCode: CurriculumSubjectKey;
    title: string;
    content: string;
    tag: PersonalCurriculumNote['tag'];
  }) => { ok: boolean; error?: string };
  onUpdatePersonalNote: (input: {
    id: string;
    title: string;
    content: string;
    tag: PersonalCurriculumNote['tag'];
  }) => boolean;
  onDeletePersonalNote: (id: string) => void;
}

export const StudyNotesPanel: React.FC<StudyNotesPanelProps> = ({
  selectedSubject,
  notes,
  personalNotes,
  onAddPersonalNote,
  onUpdatePersonalNote,
  onDeletePersonalNote
}) => {
  const defaultSubject: CurriculumSubjectKey =
    selectedSubject !== 'ALL' ? (selectedSubject as CurriculumSubjectKey) : 'ARABIC';

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteSubject, setNoteSubject] = useState<CurriculumSubjectKey>(defaultSubject);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTag, setNoteTag] = useState<PersonalCurriculumNote['tag']>('summary');
  const [formFeedback, setFormFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    if (selectedSubject !== 'ALL' && !editingId) {
      setNoteSubject(selectedSubject as CurriculumSubjectKey);
    }
  }, [selectedSubject, editingId]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      const ok = onUpdatePersonalNote({
        id: editingId,
        title: noteTitle,
        content: noteContent,
        tag: noteTag
      });
      if (!ok) {
        setFormFeedback('يرجى إدخال عنوان ومحتوى المذكرة قبل التحديث.');
        return;
      }
      setEditingId(null);
      setNoteTitle('');
      setNoteContent('');
      setShowForm(false);
      setFormFeedback('تم تحديث مذكرتك الشخصية وحفظها محلياً.');
    } else {
      const res = onAddPersonalNote({
        subjectCode: noteSubject,
        title: noteTitle,
        content: noteContent,
        tag: noteTag
      });
      if (!res.ok) {
        setFormFeedback(res.error || 'تعذر الحفظ المحلي.');
        return;
      }
      setNoteTitle('');
      setNoteContent('');
      setShowForm(false);
      setFormFeedback('تم حفظ المذكرة الشخصية محلياً على جهازك بنجاح.');
    }
    setTimeout(() => setFormFeedback(null), 3500);
  };

  const startEdit = (n: PersonalCurriculumNote) => {
    setEditingId(n.id);
    setNoteSubject(n.subjectCode);
    setNoteTitle(n.title);
    setNoteContent(n.content);
    setNoteTag(n.tag);
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      {/* Header + Add Personal Note Button */}
      <div className="rounded-2xl bg-slate-100 border border-slate-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-base font-bold text-slate-950 flex items-center gap-2">
            <NotebookPen className="w-4 h-4 text-blue-800" />
            المذكرات الدراسية المعتمدة ومذكراتك المحفوظة محلياً
          </h3>
          <p className="text-xs text-slate-800">
            مذكرات منظمة وفق معايير المتفوقين وإشراف نخبة المدرسين ({notes.length} مذكرة رسمية • {personalNotes.length} مذكرة شخصية محفوظة محلياً)
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setNoteTitle('');
            setNoteContent('');
            setShowForm((v) => !v);
          }}
          className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? 'إغلاق النموذج' : 'إضافة مذكرة شخصية'}</span>
        </button>
      </div>

      {formFeedback && (
        <div className="p-3 rounded-xl bg-emerald-100 border border-emerald-400 text-emerald-950 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{formFeedback}</span>
        </div>
      )}

      {/* Personal Note Creation / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-slate-100 border border-blue-400 p-5 space-y-3 shadow-sm"
        >
          <div className="text-sm font-bold text-slate-950">
            {editingId ? 'تعديل المذكرة الشخصية' : 'إضافة مذكرة شخصية جديدة (حفظ محلي على جهازك)'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={noteSubject}
              onChange={(e) => setNoteSubject(e.target.value as CurriculumSubjectKey)}
              disabled={Boolean(editingId)}
              className="bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-950 font-semibold"
            >
              {CURRICULUM_SUBJECT_CATALOG.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.nameAr}
                </option>
              ))}
            </select>
            <select
              value={noteTag}
              onChange={(e) => setNoteTag(e.target.value as PersonalCurriculumNote['tag'])}
              className="bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-950 font-semibold"
            >
              <option value="summary">ملخص درس</option>
              <option value="formula">قانون أو قاعدة</option>
              <option value="exam_trap">فخ امتحان</option>
              <option value="reminder">تذكير للمراجعة</option>
            </select>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="عنوان المذكرة (مثال: ملاحظات الممنوع من الصرف)"
              className="bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-950 placeholder-slate-700"
            />
          </div>
          <textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            rows={4}
            placeholder="اكتب ملخصك أو خطوات الحل أو القاعدة بأسلوبك الخاص ليتم حفظها محلياً..."
            className="w-full bg-slate-200 border border-slate-300 rounded-xl p-3 text-xs text-slate-950 placeholder-slate-700 leading-relaxed"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
            >
              {editingId ? 'حفظ التعديلات' : 'حفظ محلياً'}
            </button>
          </div>
        </form>
      )}

      {/* Personal Notes Saved Locally */}
      {personalNotes.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-950">مذكراتك الشخصية المحفوظة محلياً ({personalNotes.length})</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {personalNotes.map((pn) => {
              const tagMeta = TAG_LABELS[pn.tag];
              return (
                <div
                  key={pn.id}
                  className="rounded-2xl bg-slate-100 border border-blue-300 p-4 space-y-2.5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg bg-blue-100 text-blue-900 border border-blue-300 text-[11px] font-bold">
                        {SUBJECT_NAME_MAP.get(pn.subjectCode) || pn.subjectCode}
                      </span>
                      <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${tagMeta.cls}`}>
                        {tagMeta.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(pn)}
                        className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-900 cursor-pointer"
                        title="تعديل"
                        aria-label="تعديل الملاحظة"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePersonalNote(pn.id)}
                        className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-900 cursor-pointer"
                        title="حذف"
                        aria-label="حذف الملاحظة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h5 className="text-sm font-bold text-slate-950">{pn.title}</h5>
                  <p className="text-xs text-slate-900 whitespace-pre-line leading-relaxed">{pn.content}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Official Teacher-Supervised Study Notes */}
      <div className="space-y-4">
        {notes.map((note) => {
          const isLtr = note.direction === 'ltr';
          return (
            <article
              key={note.id}
              className="rounded-2xl bg-slate-100 border border-slate-300 p-5 lg:p-6 space-y-4 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-300 pb-3">
                <div className="space-y-1 flex-1" dir={isLtr ? 'ltr' : 'rtl'}>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]" dir="rtl">
                    <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-900 border border-blue-300 font-bold">
                      {SUBJECT_NAME_MAP.get(note.subjectCode) || note.subjectCode}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-950 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {note.supervisorLabel}
                    </span>
                    <span className="text-slate-800">• {note.readingMinutes} دقائق قراءة</span>
                    <span className="text-slate-800">• تحديث {note.lastUpdatedDate}</span>
                  </div>
                  <h4 className="text-lg font-bold text-slate-950 leading-snug pt-1">{note.title}</h4>
                  <p className="text-xs text-slate-800 leading-relaxed">{note.subtitle}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" dir={isLtr ? 'ltr' : 'rtl'}>
                {note.sections.map((sec, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-slate-200/75 border border-slate-300 p-4 space-y-2.5"
                  >
                    <h5 className="text-xs font-bold text-blue-950">{sec.heading}</h5>
                    <ul className="space-y-1.5 text-xs text-slate-900 list-disc list-inside leading-relaxed">
                      {sec.points.map((pt, pIdx) => (
                        <li key={pIdx}>
                          {renderRichText(pt, isLtr, true)}
                        </li>
                      ))}
                    </ul>
                    {sec.formulaOrExample && (
                      <div className="rounded-xl bg-[#eaf0f7] border border-[#8fa0b5] p-3 text-slate-950 overflow-x-auto">
                        <MixedTextRenderer text={sec.formulaOrExample} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div
                className="rounded-xl bg-amber-100 border border-amber-400 p-3.5 text-xs text-amber-950 flex items-start gap-2 leading-relaxed"
                dir={isLtr ? 'ltr' : 'rtl'}
              >
                <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-900" />
                <div>
                  <span className="font-bold">
                    {isLtr ? 'Top-Student Strategy: ' : 'نصيحة الطالب المتفوق: '}
                  </span>
                  {note.topStudentTip}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

// =========================================================================
// 2. SUMMARY CAPSULES PANEL (الملخصات والكبسولات + قائمة المراجعة المحفوظة محلياً)
// =========================================================================
interface SummaryCapsulesPanelProps {
  capsules: CurriculumSummaryCapsule[];
  getChecklistState: (capsuleId: string) => Record<number, boolean>;
  onToggleChecklist: (capsuleId: string, idx: number) => void;
}

export const SummaryCapsulesPanel: React.FC<SummaryCapsulesPanelProps> = ({
  capsules,
  getChecklistState,
  onToggleChecklist
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCapsule = (cap: CurriculumSummaryCapsule) => {
    const text = [
      cap.title,
      '--- القواعد الذهبية ---',
      ...cap.goldenRules.map((r, i) => `${i + 1}. ${r}`),
      '--- فخاخ الامتحان ---',
      ...cap.examTraps.map((t, i) => `${i + 1}. ${t}`)
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(cap.id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-slate-100 border border-slate-300 p-4">
        <div>
          <h3 className="text-base font-bold text-slate-950 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-800" />
            ملخصات وكبسولات ليلة الامتحان (تفاعلية ومحفوظة محلياً)
          </h3>
          <p className="text-xs text-slate-800">
            القواعد الذهبية + أشهر فخاخ الامتحانات الرسمية + قائمة مراجعة تحفظ تقدمك تلقائياً على جهازك.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>طباعة الملخصات</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {capsules.map((cap) => {
          const isLtr = cap.direction === 'ltr';
          const checkedMap = getChecklistState(cap.id);
          const doneCount = cap.checklistItems.filter((_, idx) => Boolean(checkedMap[idx])).length;
          const pct = Math.round((doneCount / Math.max(1, cap.checklistItems.length)) * 100);

          return (
            <div
              key={cap.id}
              className="rounded-2xl bg-slate-100 border border-slate-300 p-5 space-y-4 shadow-sm flex flex-col"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-300 pb-3">
                <div className="space-y-1 flex-1" dir={isLtr ? 'ltr' : 'rtl'}>
                  <div className="flex flex-wrap items-center gap-2" dir="rtl">
                    <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-900 border border-blue-300 text-[11px] font-bold">
                      {SUBJECT_NAME_MAP.get(cap.subjectCode) || cap.subjectCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-950 border border-emerald-300 text-[11px] font-bold">
                      {cap.examWeightTag}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-950 pt-1">{cap.title}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCapsule(cap)}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  title="نسخ الملخص"
                >
                  {copiedId === cap.id ? <Check className="w-3.5 h-3.5 text-emerald-800" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === cap.id ? 'تم النسخ' : 'نسخ'}</span>
                </button>
              </div>

              <div className="rounded-xl bg-[#eaf0f7] border border-[#8fa0b5] p-3.5 space-y-2" dir={isLtr ? 'ltr' : 'rtl'}>
                <div className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                  <BookOpenCheck className="w-3.5 h-3.5" />
                  <span>{isLtr ? 'Golden Exam Rules' : 'القواعد الذهبية الأساسية'}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-950 list-disc list-inside leading-relaxed">
                  {cap.goldenRules.map((rule, i) => (
                    <li key={i}>
                      {renderRichText(rule, isLtr, true)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-amber-100 border border-amber-400 p-3.5 space-y-2" dir={isLtr ? 'ltr' : 'rtl'}>
                <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{isLtr ? 'Common Exam Traps to Avoid' : 'أشهر فخاخ الامتحان (تجنّبها)'}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-amber-950 list-disc list-inside leading-relaxed">
                  {cap.examTraps.map((trap, i) => (
                    <li key={i}>
                      {renderRichText(trap, isLtr, true)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-slate-200/75 border border-slate-300 p-3.5 space-y-2.5 mt-auto">
                <div className="flex items-center justify-between text-xs font-bold text-slate-950">
                  <span>قائمة إتمام المراجعة (محفوظة محلياً)</span>
                  <span className="font-mono text-emerald-950">
                    {doneCount}/{cap.checklistItems.length} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-300 overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="space-y-1.5">
                  {cap.checklistItems.map((item, idx) => {
                    const checked = Boolean(checkedMap[idx]);
                    return (
                      <label
                        key={idx}
                        className="flex items-start gap-2 text-xs text-slate-900 cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleChecklist(cap.id, idx)}
                          className="mt-0.5 accent-emerald-700 w-3.5 h-3.5 cursor-pointer"
                        />
                        <span className={checked ? 'line-through text-slate-700' : 'text-slate-950'}>
                          {item}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// =========================================================================
// 3. INTERACTIVE FLASHCARDS PANEL (الفلاش كارد التفاعلية - حفظ محلي كامل)
// =========================================================================
interface FlashcardsPanelProps {
  selectedSubject: string;
  cards: CurriculumFlashcard[];
  progressMap: Record<string, FlashcardProgressRecord>;
  onSetMastery: (cardId: string, status: FlashcardMasteryStatus) => void;
  onToggleBookmark: (cardId: string) => void;
  onResetProgress: (cardIds: string[]) => void;
  onAddCustomCard: (input: {
    subjectCode: CurriculumSubjectKey;
    topicTag: string;
    front: string;
    back: string;
    hint?: string;
    difficulty: 'easy' | 'medium' | 'hard';
    direction: 'rtl' | 'ltr';
  }) => { ok: boolean; error?: string };
  onDeleteCustomCard: (cardId: string) => void;
}

export const FlashcardsPanel: React.FC<FlashcardsPanelProps> = ({
  selectedSubject,
  cards,
  progressMap,
  onSetMastery,
  onToggleBookmark,
  onResetProgress,
  onAddCustomCard,
  onDeleteCustomCard
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'new' | 'learning' | 'mastered' | 'bookmarked'>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const defaultSubj: CurriculumSubjectKey =
    selectedSubject !== 'ALL' ? (selectedSubject as CurriculumSubjectKey) : 'ARABIC';
  const [newSubj, setNewSubj] = useState<CurriculumSubjectKey>(defaultSubj);
  const [newTopic, setNewTopic] = useState('');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newHint, setNewHint] = useState('');
  const [newDiff, setNewDiff] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [cardMsg, setCardMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (selectedSubject !== 'ALL') {
      setNewSubj(selectedSubject as CurriculumSubjectKey);
    }
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  }, [selectedSubject]);

  const stats = useMemo(() => {
    let mastered = 0;
    let learning = 0;
    let bookmarked = 0;
    for (const c of cards) {
      const p = progressMap[c.id];
      if (p?.status === 'mastered') mastered++;
      if (p?.status === 'learning') learning++;
      if (p?.bookmarked) bookmarked++;
    }
    return { total: cards.length, mastered, learning, fresh: cards.length - mastered - learning, bookmarked };
  }, [cards, progressMap]);

  const filteredCards = useMemo(() => {
    return cards.filter((c) => {
      const p = progressMap[c.id];
      const st = p?.status ?? 'new';
      if (filterMode === 'all') return true;
      if (filterMode === 'bookmarked') return Boolean(p?.bookmarked);
      return st === filterMode;
    });
  }, [cards, progressMap, filterMode]);

  const safeIndex = filteredCards.length > 0 ? Math.min(currentIndex, filteredCards.length - 1) : 0;
  const activeCard = filteredCards[safeIndex] ?? null;
  const activeProgress: FlashcardProgressRecord = activeCard
    ? progressMap[activeCard.id] ?? { status: 'new', bookmarked: false, reviewCount: 0 }
    : { status: 'new', bookmarked: false, reviewCount: 0 };

  const masteryPct = stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;

  const moveCard = (delta: number) => {
    if (filteredCards.length === 0) return;
    setIsFlipped(false);
    setShowHint(false);
    setCurrentIndex((prev) => (prev + delta + filteredCards.length) % filteredCards.length);
  };

  const handleRate = (status: FlashcardMasteryStatus) => {
    if (!activeCard) return;
    onSetMastery(activeCard.id, status);
    if (filteredCards.length > 1) {
      moveCard(1);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddCustomCard({
      subjectCode: newSubj,
      topicTag: newTopic,
      front: newFront,
      back: newBack,
      hint: newHint,
      difficulty: newDiff,
      direction: newSubj === 'ENGLISH' ? 'ltr' : 'rtl'
    });
    if (!res.ok) {
      setCardMsg(res.error || 'تعذر حفظ البطاقة.');
      return;
    }
    setNewFront('');
    setNewBack('');
    setNewHint('');
    setNewTopic('');
    setShowAddForm(false);
    setCardMsg('تمت إضافة البطاقة وحفظها محلياً بنجاح.');
    setTimeout(() => setCardMsg(null), 3500);
  };

  return (
    <div className="space-y-5">
      {/* Progress & Controls Header */}
      <div className="rounded-2xl bg-slate-100 border border-slate-300 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-950 flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-900" />
              بطاقات الاسترجاع النشط (Flashcards) — حفظ محلي تلقائي
            </h3>
            <p className="text-xs text-slate-800">
              اضغط على البطاقة لقلبها ورؤية الإجابة، وقيّم مستوى إتقانك ليُحفظ تقدمك محلياً في المتصفح.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showAddForm ? 'إغلاق' : 'بطاقة جديدة'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetProgress(cards.map((c) => c.id));
                setCurrentIndex(0);
                setIsFlipped(false);
                setCardMsg('تم تصفير تقدم الفلاش كارد لهذا العرض محلياً.');
                setTimeout(() => setCardMsg(null), 3000);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة التقدم</span>
            </button>
          </div>
        </div>

        {/* Mastery Bar */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-900">
            <span>نسبة الإتقان المحلية: {masteryPct}% ({stats.mastered} من {stats.total} بطاقة)</span>
            <span className="font-mono text-slate-800">
              جديدة: {stats.fresh} • قيد المراجعة: {stats.learning} • محفوظة بالمفضلة: {stats.bookmarked}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-300 overflow-hidden">
            <div
              className="h-full bg-emerald-700 transition-all duration-300"
              style={{ width: `${masteryPct}%` }}
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: 'all', label: `الكل (${stats.total})` },
            { id: 'new', label: `جديدة (${stats.fresh})` },
            { id: 'learning', label: `أراجعها (${stats.learning})` },
            { id: 'mastered', label: `متقنة (${stats.mastered})` },
            { id: 'bookmarked', label: `المفضلة (${stats.bookmarked})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFilterMode(f.id as typeof filterMode);
                setCurrentIndex(0);
                setIsFlipped(false);
                setShowHint(false);
              }}
              className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer transition-colors ${
                filterMode === f.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-200 text-slate-900 border-slate-300 hover:bg-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {cardMsg && (
        <div className="p-3 rounded-xl bg-emerald-100 border border-emerald-400 text-emerald-950 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{cardMsg}</span>
        </div>
      )}

      {/* Add Custom Flashcard Form */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="rounded-2xl bg-slate-100 border border-blue-400 p-5 space-y-3">
          <div className="text-sm font-bold text-slate-950">إنشاء بطاقة فلاش كارد مخصصة (تُحفظ محلياً)</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={newSubj}
              onChange={(e) => setNewSubj(e.target.value as CurriculumSubjectKey)}
              className="bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-950 font-semibold"
            >
              {CURRICULUM_SUBJECT_CATALOG.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.nameAr}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="اسم الدرس / المحور"
              className="bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-950 placeholder-slate-700"
            />
            <select
              value={newDiff}
              onChange={(e) => setNewDiff(e.target.value as 'easy' | 'medium' | 'hard')}
              className="bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-950 font-semibold"
            >
              <option value="easy">سهل</option>
              <option value="medium">متوسط</option>
              <option value="hard">متقدم</option>
            </select>
          </div>
          <textarea
            value={newFront}
            onChange={(e) => setNewFront(e.target.value)}
            rows={2}
            placeholder="وجه البطاقة (السؤال أو القاعدة المطلوب تذكرها)..."
            className="w-full bg-slate-200 border border-slate-300 rounded-xl p-3 text-xs text-slate-950 placeholder-slate-700"
          />
          <textarea
            value={newBack}
            onChange={(e) => setNewBack(e.target.value)}
            rows={3}
            placeholder="ظهر البطاقة (الإجابة النموذجية أو القانون أو المثال)..."
            className="w-full bg-slate-200 border border-slate-300 rounded-xl p-3 text-xs text-slate-950 placeholder-slate-700"
          />
          <input
            type="text"
            value={newHint}
            onChange={(e) => setNewHint(e.target.value)}
            placeholder="تلميح اختياري (غير كاشف للإجابة)"
            className="w-full bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-950 placeholder-slate-700"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
            >
              حفظ البطاقة محلياً
            </button>
          </div>
        </form>
      )}

      {/* Active Interactive Flashcard Viewer */}
      {!activeCard ? (
        <div className="rounded-2xl bg-slate-100 border border-slate-300 p-8 text-center text-sm text-slate-800 font-semibold">
          لا توجد بطاقات مطابقة لهذا الفلتر حالياً. جرّب اختيار «الكل» أو إنشاء بطاقة جديدة.
        </div>
      ) : (
        <div className="space-y-4">
          <div
            role="button"
            tabIndex={0}
            aria-label={isFlipped ? 'عرض وجه السؤال' : 'اقلب البطاقة لعرض الإجابة'}
            onClick={() => setIsFlipped((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsFlipped((v) => !v);
              }
            }}
            className={`rounded-3xl border-2 p-6 lg:p-8 min-h-[260px] flex flex-col justify-between transition-all cursor-pointer shadow-md select-none ${
              isFlipped
                ? 'bg-[#eaf0f7] border-emerald-600'
                : 'bg-slate-100 border-blue-400 hover:border-blue-600'
            }`}
          >
            {/* Card Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-900 border border-blue-300 font-bold">
                  {SUBJECT_NAME_MAP.get(activeCard.subjectCode) || activeCard.subjectCode}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-slate-200 text-slate-900 border border-slate-300 font-bold">
                  {activeCard.topicTag}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-lg border font-bold ${
                    activeProgress.status === 'mastered'
                      ? 'bg-emerald-100 text-emerald-950 border-emerald-400'
                      : activeProgress.status === 'learning'
                        ? 'bg-amber-100 text-amber-950 border-amber-400'
                        : 'bg-slate-200 text-slate-800 border-slate-300'
                  }`}
                >
                  {activeProgress.status === 'mastered'
                    ? 'متقنة'
                    : activeProgress.status === 'learning'
                      ? 'قيد المراجعة'
                      : 'جديدة'}
                </span>
              </div>

              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <span className="font-mono text-slate-800 font-bold">
                  {safeIndex + 1} / {filteredCards.length}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(activeCard.id)}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    activeProgress.bookmarked
                      ? 'bg-amber-200 border-amber-500 text-amber-950'
                      : 'bg-slate-200 border-slate-300 text-slate-800 hover:bg-slate-300'
                  }`}
                  title="حفظ في المفضلة"
                  aria-label="حفظ البطاقة في المفضلة"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
                {activeCard.isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCustomCard(activeCard.id);
                      setIsFlipped(false);
                    }}
                    className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-900 border border-rose-300 cursor-pointer"
                    title="حذف البطاقة المخصصة"
                    aria-label="حذف البطاقة المخصصة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Card Center Content */}
            <div
              className="py-8 text-center space-y-3"
              dir={activeCard.direction === 'ltr' ? 'ltr' : 'rtl'}
            >
              <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
                {isFlipped
                  ? activeCard.direction === 'ltr'
                    ? 'Answer & Rule'
                    : 'الإجابة والقاعدة المعتمدة'
                  : activeCard.direction === 'ltr'
                    ? 'Question / Prompt'
                    : 'السؤال / القاعدة المطلوب استدعاؤها'}
              </div>
              <div className="text-lg lg:text-xl font-bold text-slate-950 leading-relaxed max-w-3xl mx-auto">
                {renderRichText(
                  isFlipped ? activeCard.back : activeCard.front,
                  activeCard.direction === 'ltr',
                  false
                )}
              </div>
              {!isFlipped && showHint && activeCard.hint && (
                <div className="inline-block rounded-xl bg-amber-100 border border-amber-400 px-4 py-2 text-xs text-amber-950 font-semibold">
                  {renderRichText(activeCard.hint, activeCard.direction === 'ltr', true)}
                </div>
              )}
            </div>

            {/* Card Bottom Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800 border-t border-slate-300/80 pt-3">
              <span>المصدر: {activeCard.sourceLabel}</span>
              <span className="font-bold text-blue-900 flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                {isFlipped ? 'اضغط للعودة للسؤال' : 'اضغط لقلب البطاقة وإظهار الإجابة'}
              </span>
            </div>
          </div>

          {/* Action Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => moveCard(-1)}
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 border border-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابقة</span>
              </button>
              <button
                type="button"
                onClick={() => moveCard(1)}
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 border border-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
              {activeCard.hint && !isFlipped && (
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showHint ? 'إخفاء التلميح' : 'تلميح'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleRate('learning')}
                className="px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                أراجعها لاحقاً
              </button>
              <button
                type="button"
                onClick={() => handleRate('mastered')}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>أتقنتها ✓</span>
              </button>
            </div>
          </div>

          {/* Mini Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {filteredCards.map((c, idx) => {
              const p = progressMap[c.id];
              const active = idx === safeIndex;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setIsFlipped(false);
                    setShowHint(false);
                  }}
                  className={`text-right rounded-xl border p-3 transition-all cursor-pointer space-y-1 ${
                    active
                      ? 'bg-blue-100 border-blue-600 shadow-sm'
                      : 'bg-slate-100 border-slate-300 hover:bg-slate-200/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-slate-800 truncate">{c.topicTag}</span>
                    {p?.status === 'mastered' && (
                      <span className="text-emerald-900 font-bold shrink-0">✓ متقنة</span>
                    )}
                    {p?.status === 'learning' && (
                      <span className="text-amber-950 font-bold shrink-0">↻ مراجعة</span>
                    )}
                  </div>
                  <div
                    className="text-xs font-semibold text-slate-950 line-clamp-2"
                    dir={c.direction === 'ltr' ? 'ltr' : 'rtl'}
                  >
                    {renderRichText(c.front, c.direction === 'ltr', true)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
