import type { StorageBackend } from './studyPersistenceService';
import type { CurriculumFlashcard, CurriculumSubjectKey } from '../data/curriculumStudyPackData';

export const CURRICULUM_NOTES_STORAGE_KEY = 'thanaweya_curriculum_notes_v1';
export const CURRICULUM_FLASHCARDS_STORAGE_KEY = 'thanaweya_curriculum_flashcards_v1';

export type FlashcardMasteryStatus = 'new' | 'learning' | 'mastered';

export interface PersonalCurriculumNote {
  id: string;
  subjectCode: CurriculumSubjectKey;
  title: string;
  content: string;
  tag: 'summary' | 'formula' | 'exam_trap' | 'reminder';
  createdAt: string;
  updatedAt: string;
}

export interface FlashcardProgressRecord {
  status: FlashcardMasteryStatus;
  bookmarked: boolean;
  reviewCount: number;
  lastReviewedAt?: string;
}

interface StoredNotesState {
  version: 1;
  notes: PersonalCurriculumNote[];
  checklists: Record<string, Record<number, boolean>>;
  lastSavedAt: string;
}

interface StoredFlashcardsState {
  version: 1;
  progressById: Record<string, FlashcardProgressRecord>;
  customCards: CurriculumFlashcard[];
  lastSavedAt: string;
}

