/**
 * Auto-Update Service for Thanaweya Amma Math Copilot
 * Handles desktop auto-updates via Electron IPC and electron-updater,
 * with graceful fallback for web and offline environments.
 */

export interface UpdateInfo {
  version: string;
  releaseDate?: string;
  releaseNotes?: string;
  mandatory?: boolean;
}

export interface UpdateProgress {
  percent: number;
  bytesPerSecond: number;
  transferred: number;
  total: number;
}

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error';

export interface UpdateState {
  status: UpdateStatus;
  currentVersion: string;
  availableVersion?: string;
  progress?: UpdateProgress;
  error?: string;
  updateInfo?: UpdateInfo;
}

type UpdateListener = (state: UpdateState) => void;

class UpdateService {
  private state: UpdateState = {
    status: 'idle',
    currentVersion: '1.0.0'
  };

  private listeners: Set<UpdateListener> = new Set();

  constructor() {
    this.initDesktopListeners();
  }

  private initDesktopListeners(): void {
    if (typeof window !== 'undefined' && window.electronAPI?.updates) {
      window.electronAPI.updates.onUpdateStatus((eventData) => {
        this.updateState(eventData);
      });
      void window.electronAPI.getSystemInfo()
        .then((systemInfo) => {
          this.updateState({ currentVersion: systemInfo.version });
        })
        .catch(() => {});
    }
  }

  public subscribe(listener: UpdateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      try {
        listener({ ...this.state });
      } catch (err) {
        console.error('UpdateService listener error:', err);
      }
    });
  }

  private updateState(partial: Partial<UpdateState>): void {
    this.state = {
      ...this.state,
      ...partial
    };
    this.notify();
  }

  public getState(): UpdateState {
    return { ...this.state };
  }

  /**
   * Check if a newer version is available on GitHub Releases or Update Server
   */
  public async checkForUpdates(): Promise<{ available: boolean; version?: string }> {
    this.updateState({ status: 'checking', error: undefined });

    if (typeof window !== 'undefined' && window.electronAPI?.updates) {
      try {
        const result = await window.electronAPI.updates.checkForUpdates();
        if (result && result.available) {
          this.updateState({
            status: 'available',
            availableVersion: result.version,
            updateInfo: result.updateInfo
          });
          return { available: true, version: result.version };
        } else {
          this.updateState({
            status: 'not-available',
            error: result?.reason
          });
          return { available: false };
        }
      } catch (err: any) {
        this.updateState({ status: 'error', error: err?.message || 'فشل الاتصال بخادم التحديثات' });
        return { available: false };
      }
    }

    // Non-desktop or standalone browser environment: report honestly without simulating progress
    this.updateState({
      status: 'not-available',
      currentVersion: this.state.currentVersion,
      error: 'التحديث التلقائي متاح عبر تطبيق سطح المكتب لنظام Windows فقط.'
    });
    return { available: false };
  }

  /**
   * Download the update package
   */
  public async downloadUpdate(): Promise<boolean> {
    if (this.state.status !== 'available') return false;

    if (typeof window !== 'undefined' && window.electronAPI?.updates) {
      this.updateState({ status: 'downloading', progress: { percent: 0, bytesPerSecond: 0, transferred: 0, total: 100 } });
      try {
        const result = await window.electronAPI.updates.downloadUpdate();
        if (!result.success) {
          this.updateState({ status: 'error', error: result.error || 'فشل تحميل حزمة التحديث' });
          return false;
        }
        return true;
      } catch (err: any) {
        this.updateState({ status: 'error', error: err?.message || 'فشل تحميل حزمة التحديث' });
        return false;
      }
    }

    this.updateState({
      status: 'error',
      error: 'تنزيل التحديثات التلقائية يتطلب تشغيل النسخة المثبتة على Windows.'
    });
    return false;
  }

  /**
   * Quit and install the downloaded update
   */
  public quitAndInstall(): void {
    if (typeof window !== 'undefined' && window.electronAPI?.updates) {
      window.electronAPI.updates.quitAndInstall();
    } else {
      console.log('[UpdateService] quitAndInstall requested');
    }
  }
}

export const updateService = new UpdateService();
export default updateService;
