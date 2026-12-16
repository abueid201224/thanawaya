import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_SCHEMA_VERSION,
  applyStudentBackup,
  buildBackupFilename,
  buildStudentBackupPayload,
  parseAndValidateStudentBackup,
  type BackupStorageBackend
} from '../../src/services/studentBackupService';
import {
  SIDEBAR_GROUP_DEFINITIONS,
  findGroupForNavAction,
  loadSidebarGroupState,
  saveSidebarGroupState
} from '../../src/services/sidebarNavigationConfig';

function createMemoryBackupStorage(initial?: Record<string, string>): BackupStorageBackend {
  const map = new Map<string, string>(Object.entries(initial || {}));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    }
  };
}

test('buildStudentBackupPayload exports structured studentData while excluding auth/API secrets', () => {
  const storage = createMemoryBackupStorage({
    thanaweya_study_attempts_v1: JSON.stringify([{ id: 'att_1', isCorrect: true }]),
    thanaweya_mistake_notebook_v1: JSON.stringify([{ id: 'mst_1', resolved: false }]),
    thanaweya_concept_card_notes_v1: JSON.stringify([{ id: 'cn_1', content: 'ملاحظة مهمة' }]),
    thanaweya_concept_card_state_v1: JSON.stringify({
      bookmarkedIds: ['conc_calc_1'],
      masteryMap: { conc_calc_1: 'mastered' }
    }),
    'sb-secret-auth-token': 'do-not-export',
    gemini_api_key: 'AIza-secret'
  });

  const now = new Date('2026-12-16T09:30:00.000Z');
  const payload = buildStudentBackupPayload(storage, now);

  assert.equal(payload.schemaVersion, BACKUP_SCHEMA_VERSION);
  assert.equal(payload.exportedAt, '2026-12-16T09:30:00.000Z');
  assert.ok(payload.appName.includes('Thanaweya'));
  assert.equal(Array.isArray(payload.studentData.thanaweya_study_attempts_v1), true);
  assert.equal('sb-secret-auth-token' in payload.studentData, false);
  assert.equal('gemini_api_key' in payload.studentData, false);

  const filename = buildBackupFilename(now);
  assert.equal(filename, 'thanaweya-math-copilot-backup-2026-12-16.json');
});

test('parseAndValidateStudentBackup rejects malformed, empty, or mismatched JSON files', () => {
  assert.equal(parseAndValidateStudentBackup('').valid, false);
  assert.equal(parseAndValidateStudentBackup('{bad json').valid, false);
  assert.equal(parseAndValidateStudentBackup('[]').valid, false);

  // Wrong appName
  const wrongApp = parseAndValidateStudentBackup(
    JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-12-16T09:00:00.000Z',
      appName: 'Some Other App',
      studentData: { thanaweya_study_attempts_v1: [] }
    })
  );
  assert.equal(wrongApp.valid, false);

  // Unsupported schemaVersion
  const badSchema = parseAndValidateStudentBackup(
    JSON.stringify({
      schemaVersion: 99,
      exportedAt: '2026-12-16T09:00:00.000Z',
      appName: 'Thanaweya Amma Math Copilot',
      studentData: { thanaweya_study_attempts_v1: [] }
    })
  );
  assert.equal(badSchema.valid, false);

  // Wrong type inside recognized studentData key
  const badFieldType = parseAndValidateStudentBackup(
    JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-12-16T09:00:00.000Z',
      appName: 'Thanaweya Amma Math Copilot',
      studentData: { thanaweya_mistake_notebook_v1: { invalid: true } }
    })
  );
  assert.equal(badFieldType.valid, false);

  // Unknown keys only
  const unknownOnly = parseAndValidateStudentBackup(
    JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-12-16T09:00:00.000Z',
      appName: 'Thanaweya Amma Math Copilot',
      studentData: { arbitrary_key: [1, 2, 3] }
    })
  );
  assert.equal(unknownOnly.valid, false);
});

test('applyStudentBackup restores valid data and rolls back cleanly if a storage write fails', () => {
  const sourceStorage = createMemoryBackupStorage({
    thanaweya_study_attempts_v1: JSON.stringify([{ id: 'att_restored' }]),
    thanaweya_concept_card_state_v1: JSON.stringify({
      bookmarkedIds: ['conc_calc_1', 'conc_calc_3'],
      masteryMap: {}
    })
  });
  const backup = buildStudentBackupPayload(sourceStorage, new Date('2026-12-16T09:30:00.000Z'));

  const validation = parseAndValidateStudentBackup(JSON.stringify(backup));
  assert.equal(validation.valid, true);
  assert.equal(validation.summary?.attemptsCount, 1);
  assert.equal(validation.summary?.bookmarkedConceptsCount, 2);

  // Successful restore
  const targetStorage = createMemoryBackupStorage({
    thanaweya_study_attempts_v1: JSON.stringify([{ id: 'att_old' }])
  });
  const restoreRes = applyStudentBackup(backup, targetStorage);
  assert.equal(restoreRes.ok, true);
  assert.equal(restoreRes.restoredKeysCount, 2);
  assert.deepEqual(
    JSON.parse(targetStorage.getItem('thanaweya_study_attempts_v1') || '[]'),
    [{ id: 'att_restored' }]
  );

  // Rollback when 2nd write throws
  const priorAttemptJson = JSON.stringify([{ id: 'att_keep_safe' }]);
  const map = new Map<string, string>([['thanaweya_study_attempts_v1', priorAttemptJson]]);
  let writeCount = 0;
  const flakyStorage: BackupStorageBackend = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      writeCount += 1;
      if (writeCount === 2) {
        throw new Error('QuotaExceededError');
      }
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    }
  };

  const failedRestore = applyStudentBackup(backup, flakyStorage);
  assert.equal(failedRestore.ok, false);
  assert.equal(flakyStorage.getItem('thanaweya_study_attempts_v1'), priorAttemptJson);
});

test('sidebarNavigationConfig defines 4 unique groups and auto-opens active group while persisting preferences', () => {
  assert.equal(SIDEBAR_GROUP_DEFINITIONS.length, 4);

  const seenItems = new Set<string>();
  for (const group of SIDEBAR_GROUP_DEFINITIONS) {
    for (const id of group.itemIds) {
      assert.equal(seenItems.has(id), false, `Duplicate sidebar item id: ${id}`);
      seenItems.add(id);
    }
  }

  assert.equal(findGroupForNavAction('planner'), 'planning');
  assert.equal(findGroupForNavAction('speed_drills'), 'training');
  assert.equal(findGroupForNavAction('concepts_booklet'), 'references');
  assert.equal(findGroupForNavAction('student_account'), 'analytics_admin');
  assert.equal(findGroupForNavAction('api_key_security'), 'analytics_admin');

  const storage = createMemoryBackupStorage();
  saveSidebarGroupState(
    {
      planning: false,
      training: true,
      references: false,
      analytics_admin: false
    },
    storage
  );

  // Active item inside 'references' must automatically expand 'references' while preserving 'training: true'
  const loaded = loadSidebarGroupState('concepts_booklet', storage);
  assert.equal(loaded.references, true);
  assert.equal(loaded.training, true);
  assert.equal(loaded.planning, false);
});
