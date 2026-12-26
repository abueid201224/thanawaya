import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const ROOT = process.cwd();

test('electron-builder.yml configures Windows NSIS + Portable targets, preserved app data, and existing icon asset', () => {
  const yml = fs.readFileSync(path.join(ROOT, 'electron-builder.yml'), 'utf8');
  assert.match(yml, /appId:\s*"com\.thanaweya\.mathcopilot"/);
  assert.match(yml, /target:\s*"nsis"/);
  assert.match(yml, /target:\s*"portable"/);
  assert.match(yml, /deleteAppDataOnUninstall:\s*false/);
  assert.match(yml, /owner:\s*"abueid201224"/);
  assert.match(yml, /repo:\s*"thanawaya"/);
  assert.ok(fs.existsSync(path.join(ROOT, 'installer-assets', 'icon.ico')), 'installer-assets/icon.ico must exist');
});

test('CI workflows install Playwright Chromium before running npm run test:e2e', () => {
  const workflows = [
    '.github/workflows/test.yml',
    '.github/workflows/build-windows.yml',
    '.github/workflows/deploy-windows.yml'
  ];

  for (const relPath of workflows) {
    const content = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
    const installIdx = content.indexOf('playwright install');
    const e2eIdx = content.indexOf('npm run test:e2e');
    assert.ok(installIdx > -1, `${relPath} must install Playwright Chromium`);
    assert.ok(e2eIdx > installIdx, `${relPath} must install Playwright Chromium BEFORE running npm run test:e2e`);
  }
});

test('Windows release checklist and E2E server helper exist and cover signing/SmartScreen/secrets', () => {
  const checklistPath = path.join(ROOT, 'docs', 'WINDOWS-RELEASE-CHECKLIST.md');
  assert.ok(fs.existsSync(checklistPath), 'docs/WINDOWS-RELEASE-CHECKLIST.md must exist');
  const checklist = fs.readFileSync(checklistPath, 'utf8');
  for (const required of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'CSC_LINK', 'CSC_KEY_PASSWORD', 'SmartScreen', 'latest.yml', 'checksums-sha256.txt']) {
    assert.ok(checklist.includes(required), `Checklist missing reference to ${required}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'tests', 'e2e', 'appServerHelper.ts')), 'E2E appServerHelper.ts must exist');
});
