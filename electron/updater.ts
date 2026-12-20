/**
 * Electron Auto-Updater Controller (electron-updater)
 *
 * Enforces strict production guardrails:
 * - Disables updates in development (!isPackaged / NODE_ENV === 'development')
 * - Disables updates for NSIS portable builds (PORTABLE_EXECUTABLE_DIR / PORTABLE_EXECUTABLE_FILE)
 * - Uses explicit user/staged control (autoDownload = false, autoInstallOnAppQuit = false)
 * - Supports full state machine: idle, disabled, checking, available, not-available, downloading, downloaded, error
 * - Dependency-injected adapter for deterministic IPC and mock unit testing
 */

export type UpdaterState =
  | 'idle'
  | 'disabled'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error';

export type UpdaterDisableReason =
  | 'development'
  | 'portable'
  | 'unsupported-platform'
  | null;

export interface UpdaterStatusSnapshot {
  status: UpdaterState;
  currentVersion: string;
  availableVersion?: string;
  releaseDate?: string;
  releaseNotes?: string;
  percent?: number;
  bytesPerSecond?: number;
  transferred?: number;
  total?: number;
  error?: string;
  reason: UpdaterDisableReason;
  messageAr?: string;
  canUpdate: boolean;
  isPortable: boolean;
  isDev: boolean;
}

export interface UpdaterActionResult {
  ok: boolean;
  snapshot: UpdaterStatusSnapshot;
  error?: string;
}

export interface UpdateEligibilityInput {
  isPackaged: boolean;
  nodeEnv?: string;
  env: Record<string, string | undefined>;
  platform: string;
}

export interface UpdateEligibility {
  canUpdate: boolean;
  isDev: boolean;
  isPortable: boolean;
  reason: UpdaterDisableReason;
  messageAr?: string;
}

export interface UpdateInfoLike {
  version?: string;
  releaseDate?: string;
  releaseNotes?: string | Array<{ note?: string | null }> | null;
}

export interface ProgressInfoLike {
  percent?: number;
  bytesPerSecond?: number;
  transferred?: number;
  total?: number;
}

export interface AutoUpdaterLogger {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

export interface AutoUpdaterAdapter {
  autoDownload: boolean;
  autoInstallOnAppQuit: boolean;
  allowPrerelease?: boolean;
  allowDowngrade?: boolean;
  logger?: AutoUpdaterLogger | null;
  on: (event: string, listener: (...args: unknown[]) => void) => unknown;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => unknown;
  setFeedURL?: (options: Record<string, unknown>) => void;
  checkForUpdates: () => Promise<unknown>;
  downloadUpdate: () => Promise<unknown>;
  quitAndInstall: (isSilent?: boolean, isForceRunAfter?: boolean) => void;
}

export interface AppUpdaterControllerOptions {
  currentVersion: string;
  isPackaged: boolean;
  nodeEnv?: string;
  env: Record<string, string | undefined>;
  platform: string;
  updater: AutoUpdaterAdapter | null;
  logger?: AutoUpdaterLogger;
  onStatusChange?: (snapshot: UpdaterStatusSnapshot) => void;
  beforeQuitAndInstall?: () => void;
}

export const UPDATER_IPC_CHANNELS = {
  getStatus: 'updater:get-status',
  check: 'updater:check',
  download: 'updater:download',
  quitAndInstall: 'updater:quit-and-install',
  statusChanged: 'updater:status'
} as const;

export function evaluateUpdateEligibility(input: UpdateEligibilityInput): UpdateEligibility {
  const isDev = !input.isPackaged || input.nodeEnv === 'development';
  const isPortable = Boolean(
    input.env.PORTABLE_EXECUTABLE_DIR?.trim() ||
    input.env.PORTABLE_EXECUTABLE_FILE?.trim()
  );

  if (isDev) {
    return {
      canUpdate: false,
      isDev: true,
      isPortable,
      reason: 'development',
      messageAr: 'التحديث التلقائي معطّل في وضع التطوير (Development).'
    };
  }

  if (isPortable) {
    return {
      canUpdate: false,
      isDev: false,
      isPortable: true,
      reason: 'portable',
      messageAr: 'التحديث التلقائي معطّل للنسخة المحمولة (Portable). يرجى تنزيل أحدث نسخة من صفحة الإصدارات.'
    };
  }

  if (input.platform !== 'win32') {
    return {
      canUpdate: false,
      isDev: false,
      isPortable: false,
      reason: 'unsupported-platform',
      messageAr: 'التحديث التلقائي عبر مثبت NSIS متاح لنظام ويندوز فقط.'
    };
  }

  return {
    canUpdate: true,
    isDev: false,
    isPortable: false,
    reason: null
  };
}

function normalizeReleaseNotes(notes: UpdateInfoLike['releaseNotes']): string | undefined {
  if (!notes) return undefined;
  if (typeof notes === 'string') return notes;
  if (Array.isArray(notes)) {
    const joined = notes
      .map((item) => (item && typeof item.note === 'string' ? item.note.trim() : ''))
      .filter(Boolean)
      .join('\n');
    return joined || undefined;
  }
  return undefined;
}

function formatErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  return 'Unknown updater error';
}

