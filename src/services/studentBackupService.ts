import type { StorageBackend } from './studyPersistenceService';

export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_APP_NAME =
  'منظومة المخطط الذكي للثانوية العامة (Thanaweya Amma Math Copilot)';

export type BackupKeyKind = 'array' | 'object';

export interface BackupKeyDefinition {
  key: string;
  labelAr: string;
  kind: BackupKeyKind;
}

/**
 * Explicit allowlist of student study, notes, planner, and UI preference keys.
 * Auth tokens, Supabase credentials, and Gemini API keys are intentionally excluded.
 */
export const STUDENT_BACKUP_KEY_DEFINITIONS: BackupKeyDefinition[] = [
  { key: 'thanaweya_schedule_v1', labelAr: 'الجدول اليومي وخطة المذاكرة', kind: 'array' },
  { key: 'thanaweya_units_state_v1', labelAr: 'حالة الوحدات واختبارات التخطي', kind: 'array' },
  { key: 'thanaweya_exams_state_v1', labelAr: 'نتائج الاختبارات الشهرية', kind: 'array' },
  { key: 'thanaweya_subject_progress_v1', labelAr: 'سجل التقدم في المواد', kind: 'array' },
  { key: 'thanaweya_study_attempts_v1', labelAr: 'سجل محاولات التدريب والاختبارات', kind: 'array' },
  { key: 'thanaweya_mistake_notebook_v1', labelAr: 'دفتر الأخطاء والمراجعة المتباعدة', kind: 'array' },
  { key: 'thanaweya_spaced_intervals_v1', labelAr: 'فترات المراجعة المتباعدة', kind: 'array' },
  { key: 'thanaweya_essay_self_checks_v1', labelAr: 'التقييم الذاتي للمسائل المقالية', kind: 'object' },
  { key: 'thanaweya_concept_card_notes_v1', labelAr: 'ملاحظات الطالب على بطاقات المفاهيم', kind: 'array' },
  { key: 'thanaweya_concept_card_state_v1', labelAr: 'المعادلات المحفوظة وحالة الإتقان', kind: 'object' },
  { key: 'thanaweya_booklet_annotations_v2', labelAr: 'تظليلات وملاحظات كتيب المفاهيم', kind: 'object' },
  { key: 'thanaweya_calculus_speed_drills_v1', labelAr: 'نتائج اختبارات سرعة التفاضل والتكامل', kind: 'array' },
  { key: 'thanaweya_library_items_v1', labelAr: 'مكتبة الملخصات والوسائط', kind: 'array' },
  { key: 'thanaweya_scouted_resources_v1', labelAr: 'كشاف المصادر المعتمدة', kind: 'array' },
  { key: 'thanaweya_student_wa_v2', labelAr: 'إعدادات متابعة الحصص', kind: 'object' },
  { key: 'thanaweya_teachers_wa_v2', labelAr: 'دليل المعلمين المحفوظ', kind: 'array' },
  { key: 'thanaweya_materials_wa_v2', labelAr: 'مواد الحصص المحفوظة', kind: 'array' },
  { key: 'thanaweya_sidebar_groups_v1', labelAr: 'تفضيلات طي وفتح مجموعات القائمة', kind: 'object' },
  { key: 'thanaweya_notebook_flashcards_v1', labelAr: 'بطاقات جيمناي نوتبوك (الفلاش كارد)', kind: 'array' },
  { key: 'thanaweya_smart_remedial_rec_v1', labelAr: 'توصيات الموجه الذكي العلاجية', kind: 'array' },
  { key: 'thanaweya_onboarding_completed_v1', labelAr: 'حالة إتمام إعداد اليوم الدراسي', kind: 'object' },
  { key: 'thanaweya_onboarding_profile_v1', labelAr: 'بيانات روتين الطالب والدروس والتراكمات', kind: 'object' },
  { key: 'thanaweya_onboarding_coaching_v1', labelAr: 'ملخص وتوجيهات الخطة الذكية', kind: 'object' }
];

const KEY_DEFINITION_MAP = new Map<string, BackupKeyDefinition>(
  STUDENT_BACKUP_KEY_DEFINITIONS.map((def) => [def.key, def])
);

export interface StudentBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  appName: string;
  studentData: Record<string, unknown>;
}

export interface BackupSummaryStats {
  includedKeysCount: number;
  attemptsCount: number;
  mistakesCount: number;
  conceptNotesCount: number;
  bookmarkedConceptsCount: number;
  speedDrillsCount: number;
  scheduleSlotsCount: number;
  flashcardsCount: number;
  remedialRecommendationsCount: number;
  sectionLabels: string[];
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: StudentBackupPayload;
  summary?: BackupSummaryStats;
}