function resolveStorage(override?: StorageBackend): StorageBackend | null {
  if (override) return override;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

function safeReadJson<T>(storage: StorageBackend | null, key: string, fallback: T): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(storage: StorageBackend | null, key: string, value: unknown): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export class CurriculumStudyHubService {
  private storage?: StorageBackend;

  constructor(storage?: StorageBackend) {
    this.storage = storage;
  }

  private getNotesState(): StoredNotesState {
    const fallback: StoredNotesState = {
      version: 1,
      notes: [],
      checklists: {},
      lastSavedAt: ''
    };
    const loaded = safeReadJson<Partial<StoredNotesState>>(
      resolveStorage(this.storage),
      CURRICULUM_NOTES_STORAGE_KEY,
      fallback
    );
    return {
      version: 1,
      notes: Array.isArray(loaded.notes) ? loaded.notes : [],
      checklists: loaded.checklists && typeof loaded.checklists === 'object' ? loaded.checklists : {},
      lastSavedAt: typeof loaded.lastSavedAt === 'string' ? loaded.lastSavedAt : ''
    };
  }

  private saveNotesState(state: StoredNotesState): boolean {
    return safeWriteJson(resolveStorage(this.storage), CURRICULUM_NOTES_STORAGE_KEY, {
      ...state,
      lastSavedAt: new Date().toISOString()
    });
  }

  private getFlashcardsState(): StoredFlashcardsState {
    const fallback: StoredFlashcardsState = {
      version: 1,
      progressById: {},
      customCards: [],
      lastSavedAt: ''
    };
    const loaded = safeReadJson<Partial<StoredFlashcardsState>>(
      resolveStorage(this.storage),
      CURRICULUM_FLASHCARDS_STORAGE_KEY,
      fallback
    );
    return {
      version: 1,
      progressById:
        loaded.progressById && typeof loaded.progressById === 'object' ? loaded.progressById : {},
      customCards: Array.isArray(loaded.customCards) ? loaded.customCards : [],
      lastSavedAt: typeof loaded.lastSavedAt === 'string' ? loaded.lastSavedAt : ''
    };
  }

  private saveFlashcardsState(state: StoredFlashcardsState): boolean {
    return safeWriteJson(resolveStorage(this.storage), CURRICULUM_FLASHCARDS_STORAGE_KEY, {
      ...state,
      lastSavedAt: new Date().toISOString()
    });
  }

  // ---- Personal Notes CRUD ----
  getPersonalNotes(subjectCode?: CurriculumSubjectKey | 'ALL'): PersonalCurriculumNote[] {
    const notes = this.getNotesState().notes;
    if (!subjectCode || subjectCode === 'ALL') return notes;
    return notes.filter((n) => n.subjectCode === subjectCode);
  }

  addPersonalNote(input: {
    subjectCode: CurriculumSubjectKey;
    title: string;
    content: string;
    tag: PersonalCurriculumNote['tag'];
    now?: Date;
  }): { ok: boolean; note?: PersonalCurriculumNote; error?: string } {
    const title = input.title.trim();
    const content = input.content.trim();
    if (!title || !content) {
      return { ok: false, error: 'يرجى إدخال عنوان ومحتوى المذكرة الشخصية قبل الحفظ.' };
    }
    const iso = (input.now ?? new Date()).toISOString();
    const note: PersonalCurriculumNote = {
      id: `pnote_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      subjectCode: input.subjectCode,
      title,
      content,
      tag: input.tag,
      createdAt: iso,
      updatedAt: iso
    };
    const state = this.getNotesState();
    state.notes = [note, ...state.notes];
    const saved = this.saveNotesState(state);
    return { ok: saved, note };
  }

  updatePersonalNote(input: {
    id: string;
    title: string;
    content: string;
    tag: PersonalCurriculumNote['tag'];
    now?: Date;
  }): boolean {
    const title = input.title.trim();
    const content = input.content.trim();
    if (!title || !content) return false;
    const state = this.getNotesState();
    const idx = state.notes.findIndex((n) => n.id === input.id);
    if (idx === -1) return false;
    state.notes[idx] = {
      ...state.notes[idx],
      title,
      content,
      tag: input.tag,
      updatedAt: (input.now ?? new Date()).toISOString()
    };
    return this.saveNotesState(state);
  }

  deletePersonalNote(id: string): boolean {
    const state = this.getNotesState();
    state.notes = state.notes.filter((n) => n.id !== id);
    return this.saveNotesState(state);
  }

  // ---- Summary Checklist Persistence ----
  getChecklistState(capsuleId: string): Record<number, boolean> {
    return this.getNotesState().checklists[capsuleId] ?? {};
  }

  toggleChecklistItem(capsuleId: string, itemIndex: number): Record<number, boolean> {
    const state = this.getNotesState();
    const current = state.checklists[capsuleId] ?? {};
    const next = { ...current, [itemIndex]: !current[itemIndex] };
    state.checklists[capsuleId] = next;
    this.saveNotesState(state);
    return next;
  }

  // ---- Flashcards Mastery, Bookmarks & Custom Cards ----
  getAllProgressMap(): Record<string, FlashcardProgressRecord> {
    return this.getFlashcardsState().progressById;
  }

  getCardProgress(cardId: string): FlashcardProgressRecord {
    return (
      this.getFlashcardsState().progressById[cardId] ?? {
        status: 'new',
        bookmarked: false,
        reviewCount: 0
      }
    );
  }

  setCardMastery(cardId: string, status: FlashcardMasteryStatus, now?: Date): FlashcardProgressRecord {
    const state = this.getFlashcardsState();
    const prev = state.progressById[cardId] ?? {
      status: 'new',
      bookmarked: false,
      reviewCount: 0
    };
    const next: FlashcardProgressRecord = {
      ...prev,
      status,
      reviewCount: prev.reviewCount + 1,
      lastReviewedAt: (now ?? new Date()).toISOString()
    };
    state.progressById[cardId] = next;
    this.saveFlashcardsState(state);
    return next;
  }

  toggleCardBookmark(cardId: string): FlashcardProgressRecord {
    const state = this.getFlashcardsState();
    const prev = state.progressById[cardId] ?? {
      status: 'new',
      bookmarked: false,
      reviewCount: 0
    };
    const next: FlashcardProgressRecord = {
      ...prev,
      bookmarked: !prev.bookmarked
    };
    state.progressById[cardId] = next;
    this.saveFlashcardsState(state);
    return next;
  }

  resetFlashcardProgress(cardIds?: string[]): boolean {
    const state = this.getFlashcardsState();
    if (!cardIds) {
      state.progressById = {};
    } else {
      for (const id of cardIds) {
        delete state.progressById[id];
      }
    }
    return this.saveFlashcardsState(state);
  }

  getCustomFlashcards(subjectCode?: CurriculumSubjectKey | 'ALL'): CurriculumFlashcard[] {
    const cards = this.getFlashcardsState().customCards;
    if (!subjectCode || subjectCode === 'ALL') return cards;
    return cards.filter((c) => c.subjectCode === subjectCode);
  }

  addCustomFlashcard(input: {
    subjectCode: CurriculumSubjectKey;
    topicTag: string;
    front: string;
    back: string;
    hint?: string;
    difficulty: 'easy' | 'medium' | 'hard';
    direction: 'rtl' | 'ltr';
  }): { ok: boolean; card?: CurriculumFlashcard; error?: string } {
    const front = input.front.trim();
    const back = input.back.trim();
    if (!front || !back) {
      return { ok: false, error: 'يرجى كتابة وجه البطاقة (السؤال) وظهرها (الإجابة) قبل الحفظ.' };
    }
    const card: CurriculumFlashcard = {
      id: `fc_custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      subjectCode: input.subjectCode,
      topicTag: input.topicTag.trim() || 'بطاقة شخصية',
      front,
      back,
      hint: input.hint?.trim() || undefined,
      difficulty: input.difficulty,
      direction: input.direction,
      sourceLabel: 'محفوظة محلياً بواسطة الطالب',
      isCustom: true
    };
    const state = this.getFlashcardsState();
    state.customCards = [card, ...state.customCards];
    const saved = this.saveFlashcardsState(state);
    return { ok: saved, card };
  }

  deleteCustomFlashcard(cardId: string): boolean {
    const state = this.getFlashcardsState();
    state.customCards = state.customCards.filter((c) => c.id !== cardId);
    delete state.progressById[cardId];
    return this.saveFlashcardsState(state);
  }

  getLastSavedTimestamp(): string {
    const n = this.getNotesState().lastSavedAt;
    const f = this.getFlashcardsState().lastSavedAt;
    return n > f ? n : f;
  }
}

export const curriculumStudyHubService = new CurriculumStudyHubService();