export class AppUpdaterController {
  private readonly eligibility: UpdateEligibility;
  private readonly updater: AutoUpdaterAdapter | null;
  private readonly logger?: AutoUpdaterLogger;
  private readonly onStatusChange?: (snapshot: UpdaterStatusSnapshot) => void;
  private readonly beforeQuitAndInstall?: () => void;
  private state: UpdaterStatusSnapshot;
  private listenersAttached = false;
  private activeCheckPromise: Promise<UpdaterActionResult> | null = null;
  private activeDownloadPromise: Promise<UpdaterActionResult> | null = null;
  private boundHandlers: Array<{ event: string; handler: (...args: unknown[]) => void }> = [];

  constructor(options: AppUpdaterControllerOptions) {
    this.eligibility = evaluateUpdateEligibility({
      isPackaged: options.isPackaged,
      nodeEnv: options.nodeEnv,
      env: options.env,
      platform: options.platform
    });
    this.updater = options.updater;
    this.logger = options.logger;
    this.onStatusChange = options.onStatusChange;
    this.beforeQuitAndInstall = options.beforeQuitAndInstall;

    this.state = {
      status: this.eligibility.canUpdate ? 'idle' : 'disabled',
      currentVersion: options.currentVersion,
      reason: this.eligibility.reason,
      messageAr: this.eligibility.messageAr,
      canUpdate: this.eligibility.canUpdate,
      isPortable: this.eligibility.isPortable,
      isDev: this.eligibility.isDev
    };

    if (this.eligibility.canUpdate && this.updater) {
      this.configureUpdater(this.updater);
    }
  }

  private configureUpdater(updater: AutoUpdaterAdapter): void {
    updater.autoDownload = false;
    updater.autoInstallOnAppQuit = false;
    if (this.logger) {
      updater.logger = this.logger;
    }

    if (this.listenersAttached) return;
    this.listenersAttached = true;

    const register = (event: string, handler: (...args: unknown[]) => void) => {
      updater.on(event, handler);
      this.boundHandlers.push({ event, handler });
    };

    register('checking-for-update', () => {
      this.setState({
        status: 'checking',
        error: undefined,
        messageAr: 'جارٍ التحقق من وجود تحديثات جديدة...'
      });
    });

    register('update-available', (info: unknown) => {
      const parsed = (info || {}) as UpdateInfoLike;
      this.setState({
        status: 'available',
        availableVersion: parsed.version,
        releaseDate: parsed.releaseDate,
        releaseNotes: normalizeReleaseNotes(parsed.releaseNotes),
        percent: 0,
        bytesPerSecond: 0,
        transferred: 0,
        total: 0,
        error: undefined,
        messageAr: parsed.version
          ? `يتوفر تحديث جديد (${parsed.version}) جاهز للتنزيل.`
          : 'يتوفر تحديث جديد جاهز للتنزيل.'
      });
    });

    register('update-not-available', (info: unknown) => {
      const parsed = (info || {}) as UpdateInfoLike;
      this.setState({
        status: 'not-available',
        availableVersion: parsed.version,
        error: undefined,
        messageAr: 'أنت تستخدم أحدث إصدار حالياً.'
      });
    });

    register('download-progress', (progress: unknown) => {
      const parsed = (progress || {}) as ProgressInfoLike;
      const percent = typeof parsed.percent === 'number'
        ? Math.max(0, Math.min(100, Math.round(parsed.percent * 10) / 10))
        : undefined;
      this.setState({
        status: 'downloading',
        percent,
        bytesPerSecond: typeof parsed.bytesPerSecond === 'number' ? parsed.bytesPerSecond : undefined,
        transferred: typeof parsed.transferred === 'number' ? parsed.transferred : undefined,
        total: typeof parsed.total === 'number' ? parsed.total : undefined,
        error: undefined,
        messageAr: percent !== undefined
          ? `جارٍ تنزيل التحديث (${percent}%)...`
          : 'جارٍ تنزيل التحديث...'
      });
    });

    register('update-downloaded', (info: unknown) => {
      const parsed = (info || {}) as UpdateInfoLike;
      this.setState({
        status: 'downloaded',
        availableVersion: parsed.version ?? this.state.availableVersion,
        releaseDate: parsed.releaseDate ?? this.state.releaseDate,
        releaseNotes: normalizeReleaseNotes(parsed.releaseNotes) ?? this.state.releaseNotes,
        percent: 100,
        error: undefined,
        messageAr: 'تم تنزيل التحديث بنجاح وهو جاهز للتثبيت عند إعادة التشغيل.'
      });
    });

    register('error', (err: unknown) => {
      const message = formatErrorMessage(err);
      this.logger?.error('[Updater] Error event:', message);
      this.setState({
        status: 'error',
        error: message,
        messageAr: 'تعذر إتمام عملية التحديث. تحقق من الاتصال بالإنترنت وحاول مجدداً.'
      });
    });
  }

  private setState(patch: Partial<UpdaterStatusSnapshot>): void {
    this.state = {
      ...this.state,
      ...patch
    };
    this.onStatusChange?.(this.getStatus());
  }

