import type { DailyScheduleSlot } from '../types';
import type { StorageBackend } from './studyPersistenceService';
import type { SmartExamResultBreakdown } from './smartMistakeExamService';

export const REMEDIAL_RECOMMENDATIONS_STORAGE_KEY = 'thanaweya_smart_remedial_rec_v1';
export const REMEDIAL_UPDATED_EVENT = 'thanaweya-remedial-updated';

export interface SmartRemedialRecommendation {
  id: string;
  sourceType: 'speed_drill' | 'smart_exam';
  subjectCode: string;
  subjectNameAr: string;
  topic: string;
  accuracyPercent: number;
  avgSecondsPerQuestion?: number;
  targetPerQuestionSec?: number;
  reasonCode: 'low_accuracy' | 'slow_pace' | 'both';
  reasonTextAr: string;
  recommendedMinutes: number;
  createdAt: string;
  addedSlotId?: string;
}

const memoryFallback = new Map<string, string>();

function getStorage(storage?: StorageBackend): StorageBackend {
  if (storage) return storage;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return {
    getItem: (k) => memoryFallback.get(k) ?? null,
    setItem: (k, v) => {
      memoryFallback.set(k, v);
    }
  };
}

function notifyRemedialUpdated(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(REMEDIAL_UPDATED_EVENT));
  }
}

export function loadRemedialRecommendations(
  storage?: StorageBackend
): SmartRemedialRecommendation[] {
  const backend = getStorage(storage);
  try {
    const raw = backend.getItem(REMEDIAL_RECOMMENDATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SmartRemedialRecommendation[]) : [];
  } catch {
    return [];
  }
}

export function saveRemedialRecommendations(
  items: SmartRemedialRecommendation[],
  storage?: StorageBackend
): void {
  const backend = getStorage(storage);
  try {
    backend.setItem(REMEDIAL_RECOMMENDATIONS_STORAGE_KEY, JSON.stringify(items.slice(0, 8)));
    notifyRemedialUpdated();
  } catch {
    // ignore storage quota errors
  }
}

export function upsertRemedialRecommendation(
  nextRec: SmartRemedialRecommendation,
  storage?: StorageBackend
): SmartRemedialRecommendation[] {
  const current = loadRemedialRecommendations(storage);
  const filtered = current.filter(
    (item) =>
      !(
        item.subjectCode === nextRec.subjectCode &&
        item.topic === nextRec.topic &&
        !item.addedSlotId
      )
  );
  const updated = [nextRec, ...filtered].slice(0, 8);
  saveRemedialRecommendations(updated, storage);
  return updated;
}

export function evaluateAndRecordSpeedDrillRecommendation(
  input: {
    focusLabelAr: string;
    accuracyPercent: number;
    avgSecondsPerQuestion: number;
    targetPerQuestionSec: number;
    now?: Date;
  },
  storage?: StorageBackend
): SmartRemedialRecommendation | null {
  const isLowAccuracy = input.accuracyPercent < 70;
  const isSlowPace = input.avgSecondsPerQuestion > input.targetPerQuestionSec;

  if (!isLowAccuracy && !isSlowPace) {
    return null;
  }

  const reasonCode: SmartRemedialRecommendation['reasonCode'] =
    isLowAccuracy && isSlowPace ? 'both' : isLowAccuracy ? 'low_accuracy' : 'slow_pace';

  const reasonParts: string[] = [];
  if (isLowAccuracy) {
    reasonParts.push(`نسبة الدقة (${input.accuracyPercent}%) أقل من الحد المستهدف 70%`);
  }
  if (isSlowPace) {
    reasonParts.push(
      `متوسط زمن السؤال (${input.avgSecondsPerQuestion} ث) أبطأ من الزمن المثالي (${input.targetPerQuestionSec} ث)`
    );
  }

  const rec: SmartRemedialRecommendation = {
    id: `rem_speed_${(input.now || new Date()).getTime()}`,
    sourceType: 'speed_drill',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    topic: `مراجعة علاجية سريعة (25 دقيقة): ${input.focusLabelAr}`,
    accuracyPercent: input.accuracyPercent,
    avgSecondsPerQuestion: input.avgSecondsPerQuestion,
    targetPerQuestionSec: input.targetPerQuestionSec,
    reasonCode,
    reasonTextAr: `رُصد في اختبار السرعة (5 دقائق): ${reasonParts.join('، و')}. يُنصح بحصة مركّزة لمدة 25 دقيقة لتثبيت القوانين وتسريع الحل.`,
    recommendedMinutes: 25,
    createdAt: (input.now || new Date()).toISOString()
  };

  upsertRemedialRecommendation(rec, storage);
  return rec;
}

