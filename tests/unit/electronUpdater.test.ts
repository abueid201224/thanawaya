import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import {
  AppUpdaterController,
  UPDATER_IPC_CHANNELS,
  evaluateUpdateEligibility,
  registerUpdaterIpcHandlers,
  type AutoUpdaterAdapter,
  type UpdaterStatusSnapshot
} from '../../electron/updater.ts';
import {
  verifyReleaseArtifacts,
  runStagedFeedCheck
} from '../../scripts/verify-staged-release.mjs';

class MockAutoUpdater extends EventEmitter implements AutoUpdaterAdapter {
  public autoDownload = true;
  public autoInstallOnAppQuit = true;
  public logger = null;
  public checkCalls = 0;
  public downloadCalls = 0;
  public quitCalls: Array<{ isSilent?: boolean; isForceRunAfter?: boolean }> = [];
  public checkBehavior: () => Promise<unknown> = async () => ({ updateInfo: { version: '1.0.1' } });
  public downloadBehavior: () => Promise<unknown> = async () => ['installer.exe'];

  async checkForUpdates(): Promise<unknown> {
    this.checkCalls += 1;
    return this.checkBehavior();
  }

  async downloadUpdate(): Promise<unknown> {
    this.downloadCalls += 1;
    return this.downloadBehavior();
  }

  quitAndInstall(isSilent?: boolean, isForceRunAfter?: boolean): void {
    this.quitCalls.push({ isSilent, isForceRunAfter });
  }
}

function createFakeIpcMain() {
  const handlers = new Map<string, (event: unknown, ...args: unknown[]) => unknown>();
  return {
    handlers,
    handle(channel: string, listener: (event: unknown, ...args: unknown[]) => unknown) {
      handlers.set(channel, listener);
    }
  };
}

function makeTempReleaseDir(version: string, options?: { latestPointsToPortable?: boolean }): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `thanaweya-release-${version}-`));
  const setupName = `ThanaweyaAmmaMathCopilot-Setup-${version}.exe`;
  const blockmapName = `${setupName}.blockmap`;
  const portableName = `ThanaweyaAmmaMathCopilot-Portable-${version}.exe`;

  const setupBytes = Buffer.from(`MOCK-NSIS-INSTALLER-${version}`);
  const portableBytes = Buffer.from(`MOCK-PORTABLE-EXE-${version}`);
  const sha512 = crypto.createHash('sha512').update(setupBytes).digest('base64');

  fs.writeFileSync(path.join(dir, setupName), setupBytes);
  fs.writeFileSync(path.join(dir, blockmapName), Buffer.from(`MOCK-BLOCKMAP-${version}`));
  fs.writeFileSync(path.join(dir, portableName), portableBytes);

  const targetPath = options?.latestPointsToPortable ? portableName : setupName;
  const latestYml = [
    `version: ${version}`,
    'files:',
    `  - url: ${targetPath}`,
    `    sha512: ${sha512}`,
    `    size: ${setupBytes.length}`,
    `path: ${targetPath}`,
    `sha512: ${sha512}`,
    `releaseDate: '2026-12-19T12:00:00.000Z'`
  ].join('\n');
  fs.writeFileSync(path.join(dir, 'latest.yml'), latestYml, 'utf-8');
  return dir;
}

