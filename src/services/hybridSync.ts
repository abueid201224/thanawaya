import type { MistakeEntry, StudyAttempt } from '../types';

/**
 * Hybrid sync engine: local SQLite stays the source of truth, Supabase is a replica.
 *
 * - Attempts are append-only, so they are de-duplicated by their client id.
 * - Mistakes are merged per (questionId, questionVersion) with last-write-wins on
 *   `updatedAt`. An exact tie keeps the local copy so a device never loses its own edit.
 * - The free-text `studentNote` is encrypted before it leaves the device.
 * - Every network failure leaves the local data untouched and schedules a retry with
 *   exponential back-off. The engine never throws to its caller.
 *
 * The engine only talks to the `SyncLocalStore` and `SyncRemote` interfaces, so it is
 * testable without a network, a database or Supabase.
 */

export interface SyncLocalStore {
  getAttempts(): StudyAttempt[];
  getMistakes(): MistakeEntry[];
  /** Inserts attempts that are not stored yet (matched by id). Returns how many were added. */
  mergeRemoteAttempts(attempts: StudyAttempt[]): number;
  /** Replaces the local copy of each mistake with the given (already merged) entry. */
  applyMergedMistakes(mistakes: MistakeEntry[]): number;
}

export interface SyncRemote {
  pushAttempts(attempts: StudyAttempt[]): Promise<void>;
  pushMistakes(mistakes: MistakeEntry[]): Promise<void>;
  pullAttempts(): Promise<StudyAttempt[]>;
  pullMistakes(): Promise<MistakeEntry[]>;
}

export interface FieldCodec {
  encrypt(plain: string): Promise<string>;
  decrypt(cipher: string): Promise<string>;
}

export interface SyncMetaStore {
  get(): SyncMeta;
  set(meta: SyncMeta): void;
}

export interface SyncMeta {
  /** Ids of attempts already confirmed on the server. */
  pushedAttemptIds: string[];
  /** `updatedAt` of each mistake as last confirmed on the server, keyed by `mistakeKey`. */
  pushedMistakeStamps: Record<string, string>;
  lastSyncAt: string | null;
}

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';

export interface SyncResult {
  ok: boolean;
  status: SyncStatus;
  pushedAttempts: number;
  pushedMistakes: number;
  pulledAttempts: number;
  mergedMistakes: number;
  pendingAttempts: number;
  pendingMistakes: number;
  error?: string;
}

export const ENCRYPTED_PREFIX = 'enc:v1:';

export function emptySyncMeta(): SyncMeta {
  return { pushedAttemptIds: [], pushedMistakeStamps: {}, lastSyncAt: null };
}

export function mistakeKey(m: Pick<MistakeEntry, 'questionId' | 'questionVersion'>): string {
  return `${m.questionId}@${m.questionVersion}`;
}

function time(iso: string | undefined): number {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : 0;
}

/** Last-write-wins merge of two mistake lists. Pure. */
export function mergeMistakes(
  local: MistakeEntry[],
  remote: MistakeEntry[]
): { merged: MistakeEntry[]; changedLocally: MistakeEntry[] } {
  const byKey = new Map<string, MistakeEntry>();
  for (const m of local) byKey.set(mistakeKey(m), m);

  const changedLocally: MistakeEntry[] = [];
  for (const r of remote) {
    const key = mistakeKey(r);
    const l = byKey.get(key);
    if (!l) {
      byKey.set(key, r);
      changedLocally.push(r);
    } else if (time(r.updatedAt) > time(l.updatedAt)) {
      // Keep the local row id and the display fields (the cloud only stores progress state).
      const winner: MistakeEntry = {
        ...r,
        id: l.id,
        subjectNameAr: l.subjectNameAr,
        questionText: l.questionText,
        selectedKey: l.selectedKey,
        correctKey: l.correctKey,
        explanation: l.explanation,
        solutionSteps: l.solutionSteps
      };
      byKey.set(key, winner);
      changedLocally.push(winner);
    }
  }
  return { merged: [...byKey.values()], changedLocally };
}

export function dedupeAttempts(local: StudyAttempt[], remote: StudyAttempt[]): StudyAttempt[] {
  const known = new Set(local.map((a) => a.id));
  const seen = new Set<string>();
  const fresh: StudyAttempt[] = [];
  for (const a of remote) {
    if (known.has(a.id) || seen.has(a.id)) continue;
    seen.add(a.id);
    fresh.push(a);
  }
  return fresh;
}

