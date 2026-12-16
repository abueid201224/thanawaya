import { DailyScheduleSlot, DynamicRescheduleResult, PriorityLevel } from '../types';

export const MIN_SAFE_BREAK_MINUTES = 10;

function parseTimeToMinutes(timeStr: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function getSlotDurationMinutes(slot: DailyScheduleSlot): number {
  const startMin = parseTimeToMinutes(slot.timeStart);
  const endMin = parseTimeToMinutes(slot.timeEnd);
  if (startMin === null || endMin === null || endMin <= startMin) return 0;
  return endMin - startMin;
}

/**
 * Dynamic Re-scheduling Engine for Egyptian Thanaweya Amma (Math Section)
 * Automatically balances remaining study time when a student falls behind or misses a slot.
 * - Never drops or downgrades 'critical' priority slots.
 * - Enforces a minimum 10-minute safe recovery break between study blocks.
 */
export function calculateDynamicReschedule(
  currentSchedule: DailyScheduleSlot[],
  currentTimeString: string = '17:30'
): DynamicRescheduleResult {
  const uncompletedSlots = currentSchedule.filter((s) => !s.isCompleted && s.slotType !== 'break');
  const completedSlots = currentSchedule.filter((s) => s.isCompleted);

  // Preserve completed slots while ensuring any explicit uncompleted break >= MIN_SAFE_BREAK_MINUTES if kept
  if (uncompletedSlots.length === 0) {
    return {
      originalHours: 0,
      rescheduledHours: 0,
      slotsModified: 0,
      redistributedSlots: currentSchedule,
      recoveryStrategy: 'جميع حصص اليوم مكتملة بنجاح! لا توجد متأخرات تتطلب إعادة جدولة.',
      appliedAt: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    };
  }

  // Sort by priority: critical first, then high, then medium
  const priorityWeight: Record<PriorityLevel, number> = {
    critical: 3,
    high: 2,
    medium: 1
  };

  const sortedPending = [...uncompletedSlots].sort(
    (a, b) => priorityWeight[b.priority] - priorityWeight[a.priority]
  );

  // Re-generate balanced evening slots from 18:00 to 22:15 with 15-minute safe recovery breaks (>= 10 min)
  const eveningTimeline = [
    { start: '18:00', end: '19:15', duration: '75 دقيقة' },
    { start: '19:30', end: '20:45', duration: '75 دقيقة' },
    { start: '21:00', end: '22:15', duration: '75 دقيقة' }
  ];

  const rescheduledList: DailyScheduleSlot[] = [...completedSlots];
  const seenSlotKeys = new Set<string>(completedSlots.map((s) => `${s.subjectCode}_${s.topic}`));

  // Morning rollover schedule buffers for accumulated overflow (expands cleanly for any overflow count)
  const buildRolloverWindow = (index: number): { start: string; end: string; label: string } => {
    const dayOffset = Math.floor(index / 2) + 1;
    const isFirstOfDay = index % 2 === 0;
    const dayLabel =
      dayOffset === 1 ? 'غداً' : dayOffset === 2 ? 'بعد غد' : `اليوم +${dayOffset}`;
    const start = isFirstOfDay ? `08:00 (${dayLabel})` : `09:30 (${dayLabel})`;
    const end = isFirstOfDay ? `09:15 (${dayLabel})` : `10:45 (${dayLabel})`;
    return {
      start,
      end,
      label: dayOffset === 1 ? 'صباح الغد' : `صباح ${dayLabel}`
    };
  };

  let rolloverIndex = 0;

  sortedPending.forEach((slot, index) => {
    const slotKey = `${slot.subjectCode}_${slot.topic}`;
    // Deduplication check: avoid duplicate identical tasks unless critical slot needs guaranteed placement
    if (seenSlotKeys.has(slotKey) && slot.priority !== 'critical') {
      return;
    }
    seenSlotKeys.add(slotKey);

    if (index < eveningTimeline.length) {
      // Allocate to optimized evening block
      rescheduledList.push({
        ...slot,
        priority: slot.priority,
        timeStart: eveningTimeline[index].start,
        timeEnd: eveningTimeline[index].end,
        notes: `تمت إعادة الجدولة آلياً لتحقيق أعلى تركيز مسائي (${eveningTimeline[index].duration}).`,
        aiPriorityReason:
          slot.priority === 'critical'
            ? 'أولوية قصوى محمية: تم تثبيت الحصة في الفترة المسائية بدون أي تأجيل.'
            : 'إعادة جدولة ديناميكية: تم رفع أولوية الدرس إلى الفترة المسائية لضمان عدم تأجيل النواتج الحرجة.'
      });

      // Add a guaranteed >= 15-min (>= MIN_SAFE_BREAK_MINUTES) recovery break after intensive slot if more slots remain
      if (index < eveningTimeline.length - 1 && index < sortedPending.length - 1) {
        const breakSlot: DailyScheduleSlot = {
          id: `resched_break_${index}`,
          timeStart: eveningTimeline[index].end,
          timeEnd: eveningTimeline[index + 1].start,
          subjectCode: 'BREAK',
          subjectNameAr: 'فترة راحة واسترجاع نشط',
          topic: 'استراحة قصيرة (15 دقيقة) وشرب ماء وتنفس عميق',
          slotType: 'break',
          priority: 'medium',
          isCompleted: false,
          notes: 'فترة راحة موجهة لا تقل عن 10 دقائق لحماية التركيز العصبي.'
        };
        if (getSlotDurationMinutes(breakSlot) >= MIN_SAFE_BREAK_MINUTES) {
          rescheduledList.push(breakSlot);
        }
      }
    } else {
      // Excess slots rolled over cleanly to tomorrow buffers WITHOUT dropping or downgrading critical priority
      const buffer = buildRolloverWindow(rolloverIndex);
      rolloverIndex++;

      const preservedPriority: PriorityLevel =
        slot.priority === 'critical' ? 'critical' : slot.priority === 'high' ? 'high' : 'medium';

      rescheduledList.push({
        ...slot,
        id: `${slot.id}_rollover_${rolloverIndex}`,
        timeStart: buffer.start,
        timeEnd: buffer.end,
        notes: `تم استيعاب التراكم وترحيله آلياً إلى (${buffer.label}) لحماية ساعات النوم وتجنب الإجهاد الذهني الزائد.`,
        aiPriorityReason:
          preservedPriority === 'critical'
            ? `أولوية قصوى محفوظة: ترحيل مضمون إلى أول فترة صباحية (${buffer.label}) بدون حذف.`
            : 'استيعاب التراكم: ترحيل منظم إلى موعد لاحق بدون تكرار الحصص.',
        priority: preservedPriority
      });
    }
  });

  // Sort by timeStart cleanly while keeping currentTimeString reference intact
  void currentTimeString;
  rescheduledList.sort((a, b) => a.timeStart.localeCompare(b.timeStart));

  return {
    originalHours: Math.round(uncompletedSlots.length * 1.5),
    rescheduledHours: Math.min(4, Math.round(sortedPending.length * 1.25)),
    slotsModified: uncompletedSlots.length,
    redistributedSlots: rescheduledList,
    recoveryStrategy:
      'تم الحفاظ على كافة إنجازات الطالب المكتملة والحصص ذات الأهمية القصوى دون حذف، وتأمين فترات راحة لا تقل عن 15 دقيقة بين الجلسات المسائية، مع ترحيل الحصص الإضافية للأيام التالية بدون تكرار.',
    appliedAt: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
  };
}