describe('Electron Auto-Updater Eligibility Guards', () => {
  it('blocks updates in development when isPackaged is false', () => {
    const res = evaluateUpdateEligibility({
      isPackaged: false,
      nodeEnv: 'production',
      env: {},
      platform: 'win32'
    });
    assert.equal(res.canUpdate, false);
    assert.equal(res.isDev, true);
    assert.equal(res.reason, 'development');
  });

  it('blocks updates when NODE_ENV is development even if packaged', () => {
    const res = evaluateUpdateEligibility({
      isPackaged: true,
      nodeEnv: 'development',
      env: {},
      platform: 'win32'
    });
    assert.equal(res.canUpdate, false);
    assert.equal(res.isDev, true);
    assert.equal(res.reason, 'development');
  });

  it('blocks updates for portable executables via PORTABLE_EXECUTABLE_DIR', () => {
    const res = evaluateUpdateEligibility({
      isPackaged: true,
      nodeEnv: 'production',
      env: { PORTABLE_EXECUTABLE_DIR: 'D:\\Apps\\Thanaweya' },
      platform: 'win32'
    });
    assert.equal(res.canUpdate, false);
    assert.equal(res.isPortable, true);
    assert.equal(res.reason, 'portable');
  });

  it('blocks updates for portable executables via PORTABLE_EXECUTABLE_FILE', () => {
    const res = evaluateUpdateEligibility({
      isPackaged: true,
      nodeEnv: 'production',
      env: { PORTABLE_EXECUTABLE_FILE: 'D:\\Apps\\ThanaweyaAmmaMathCopilot-Portable-1.0.0.exe' },
      platform: 'win32'
    });
    assert.equal(res.canUpdate, false);
    assert.equal(res.isPortable, true);
    assert.equal(res.reason, 'portable');
  });

  it('blocks updates on non-Windows platforms', () => {
    const res = evaluateUpdateEligibility({
      isPackaged: true,
      nodeEnv: 'production',
      env: {},
      platform: 'linux'
    });
    assert.equal(res.canUpdate, false);
    assert.equal(res.reason, 'unsupported-platform');
  });

  it('allows updates on packaged non-portable Windows production builds', () => {
    const res = evaluateUpdateEligibility({
      isPackaged: true,
      nodeEnv: 'production',
      env: {},
      platform: 'win32'
    });
    assert.equal(res.canUpdate, true);
    assert.equal(res.isDev, false);
    assert.equal(res.isPortable, false);
    assert.equal(res.reason, null);
  });
});

describe('AppUpdaterController State Machine & Lifecycle', () => {
  it('completes full lifecycle: checking -> available -> downloading -> downloaded -> quitAndInstall', async () => {
    const mock = new MockAutoUpdater();
    const observed: UpdaterStatusSnapshot[] = [];
    let beforeQuitCalled = false;

    const controller = new AppUpdaterController({
      currentVersion: '1.0.0',
      isPackaged: true,
      nodeEnv: 'production',
      env: {},
      platform: 'win32',
      updater: mock,
      onStatusChange: (snap) => observed.push(snap),
      beforeQuitAndInstall: () => {
        beforeQuitCalled = true;
      }
    });

    assert.equal(mock.autoDownload, false);
    assert.equal(mock.autoInstallOnAppQuit, false);
    assert.equal(controller.getStatus().status, 'idle');

    // Guard: cannot quitAndInstall before downloading
    const prematureQuit = controller.quitAndInstall();
    assert.equal(prematureQuit.ok, false);
    assert.equal(mock.quitCalls.length, 0);

    // Guard: cannot download before available
    const prematureDownload = await controller.downloadUpdate();
    assert.equal(prematureDownload.ok, false);
    assert.equal(mock.downloadCalls, 0);

    mock.checkBehavior = async () => {
      mock.emit('checking-for-update');
      mock.emit('update-available', {
        version: '1.0.1',
        releaseDate: '2026-12-19T12:00:00.000Z',
        releaseNotes: 'تحسينات التحديث التلقائي'
      });
    };

    const checkRes = await controller.checkForUpdates();
    assert.equal(checkRes.ok, true);
    assert.equal(mock.checkCalls, 1);
    assert.equal(controller.getStatus().status, 'available');
    assert.equal(controller.getStatus().availableVersion, '1.0.1');

    mock.downloadBehavior = async () => {
      mock.emit('download-progress', {
        percent: 42.37,
        bytesPerSecond: 1_500_000,
        transferred: 423_700,
        total: 1_000_000
      });
      mock.emit('update-downloaded', {
        version: '1.0.1',
        releaseDate: '2026-12-19T12:00:00.000Z'
      });
    };

    const dlRes = await controller.downloadUpdate();
    assert.equal(dlRes.ok, true);
    assert.equal(mock.downloadCalls, 1);
    assert.equal(controller.getStatus().status, 'downloaded');
    assert.equal(controller.getStatus().percent, 100);

    const quitRes = controller.quitAndInstall(false, true);
    assert.equal(quitRes.ok, true);
    assert.equal(beforeQuitCalled, true);
    assert.deepEqual(mock.quitCalls, [{ isSilent: false, isForceRunAfter: true }]);

    const statuses = observed.map((s) => s.status);
    assert.ok(statuses.includes('checking'));
    assert.ok(statuses.includes('available'));
    assert.ok(statuses.includes('downloading'));
    assert.ok(statuses.includes('downloaded'));

    const downloadingSnap = observed.find((s) => s.status === 'downloading' && s.percent === 42.4);
    assert.ok(downloadingSnap, 'Expected rounded progress percent 42.4 in downloading snapshot');
    controller.dispose();
  });

  it('transitions to error state on updater error event and rejected checkForUpdates', async () => {
    const mock = new MockAutoUpdater();
    const observed: UpdaterStatusSnapshot[] = [];

    const controller = new AppUpdaterController({
      currentVersion: '1.0.0',
      isPackaged: true,
      nodeEnv: 'production',
      env: {},
      platform: 'win32',
      updater: mock,
      onStatusChange: (snap) => observed.push(snap)
    });

    mock.checkBehavior = async () => {
      mock.emit('checking-for-update');
      throw new Error('Network offline');
    };

    const res = await controller.checkForUpdates();
    assert.equal(res.ok, false);
    assert.equal(res.error, 'Network offline');
    assert.equal(controller.getStatus().status, 'error');
    assert.equal(controller.getStatus().error, 'Network offline');

    mock.emit('error', new Error('SHA512 mismatch'));
    assert.equal(controller.getStatus().status, 'error');
    assert.equal(controller.getStatus().error, 'SHA512 mismatch');
    controller.dispose();
  });

  it('never invokes autoUpdater methods in development or portable mode', async () => {
    for (const scenario of [
      { label: 'dev', isPackaged: false, nodeEnv: 'development', env: {} },
      { label: 'portable', isPackaged: true, nodeEnv: 'production', env: { PORTABLE_EXECUTABLE_DIR: 'C:\\Portable' } }
    ]) {
      const mock = new MockAutoUpdater();
      const controller = new AppUpdaterController({
        currentVersion: '1.0.0',
        isPackaged: scenario.isPackaged,
        nodeEnv: scenario.nodeEnv,
        env: scenario.env,
        platform: 'win32',
        updater: mock
      });

      assert.equal(controller.getStatus().status, 'disabled', `${scenario.label} must be disabled`);
      assert.equal((await controller.checkForUpdates()).ok, false);
      assert.equal((await controller.downloadUpdate()).ok, false);
      assert.equal(controller.quitAndInstall().ok, false);
      assert.equal(mock.checkCalls, 0);
      assert.equal(mock.downloadCalls, 0);
      assert.equal(mock.quitCalls.length, 0);
    }
  });
});

