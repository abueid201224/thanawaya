import { contextBridge, ipcRenderer } from 'electron';
import type {
  ElectronAPIContract,
  SystemInfo,
  FileWriteOptions,
  FileWriteResult,
  DirectoryEnsureResult,
  DirectoryListResult,
  DesktopPrintOptions,
  UpdaterStatusSnapshot
} from './types';

/**
 * Preload script for Thanaweya Amma Math Copilot
 * Enforces strict Context Isolation and Node Integration boundary
 */
const api: ElectronAPIContract = {
  isElectron: true,

  getSystemInfo: (): Promise<SystemInfo> => {
    return ipcRenderer.invoke('app:get-system-info');
  },

  ensureDirectory: (dirPath: string): Promise<DirectoryEnsureResult> => {
    return ipcRenderer.invoke('fs:ensure-directory', dirPath);
  },

  checkPathExists: (targetPath: string): Promise<boolean> => {
    return ipcRenderer.invoke('fs:check-exists', targetPath);
  },

  writeLocalFile: (
    filePath: string,
    content: string,
    isBinary: boolean = false,
    options?: FileWriteOptions
  ): Promise<FileWriteResult> => {
    return ipcRenderer.invoke('fs:write-file', { filePath, content, isBinary, options });
  },

  listDirectory: (dirPath: string): Promise<DirectoryListResult> => {
    return ipcRenderer.invoke('fs:list-directory', dirPath);
  },

  openFolderInExplorer: (folderPath: string): Promise<boolean> => {
    return ipcRenderer.invoke('fs:open-folder-explorer', folderPath);
  },

  openExternalUrl: (url: string): Promise<boolean> => {
    return ipcRenderer.invoke('shell:open-external', url);
  },

  showOpenDialog: (options?: { title?: string; defaultPath?: string; properties?: string[] }): Promise<string[] | null> => {
    return ipcRenderer.invoke('dialog:show-open', options);
  },

  showSaveDialog: (options?: { title?: string; defaultPath?: string; filters?: { name: string; extensions: string[] }[] }): Promise<string | null> => {
    return ipcRenderer.invoke('dialog:show-save', options);
  },

  printA4Document: (options?: DesktopPrintOptions): Promise<{ success: boolean; error?: string }> => {
    return ipcRenderer.invoke('app:print-a4', options);
  },

  minimizeWindow: (): void => {
    ipcRenderer.send('window:minimize');
  },

  maximizeWindow: (): void => {
    ipcRenderer.send('window:maximize');
  },

  closeWindow: (): void => {
    ipcRenderer.send('window:close');
  },

  onShortcut: (shortcut: 'print' | 'search' | 'escape' | 'settings', callback: () => void): (() => void) => {
    const channelMap = {
      print: 'desktop:shortcut-print',
      search: 'desktop:shortcut-search',
      escape: 'desktop:shortcut-escape',
      settings: 'desktop:shortcut-settings'
    };
    const channel = channelMap[shortcut];
    const listener = () => callback();
    ipcRenderer.on(channel, listener);
    return () => {
      ipcRenderer.removeListener(channel, listener);
    };
  },

  getApiKeyStatus: () => {
    return ipcRenderer.invoke('secrets:get-api-key-status');
  },

  saveApiKey: (apiKey: string) => {
    return ipcRenderer.invoke('secrets:save-api-key', apiKey);
  },

  removeApiKey: () => {
    return ipcRenderer.invoke('secrets:remove-api-key');
  },

  testApiKey: (apiKey?: string) => {
    return ipcRenderer.invoke('secrets:test-api-key', apiKey);
  },

  getModelConfig: () => {
    return ipcRenderer.invoke('model:get-config');
  },

  saveModelConfig: (model: string) => {
    return ipcRenderer.invoke('model:set-config', model);
  },

  getEmbeddedServerUrl: () => {
    return ipcRenderer.invoke('app:get-embedded-server-url');
  },

  updater: {
    getStatus: () => ipcRenderer.invoke('updater:get-status'),
    checkForUpdates: () => ipcRenderer.invoke('updater:check'),
    downloadUpdate: () => ipcRenderer.invoke('updater:download'),
    quitAndInstall: () => ipcRenderer.invoke('updater:quit-and-install'),
    onStatusChange: (callback: (snapshot: UpdaterStatusSnapshot) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, snapshot: UpdaterStatusSnapshot) => {
        callback(snapshot);
      };
      ipcRenderer.on('updater:status', listener);
      return () => {
        ipcRenderer.removeListener('updater:status', listener);
      };
    }
  },

  studyDb: {
    getSources: () => ipcRenderer.invoke('study:get-sources'),
    getCurriculum: () => ipcRenderer.invoke('study:get-curriculum'),
    recordAttempt: (payload: any) => ipcRenderer.invoke('study:record-attempt', payload),
    getAttempts: (limit?: number) => ipcRenderer.invoke('study:get-attempts', limit),
    captureMistake: (payload: any) => ipcRenderer.invoke('study:capture-mistake', payload),
    getMistakes: () => ipcRenderer.invoke('study:get-mistakes'),
    updateMistake: (mistakeId: string, errorType: string, studentNote?: string) =>
      ipcRenderer.invoke('study:update-mistake', { mistakeId, errorType, studentNote }),
    recordReview: (mistakeId: string, wasCorrect: boolean) =>
      ipcRenderer.invoke('study:record-review', { mistakeId, wasCorrect }),
    getSpacedIntervals: () => ipcRenderer.invoke('study:get-spaced-intervals'),
    saveSpacedIntervals: (intervals: number[]) =>
      ipcRenderer.invoke('study:save-spaced-intervals', intervals),
    getOutbox: (limit?: number) => ipcRenderer.invoke('study:get-outbox', limit),
    ackOutbox: (outboxId: string) => ipcRenderer.invoke('study:ack-outbox', outboxId),
    failOutbox: (outboxId: string, error: string) =>
      ipcRenderer.invoke('study:fail-outbox', { outboxId, error }),
    getSchedule: () => ipcRenderer.invoke('study:get-schedule'),
    saveSchedule: (slots: unknown[]) => ipcRenderer.invoke('study:save-schedule', slots)
  }
};

contextBridge.exposeInMainWorld('electronAPI', api);
