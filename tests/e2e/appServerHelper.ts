import { spawn, type ChildProcess } from 'node:child_process';

export const APP_URL = 'http://127.0.0.1:3000';

async function isServerReady(url: string): Promise<boolean> {
  try {
    const res = await fetch(`${url}/api/key-status`);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Ensures the app server is reachable at APP_URL for Playwright E2E suites.
 * - Reuses an already-running server (e.g. local dev preview on port 3000).
 * - Spawns `server.ts` with an in-memory SQLite DB when running standalone in CI.
 */
export async function ensureAppServerRunning(): Promise<() => Promise<void>> {
  if (await isServerReady(APP_URL)) {
    return async () => {};
  }

  let stderrBuf = '';
  const child: ChildProcess = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '3000',
      SQLITE_DB_PATH: ':memory:',
      GEMINI_API_KEY: process.env.GEMINI_API_KEY || ''
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });

  child.stderr?.on('data', (chunk: Buffer) => {
    stderrBuf += chunk.toString();
  });

  const stop = async () => {
    if (child.exitCode === null && !child.killed) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(() => {
          child.kill('SIGKILL');
          resolve();
        }, 3000);
        child.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
        child.kill('SIGTERM');
      });
    }
  };

  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`E2E server exited prematurely (code ${child.exitCode}): ${stderrBuf}`);
    }
    if (await isServerReady(APP_URL)) {
      return stop;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  await stop();
  throw new Error(`E2E server did not become ready within 30s at ${APP_URL}: ${stderrBuf}`);
}