export function nextBackoffMs(failures: number, baseMs = 5_000, maxMs = 15 * 60_000): number {
  const n = Math.max(0, Math.floor(failures));
  return Math.min(maxMs, baseMs * 2 ** Math.min(n, 20));
}

export function isNetworkError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return /network|fetch failed|failed to fetch|ECONN|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|timeout|offline/i.test(msg);
}

/** AES-256-GCM codec built on WebCrypto (available in Electron renderer and Node 20+). */
export async function createAesGcmCodec(rawKey: Uint8Array): Promise<FieldCodec> {
  if (rawKey.byteLength !== 32) throw new Error('مفتاح التشفير يجب أن يكون 32 بايت');
  const subtle = globalThis.crypto.subtle;
  const key = await subtle.importKey('raw', rawKey as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
  const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  return {
    async encrypt(plain) {
      const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain)));
      const out = new Uint8Array(iv.length + ct.length);
      out.set(iv);
      out.set(ct, iv.length);
      return ENCRYPTED_PREFIX + b64(out);
    },
    async decrypt(cipher) {
      if (!cipher.startsWith(ENCRYPTED_PREFIX)) return cipher;
      const raw = unb64(cipher.slice(ENCRYPTED_PREFIX.length));
      const pt = await subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12));
      return new TextDecoder().decode(pt);
    }
  };
}

export const MIN_SYNC_PASSPHRASE_LENGTH = 8;
const PBKDF2_ITERATIONS = 310_000;

/**
 * Derives the 32-byte note-encryption key from the student's sync passphrase.
 * The salt is derived from the user id, so every device of the same student gets the same key
 * without any server-side secret. The passphrase itself never leaves the device.
 */
