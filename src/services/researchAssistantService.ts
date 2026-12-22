import { CONCEPTS_BANK } from '../data/conceptBookletBank';
import { initialCurriculumUnits } from '../data/fullCurriculumData';
import type { MistakeEntry } from '../types';
import {
  ERROR_TAXONOMY_DEFINITIONS,
  resolveLinkedConceptForMistake
} from './errorTaxonomyService';
import type { StorageBackend } from './studyPersistenceService';

export const NOTEBOOK_FLASHCARDS_STORAGE_KEY = 'thanaweya_notebook_flashcards_v1';
export const ANALYZED_DOCS_STORAGE_KEY = 'thanaweya_analyzed_docs_v1';
export const FLASHCARDS_UPDATED_EVENT = 'thanaweya-flashcards-updated';

export type AssistantSubjectCode =
  | 'ALL'
  | 'CALCULUS'
  | 'ALGEBRA'
  | 'SOLID_GEO'
  | 'STATICS'
  | 'DYNAMICS'
  | 'PHYSICS'
  | 'CHEMISTRY'
  | 'ARABIC'
  | 'ENGLISH'
  | 'LANGUAGES';

export interface SubjectOption {
  code: AssistantSubjectCode;
  nameAr: string;
}

export const ASSISTANT_SUBJECT_OPTIONS: SubjectOption[] = [
  { code: 'ALL', nameAr: 'جميع المواد (عام)' },
  { code: 'ARABIC', nameAr: 'اللغة العربية' },
  { code: 'ENGLISH', nameAr: 'اللغة الإنجليزية' },
  { code: 'CALCULUS', nameAr: 'التفاضل والتكامل' },
  { code: 'ALGEBRA', nameAr: 'الجبر والهندسة الفراغية' },
  { code: 'SOLID_GEO', nameAr: 'الهندسة الفراغية والمتجهات' },
  { code: 'STATICS', nameAr: 'الاستاتيكا' },
  { code: 'DYNAMICS', nameAr: 'الديناميكا' },
  { code: 'PHYSICS', nameAr: 'الفيزياء' },
  { code: 'CHEMISTRY', nameAr: 'الكيمياء' },
  { code: 'LANGUAGES', nameAr: 'اللغة العربية والإنجليزية (مشترك)' }
];

export interface TrustedPortalLink {
  id: string;
  titleAr: string;
  domain: string;
  url: string;
  accessType: 'direct_public' | 'login_required' | 'guided_portal';
  supportsDirectIndexing: boolean;
}

export interface SubjectTrustedResourceDirectory {
  subjectCode: AssistantSubjectCode;
  subjectNameAr: string;
  bookStatus: 'portal_available' | 'login_or_upload_recommended' | 'student_upload_required';
  availabilityNoteAr: string;
  missingResourcePromptAr: string;
  portals: TrustedPortalLink[];
}

export interface DiscoveredCitation {
  title: string;
  url: string;
  citedText?: string;
  isTrustedOfficial: boolean;
}

export interface DiscoverSourcesResult {
  subjectCode: string;
  subjectNameAr: string;
  query: string;
  answerMarkdown: string;
  citations: DiscoveredCitation[];
  missingResourceAlert?: string;
  requiresStudentUpload: boolean;
}

export interface DocumentAnalysisResult {
  id?: string;
  analyzedAt?: string;
  fileName: string;
  mimeType: string;
  subjectCode: string;
  summaryPoints: string[];
  structuredEntities: Array<{ label: string; value: string; category: string }>;
  extractedFormulas: Array<{ title: string; latex: string; note: string }>;
  qaAnswer: string;
  suggestedTopics: string[];
  missingContextAlert?: string;
}

export interface SearchableCorpusItem {
  id: string;
  title: string;
  subjectCode: string;
  sourceType: 'curriculum' | 'concept_card' | 'uploaded_doc' | 'official_source' | 'flashcard';
  text: string;
  metadata?: Record<string, string>;
}

export interface RankedSemanticMatch extends SearchableCorpusItem {
  similarity: number;
  matchPercent: number;
}

export interface SemanticSearchResponse {
  matches: RankedSemanticMatch[];
  embeddingModel: string;
  corpusCount: number;
  cachedHits: number;
  queryMode: 'text' | 'multimodal' | 'hybrid';
}

export interface NotebookFlashcard {
  id: string;
  subjectCode: string;
  subjectNameAr: string;
  topic: string;
  front: string;
  back: string;
  hint: string;
  formulaLatex?: string;
  masteryStatus: 'learning' | 'mastered';
  createdAt: string;
  sourceLabel?: string;
}

export interface StudyPackGenerationResult {
  subjectCode: string;
  subjectNameAr: string;
  topic: string;
  summary: {
    title: string;
    keyTakeaways: string[];
    examTraps: string[];
    formulas: Array<{ title: string; latex: string }>;
  };
  exercises: Array<{
    question: string;
    hint1: string;
    hint2: string;
    finalAnswer: string;
    difficulty: 'A' | 'B' | 'C';
  }>;
  quizQuestions: Array<{
    questionText: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    learningOutcome: string;
  }>;
  flashcards: Array<{
    id: string;
    subjectCode: string;
    subjectNameAr: string;
    topic: string;
    front: string;
    back: string;
    hint: string;
    formulaLatex?: string;
  }>;
}

