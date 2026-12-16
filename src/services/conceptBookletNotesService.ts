import type { PersistenceResult, StorageBackend } from './studyPersistenceService';

export type ConceptNoteCategory = 'exam_trap' | 'problem_link' | 'quick_note';
export type ConceptMasteryStatus = 'mastered' | 'needs_review';

export interface ConceptCardNote {
  id: string;
  conceptId: string;
  category: ConceptNoteCategory;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConceptCardState {
  bookmarkedIds: string[];
  masteryMap: Record<string, ConceptMasteryStatus>;
}

export const CONCEPT_NOTE_CATEGORY_LABELS: Record<ConceptNoteCategory, string> = {
  exam_trap: 'تنبيه امتحاني',
  problem_link: 'ربط بمسألة',
  quick_note: 'ملاحظة شخصية'
};

const CARD_NOTES_KEY = 'thanaweya_concept_card_notes_v1';
const CARD_STATE_KEY = 'thanaweya_concept_card_state_v1';

const memoryFallback = new Map<string, string>();

function getDefaultStorage(): StorageBackend {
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

export class ConceptBookletNotesService {
  private storage: StorageBackend;

  constructor(storage?: StorageBackend) {
    this.storage = storage || getDefaultStorage();
  }

  public setStorageBackend(storage: StorageBackend): void {
    this.storage = storage;
  }

  public getAllNotes(): ConceptCardNote[] {
    try {
      const raw = this.storage.getItem(CARD_NOTES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (n): n is ConceptCardNote =>
          Boolean(n && typeof n.id === 'string' && typeof n.conceptId === 'string' && typeof n.content === 'string')
      );
    } catch {
      return [];
    }
  }

  public getNotesForConcept(conceptId: string): ConceptCardNote[] {
    return this.getAllNotes()
      .filter((n) => n.conceptId === conceptId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public addNote(input: {
    conceptId: string;
    category: ConceptNoteCategory;
    content: string;
    now?: Date;
  }): PersistenceResult<ConceptCardNote> {
    const trimmed = (input.content || '').trim();
    if (!trimmed) {
      return { ok: false, error: 'يرجى كتابة نص الملاحظة قبل الحفظ.' };
    }
    try {
      const nowIso = (input.now || new Date()).toISOString();
      const note: ConceptCardNote = {
        id: `cn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        conceptId: input.conceptId,
        category: input.category,
        content: trimmed,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      const all = this.getAllNotes();
      const next = [note, ...all];
      const serialized = JSON.stringify(next);
      this.storage.setItem(CARD_NOTES_KEY, serialized);
      if (this.storage.getItem(CARD_NOTES_KEY) !== serialized) {
        return { ok: false, error: 'تعذر التحقق من حفظ الملاحظة محلياً.' };
      }
      return { ok: true, data: note, savedAt: nowIso };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'فشل حفظ الملاحظة.' };
    }
  }

  public updateNote(input: {
    noteId: string;
    category: ConceptNoteCategory;
    content: string;
    now?: Date;
  }): PersistenceResult<ConceptCardNote> {
    const trimmed = (input.content || '').trim();
    if (!trimmed) {
      return { ok: false, error: 'نص الملاحظة لا يمكن أن يكون فارغاً.' };
    }
    try {
      const all = this.getAllNotes();
      const idx = all.findIndex((n) => n.id === input.noteId);
      if (idx === -1) {
        return { ok: false, error: 'لم يتم العثور على الملاحظة المطلوبة.' };
      }
      const nowIso = (input.now || new Date()).toISOString();
      const updated: ConceptCardNote = {
        ...all[idx],
        category: input.category,
        content: trimmed,
        updatedAt: nowIso
      };
      all[idx] = updated;
      const serialized = JSON.stringify(all);
      this.storage.setItem(CARD_NOTES_KEY, serialized);
      if (this.storage.getItem(CARD_NOTES_KEY) !== serialized) {
        return { ok: false, error: 'تعذر التحقق من تحديث الملاحظة.' };
      }
      return { ok: true, data: updated, savedAt: nowIso };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'فشل تحديث الملاحظة.' };
    }
  }

  public deleteNote(noteId: string): PersistenceResult<void> {
    try {
      const all = this.getAllNotes();
      const next = all.filter((n) => n.id !== noteId);
      const serialized = JSON.stringify(next);
      this.storage.setItem(CARD_NOTES_KEY, serialized);
      if (this.storage.getItem(CARD_NOTES_KEY) !== serialized) {
        return { ok: false, error: 'تعذر التحقق من حذف الملاحظة.' };
      }
      return { ok: true, savedAt: new Date().toISOString() };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'فشل حذف الملاحظة.' };
    }
  }

  public getCardState(): ConceptCardState {
    try {
      const raw = this.storage.getItem(CARD_STATE_KEY);
      if (!raw) return { bookmarkedIds: [], masteryMap: {} };
      const parsed = JSON.parse(raw);
      return {
        bookmarkedIds: Array.isArray(parsed?.bookmarkedIds) ? parsed.bookmarkedIds : [],
        masteryMap:
          parsed?.masteryMap && typeof parsed.masteryMap === 'object'
            ? parsed.masteryMap
            : {}
      };
    } catch {
      return { bookmarkedIds: [], masteryMap: {} };
    }
  }

  public toggleBookmark(conceptId: string): PersistenceResult<ConceptCardState> {
    try {
      const state = this.getCardState();
      const exists = state.bookmarkedIds.includes(conceptId);
      const next: ConceptCardState = {
        ...state,
        bookmarkedIds: exists
          ? state.bookmarkedIds.filter((id) => id !== conceptId)
          : [...state.bookmarkedIds, conceptId]
      };
      const serialized = JSON.stringify(next);
      this.storage.setItem(CARD_STATE_KEY, serialized);
      return { ok: true, data: next, savedAt: new Date().toISOString() };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'فشل تحديث المفضلة.' };
    }
  }

  public bookmarkMany(conceptIds: string[]): PersistenceResult<ConceptCardState> {
    try {
      const state = this.getCardState();
      const merged = Array.from(new Set([...state.bookmarkedIds, ...conceptIds]));
      const next: ConceptCardState = {
        ...state,
        bookmarkedIds: merged
      };
      const serialized = JSON.stringify(next);
      this.storage.setItem(CARD_STATE_KEY, serialized);
      return { ok: true, data: next, savedAt: new Date().toISOString() };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'فشل حفظ المعادلات المحددة.' };
    }
  }

  public setMastery(
    conceptId: string,
    status: ConceptMasteryStatus | null
  ): PersistenceResult<ConceptCardState> {
    try {
      const state = this.getCardState();
      const masteryMap = { ...state.masteryMap };
      if (status === null) {
        delete masteryMap[conceptId];
      } else {
        masteryMap[conceptId] = status;
      }
      const next: ConceptCardState = { ...state, masteryMap };
      const serialized = JSON.stringify(next);
      this.storage.setItem(CARD_STATE_KEY, serialized);
      return { ok: true, data: next, savedAt: new Date().toISOString() };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'فشل تحديث حالة الإتقان.' };
    }
  }
}

export const conceptBookletNotesService = new ConceptBookletNotesService();
