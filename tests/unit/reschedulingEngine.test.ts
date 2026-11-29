import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDynamicReschedule } from '../../src/services/reschedulingEngine';
import type { DailyScheduleSlot } from '../../src/types';

test('calculateDynamicReschedule preserves completed slots, deduplicates topics, and rolls over overflow', () => {
  const slots: DailyScheduleSlot[] = [
    {
      id: 's_done',
      timeStart: '09:00',
      timeEnd: '10:15',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل والتكامل',
      topic: 'الاشتقاق الضمني',
      slotType: 'study',
      priority: 'high',
      isCompleted: true
    },
    {
      id: 's_dup',
      timeStart: '11:00',
      timeEnd: '12:15',
      subjectCode: 'CALCULUS',
      subjectNameAr: 'التفاضل والتكامل',
      topic: 'الاشتقاق الضمني',
      slotType: 'practice',
      priority: 'high',
      isCompleted: false
    },
    {
      id: 's_p1',
      timeStart: '13:00',
      timeEnd: '14:15',
      subjectCode: 'STATICS',
      subjectNameAr: 'الاستاتيكا',
      topic: 'الاحتكاك',
      slotType: 'practice',
      priority: 'critical',
      isCompleted: false
    },
    {
      id: 's_p2',
      timeStart: '14:30',
      timeEnd: '15:45',
      subjectCode: 'DYNAMICS',
      subjectNameAr: 'الديناميكا',
      topic: 'كمية الحركة',
      slotType: 'study',
      priority: 'high',
      isCompleted: false
    },
    {
      id: 's_p3',
      timeStart: '16:00',
      timeEnd: '17:15',
      subjectCode: 'PHYSICS',
      subjectNameAr: 'الفيزياء',
      topic: 'كيرشوف',
      slotType: 'revision',
      priority: 'medium',
      isCompleted: false
    },
    {
      id: 's_p4',
      timeStart: '17:30',
      timeEnd: '18:30',
      subjectCode: 'ALGEBRA_SOLID_GEO',
      subjectNameAr: 'الجبر والهندسة الفراغية',
      topic: 'ذات الحدين',
      slotType: 'revision',
      priority: 'medium',
      isCompleted: false
    }
  ];

  const result = calculateDynamicReschedule(slots, '17:45');

  // Completed slot stays completed
  const doneSlot = result.redistributedSlots.find((s) => s.id === 's_done');
  assert.ok(doneSlot);
  assert.equal(doneSlot?.isCompleted, true);

  // Duplicate uncompleted topic ("CALCULUS_الاشتقاق الضمني") was deduplicated
  const calcMatches = result.redistributedSlots.filter(
    (s) => s.subjectCode === 'CALCULUS' && s.topic === 'الاشتقاق الضمني'
  );
  assert.equal(calcMatches.length, 1);

  // Critical priority Statics appears in first evening block (18:00)
  const statSlot = result.redistributedSlots.find((s) => s.id === 's_p1');
  assert.equal(statSlot?.timeStart, '18:00');
});

test('rollover slots sort chronologically and never share a time (regression)', async () => {
  const { calculateDynamicReschedule, slotSortKey } = await import('../../src/services/reschedulingEngine');
  const mk = (i: number): any => ({
    id: `s${i}`, timeStart: '08:00', timeEnd: '09:00', subjectCode: 'CALCULUS', subjectNameAr: 'تفاضل',
    topic: `درس ${i}`, slotType: 'study', title: `t${i}`, isCompleted: false, priority: i <= 3 ? 'critical' : 'medium'
  });
  const r = calculateDynamicReschedule(Array.from({ length: 12 }, (_, i) => mk(i + 1)), '17:30');
  const study = r.redistributedSlots.filter((s) => s.slotType !== 'break');
  assert.equal(new Set(study.map((s) => s.timeStart)).size, study.length, 'no two study slots share a time');
  const keys = r.redistributedSlots.map((s) => slotSortKey(s.timeStart));
  assert.deepEqual(keys, [...keys].sort((a, b) => a - b), 'chronological order');
  assert.ok(slotSortKey('18:00') < slotSortKey('08:00 (غداً)'));
  assert.ok(slotSortKey('08:00 (غداً)') < slotSortKey('08:00 (بعد غد)'));
  assert.ok(slotSortKey('08:00 (بعد غد)') < slotSortKey('08:00 (بعد 3 أيام)'));
});