const memoryFallback = new Map<string, string>();

function getStorage(storage?: StorageBackend): StorageBackend {
  if (storage) return storage;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return {
    getItem: (k) => memoryFallback.get(k) ?? null,
    setItem: (k, v) => {
      memoryFallback.set(k, v);
    }
  };
}

export function loadNotebookFlashcards(storage?: StorageBackend): NotebookFlashcard[] {
  const backend = getStorage(storage);
  try {
    const raw = backend.getItem(NOTEBOOK_FLASHCARDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as NotebookFlashcard[]) : [];
  } catch {
    return [];
  }
}

export function saveNotebookFlashcards(cards: NotebookFlashcard[], storage?: StorageBackend): void {
  const backend = getStorage(storage);
  try {
    backend.setItem(NOTEBOOK_FLASHCARDS_STORAGE_KEY, JSON.stringify(cards));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(FLASHCARDS_UPDATED_EVENT));
    }
  } catch {
    // ignore storage quota errors
  }
}

export interface MistakeToFlashcardResult {
  createdCount: number;
  skippedCount: number;
  totalCount: number;
  createdCards: NotebookFlashcard[];
}

export function createFlashcardsFromMistakes(
  mistakes: MistakeEntry[],
  storage?: StorageBackend,
  now: Date = new Date()
): MistakeToFlashcardResult {
  const existing = loadNotebookFlashcards(storage);
  const existingIds = new Set(existing.map((c) => c.id));
  const existingFronts = new Set(existing.map((c) => c.front.trim()));

  const unresolved = mistakes.filter((m) => !m.resolved);
  const createdCards: NotebookFlashcard[] = [];
  let skippedCount = 0;

  for (const mistake of unresolved) {
    const cardId = `mst_fc_${mistake.id}`;
    const frontText = mistake.questionText.trim();
    if (!frontText) {
      skippedCount += 1;
      continue;
    }

    if (existingIds.has(cardId) || existingFronts.has(frontText)) {
      skippedCount += 1;
      continue;
    }

    const taxonomy =
      ERROR_TAXONOMY_DEFINITIONS[mistake.errorType] || ERROR_TAXONOMY_DEFINITIONS.CONCEPTUAL;
    const linkedConcept = resolveLinkedConceptForMistake(mistake);

    const backParts: string[] = [
      `الإجابة الصحيحة: (${mistake.correctKey})`,
      `سبب الخطأ السابق: ${taxonomy.shortLabelAr}`
    ];
    if (mistake.studentNote && mistake.studentNote.trim()) {
      backParts.push(`ملاحظتك: ${mistake.studentNote.trim()}`);
    }
    if (linkedConcept?.examTip) {
      backParts.push(`توجيه الامتحان: ${linkedConcept.examTip}`);
    } else {
      backParts.push(`خطة المعالجة: ${taxonomy.remediationActionAr}`);
    }

    const newCard: NotebookFlashcard = {
      id: cardId,
      subjectCode: mistake.subjectCode || 'CALCULUS',
      subjectNameAr: mistake.subjectNameAr || 'الرياضيات',
      topic: `${taxonomy.shortLabelAr} · دفتر الأخطاء`,
      front: frontText,
      back: backParts.join(' — '),
      hint: mistake.conceptualHint || taxonomy.remediationActionAr,
      formulaLatex: linkedConcept?.latexFormula,
      masteryStatus: 'learning',
      createdAt: now.toISOString(),
      sourceLabel: 'دفتر الأخطاء — تحويل ذكي'
    };

    existingIds.add(cardId);
    existingFronts.add(frontText);
    createdCards.push(newCard);
  }

  const merged = [...createdCards, ...existing];
  if (createdCards.length > 0) {
    saveNotebookFlashcards(merged, storage);
  }

  return {
    createdCount: createdCards.length,
    skippedCount,
    totalCount: merged.length,
    createdCards
  };
}

export function loadAnalyzedDocuments(storage?: StorageBackend): DocumentAnalysisResult[] {
  const backend = getStorage(storage);
  try {
    const raw = backend.getItem(ANALYZED_DOCS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DocumentAnalysisResult[]) : [];
  } catch {
    return [];
  }
}

export function saveAnalyzedDocuments(docs: DocumentAnalysisResult[], storage?: StorageBackend): void {
  const backend = getStorage(storage);
  try {
    backend.setItem(ANALYZED_DOCS_STORAGE_KEY, JSON.stringify(docs.slice(0, 12)));
  } catch {
    // ignore storage quota errors
  }
}

