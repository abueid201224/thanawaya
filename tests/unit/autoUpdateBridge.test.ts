import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('auto-update bridge uses electronAPI and exposes every updater IPC action', () => {
  const preload = readFileSync(new URL('../../electron/preload.ts', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../../electron/main.ts', import.meta.url), 'utf8');
  const service = readFileSync(new URL('../../src/services/updateService.ts', import.meta.url), 'utf8');

  assert.equal(service.includes('electronBridge'), false);
  assert.match(preload, /updates:\s*\{/);
  assert.match(preload, /checkForUpdates:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('updates:check'\)/);
  assert.match(preload, /downloadUpdate:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('updates:download'\)/);
  assert.match(preload, /quitAndInstall:\s*\(\)\s*=>\s*ipcRenderer\.send\('updates:quit-and-install'\)/);
  assert.match(main, /ipcMain\.handle\('updates:check'/);
  assert.match(main, /ipcMain\.handle\('updates:download'/);
  assert.match(main, /ipcMain\.on\('updates:quit-and-install'/);
  assert.match(main, /autoUpdater\.quitAndInstall\(\)/);
});

test('auto-update configuration fails closed outside Windows packaged installs', () => {
  const main = readFileSync(new URL('../../electron/main.ts', import.meta.url), 'utf8');
  assert.match(main, /process\.platform !== 'win32'/);
  assert.match(main, /!app\.isPackaged/);
  assert.match(main, /PORTABLE_EXECUTABLE_DIR/);
  assert.match(main, /autoUpdater\.allowPrerelease = false/);
  assert.match(main, /autoUpdater\.allowDowngrade = false/);
});