export function evaluateAndRecordSmartExamRecommendations(
  input: {
    breakdown: SmartExamResultBreakdown;
    elapsedSeconds?: number;
    targetSeconds?: number;
    now?: Date;
  },
  storage?: StorageBackend
): SmartRemedialRecommendation[] {
  const nowDate = input.now || new Date();
  const created: SmartRemedialRecommendation[] = [];

  const isSlowOverall =
    typeof input.elapsedSeconds === 'number' &&
    typeof input.targetSeconds === 'number' &&
    input.targetSeconds > 0 &&
    input.elapsedSeconds > input.targetSeconds;

  const weakSubjects = input.breakdown.bySubject.filter((sub) => sub.percentage < 70);

  if (weakSubjects.length > 0) {
    weakSubjects.forEach((sub, idx) => {
      const rec: SmartRemedialRecommendation = {
        id: `rem_exam_${nowDate.getTime()}_${idx}`,
        sourceType: 'smart_exam',
        subjectCode: sub.subjectCode,
        subjectNameAr: sub.subjectNameAr,
        topic: `حصة علاجية (25 دقيقة) لأخطاء ${sub.subjectNameAr}`,
        accuracyPercent: sub.percentage,
        reasonCode: isSlowOverall ? 'both' : 'low_accuracy',
        reasonTextAr: `في الاختبار الذكي الأخير، حققت ${sub.percentage}% (${sub.correct}/${sub.total}) في ${sub.subjectNameAr}${isSlowOverall ? ' مع تجاوز الزمن المستهدف' : ''}. خصص 25 دقيقة لمراجعة أخطاء هذه المادة.`,
        recommendedMinutes: 25,
        createdAt: nowDate.toISOString()
      };
      upsertRemedialRecommendation(rec, storage);
      created.push(rec);
    });
    return created;
  }

  if (input.breakdown.percentage < 70 || isSlowOverall) {
    const firstSub = input.breakdown.bySubject[0];
    const rec: SmartRemedialRecommendation = {
      id: `rem_exam_${nowDate.getTime()}`,
      sourceType: 'smart_exam',
      subjectCode: firstSub?.subjectCode || 'CALCULUS',
      subjectNameAr: firstSub?.subjectNameAr || 'الرياضيات والعلوم',
      topic: `تثبيت أخطاء الاختبار الذكي (25 دقيقة)`,
      accuracyPercent: input.breakdown.percentage,
      reasonCode: input.breakdown.percentage < 70 && isSlowOverall
        ? 'both'
        : input.breakdown.percentage < 70
          ? 'low_accuracy'
          : 'slow_pace',
      reasonTextAr: `حصلت على ${input.breakdown.percentage}% في الاختبار الذكي الأخير${isSlowOverall ? ' مع بطء نسبي في الزمن' : ''}. يُقترح إضافة 25 دقيقة علاجية في جدول اليوم.`,
      recommendedMinutes: 25,
      createdAt: nowDate.toISOString()
    };
    upsertRemedialRecommendation(rec, storage);
    created.push(rec);
  }

  return created;
}

function minutesToHhMm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

function hhMmToMinutes(timeStr: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function buildRemedialScheduleSlot(
  rec: SmartRemedialRecommendation,
  existingSchedule: DailyScheduleSlot[],
  now: Date = new Date()
): DailyScheduleSlot {
  // Find latest explicit same-day slot end time so the 25-minute slot fits cleanly without colliding
  let latestEndMinutes = 19 * 60; // default 19:00
  for (const s of existingSchedule) {
    const endMin = hhMmToMinutes(s.timeEnd);
    if (endMin !== null && endMin <= 22 * 60 + 30 && endMin > latestEndMinutes) {
      latestEndMinutes = endMin;
    }
  }

  // Keep a safe 15-minute breathing gap after latest slot (capped cleanly before 23:30)
  const startMinutes = Math.min(23 * 60, latestEndMinutes + 15);
  const endMinutes = startMinutes + Math.max(15, rec.recommendedMinutes || 25);

  return {
    id: `remedial_slot_${now.getTime()}`,
    timeStart: minutesToHhMm(startMinutes),
    timeEnd: minutesToHhMm(endMinutes),
    subjectCode: rec.subjectCode,
    subjectNameAr: rec.subjectNameAr,
    topic: rec.topic,
    slotType: 'practice',
    priority: 'critical',
    isCompleted: false,
    aiPriorityReason: rec.reasonTextAr
  };
}

export function markRemedialRecommendationApplied(
  recId: string,
  slotId: string,
  storage?: StorageBackend
): SmartRemedialRecommendation[] {
  const current = loadRemedialRecommendations(storage);
  const updated = current.map((item) =>
    item.id === recId ? { ...item, addedSlotId: slotId } : item
  );
  saveRemedialRecommendations(updated, storage);
  return updated;
}

export function dismissRemedialRecommendation(
  recId: string,
  storage?: StorageBackend
): SmartRemedialRecommendation[] {
  const current = loadRemedialRecommendations(storage);
  const updated = current.filter((item) => item.id !== recId);
  saveRemedialRecommendations(updated, storage);
  return updated;
}