export async function deriveSyncKey(passphrase: string, userId: string): Promise<Uint8Array> {
  if (typeof passphrase !== 'string' || passphrase.length < MIN_SYNC_PASSPHRASE_LENGTH) {
    throw new Error(`عبارة المزامنة يجب ألا تقل عن ${MIN_SYNC_PASSPHRASE_LENGTH} أحرف`);
  }
  if (!userId) throw new Error('معرّف المستخدم مطلوب');
  const subtle = globalThis.crypto.subtle;
  const enc = new TextEncoder();
  const salt = new Uint8Array(await subtle.digest('SHA-256', enc.encode(`thanaweya-sync-v1:${userId}`)));
  const base = await subtle.importKey('raw', enc.encode(passphrase.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    base,
    256
  );
  return new Uint8Array(bits);
}

export interface HybridSyncOptions {
  local: SyncLocalStore;
  remote: SyncRemote;
  meta: SyncMetaStore;
  codec: FieldCodec;
  now?: () => Date;
}

export class HybridSyncEngine {
  private running = false;
  private failures = 0;
  private status: SyncStatus = 'idle';
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly opts: HybridSyncOptions) {}

  getStatus(): SyncStatus {
    return this.status;
  }

  getPending(): { attempts: number; mistakes: number } {
    const meta = this.opts.meta.get();
    const pushed = new Set(meta.pushedAttemptIds);
    return {
      attempts: this.opts.local.getAttempts().filter((a) => !pushed.has(a.id)).length,
      mistakes: this.opts.local
        .getMistakes()
        .filter((m) => meta.pushedMistakeStamps[mistakeKey(m)] !== m.updatedAt).length
    };
  }

  /** Runs one sync pass. Concurrent calls collapse into the running one. */
  async syncNow(): Promise<SyncResult> {
    if (this.running) return this.result(false, 'syncing', {});
    this.running = true;
    this.status = 'syncing';
    try {
      const counts = await this.pass();
      this.failures = 0;
      this.status = 'idle';
      return this.result(true, 'idle', counts);
    } catch (err) {
      this.failures += 1;
      this.status = isNetworkError(err) ? 'offline' : 'error';
      const error = err instanceof Error ? err.message : String(err);
      return this.result(false, this.status, {}, error);
    } finally {
      this.running = false;
    }
  }

  /** Schedules a retry using exponential back-off. Returns the delay used. */
  scheduleRetry(setT: typeof setTimeout = setTimeout): number {
    const delay = nextBackoffMs(this.failures - 1);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setT(() => void this.syncNow(), delay);
    return delay;
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private async pass() {
    const { local, remote, meta, codec } = this.opts;
    const state = meta.get();
    const pushedIds = new Set(state.pushedAttemptIds);

    // 1) Push: only what the server has not confirmed yet.
    const newAttempts = local.getAttempts().filter((a) => !pushedIds.has(a.id));
    const dirtyMistakes = local
      .getMistakes()
      .filter((m) => state.pushedMistakeStamps[mistakeKey(m)] !== m.updatedAt);

    if (newAttempts.length) await remote.pushAttempts(newAttempts);
    if (dirtyMistakes.length) {
      await remote.pushMistakes(await Promise.all(dirtyMistakes.map((m) => this.seal(m))));
    }

    // Persist push progress immediately so a crash during pull never re-sends everything.
    const afterPush: SyncMeta = {
      ...state,
      pushedAttemptIds: [...state.pushedAttemptIds, ...newAttempts.map((a) => a.id)],
      pushedMistakeStamps: {
        ...state.pushedMistakeStamps,
        ...Object.fromEntries(dirtyMistakes.map((m) => [mistakeKey(m), m.updatedAt]))
      }
    };
    meta.set(afterPush);

    // 2) Pull and merge.
    const remoteAttempts = await remote.pullAttempts();
    const freshAttempts = dedupeAttempts(local.getAttempts(), remoteAttempts);
    const pulledAttempts = freshAttempts.length ? local.mergeRemoteAttempts(freshAttempts) : 0;

    const unreadable = new Set<string>();
    const remoteMistakes = await Promise.all(
      (await remote.pullMistakes()).map((m) => this.open(m, unreadable))
    );
    const localMistakes = local.getMistakes();
    const localNotes = new Map(localMistakes.map((m) => [mistakeKey(m), m.studentNote]));
    const changedLocally = mergeMistakes(localMistakes, remoteMistakes).changedLocally.map((m) =>
      // A note we could not decrypt must never wipe the readable local note.
      unreadable.has(mistakeKey(m)) ? { ...m, studentNote: localNotes.get(mistakeKey(m)) ?? '' } : m
    );
    const mergedMistakes = changedLocally.length ? local.applyMergedMistakes(changedLocally) : 0;

    const stamps = { ...afterPush.pushedMistakeStamps };
    for (const m of changedLocally) stamps[mistakeKey(m)] = m.updatedAt;
    meta.set({
      pushedAttemptIds: [...new Set([...afterPush.pushedAttemptIds, ...remoteAttempts.map((a) => a.id)])],
      pushedMistakeStamps: stamps,
      lastSyncAt: (this.opts.now?.() ?? new Date()).toISOString()
    });

    return {
      pushedAttempts: newAttempts.length,
      pushedMistakes: dirtyMistakes.length,
      pulledAttempts,
      mergedMistakes
    };
  }

  private async seal(m: MistakeEntry): Promise<MistakeEntry> {
    const note = m.studentNote;
    if (!note || note.startsWith(ENCRYPTED_PREFIX)) return m;
    return { ...m, studentNote: await this.opts.codec.encrypt(note) };
  }

  private async open(m: MistakeEntry, unreadable: Set<string>): Promise<MistakeEntry> {
    if (!m.studentNote?.startsWith(ENCRYPTED_PREFIX)) return m;
    try {
      return { ...m, studentNote: await this.opts.codec.decrypt(m.studentNote) };
    } catch {
      // Wrong key (e.g. another device's key): never show ciphertext as text.
      unreadable.add(mistakeKey(m));
      return { ...m, studentNote: '' };
    }
  }

  private result(
    ok: boolean,
    status: SyncStatus,
    c: Partial<Pick<SyncResult, 'pushedAttempts' | 'pushedMistakes' | 'pulledAttempts' | 'mergedMistakes'>>,
    error?: string
  ): SyncResult {
    const pending = this.getPending();
    return {
      ok,
      status,
      pushedAttempts: c.pushedAttempts ?? 0,
      pushedMistakes: c.pushedMistakes ?? 0,
      pulledAttempts: c.pulledAttempts ?? 0,
      mergedMistakes: c.mergedMistakes ?? 0,
      pendingAttempts: pending.attempts,
      pendingMistakes: pending.mistakes,
      ...(error ? { error } : {})
    };
  }
}