describe('Updater IPC Security & Handler Contracts', () => {
  it('rejects untrusted senders across all 4 updater IPC channels', async () => {
    const mock = new MockAutoUpdater();
    const controller = new AppUpdaterController({
      currentVersion: '1.0.0',
      isPackaged: true,
      nodeEnv: 'production',
      env: {},
      platform: 'win32',
      updater: mock
    });

    const ipcMain = createFakeIpcMain();
    registerUpdaterIpcHandlers({
      ipcMain,
      isTrustedSender: (evt) => (evt as { trusted?: boolean })?.trusted === true,
      controller
    });

    for (const channel of [
      UPDATER_IPC_CHANNELS.getStatus,
      UPDATER_IPC_CHANNELS.check,
      UPDATER_IPC_CHANNELS.download,
      UPDATER_IPC_CHANNELS.quitAndInstall
    ]) {
      const handler = ipcMain.handlers.get(channel);
      assert.ok(handler, `Missing IPC handler for ${channel}`);
      await assert.rejects(
        async () => handler({ trusted: false }),
        /Unauthorized IPC sender/
      );
    }
    controller.dispose();
  });

  it('executes check, download, and quitAndInstall for trusted senders', async () => {
    const mock = new MockAutoUpdater();
    mock.checkBehavior = async () => {
      mock.emit('checking-for-update');
      mock.emit('update-available', { version: '1.0.1' });
    };
    mock.downloadBehavior = async () => {
      mock.emit('download-progress', { percent: 75 });
      mock.emit('update-downloaded', { version: '1.0.1' });
    };

    const controller = new AppUpdaterController({
      currentVersion: '1.0.0',
      isPackaged: true,
      nodeEnv: 'production',
      env: {},
      platform: 'win32',
      updater: mock
    });

    const ipcMain = createFakeIpcMain();
    registerUpdaterIpcHandlers({
      ipcMain,
      isTrustedSender: () => true,
      controller
    });

    const initial = await ipcMain.handlers.get(UPDATER_IPC_CHANNELS.getStatus)!({});
    assert.equal((initial as UpdaterStatusSnapshot).status, 'idle');

    const checkRes = await ipcMain.handlers.get(UPDATER_IPC_CHANNELS.check)!({});
    assert.equal((checkRes as { ok: boolean }).ok, true);

    const dlRes = await ipcMain.handlers.get(UPDATER_IPC_CHANNELS.download)!({});
    assert.equal((dlRes as { ok: boolean }).ok, true);

    const quitRes = await ipcMain.handlers.get(UPDATER_IPC_CHANNELS.quitAndInstall)!({});
    assert.equal((quitRes as { ok: boolean }).ok, true);
    assert.equal(mock.quitCalls.length, 1);
    controller.dispose();
  });
});

