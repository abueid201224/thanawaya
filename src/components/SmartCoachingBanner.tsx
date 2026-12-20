import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Compass,
  SlidersHorizontal,
  X
} from 'lucide-react';
import {
  COACHING_TONE_LABELS_AR,
  PEAK_ENERGY_LABELS_AR,
  buildReminderSchedule,
  dispatchSmartReminder,
  type ReminderPreferences,
  type SmartCoachingPlan
} from '../services/onboardingScheduleService';
import type { DailyScheduleSlot } from '../types';
import { resilientAudio } from '../services/resilientAudioService';

interface SmartCoachingBannerProps {
  coachingPlan: SmartCoachingPlan | null;
  reminderPreferences?: ReminderPreferences | null;
  schedule: DailyScheduleSlot[];
  onEditOnboarding: () => void;
}

export const SmartCoachingBanner: React.FC<SmartCoachingBannerProps> = ({
  coachingPlan,
  reminderPreferences,
  schedule,
  onEditOnboarding
}) => {
  const [activeToast, setActiveToast] = useState<{
    titleAr: string;
    bodyAr: string;
    viaLabel: string;
  } | null>(null);

  const handleTestReminder = () => {
    const toneKey = reminderPreferences?.coachingTone || coachingPlan?.coachingTone || 'calm_supportive';
    const reminders = reminderPreferences
      ? buildReminderSchedule(schedule, reminderPreferences)
      : [];
    const target = reminders[0] || {
      titleAr: 'تذكير المخطط الذكي',
      bodyAr: COACHING_TONE_LABELS_AR[toneKey].sampleMessage
    };

    const result = dispatchSmartReminder(target, {
      browserNotificationsEnabled: reminderPreferences?.browserNotificationsEnabled
    });
    if (result.shouldPlayAudio) {
      resilientAudio.playSuccessChime();
    }
    setActiveToast({
      titleAr: result.titleAr,
      bodyAr: result.bodyAr,
      viaLabel:
        result.deliveredVia === 'browser_notification'
          ? 'تم إرسال إشعار المتصفح مع تنبيه صوتي'
          : 'تنبيه مرئي وصوتي داخل التطبيق'
    });
  };

  if (!coachingPlan) {
    return (
      <section
        aria-label="إعداد جدولك الشخصي"
        className="rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-950 dark:text-white">
            <Compass className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <span>أنت تستخدم الجدول الافتراضي حالياً</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            خصّص جدولك حول مواعيد نومك ودروسك وصلواتك ونسبة التراكمات في دقيقتين فقط.
          </p>
        </div>

        <button
          type="button"
          onClick={onEditOnboarding}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>تعديل بيانات يومي / إعادة التوليد</span>
        </button>
      </section>
    );
  }

  const peakMeta = PEAK_ENERGY_LABELS_AR[coachingPlan.peakEnergy];
  const toneMeta = COACHING_TONE_LABELS_AR[coachingPlan.coachingTone];

  return (
    <section
      aria-label="بطاقة التوجيه الذكي"
      className="rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-xs"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-bold text-blue-700 dark:text-blue-400">
            التوجيه الذكي · نبرة {toneMeta.title} · ذروة {peakMeta.title}
          </p>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white leading-snug">
            {coachingPlan.headlineAr}
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {coachingPlan.summaryTextAr}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={handleTestReminder}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5 shrink-0" />
            <span>اختبار التنبيه</span>
          </button>

          <button
            type="button"
            onClick={onEditOnboarding}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>تعديل بيانات يومي / إعادة التوليد</span>
          </button>
        </div>
      </div>

      {/* Unboxed Tabular Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
        <div>
          <span className="block text-[11px] font-semibold text-slate-900 dark:text-slate-400">
            إجمالي المذاكرة
          </span>
          <span className="text-base font-extrabold text-slate-950 dark:text-white tabular-nums">
            {coachingPlan.totalStudyMinutes} دقيقة
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-semibold text-slate-900 dark:text-slate-400">
            حصة التراكمات
          </span>
          <span className="text-base font-extrabold text-slate-950 dark:text-white tabular-nums">
            {coachingPlan.backlogSharePercent}% ({coachingPlan.backlogMinutes} د)
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-semibold text-slate-900 dark:text-slate-400">
            مراجعة نشطة واستراحات
          </span>
          <span className="text-base font-extrabold text-slate-950 dark:text-white tabular-nums">
            {coachingPlan.revisionMinutes} د · {coachingPlan.breakMinutes} د
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-semibold text-slate-900 dark:text-slate-400">
            النوم المحمي {coachingPlan.studentAge ? `(عمر ${coachingPlan.studentAge} سنة)` : ''}
          </span>
          <span className="text-base font-extrabold text-slate-950 dark:text-white tabular-nums">
            {coachingPlan.sleepHours} ساعة
            {coachingPlan.sleepAutoProtected && coachingPlan.effectiveSleepTime
              ? ` · من ${coachingPlan.effectiveSleepTime}`
              : ''}
          </span>
        </div>
      </div>

      {/* Zero-Overlap & Deferred Backlog Verification Line */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-emerald-900 dark:text-emerald-300 tabular-nums">
        <span>
          تم التحقق: {coachingPlan.overlapCount ?? 0} تعارض · 0 تكديس
          {coachingPlan.minBreakGapMinutes && coachingPlan.minBreakGapMinutes > 0
            ? ` · أقل فاصل راحة ${coachingPlan.minBreakGapMinutes} د`
            : ''}
        </span>
        {typeof coachingPlan.deferredBacklogMinutes === 'number' &&
          coachingPlan.deferredBacklogMinutes > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-800">·</span>
              <span className="text-slate-700 dark:text-slate-300">
                تراكمات مؤجلة لأيام أخف: {coachingPlan.deferredBacklogMinutes} دقيقة
              </span>
            </>
          )}
      </div>

      {/* Sleep Warning if auto-protected / below age minimum */}
      {coachingPlan.hasSleepWarning && coachingPlan.sleepWarningAr && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex items-start gap-2 text-xs text-amber-950 dark:text-amber-100"
        >
          <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <span>{coachingPlan.sleepWarningAr}</span>
        </div>
      )}

      {/* Late-night fixed lesson intruding into healthy sleep warning */}
      {coachingPlan.lateLessonSleepConflictAr && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 flex items-start gap-2 text-xs text-rose-950 dark:text-rose-100"
        >
          <AlertTriangle className="w-4 h-4 text-rose-700 dark:text-rose-300 shrink-0 mt-0.5" />
          <span>{coachingPlan.lateLessonSleepConflictAr}</span>
        </div>
      )}

      {/* Rationale Bullet List */}
      <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
          لماذا تم اختيار هذه الأوقات؟
        </p>
        <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pr-5 leading-relaxed">
          {coachingPlan.rationalePointsAr.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>
      </div>

      {/* In-app reminder fallback toast */}
      {activeToast && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 flex items-start justify-between gap-3 text-xs text-emerald-950 dark:text-emerald-100"
        >
          <div className="space-y-0.5">
            <div className="font-bold">{activeToast.titleAr}</div>
            <p>{activeToast.bodyAr}</p>
            <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              {activeToast.viaLabel}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveToast(null)}
            aria-label="إغلاق التنبيه"
            className="p-1 rounded-md hover:bg-emerald-200/60 dark:hover:bg-emerald-900 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
};

export default SmartCoachingBanner;
