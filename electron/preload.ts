import { contextBridge, ipcRenderer } from 'electron';
import type {
  ElectronAPIContract,
  SystemInfo,
  FileWriteOptions,
  FileWriteResult,
  DirectoryEnsureResult,
  DirectoryListResult,
  DesktopPrintOptions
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

  getSyncPassphrase: (userId: string) => ipcRenderer.invoke('sync:get-passphrase', userId),
  saveSyncPassphrase: (userId: string, passphrase: string) =>
    ipcRenderer.invoke('sync:save-passphrase', userId, passphrase),
  clearSyncPassphrase: (userId: string) => ipcRenderer.invoke('sync:clear-passphrase', userId),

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

  studyDb: {
    getSources: () => ipcRenderer.invoke('study:get-sources'),
    getCurriculum: () => ipcRenderer.invoke('study:get-curriculum'),
    recordAttempt: (payload: any) => ipcRenderer.invoke('study:record-attempt', payload),
    getAttempts: (limit?: number, sinceIso?: string) =>
      ipcRenderer.invoke('study:get-attempts', limit, sinceIso),
    captureMistake: (payload: any) => ipcRenderer.invoke('study:capture-mistake', payload),
    getMistakes: () => ipcRenderer.invoke('study:get-mistakes'),
    updateMistake: (mistakeId: string, errorType: string, studentNote?: string) =>
      ipcRenderer.invoke('study:update-mistake', { mistakeId, errorType, studentNote }),
    recordReview: (mistakeId: string, wasCorrect: boolean) =>
      ipcRenderer.invoke('study:record-review', { mistakeId, wasCorrect }),
    getSpacedIntervals: () => ipcRenderer.invoke('study:get-spaced-intervals'),
    saveSpacedIntervals: (intervals: number[]) =>
      ipcRenderer.invoke('study:save-spaced-intervals', intervals)
  }
};

contextBridge.exposeInMainWorld('electronAPI', api);