describe('Staged Release Verification Script & CI/Builder Contracts', () => {
  it('verifies staged 1.0.0 -> 1.0.1 feed over loopback HTTP with SHA-512 check', async () => {
    const v1Dir = makeTempReleaseDir('1.0.0');
    const v2Dir = makeTempReleaseDir('1.0.1');
    try {
      const result = await runStagedFeedCheck({
        v1Dir,
        v2Dir,
        fromVersion: '1.0.0',
        toVersion: '1.0.1'
      });
      assert.equal(result.fromVersion, '1.0.0');
      assert.equal(result.toVersion, '1.0.1');
      assert.equal(result.sha512Verified, true);
      assert.ok(result.downloadedBytes > 0);
    } finally {
      fs.rmSync(v1Dir, { recursive: true, force: true });
      fs.rmSync(v2Dir, { recursive: true, force: true });
    }
  });

  it('rejects latest.yml if it points to the portable executable', () => {
    const badDir = makeTempReleaseDir('1.0.1', { latestPointsToPortable: true });
    try {
      assert.throws(() => verifyReleaseArtifacts(badDir, '1.0.1'), /NSIS Setup|portable/i);
    } finally {
      fs.rmSync(badDir, { recursive: true, force: true });
    }
  });

  it('enforces GitHub Releases, latest.yml, signing/SmartScreen, and staged CI contracts', () => {
    const root = process.cwd();
    const builderYml = fs.readFileSync(path.join(root, 'electron-builder.yml'), 'utf-8');
    const buildWf = fs.readFileSync(path.join(root, '.github/workflows/build-windows.yml'), 'utf-8');
    const deployWf = fs.readFileSync(path.join(root, '.github/workflows/deploy-windows.yml'), 'utf-8');
    const stagedWf = fs.readFileSync(path.join(root, '.github/workflows/staged-update-test.yml'), 'utf-8');

    // electron-builder.yml
    assert.ok(builderYml.includes('owner: "abueid201224"'));
    assert.ok(builderYml.includes('repo: "thanawaya"'));
    assert.ok(builderYml.includes('target: "nsis"'));
    assert.ok(builderYml.includes('target: "portable"'));

    // build-windows.yml & deploy-windows.yml
    for (const [name, content] of [
      ['build-windows.yml', buildWf],
      ['deploy-windows.yml', deployWf]
    ] as const) {
      assert.ok(content.includes('CSC_LINK'), `${name} must use CSC_LINK`);
      assert.ok(content.includes('CSC_KEY_PASSWORD'), `${name} must use CSC_KEY_PASSWORD`);
      assert.ok(content.includes('forceCodeSigning=true'), `${name} must enforce signing when credentials exist`);
      assert.ok(content.includes('SmartScreen'), `${name} must document SmartScreen warning when unsigned`);
      assert.ok(content.includes('release/latest.yml'), `${name} must publish release/latest.yml`);
      assert.ok(content.includes('release/*.exe'), `${name} must publish NSIS & portable executables`);
      assert.ok(content.includes('release/*.blockmap'), `${name} must publish blockmap files`);
    }

    // deploy-windows.yml should no longer use non-standard CERTIFICATE_FILE / CERTIFICATE_PASSWORD
    assert.ok(!deployWf.includes('CERTIFICATE_FILE'));
    assert.ok(!deployWf.includes('CERTIFICATE_PASSWORD'));

    // staged-update-test.yml
    assert.ok(stagedWf.includes('runs-on: windows-latest'));
    assert.ok(stagedWf.includes('1.0.0'));
    assert.ok(stagedWf.includes('1.0.1'));
    assert.ok(stagedWf.includes('SmartScreen'));
    assert.ok(stagedWf.includes('verify-staged-release.mjs stage-feed'));
  });
});
