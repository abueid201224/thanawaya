import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  HardDrive,
  FileJson
} from 'lucide-react';
import {
  applyStudentBackup,
  buildStudentBackupPayload,
  parseAndValidateStudentBackup,
  summarizeStudentData,
  triggerStudentBackupDownload,
  type BackupSummaryStats,
  type StudentBackupPayload
} from '../services/studentBackupService';
import { resilientAudio } from '../services/resilientAudioService';

export interface StudentBackupRestoreCardProps {
  onBackupRestored?: () => void;
}

function formatArabicDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const StudentBackupRestoreCard: React.FC<StudentBackupRestoreCardProps> = ({
  onBackupRestored
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [refreshCounter, setRefreshCounter] = useState(0);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [pendingRestore, setPendingRestore] = useState<{
    filename: string;
    payload: StudentBackupPayload;
    summary: BackupSummaryStats;
  } | null>(null);

  const currentStats = useMemo(() => {
    void refreshCounter;
    const currentPayload = buildStudentBackupPayload();
    return summarizeStudentData(currentPayload.studentData);
  }, [refreshCounter]);

  const handleExport = () => {
    setStatusBanner(null);
    const res = triggerStudentBackupDownload();
    if (res.ok) {
      resilientAudio.playSuccessChime();
      setStatusBanner({
        type: 'success',
        message: `تم تصدير النسخة الاحتياطية بنجاح (${res.filename}) وتضمنت ${res.summary.includedKeysCount} قسم بيانات.`
      });
    } else {
      resilientAudio.playAttentionChime();
      setStatusBanner({
        type: 'error',
        message: res.error || 'تعذر تصدير النسخة الاحتياطية.'
      });
    }
  };

  const handleTriggerFileSelect = () => {
    setStatusBanner(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStatusBanner(null);
    setPendingRestore(null);

    try {
      const rawText = await file.text();
      const validation = parseAndValidateStudentBackup(rawText);
      if (!validation.valid || !validation.payload || !validation.summary) {
        resilientAudio.playAttentionChime();
        setStatusBanner({
          type: 'error',
          message: validation.error || 'ملف النسخة الاحتياطية غير صالح.'
        });
        return;
      }

      setPendingRestore({
        filename: file.name,
        payload: validation.payload,
        summary: validation.summary
      });
    } catch {
      resilientAudio.playAttentionChime();
      setStatusBanner({
        type: 'error',
        message: 'تعذر قراءة الملف المحدد. تأكد من أن الملف بصيغة JSON صالحة.'
      });
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    const result = applyStudentBackup(pendingRestore.payload);
    if (!result.ok) {
      resilientAudio.playAttentionChime();
      setStatusBanner({
        type: 'error',
        message: result.error || 'تعذر استعادة البيانات من الملف.'
      });
      setPendingRestore(null);
      return;
    }

    setPendingRestore(null);
    setRefreshCounter((prev) => prev + 1);
    onBackupRestored?.();
    resilientAudio.playSuccessChime();
    setStatusBanner({
      type: 'success',
      message: `تمت استعادة ${result.restoredKeysCount ?? 0} قسم بيانات من النسخة الاحتياطية وتحديث التطبيق بنجاح.`
    });
  };

  const handleCancelRestore = () => {
    setPendingRestore(null);
  };

  return (
    <section
      className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/90 text-slate-900 space-y-4 text-right"
      dir="rtl"
      aria-labelledby="student-backup-heading"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 border border-blue-600/20 text-blue-700 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 id="student-backup-heading" className="text-sm font-bold text-slate-900">
              النسخ الاحتياطي واستعادة البيانات (JSON)
            </h3>
            <p className="text-xs text-slate-900 leading-relaxed">
              احفظ تقدم المذاكرة، دفتر الأخطاء، المعادلات المحفوظة، وملاحظات الطالب في ملف JSON آمن أو استعده على أي جهاز دون فقدان بياناتك.
            </p>
          </div>
        </div>
      </div>

      {/* Current Local Snapshot Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="p-2.5 rounded-xl bg-[#f4f6fa] border border-slate-200">
          <div className="text-[11px] text-slate-800">محاولات الدراسة</div>
          <div className="text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5">
            {currentStats.attemptsCount}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-[#f4f6fa] border border-slate-200">
          <div className="text-[11px] text-slate-800">دفتر الأخطاء</div>
          <div className="text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5">
            {currentStats.mistakesCount}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-[#f4f6fa] border border-slate-200">
          <div className="text-[11px] text-slate-800">ملاحظات المفاهيم</div>
          <div className="text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5">
            {currentStats.conceptNotesCount}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-[#f4f6fa] border border-slate-200">
          <div className="text-[11px] text-slate-800">المعادلات المحفوظة</div>
          <div className="text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5">
            {currentStats.bookmarkedConceptsCount}
          </div>
        </div>
      </div>

      {/* Primary Export / Import Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleExport}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>تصدير نسخة احتياطية (JSON)</span>
        </button>

        <button
          type="button"
          onClick={handleTriggerFileSelect}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#f4f6fa] hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
        >
          <Upload className="w-4 h-4 shrink-0 text-slate-700" />
          <span>استيراد نسخة احتياطية (JSON)</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          aria-label="اختيار ملف نسخة احتياطية بصيغة JSON"
        />
      </div>

      {/* Explicit Confirmation Panel Before Overwriting Local State */}
      {pendingRestore && (
        <div
          className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 space-y-3 text-xs"
          role="region"
          aria-label="تأكيد استبدال البيانات المحلية"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-sm text-amber-950">
                تأكيد استيراد واستبدال البيانات المحلية
              </div>
              <p className="text-amber-900 leading-relaxed">
                سيؤدي التأكيد إلى تحديث واستبدال بياناتك المحلية الحالية بمحتوى ملف النسخة الاحتياطية{' '}
                <strong className="font-mono" dir="ltr">
                  {pendingRestore.filename}
                </strong>
                .
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/80 border border-amber-200 space-y-1.5 text-[11px] text-slate-700">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5">
                <FileJson className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                <span>تاريخ النسخة:</span>
                <strong className="text-slate-900">
                  {formatArabicDateTime(pendingRestore.payload.exportedAt)}
                </strong>
              </span>
              <span>
                الأقسام المتضمنة:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {pendingRestore.summary.includedKeysCount}
                </strong>
              </span>
            </div>
            <div className="text-slate-900 tabular-nums">
              محاولات: {pendingRestore.summary.attemptsCount} · أخطاء:{' '}
              {pendingRestore.summary.mistakesCount} · ملاحظات:{' '}
              {pendingRestore.summary.conceptNotesCount} · معادلات محفوظة:{' '}
              {pendingRestore.summary.bookmarkedConceptsCount} · اختبارات سرعة:{' '}
              {pendingRestore.summary.speedDrillsCount} · بطاقات فلاش كارد:{' '}
              {pendingRestore.summary.flashcardsCount}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleConfirmRestore}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs cursor-pointer transition-colors whitespace-nowrap"
            >
              تأكيد الاستعادة والاستبدال
            </button>
            <button
              type="button"
              onClick={handleCancelRestore}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f6fa] hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs cursor-pointer transition-colors whitespace-nowrap"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* Status Notification (Success or Validation Error) */}
      {statusBanner && (
        <div
          role={statusBanner.type === 'error' ? 'alert' : 'status'}
          className={`p-3 rounded-xl border text-xs flex items-start gap-2 leading-relaxed ${
            statusBanner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {statusBanner.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          )}
          <span>{statusBanner.message}</span>
        </div>
      )}
    </section>
  );
};

export default StudentBackupRestoreCard;