export interface BackupRestoreResult {
  ok: boolean;
  error?: string;
  restoredKeysCount?: number;
  summary?: BackupSummaryStats;
  restoredAt?: string;
}

export interface BackupStorageBackend extends StorageBackend {
  removeItem?: (key: string) => void;
}

const memoryFallback = new Map<string, string>();

function getDefaultStorage(): BackupStorageBackend {
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return {
    getItem: (k) => memoryFallback.get(k) ?? null,
    setItem: (k, v) => {
      memoryFallback.set(k, v);
    },
    removeItem: (k) => {
      memoryFallback.delete(k);
    }
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function matchesExpectedKind(value: unknown, kind: BackupKeyKind): boolean {
  if (kind === 'array') return Array.isArray(value);
  return isPlainObject(value);
}

export function summarizeStudentData(studentData: Record<string, unknown>): BackupSummaryStats {
  const keys = Object.keys(studentData);
  const attempts = Array.isArray(studentData.thanaweya_study_attempts_v1)
    ? studentData.thanaweya_study_attempts_v1.length
    : 0;
  const mistakes = Array.isArray(studentData.thanaweya_mistake_notebook_v1)
    ? studentData.thanaweya_mistake_notebook_v1.length
    : 0;
  const conceptNotes = Array.isArray(studentData.thanaweya_concept_card_notes_v1)
    ? studentData.thanaweya_concept_card_notes_v1.length
    : 0;
  const cardState = isPlainObject(studentData.thanaweya_concept_card_state_v1)
    ? studentData.thanaweya_concept_card_state_v1
    : null;
  const bookmarkedConcepts =
    cardState && Array.isArray(cardState.bookmarkedIds) ? cardState.bookmarkedIds.length : 0;
  const speedDrills = Array.isArray(studentData.thanaweya_calculus_speed_drills_v1)
    ? studentData.thanaweya_calculus_speed_drills_v1.length
    : 0;
  const scheduleSlots = Array.isArray(studentData.thanaweya_schedule_v1)
    ? studentData.thanaweya_schedule_v1.length
    : 0;
  const flashcards = Array.isArray(studentData.thanaweya_notebook_flashcards_v1)
    ? studentData.thanaweya_notebook_flashcards_v1.length
    : 0;
  const remedialRecommendations = Array.isArray(studentData.thanaweya_smart_remedial_rec_v1)
    ? studentData.thanaweya_smart_remedial_rec_v1.length
    : 0;

  const sectionLabels = keys
    .map((k) => KEY_DEFINITION_MAP.get(k)?.labelAr)
    .filter((label): label is string => Boolean(label));

  return {
    includedKeysCount: keys.length,
    attemptsCount: attempts,
    mistakesCount: mistakes,
    conceptNotesCount: conceptNotes,
    bookmarkedConceptsCount: bookmarkedConcepts,
    speedDrillsCount: speedDrills,
    scheduleSlotsCount: scheduleSlots,
    flashcardsCount: flashcards,
    remedialRecommendationsCount: remedialRecommendations,
    sectionLabels
  };
}

export function buildStudentBackupPayload(
  storage: BackupStorageBackend = getDefaultStorage(),
  now: Date = new Date()
): StudentBackupPayload {
  const studentData: Record<string, unknown> = {};

  for (const def of STUDENT_BACKUP_KEY_DEFINITIONS) {
    try {
      const raw = storage.getItem(def.key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as unknown;
      if (matchesExpectedKind(parsed, def.kind)) {
        studentData[def.key] = parsed;
      }
    } catch {
      // Skip malformed local slice rather than aborting backup export
    }
  }

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    appName: BACKUP_APP_NAME,
    studentData
  };
}

export function buildBackupFilename(now: Date = new Date()): string {
  const datePart = now.toISOString().split('T')[0];
  return `thanaweya-math-copilot-backup-${datePart}.json`;
}

export function validateStudentBackupObject(rawInput: unknown): BackupValidationResult {
  if (!isPlainObject(rawInput)) {
    return {
      valid: false,
      error: 'بنية الملف غير صالحة: يجب أن يحتوي الملف على كائن JSON رئيسي سليم.'
    };
  }

  const schemaVersion = rawInput.schemaVersion;
  if (
    typeof schemaVersion !== 'number' ||
    !Number.isInteger(schemaVersion) ||
    schemaVersion < 1 ||
    schemaVersion > BACKUP_SCHEMA_VERSION
  ) {
    return {
      valid: false,
      error: 'رقم إصدار النسخة الاحتياطية (schemaVersion) غير مدعوم أو غير صالح.'
    };
  }

  const exportedAt = rawInput.exportedAt;
  if (typeof exportedAt !== 'string' || !exportedAt.trim() || Number.isNaN(Date.parse(exportedAt))) {
    return {
      valid: false,
      error: 'حقل تاريخ التصدير (exportedAt) مفقود أو بصيغة تاريخ غير صالحة.'
    };
  }

  const appName = rawInput.appName;
  if (
    typeof appName !== 'string' ||
    (!appName.includes('Thanaweya') && !appName.includes('المخطط الذكي'))
  ) {
    return {
      valid: false,
      error: 'هذا الملف لا يخص منظومة المخطط الذكي للثانوية العامة (appName غير مطابق).'
    };
  }

  if (!isPlainObject(rawInput.studentData)) {
    return {
      valid: false,
      error: 'حقل بيانات الطالب (studentData) مفقود أو تالف.'
    };
  }

  const sanitizedStudentData: Record<string, unknown> = {};
  const entries = Object.entries(rawInput.studentData);

  for (const [key, value] of entries) {
    const def = KEY_DEFINITION_MAP.get(key);
    if (!def) {
      continue;
    }
    if (!matchesExpectedKind(value, def.kind)) {
      return {
        valid: false,
        error: `بنية البيانات في القسم «${def.labelAr}» غير مطابقة للصيغة المتوقعة.`
      };
    }
    sanitizedStudentData[key] = value;
  }

  if (entries.length > 0 && Object.keys(sanitizedStudentData).length === 0) {
    return {
      valid: false,
      error: 'لا يحتوي الملف على أي أقسام معروفة من بيانات الطالب داخل التطبيق.'
    };
  }

  const payload: StudentBackupPayload = {
    schemaVersion,
    exportedAt,
    appName,
    studentData: sanitizedStudentData
  };

  return {
    valid: true,
    payload,
    summary: summarizeStudentData(sanitizedStudentData)
  };
}

export function parseAndValidateStudentBackup(rawJsonText: string): BackupValidationResult {
  const trimmed = (rawJsonText || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'الملف المحدد فارغ ولا يحتوي على بيانات JSON.'
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      valid: false,
      error: 'تعذر قراءة الملف: صيغة JSON غير صالحة أو تحتوي على خطأ نحوي.'
    };
  }

  return validateStudentBackupObject(parsed);
}

export function applyStudentBackup(
  payload: StudentBackupPayload,
  storage: BackupStorageBackend = getDefaultStorage(),
  now: Date = new Date()
): BackupRestoreResult {
  const validation = validateStudentBackupObject(payload);
  if (!validation.valid || !validation.payload || !validation.summary) {
    return {
      ok: false,
      error: validation.error || 'فشل التحقق من صحة النسخة الاحتياطية.'
    };
  }

  const keysToApply = Object.keys(validation.payload.studentData);
  const previousSnapshot = new Map<string, string | null>();
  for (const def of STUDENT_BACKUP_KEY_DEFINITIONS) {
    previousSnapshot.set(def.key, storage.getItem(def.key));
  }

  try {
    for (const key of keysToApply) {
      const serialized = JSON.stringify(validation.payload.studentData[key]);
      storage.setItem(key, serialized);
      if (storage.getItem(key) !== serialized) {
        throw new Error(`تعذر التحقق من حفظ القسم (${key}) في التخزين المحلي.`);
      }
    }

    return {
      ok: true,
      restoredKeysCount: keysToApply.length,
      summary: validation.summary,
      restoredAt: now.toISOString()
    };
  } catch (err: unknown) {
    // Roll back to prior values if any write failed
    for (const [key, prior] of previousSnapshot.entries()) {
      try {
        if (prior === null) {
          storage.removeItem?.(key);
        } else {
          storage.setItem(key, prior);
        }
      } catch {
        // Best-effort rollback
      }
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'حدث خطأ أثناء استعادة البيانات إلى التخزين المحلي.'
    };
  }
}

export function triggerStudentBackupDownload(
  storage: BackupStorageBackend = getDefaultStorage(),
  now: Date = new Date()
): { ok: boolean; filename: string; payload: StudentBackupPayload; summary: BackupSummaryStats; error?: string } {
  const payload = buildStudentBackupPayload(storage, now);
  const summary = summarizeStudentData(payload.studentData);
  const filename = buildBackupFilename(now);

  try {
    const jsonText = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, filename, payload, summary };
  } catch (err: unknown) {
    return {
      ok: false,
      filename,
      payload,
      summary,
      error: err instanceof Error ? err.message : 'تعذر تنزيل ملف النسخة الاحتياطية.'
    };
  }
}
