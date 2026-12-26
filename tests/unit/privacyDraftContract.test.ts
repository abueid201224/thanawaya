import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const DRAFT_PATH = path.join(ROOT, 'docs', 'PRIVACY-POLICY-DRAFT.md');

function readDraft(): string {
  assert.ok(
    fs.existsSync(DRAFT_PATH),
    'Expected docs/PRIVACY-POLICY-DRAFT.md to exist'
  );
  return fs.readFileSync(DRAFT_PATH, 'utf8');
}

test('privacy policy draft explicitly declares draft status and legal review requirement', () => {
  const doc = readDraft();
  assert.match(doc, /مسودة/, 'Draft must clearly label itself as a draft');
  assert.match(doc, /المراجعة القانونية/, 'Draft must require legal review before launch');
  assert.match(doc, /ليست هذه الوثيقة استشارة قانونية/, 'Draft must disclaim legal advice');
  assert.match(doc, /\[يُستكمل قبل النشر/, 'Draft must keep explicit placeholders instead of fake contact info');
  assert.match(doc, /151 لسنة 2020/, 'Draft should reference Egyptian PDPL Law No. 151/2020 as review framework');
});

test('privacy policy draft documents actual local, cloud, AI, permission, and external flows honestly', () => {
  const doc = readDraft();
  const requiredTerms = [
    'localStorage',
    'IndexedDB',
    'SQLite',
    'Supabase',
    'RLS',
    'DPAPI',
    'safeStorage',
    'Gemini API',
    '/api/ocr-math',
    '/api/assistant/analyze-document',
    '/api/assistant/semantic-search',
    'MathScanOcrModal',
    'getUserMedia',
    'SpeechRecognition',
    'web.whatsapp.com/send',
    'youtube-nocookie.com',
    'electron-updater',
    'deleteAppDataOnUninstall: false',
    'is_app_admin()',
    'student_profiles',
    'mistake_notebook',
    'القاصرين',
    'ولي الأمر'
  ];

  for (const term of requiredTerms) {
    assert.ok(doc.includes(term), `Privacy policy draft must mention real term: ${term}`);
  }
});

test('privacy policy draft avoids fake compliance claims, hardcoded secrets, or personal emails', () => {
  const doc = readDraft();
  assert.doesNotMatch(doc, /AIza[0-9A-Za-z_-]{20,}/, 'Must not contain Gemini API keys');
  assert.doesNotMatch(doc, /sk-[0-9A-Za-z]{20,}/, 'Must not contain secret keys');
  assert.doesNotMatch(doc, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'Must not hardcode real or personal email addresses');
  assert.doesNotMatch(doc, /حاصل على شهادة امتثال|معتمد قانونياً/, 'Must not make fake legal certification claims');
});
