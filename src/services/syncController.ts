import type { SupabaseClient } from '@supabase/supabase-js';
import type { CurriculumUnit, MistakeEntry } from '../types';
import {
  HybridSyncEngine,
  createAesGcmCodec,
  deriveSyncKey,
  emptySyncMeta,
  type SyncLocalStore,
  type SyncMeta,
  type SyncMetaStore,
  type SyncRemote,
  type SyncResult,
  type SyncStatus
} from './hybridSync';
import { createSupabaseSyncRemote } from './supabaseSyncRemote';
import type { StorageBackend, StudyPersistenceService } from './studyPersistenceService';

const META_KEY_PREFIX = 'thanaweya_sync_meta_v1:';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const AUTO_SYNC_INTERVAL_MS = 5 * 60_000;

export function isCloudUserId(id: string | undefined | null): id is string {
  return typeof id === 'string' && UUID_RE.test(id);
}

/** Per-user sync bookkeeping persisted in local storage (never mixes two students' state). */
export function createMetaStore(storage: StorageBackend, userId: string): SyncMetaStore {
  const key = META_KEY_PREFIX + userId;
  return {
    get(): SyncMeta {
      try {
        const raw = storage.getItem(key);
        if (!raw) return emptySyncMeta();
        const p = JSON.parse(raw) as Partial<SyncMeta>;
        return {
          pushedAttemptIds: Array.isArray(p.pushedAttemptIds) ? p.pushedAttemptIds.filter((x) => typeof x === 'string') : [],
          pushedMistakeStamps:
            p.pushedMistakeStamps && typeof p.pushedMistakeStamps === 'object' ? p.pushedMistakeStamps : {},
          lastSyncAt: typeof p.lastSyncAt === 'string' ? p.lastSyncAt : null
        };
      } catch {
        return emptySyncMeta();
      }
    },
    set(meta) {
      storage.setItem(key, JSON.stringify(meta));
    }
  };
}

/**
 * Fills the display fields the cloud does not store (question text, answer, explanation) from the
 * bundled curriculum. A cloud-only mistake whose question is not in this app version stays unresolved
 * (empty text) and is skipped by `applyMergedMistakes` instead of showing a blank card.
 */
export function createDisplayResolver(units: CurriculumUnit[]) {
  const index = new Map<string, { unit: CurriculumUnit; q: CurriculumUnit['practiceQuestions'][number] }>();
  for (const unit of units) for (const q of unit.practiceQuestions) index.set(`${q.id}::${q.questionVersion}`, { unit, q });
  return (m: MistakeEntry): MistakeEntry => {
    if (m.questionText) return m;
    const hit = index.get(`${m.questionId}::${m.questionVersion}`);
    if (!hit) return m;
    return {
      ...m,
      subjectNameAr: hit.unit.subjectNameAr,
      questionText: hit.q.questionText,
      correctKey: hit.q.correctKey,
      explanation: hit.q.explanation,
      solutionSteps: hit.q.solutionSteps
    };
  };
}

export function createLocalStoreAdapter(
  service: Pick<StudyPersistenceService, 'getAttempts' | 'getMistakes' | 'mergeRemoteAttempts' | 'applyMergedMistakes'>,
  hydrate: (m: MistakeEntry) => MistakeEntry
): SyncLocalStore {
  return {
    getAttempts: () => service.getAttempts(),
    getMistakes: () => service.getMistakes(),
    mergeRemoteAttempts: (a) => service.mergeRemoteAttempts(a),
    applyMergedMistakes: (list) => service.applyMergedMistakes(list.map(hydrate))
  };
}

export interface SyncControllerState {
  status: SyncStatus;
  lastSyncAt: string | null;
  pendingAttempts: number;
  pendingMistakes: number;
  lastError: string | null;
}

export interface SyncControllerDeps {
  userId: string;
  passphrase: string;
  remote: SyncRemote;
  local: SyncLocalStore;
  meta: SyncMetaStore;
  isOnline?: () => boolean;
}

/** Owns the engine lifecycle: initial sync, periodic sync, sync when the network returns. */
export class SyncController {
  private engine: HybridSyncEngine | null = null;
  private interval: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<(s: SyncControllerState) => void>();
  private state: SyncControllerState = { status: 'idle', lastSyncAt: null, pendingAttempts: 0, pendingMistakes: 0, lastError: null };
  private onlineHandler = () => void this.syncNow();

  constructor(private readonly deps: SyncControllerDeps) {}

  getState(): SyncControllerState {
    return this.state;
  }

  subscribe(fn: (s: SyncControllerState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  async start(): Promise<void> {
    const key = await deriveSyncKey(this.deps.passphrase, this.deps.userId);
    this.engine = new HybridSyncEngine({
      local: this.deps.local,
      remote: this.deps.remote,
      meta: this.deps.meta,
      codec: await createAesGcmCodec(key)
    });
    if (typeof window !== 'undefined') window.addEventListener('online', this.onlineHandler);
    this.interval = setInterval(() => void this.syncNow(), AUTO_SYNC_INTERVAL_MS);
    await this.syncNow();
  }

  stop(): void {
    if (typeof window !== 'undefined') window.removeEventListener('online', this.onlineHandler);
    if (this.interval) clearInterval(this.interval);
    this.interval = null;
    this.engine?.stop();
    this.engine = null;
  }

  async syncNow(): Promise<SyncResult | null> {
    if (!this.engine) return null;
    const online = this.deps.isOnline ? this.deps.isOnline() : typeof navigator === 'undefined' || navigator.onLine;
    if (!online) {
      this.publish({ status: 'offline' });
      return null;
    }
    this.publish({ status: 'syncing' });
    const result = await this.engine.syncNow();
    if (!result.ok && result.status !== 'syncing') this.engine.scheduleRetry();
    this.publish({
      status: result.status,
      pendingAttempts: result.pendingAttempts,
      pendingMistakes: result.pendingMistakes,
      lastError: result.ok ? null : result.error ?? null,
      lastSyncAt: result.ok ? this.deps.meta.get().lastSyncAt : this.state.lastSyncAt
    });
    return result;
  }

  private publish(patch: Partial<SyncControllerState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l(this.state));
  }
}

/** Convenience factory used by the app: wires Supabase, the study service and the curriculum. */
export function createSyncController(args: {
  client: SupabaseClient;
  userId: string;
  passphrase: string;
  service: StudyPersistenceService;
  storage: StorageBackend;
  units: CurriculumUnit[];
}): SyncController {
  return new SyncController({
    userId: args.userId,
    passphrase: args.passphrase,
    remote: createSupabaseSyncRemote(args.client, args.userId),
    local: createLocalStoreAdapter(args.service, createDisplayResolver(args.units)),
    meta: createMetaStore(args.storage, args.userId)
  });
}