export function buildSearchableCorpus(
  analyzedDocs: DocumentAnalysisResult[],
  flashcards: NotebookFlashcard[],
  trustedDirectory: SubjectTrustedResourceDirectory[],
  subjectFilter: AssistantSubjectCode = 'ALL'
): SearchableCorpusItem[] {
  const items: SearchableCorpusItem[] = [];

  for (const doc of analyzedDocs) {
    if (subjectFilter !== 'ALL' && doc.subjectCode !== subjectFilter) continue;
    items.push({
      id: doc.id || `doc_${doc.fileName}`,
      title: `ملف محلَّل: ${doc.fileName}`,
      subjectCode: doc.subjectCode,
      sourceType: 'uploaded_doc',
      text: [
        ...doc.summaryPoints,
        doc.qaAnswer,
        ...doc.structuredEntities.map((e) => `${e.label}: ${e.value}`)
      ]
        .filter(Boolean)
        .join(' | ')
    });
  }

  for (const card of flashcards) {
    if (subjectFilter !== 'ALL' && card.subjectCode !== subjectFilter) continue;
    items.push({
      id: `fc_${card.id}`,
      title: `فلاش كارد: ${card.front}`,
      subjectCode: card.subjectCode,
      sourceType: 'flashcard',
      text: `${card.topic} — ${card.front} — ${card.back}`
    });
  }

  for (const concept of CONCEPTS_BANK) {
    if (subjectFilter !== 'ALL' && concept.subjectCode !== subjectFilter) continue;
    items.push({
      id: `conc_${concept.id}`,
      title: `كتيب المفاهيم: ${concept.title}`,
      subjectCode: concept.subjectCode,
      sourceType: 'concept_card',
      text: `${concept.chapter} — ${concept.explanation} — ${concept.examTip}`
    });
  }

  for (const unit of initialCurriculumUnits) {
    if (subjectFilter !== 'ALL' && unit.subjectCode !== subjectFilter) continue;
    items.push({
      id: `unit_${unit.id}`,
      title: `وحدة منهج: ${unit.title}`,
      subjectCode: unit.subjectCode,
      sourceType: 'curriculum',
      text: `${unit.subjectNameAr} — ${unit.description} — ${(unit.learningOutcomes || []).join('، ')}`
    });
  }

  for (const dir of trustedDirectory) {
    if (subjectFilter !== 'ALL' && dir.subjectCode !== subjectFilter) continue;
    items.push({
      id: `dir_${dir.subjectCode}`,
      title: `مصادر ${dir.subjectNameAr} الرسمية`,
      subjectCode: dir.subjectCode,
      sourceType: 'official_source',
      text: `${dir.availabilityNoteAr} ${dir.portals.map((p) => p.titleAr).join('، ')}`
    });
  }

  return items.slice(0, 60);
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الملف المختار.'));
    reader.readAsDataURL(file);
  });
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload || payload.ok === false) {
    throw new Error(
      payload?.error || `تعذر إتمام الطلب من الخادم (HTTP ${res.status}).`
    );
  }
  return payload as T;
}

export async function fetchTrustedSourcesDirectory(
  subjectCode: AssistantSubjectCode = 'ALL'
): Promise<SubjectTrustedResourceDirectory[]> {
  const query = subjectCode === 'ALL' ? '' : `?subjectCode=${encodeURIComponent(subjectCode)}`;
  const res = await fetch(`/api/assistant/trusted-sources${query}`);
  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.ok) {
    throw new Error(payload?.error || 'تعذر تحميل دليل المصادر الرسمية.');
  }
  return payload.subjects as SubjectTrustedResourceDirectory[];
}

export async function discoverOfficialSources(params: {
  subjectCode: string;
  subjectNameAr: string;
  topicQuery: string;
  trustedUrls?: string[];
}): Promise<DiscoverSourcesResult> {
  const data = await postJson<{ ok: true; result: DiscoverSourcesResult }>(
    '/api/assistant/discover-sources',
    params
  );
  return data.result;
}

export async function analyzeUploadedDocument(params: {
  fileName: string;
  mimeType: string;
  base64Data: string;
  subjectCode: string;
  subjectNameAr: string;
  question?: string;
  analysisMode: 'summary' | 'structured' | 'qa' | 'full';
}): Promise<DocumentAnalysisResult> {
  const data = await postJson<{ ok: true; analysis: DocumentAnalysisResult }>(
    '/api/assistant/analyze-document',
    params
  );
  return {
    ...data.analysis,
    id: `doc_${Date.now()}`,
    analyzedAt: new Date().toISOString()
  };
}

export async function runSemanticSearch(params: {
  queryText?: string;
  queryMediaBase64?: string;
  queryMediaMimeType?: string;
  queryMediaFileName?: string;
  items: SearchableCorpusItem[];
  topK?: number;
}): Promise<SemanticSearchResponse> {
  return postJson<SemanticSearchResponse & { ok: true }>(
    '/api/assistant/semantic-search',
    params
  );
}

export async function generatePedagogicalStudyPack(params: {
  subjectCode: string;
  subjectNameAr: string;
  topic: string;
  sourceContext: string;
  flashcardsCount?: number;
  quizCount?: number;
  exercisesCount?: number;
}): Promise<StudyPackGenerationResult> {
  const data = await postJson<{ ok: true; studyPack: StudyPackGenerationResult }>(
    '/api/assistant/generate-study-pack',
    params
  );
  return data.studyPack;
}
