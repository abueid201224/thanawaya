import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  GEMINI_ASSISTANT_MODEL,
  GEMINI_EMBEDDING_MODEL,
  cosineSimilarity,
  getTrustedSourcesDirectory,
  isSafeTrustedEducationalUrl,
  rankCorpusBySimilarity,
  resolveAllowedDocumentMime,
  resolveAllowedMultimodalMime,
  semanticSearchWithGemini
} from '../../server/geminiAssistantService';
import { startEmbeddedServer } from '../../server/app';
import {
  loadNotebookFlashcards,
  saveNotebookFlashcards,
  type NotebookFlashcard
} from '../../src/services/researchAssistantService';
import {
  SIDEBAR_GROUP_DEFINITIONS,
  findGroupForNavAction
} from '../../src/services/sidebarNavigationConfig';
import { buildStudentBackupPayload } from '../../src/services/studentBackupService';

test('cosineSimilarity and rankCorpusBySimilarity compute accurate scores and descending rank order', () => {
  assert.equal(cosineSimilarity([1, 0, 0], [1, 0, 0]), 1);
  assert.equal(cosineSimilarity([1, 0, 0], [0, 1, 0]), 0);
  assert.equal(cosineSimilarity([0, 0, 0], [1, 2, 3]), 0);
  assert.equal(cosineSimilarity([1, 2], [1, 2, 3]), 0);

  const ranked = rankCorpusBySimilarity(
    [1, 0.2, 0],
    [
      {
        item: { id: 'c1', title: 'الفيزياء', subjectCode: 'PHYSICS', sourceType: 'curriculum', text: 'كيرشوف' },
        embedding: [0, 1, 0]
      },
      {
        item: { id: 'c2', title: 'التفاضل', subjectCode: 'CALCULUS', sourceType: 'concept_card', text: 'القيم العظمى' },
        embedding: [1, 0.2, 0]
      },
      {
        item: { id: 'c3', title: 'الديناميكا', subjectCode: 'DYNAMICS', sourceType: 'curriculum', text: 'البكرات' },
        embedding: [0.5, 0.5, 0]
      }
    ],
    2
  );

  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].id, 'c2');
  assert.equal(ranked[0].matchPercent, 100);
  assert.equal(ranked[1].id, 'c3');
});