  public getStatus(): UpdaterStatusSnapshot {
    return { ...this.state };
  }

  public async checkForUpdates(): Promise<UpdaterActionResult> {
    if (!this.eligibility.canUpdate || !this.updater) {
      const error = this.eligibility.messageAr || 'Auto-update is disabled in this environment.';
      return { ok: false, snapshot: this.getStatus(), error };
    }

    if (this.activeCheckPromise) {
      return this.activeCheckPromise;
    }

    this.activeCheckPromise = (async () => {
      try {
        this.setState({
          status: 'checking',
          error: undefined,
          messageAr: 'جارٍ التحقق من وجود تحديثات جديدة...'
        });
        await this.updater!.checkForUpdates();
        return { ok: true, snapshot: this.getStatus() };
      } catch (err) {
        const message = formatErrorMessage(err);
        this.logger?.error('[Updater] checkForUpdates failed:', message);
        this.setState({
          status: 'error',
          error: message,
          messageAr: 'فشل التحقق من التحديثات.'
        });
        return { ok: false, snapshot: this.getStatus(), error: message };
      } finally {
        this.activeCheckPromise = null;
      }
    })();

    return this.activeCheckPromise;
  }

  public async downloadUpdate(): Promise<UpdaterActionResult> {
    if (!this.eligibility.canUpdate || !this.updater) {
      const error = this.eligibility.messageAr || 'Auto-update is disabled in this environment.';
      return { ok: false, snapshot: this.getStatus(), error };
    }

    if (this.state.status !== 'available' && this.state.status !== 'downloading') {
      const error = 'No available update ready to download.';
      return { ok: false, snapshot: this.getStatus(), error };
    }

    if (this.activeDownloadPromise) {
      return this.activeDownloadPromise;
    }

    this.activeDownloadPromise = (async () => {
      try {
        this.setState({
          status: 'downloading',
          percent: this.state.percent ?? 0,
          error: undefined,
          messageAr: 'جارٍ تنزيل التحديث...'
        });
        await this.updater!.downloadUpdate();
        return { ok: true, snapshot: this.getStatus() };
      } catch (err) {
        const message = formatErrorMessage(err);
        this.logger?.error('[Updater] downloadUpdate failed:', message);
        this.setState({
          status: 'error',
          error: message,
          messageAr: 'فشل تنزيل التحديث.'
        });
        return { ok: false, snapshot: this.getStatus(), error: message };
      } finally {
        this.activeDownloadPromise = null;
      }
    })();

    return this.activeDownloadPromise;
  }

  public quitAndInstall(isSilent: boolean = false, isForceRunAfter: boolean = true): UpdaterActionResult {
    if (!this.eligibility.canUpdate || !this.updater) {
      const error = this.eligibility.messageAr || 'Auto-update is disabled in this environment.';
      return { ok: false, snapshot: this.getStatus(), error };
    }

    if (this.state.status !== 'downloaded') {
      const error = 'Update must be downloaded before calling quitAndInstall.';
      return { ok: false, snapshot: this.getStatus(), error };
    }

    try {
      this.beforeQuitAndInstall?.();
      this.updater.quitAndInstall(isSilent, isForceRunAfter);
      return { ok: true, snapshot: this.getStatus() };
    } catch (err) {
      const message = formatErrorMessage(err);
      this.logger?.error('[Updater] quitAndInstall failed:', message);
      this.setState({
        status: 'error',
        error: message,
        messageAr: 'تعذر بدء تثبيت التحديث.'
      });
      return { ok: false, snapshot: this.getStatus(), error: message };
    }
  }

  public dispose(): void {
    if (!this.updater?.removeListener) return;
    for (const { event, handler } of this.boundHandlers) {
      this.updater.removeListener(event, handler);
    }
    this.boundHandlers = [];
    this.listenersAttached = false;
  }
}

export interface IpcMainLike {
  handle: (channel: string, listener: (event: unknown, ...args: unknown[]) => unknown) => void;
}

export interface RegisterUpdaterIpcOptions {
  ipcMain: IpcMainLike;
  isTrustedSender: (event: unknown) => boolean;
  controller: AppUpdaterController;
}

export function registerUpdaterIpcHandlers(options: RegisterUpdaterIpcOptions): void {
  const { ipcMain, isTrustedSender, controller } = options;

  const ensureTrusted = (event: unknown) => {
    if (!isTrustedSender(event)) {
      throw new Error('Unauthorized IPC sender');
    }
  };

  ipcMain.handle(UPDATER_IPC_CHANNELS.getStatus, (event) => {
    ensureTrusted(event);
    return controller.getStatus();
  });

  ipcMain.handle(UPDATER_IPC_CHANNELS.check, async (event) => {
    ensureTrusted(event);
    return controller.checkForUpdates();
  });

  ipcMain.handle(UPDATER_IPC_CHANNELS.download, async (event) => {
    ensureTrusted(event);
    return controller.downloadUpdate();
  });

  ipcMain.handle(UPDATER_IPC_CHANNELS.quitAndInstall, (event) => {
    ensureTrusted(event);
    return controller.quitAndInstall(false, true);
  });
}
