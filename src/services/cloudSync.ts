import { getSupabase } from './supabaseClient';
import { studyPersistenceService } from './studyPersistenceService';
import { SyncController, createSyncController, isCloudUserId, type SyncControllerState } from './syncController';
import { MIN_SYNC_PASSPHRASE_LENGTH } from './hybridSync';
import type { CurriculumUnit } from '../types';

/**
 * App-level singleton around the sync controller.
 * - Electron: the passphrase is stored with DPAPI (safeStorage) and sync restarts automatically.
 * - Browser/dev: the passphrase lives in memory only, so it is asked again on every launch.
 */

type Listener = (s: CloudSyncState) => void;

export interface CloudSyncState extends SyncControllerState {
  enabled: boolean;
  /** Why sync is unavailable right now (not signed in, Supabase not configured, ...). */
  unavailableReason: string | null;
}

let controller: SyncController | null = null;
let unsubscribe: (() => void) | null = null;
let activeUserId: string | null = null;
const listeners = new Set<Listener>();
let state: CloudSyncState = {
  enabled: false,
  unavailableReason: null,
  status: 'idle',
  lastSyncAt: null,
  pendingAttempts: 0,
  pendingMistakes: 0,
  lastError: null
};

function publish(patch: Partial<CloudSyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}

function bridge() {
  return typeof window !== 'undefined' ? window.electronAPI : undefined;
}

export const cloudSync = {
  getState: () => state,

  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  /** Starts sync with a passphrase. Optionally remembers it (Electron only). */
  async enable(userId: string, passphrase: string, units: CurriculumUnit[], remember = true): Promise<{ ok: boolean; error?: string }> {
    this.disable();
    if (!isCloudUserId(userId)) {
      const unavailableReason = 'سجّل الدخول بحسابك أولاً لتفعيل المزامنة السحابية.';
      publish({ enabled: false, unavailableReason });
      return { ok: false, error: unavailableReason };
    }
    const client = getSupabase();
    if (!client) {
      const unavailableReason = 'إعدادات السحابة (Supabase) غير مهيأة في هذه النسخة.';
      publish({ enabled: false, unavailableReason });
      return { ok: false, error: unavailableReason };
    }
    if (passphrase.length < MIN_SYNC_PASSPHRASE_LENGTH) {
      return { ok: false, error: `عبارة المزامنة يجب ألا تقل عن ${MIN_SYNC_PASSPHRASE_LENGTH} أحرف.` };
    }
    try {
      const storage = typeof localStorage !== 'undefined' ? localStorage : { getItem: () => null, setItem: () => {} };
      controller = createSyncController({ client, userId, passphrase, service: studyPersistenceService, storage, units });
      unsubscribe = controller.subscribe((s) => publish({ ...s }));
      activeUserId = userId;
      publish({ enabled: true, unavailableReason: null, lastError: null });
      if (remember) await bridge()?.saveSyncPassphrase?.(userId, passphrase);
      await controller.start();
      return { ok: true };
    } catch (err) {
      this.disable();
      return { ok: false, error: err instanceof Error ? err.message : 'تعذر تفعيل المزامنة.' };
    }
  },

  /** On launch / sign-in: resume with the DPAPI-stored passphrase if there is one. */
  async resume(userId: string, units: CurriculumUnit[]): Promise<boolean> {
    if (controller && activeUserId === userId) return true;
    if (!isCloudUserId(userId)) return false;
    try {
      const saved = await bridge()?.getSyncPassphrase?.(userId);
      if (!saved) return false;
      return (await this.enable(userId, saved, units, false)).ok;
    } catch {
      return false;
    }
  },

  async syncNow() {
    return controller?.syncNow() ?? null;
  },

  /** Stops sync (keeps the stored passphrase). Used on sign-out. */
  disable() {
    unsubscribe?.();
    unsubscribe = null;
    controller?.stop();
    controller = null;
    activeUserId = null;
    publish({ enabled: false, status: 'idle' });
  },

  /** Stops sync and forgets the stored passphrase. */
  async forget(userId: string) {
    this.disable();
    try {
      await bridge()?.clearSyncPassphrase?.(userId);
    } catch {
      /* nothing stored */
    }
  }
};
