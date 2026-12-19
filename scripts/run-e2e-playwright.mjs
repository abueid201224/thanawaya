import { spawn } from 'node:child_process';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const port = process.env.E2E_PORT || '3000';
const appUrl = `http://127.0.0.1:${port}`;
const childEnv = { ...process.env, HOST: '127.0.0.1', PORT: port, NODE_ENV: 'development' };

const server = spawn(process.execPath, [tsxCli, 'server.ts'], {
  cwd: root,
  env: childEnv,
  stdio: 'inherit'
});

function stopServer() {
  if (server.exitCode === null && !server.killed) server.kill('SIGTERM');
}

process.once('SIGINT', () => {
  stopServer();
  process.exit(130);
});
process.once('SIGTERM', () => {
  stopServer();
  process.exit(143);
});

try {
  const deadline = Date.now() + 90_000;
  let ready = false;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Development server exited with code ${server.exitCode} before becoming ready.`);
    }
    try {
      const response = await fetch(appUrl);
      const html = await response.text();
      if (response.ok && html.includes('<div id="root">')) {
        ready = true;
        break;
      }
    } catch {
      // The server is still starting.
    }
    await delay(500);
  }
  if (!ready) throw new Error(`Development server did not become ready at ${appUrl} within 90 seconds.`);

  const test = spawn(process.execPath, [
    tsxCli,
    '--test',
    'tests/e2e/studentPersonasSimulation.test.ts'
  ], {
    cwd: root,
    env: { ...childEnv, E2E_APP_URL: appUrl },
    stdio: 'inherit'
  });
  const exitCode = await new Promise((resolve, reject) => {
    test.once('error', reject);
    test.once('exit', (code, signal) => {
      if (signal) reject(new Error(`Playwright test process terminated by ${signal}.`));
      else resolve(code ?? 1);
    });
  });
  process.exitCode = exitCode;
} catch (error) {
  console.error(`Playwright E2E failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  stopServer();
}
