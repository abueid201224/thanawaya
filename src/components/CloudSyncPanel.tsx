import React, { useEffect, useState } from 'react';
import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { cloudSync, type CloudSyncState } from '../services/cloudSync';
import { initialCurriculumUnits } from '../data/fullCurriculumData';
import { MIN_SYNC_PASSPHRASE_LENGTH } from '../services/hybridSync';

const STATUS_LABEL: Record<CloudSyncState['status'], string> = {
  idle: 'متزامن',
  syncing: 'جارٍ المزامنة…',
  offline: 'غير متصل — ستُعاد المحاولة تلقائياً',
  error: 'تعذرت المزامنة'
};

export const CloudSyncPanel: React.FC<{ userId: string }> = ({ userId }) => {
  const [state, setState] = useState<CloudSyncState>(cloudSync.getState());
  const [passphrase, setPassphrase] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => cloudSync.subscribe(setState), []);

  const enable = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const res = await cloudSync.enable(userId, passphrase, initialCurriculumUnits);
    setBusy(false);
    if (res.ok) setPassphrase('');
    else setMessage(res.error || 'تعذر تفعيل المزامنة.');
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          {state.enabled ? <Cloud className="w-4 h-4 text-emerald-700" /> : <CloudOff className="w-4 h-4 text-slate-500" />}
          المزامنة السحابية
        </h3>
        {state.enabled && (
          <span className="text-xs text-slate-700">
            {STATUS_LABEL[state.status]}
            {state.lastSyncAt ? ` · آخر مزامنة ${new Date(state.lastSyncAt).toLocaleString('ar-EG')}` : ''}
          </span>
        )}
      </div>

      {!state.enabled ? (
        <form onSubmit={enable} className="space-y-2">
          <p className="text-xs text-slate-700 leading-relaxed">
            تُرفع محاولاتك ودفتر أخطائك إلى حسابك لتظهر على أجهزتك الأخرى. ملاحظاتك الشخصية تُشفَّر على جهازك بعبارة تختارها،
            ولا يمكن لأحد قراءتها بدونها. استخدم العبارة نفسها على كل أجهزتك، وإن نسيتها فلن تُستعاد الملاحظات المشفرة.
          </p>
          <input
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            minLength={MIN_SYNC_PASSPHRASE_LENGTH}
            required
            autoComplete="new-password"
            placeholder="عبارة المزامنة (8 أحرف على الأقل)"
            className="w-full min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
          />
          <button
            type="submit"
            disabled={busy || passphrase.length < MIN_SYNC_PASSPHRASE_LENGTH}
            className="min-h-[40px] px-4 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'جارٍ التفعيل…' : 'تفعيل المزامنة'}
          </button>
          {(message || state.unavailableReason) && (
            <p className="text-xs text-red-700">{message || state.unavailableReason}</p>
          )}
        </form>
      ) : (
        <div className="space-y-2 text-xs text-slate-800">
          <div>بانتظار الرفع: {state.pendingAttempts} محاولة · {state.pendingMistakes} خطأ</div>
          {state.lastError && <div className="text-red-700">{state.lastError}</div>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void cloudSync.syncNow()}
              disabled={state.status === 'syncing'}
              className="min-h-[40px] px-3 rounded-xl border border-slate-300 bg-slate-50 font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" /> مزامنة الآن
            </button>
            <button
              type="button"
              onClick={() => void cloudSync.forget(userId)}
              className="min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white font-bold cursor-pointer"
            >
              إيقاف ونسيان العبارة
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