test('MIME allowlists and SSRF domain guards strictly validate documents, media, and official URLs', () => {
  assert.equal(resolveAllowedDocumentMime('application/pdf', 'book.pdf'), 'application/pdf');
  assert.equal(
    resolveAllowedDocumentMime(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'notes.docx'
    ),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  assert.equal(resolveAllowedDocumentMime('application/octet-stream', 'sheet.xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  assert.equal(resolveAllowedDocumentMime('application/octet-stream', 'slides.pptx'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
  assert.equal(resolveAllowedDocumentMime('text/html', 'evil.html'), null);
  assert.equal(resolveAllowedDocumentMime('application/x-msdownload', 'run.exe'), null);

  assert.equal(resolveAllowedMultimodalMime('image/png', 'problem.png'), 'image/png');
  assert.equal(resolveAllowedMultimodalMime('audio/mpeg', 'voice.mp3'), 'audio/mpeg');
  assert.equal(resolveAllowedMultimodalMime('application/javascript', 'app.js'), null);

  assert.equal(isSafeTrustedEducationalUrl('https://studentbooks.moe.gov.eg/books/Books-sec/'), true);
  assert.equal(isSafeTrustedEducationalUrl('https://ellibrary.moe.gov.eg/Performance_Assessments'), true);
  assert.equal(isSafeTrustedEducationalUrl('https://www.ekb.eg/'), true);
  assert.equal(isSafeTrustedEducationalUrl('http://127.0.0.1:3000/secret'), false);
  assert.equal(isSafeTrustedEducationalUrl('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafeTrustedEducationalUrl('https://localhost/admin'), false);
  assert.equal(isSafeTrustedEducationalUrl('https://evil.example.com/phish'), false);
});

test('trusted sources directory covers all subjects and flags upload requirements accurately', () => {
  const allSubjects = getTrustedSourcesDirectory('ALL');
  const codes = new Set(allSubjects.map((s) => s.subjectCode));
  for (const required of ['CALCULUS', 'ALGEBRA', 'SOLID_GEO', 'STATICS', 'DYNAMICS', 'PHYSICS', 'CHEMISTRY', 'LANGUAGES']) {
    assert.equal(codes.has(required as any), true, `Missing subject directory: ${required}`);
  }
  const languages = getTrustedSourcesDirectory('LANGUAGES')[0];
  assert.equal(languages.bookStatus, 'student_upload_required');
  assert.ok(languages.missingResourcePromptAr.length > 10);
});

test('semanticSearchWithGemini uses gemini-embedding-2 via embedContent and caches repeated corpus items', async () => {
  const calls: Array<{ model: string; contents: unknown }> = [];
  const fakeAi = {
    models: {
      embedContent: async (params: { model: string; contents: unknown }) => {
        calls.push(params);
        if (typeof params.contents === 'string') {
          return { embeddings: [{ values: [1, 0, 0] }] };
        }
        const arr = Array.isArray(params.contents) ? params.contents : [params.contents];
        return {
          embeddings: arr.map((_entry, idx) => ({
            values: idx === 0 ? [0.95, 0.05, 0] : [0.1, 0.9, 0]
          }))
        };
      }
    }
  } as any;

  const items = [
    { id: 'doc_a', title: 'ملخص التكامل', subjectCode: 'CALCULUS', sourceType: 'uploaded_doc' as const, text: 'التكامل المحدد والمساحات' },
    { id: 'doc_b', title: 'الكيمياء العضوية', subjectCode: 'CHEMISTRY', sourceType: 'curriculum' as const, text: 'الألكانات والألكينات' }
  ];

  const first = await semanticSearchWithGemini(fakeAi, {
    queryText: 'حساب المساحات بالتكامل المحدد',
    items
  });
  assert.equal(first.embeddingModel, GEMINI_EMBEDDING_MODEL);
  assert.equal(first.matches[0].id, 'doc_a');
  assert.equal(first.cachedHits, 0);

  const second = await semanticSearchWithGemini(fakeAi, {
    queryText: 'حساب المساحات بالتكامل المحدد',
    items
  });
  assert.equal(second.cachedHits, 2);
  assert.equal(calls.every((c) => c.model === 'gemini-embedding-2'), true);
});

test('Express /api/assistant/* routes serve trusted directory and enforce honest 503/400 validation', async () => {
  const srv = await startEmbeddedServer({
    loopbackOnly: true,
    initialApiKey: ''
  });

  try {
    const trustedRes = await fetch(`${srv.url}/api/assistant/trusted-sources?subjectCode=PHYSICS`);
    assert.equal(trustedRes.status, 200);
    const trustedJson = (await trustedRes.json()) as any;
    assert.equal(trustedJson.ok, true);
    assert.equal(trustedJson.subjects[0].subjectCode, 'PHYSICS');

    // Without API key -> honest 503 MISSING_API_KEY
    const docNoKeyRes = await fetch(`${srv.url}/api/assistant/analyze-document`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'lesson.pdf',
        mimeType: 'application/pdf',
        base64Data: Buffer.from('hello').toString('base64')
      })
    });
    assert.equal(docNoKeyRes.status, 503);
    const docNoKeyJson = (await docNoKeyRes.json()) as any;
    assert.equal(docNoKeyJson.code, 'MISSING_API_KEY');

    // With configured key -> invalid MIME returns 400 UNSUPPORTED_DOCUMENT_TYPE
    srv.setApiKey('AIzaDummyTestKey123456');
    const badMimeRes = await fetch(`${srv.url}/api/assistant/analyze-document`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'malware.exe',
        mimeType: 'application/x-msdownload',
        base64Data: Buffer.from('MZ').toString('base64')
      })
    });
    assert.equal(badMimeRes.status, 400);
    const badMimeJson = (await badMimeRes.json()) as any;
    assert.equal(badMimeJson.code, 'UNSUPPORTED_DOCUMENT_TYPE');

    const badSearchRes = await fetch(`${srv.url}/api/assistant/semantic-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        queryText: '',
        items: []
      })
    });
    assert.equal(badSearchRes.status, 400);
    const badSearchJson = (await badSearchRes.json()) as any;
    assert.equal(badSearchJson.code, 'QUERY_REQUIRED');
  } finally {
    await srv.close();
  }
});

test('Gemini Notebook flashcards persist cleanly, are included in student backup, and sidebar stays 4 groups', () => {
  assert.equal(SIDEBAR_GROUP_DEFINITIONS.length, 4);
  assert.equal(findGroupForNavAction('research_notebook'), 'references');

  const store = new Map<string, string>();
  const memoryBackend = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    }
  };

  const sampleCard: NotebookFlashcard = {
    id: 'fc_test_1',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    topic: 'العزوم',
    front: 'متى ينعدم عزم قوة حول نقطة؟',
    back: 'إذا مر خط عمل القوة بالنقطة.',
    hint: 'ذراع العزم يساوي صفراً.',
    masteryStatus: 'learning',
    createdAt: '2026-12-16T00:00:00.000Z'
  };

  saveNotebookFlashcards([sampleCard], memoryBackend);
  const loaded = loadNotebookFlashcards(memoryBackend);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, 'fc_test_1');

  const backup = buildStudentBackupPayload(memoryBackend, new Date('2026-12-16T10:00:00.000Z'));
  assert.equal(Array.isArray(backup.studentData.thanaweya_notebook_flashcards_v1), true);
});

test('Server assistant implementation follows gemini-4-hydrogen Interactions API & client stays key-free', () => {
  assert.equal(GEMINI_ASSISTANT_MODEL, 'gemini-4-hydrogen');
  assert.equal(GEMINI_EMBEDDING_MODEL, 'gemini-embedding-2');

  const serverSource = fs.readFileSync(
    path.resolve(process.cwd(), 'server/geminiAssistantService.ts'),
    'utf-8'
  );
  assert.equal(serverSource.includes('ai.interactions.create'), true);
  assert.equal(serverSource.includes('ai.models.embedContent'), true);
  assert.equal(serverSource.includes('ai.models.generateContent'), false);
  assert.equal(serverSource.includes('SchemaType'), false);

  const clientServiceSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/researchAssistantService.ts'),
    'utf-8'
  );
  assert.equal(clientServiceSource.includes('@google/genai'), false);
});
