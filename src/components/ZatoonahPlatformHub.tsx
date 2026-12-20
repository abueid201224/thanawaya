import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Database,
  GitBranch,
  Layers,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Users
} from 'lucide-react';
import {
  DATABASE_SCHEMA_SQL,
  DATABASE_SCHEMA_TABLES,
  EGYPTIAN_TRACKS_2026,
  OFFICIAL_RAG_PIPELINE,
  TECH_STACK_LAYERS,
  USER_FLOW_STEPS,
  type EgyptianTrackId
} from '../data/zatoonahPlatformBlueprint';
import { MixedTextRenderer } from './MathRenderer';

type HubSection = 'onboarding_preview' | 'schema' | 'flow' | 'stack_rag';

interface ZatoonahPlatformHubProps {
  onSendPromptToTutor?: (prompt: string) => void;
}

const LEADERBOARD_PREVIEW = [
  { rank: 1, name: 'يوسف طارق', gov: 'القاهرة', points: 2480, streak: 14 },
  { rank: 2, name: 'سلمى حسام', gov: 'الإسكندرية', points: 2310, streak: 11 },
  { rank: 3, name: 'كريم محمود', gov: 'الجيزة', points: 2195, streak: 9 },
  { rank: 4, name: 'أنت (جولة اليوم)', gov: 'علمي/أدبي', points: 1940, streak: 6 }
];

export const ZatoonahPlatformHub: React.FC<ZatoonahPlatformHubProps> = ({
  onSendPromptToTutor
}) => {
  const [section, setSection] = useState<HubSection>('onboarding_preview');

  // Interactive Onboarding Preview state (local simulation only)
  const [onboardingStep, setOnboardingStep] = useState<1 | 2 | 3 | 4>(1);
  const [phoneLocal, setPhoneLocal] = useState('1012345678');
  const [phoneError, setPhoneError] = useState('');
  const [otpInput, setOtpInput] = useState('482910');
  const [otpError, setOtpError] = useState('');
  const [selectedTrackId, setSelectedTrackId] = useState<EgyptianTrackId>('sci_math');

  // Interactive Challenge Preview
  const [challengeAnswerKey, setChallengeAnswerKey] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const selectedTrack = useMemo(
    () => EGYPTIAN_TRACKS_2026.find((t) => t.id === selectedTrackId) || EGYPTIAN_TRACKS_2026[0],
    [selectedTrackId]
  );

  const totalTrackQuestions = useMemo(
    () => selectedTrack.coreSubjects.reduce((sum, s) => sum + s.mcqCount + s.essayCount, 0),
    [selectedTrack]
  );

  const handleValidatePhone = () => {
    const digits = phoneLocal.replace(/\D/g, '');
    if (!/^1[0125]\d{8}$/.test(digits)) {
      setPhoneError('اكتب رقم موبايل مصري صحيح (10 أرقام تبدأ بـ 10 أو 11 أو 12 أو 15 بعد +20).');
      return;
    }
    setPhoneError('');
    setOnboardingStep(2);
  };

  const handleValidateOtp = () => {
    const digits = otpInput.replace(/\D/g, '');
    if (digits.length !== 6) {
      setOtpError('الكود المكوّن من 6 أرقام هو المطلوب يا بطل.');
      return;
    }
    setOtpError('');
    setOnboardingStep(3);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(DATABASE_SCHEMA_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      setCopiedSql(false);
    }
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* Calm Green Brand Header */}
      <section className="rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/70 p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-400">
              مخطط منصة «زتونة» الذكية · الثانوية العامة المصرية 2026/2027 ومواد البكالوريا
            </p>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white leading-snug">
              الامتحان بكرة؟ يلا نكمّل خطتك بمصادر الوزارة الموثقة
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              معاينة تفاعلية لتجربة التسجيل برقم الموبايل المصري (+20) وتفعيل واتساب، اختيار الشعبة (علمي علوم / علمي رياضة / أدبي)، تحديات الأصدقاء الجماعية، بالإضافة إلى هيكلة البيانات وتدفق الشاشات والتقنيات المقترحة وربط المساعد بكتب الوزارة (RAG).
            </p>
          </div>

          <div className="text-xs text-slate-700 dark:text-slate-300 shrink-0 lg:text-left tabular-nums">
            <div className="font-extrabold text-emerald-800 dark:text-emerald-400 text-base">
              +26,000 سؤال
            </div>
            <div>اختيار من متعدد ومقالي مصنفة حسب الشعبة</div>
          </div>
        </div>

        {/* Sub-section Navigation */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800" role="tablist" aria-label="أقسام مخطط منصة زتونة">
          {(
            [
              { id: 'onboarding_preview' as const, label: 'تجربة التسجيل والمنصة', icon: Smartphone },
              { id: 'schema' as const, label: 'هيكلة البيانات (DB Schema)', icon: Database },
              { id: 'flow' as const, label: 'تدفق الشاشات (User Flow)', icon: GitBranch },
              { id: 'stack_rag' as const, label: 'التقنيات وربط كتب الوزارة (RAG)', icon: Layers }
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  active
                    ? 'bg-emerald-700 dark:bg-emerald-600 text-white border-emerald-300 dark:border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 1: Desktop Split Auth/Onboarding + Track & Challenge Preview */}
      {section === 'onboarding_preview' && (
        <div className="space-y-5">
          {/* Desktop Split-Screen Auth Preview */}
          <section className="rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xs">
            {/* Form Side (7 cols on Desktop) */}
            <div className="lg:col-span-7 p-5 sm:p-7 space-y-5">
              {/* Top Multi-step Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-800 dark:text-emerald-400 tabular-nums">
                    معاينة التسجيل — خطوة {onboardingStep} من 4
                  </span>
                  <span className="text-slate-900 dark:text-slate-400">
                    محاكاة واجهة محلية
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-colors ${
                        step <= onboardingStep
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Step 1: Egyptian Mobile (+20) */}
              {onboardingStep === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h4 className="text-lg font-extrabold text-slate-950 dark:text-white">
                      رقم موبايلك إيه؟
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      هنبعتلك كود التفعيل على واتساب في ثواني عشان تبدأ مذاكرة بدون تعقيد.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="zatoonah-phone-input" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                      رقم الموبايل المصري
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-950 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-600" dir="ltr">
                      <span className="px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-mono font-bold text-sm border-r border-slate-300 dark:border-slate-700 shrink-0">
                        +20
                      </span>
                      <input
                        id="zatoonah-phone-input"
                        type="tel"
                        inputMode="numeric"
                        value={phoneLocal}
                        onChange={(e) => setPhoneLocal(e.target.value)}
                        placeholder="1012345678"
                        className="flex-1 min-w-0 px-3.5 py-2.5 bg-transparent text-slate-950 dark:text-white font-mono text-sm focus:outline-none"
                      />
                    </div>
                    {phoneError && (
                      <p role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                        {phoneError}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleValidatePhone}
                    className="min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>ابعتلي الكود على واتساب</span>
                  </button>
                </div>
              )}

              {/* Step 2: WhatsApp OTP */}
              {onboardingStep === 2 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h4 className="text-lg font-extrabold text-slate-950 dark:text-white">
                      اكتب كود واتساب اللي وصلك
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      أرسلنا كود تجريبي على الرقم{' '}
                      <span dir="ltr" className="font-mono font-bold text-slate-950 dark:text-white">
                        +20 {phoneLocal}
                      </span>{' '}
                      (معاينة محلية: يمكنك الضغط مباشرة على متابعة).
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="zatoonah-otp-input" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                      رمز التحقق (6 أرقام)
                    </label>
                    <input
                      id="zatoonah-otp-input"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      className="w-full sm:w-56 min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-950 text-center font-mono font-extrabold text-lg tracking-widest text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    {otpError && (
                      <p role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                        {otpError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleValidateOtp}
                      className="min-h-[42px] px-6 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>تأكيد ويلا نكمّل</span>
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnboardingStep(1)}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      تعديل الرقم
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Track Selection */}
              {onboardingStep === 3 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h4 className="text-lg font-extrabold text-slate-950 dark:text-white">
                      أنت في شعبة إيه يا بطل؟
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      اختيارك هيظبّط المواد، ومواد البكالوريا الجديدة، وبنك الأسئلة تلقائياً.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {EGYPTIAN_TRACKS_2026.map((track) => {
                      const active = track.id === selectedTrackId;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => setSelectedTrackId(track.id)}
                          className={`text-right p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                            active
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 dark:border-emerald-500 text-slate-950 dark:text-white'
                              : 'bg-[#f4f6fa] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-emerald-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold">{track.nameAr}</span>
                            {active && <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-900 dark:text-slate-300 leading-relaxed">
                            {track.taglineAr}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setOnboardingStep(4)}
                      className="min-h-[42px] px-6 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>جهّزلي موادي وتحدياتي</span>
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnboardingStep(2)}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      رجوع
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Ready to start first RAG session or challenge */}
              {onboardingStep === 4 && (
                <div className="space-y-4">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="text-lg font-extrabold text-slate-950 dark:text-white">
                        تمام كده! حسابك جاهز لشعبة {selectedTrack.nameAr}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                        خصصنالك {selectedTrack.coreSubjects.length} مواد أساسية وبكالوريا بإجمالي مستهدف {totalTrackQuestions.toLocaleString('ar-EG')} سؤال تدريب.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {onSendPromptToTutor && (
                      <button
                        type="button"
                        onClick={() =>
                          onSendPromptToTutor(
                            `اشرحلي أهم فكرة في منهج ${selectedTrack.nameAr} (${selectedTrack.coreSubjects[0].nameAr}) خطوة بخطوة مع أمثلة من المنهج.`
                          )
                        }
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>ابدأ أول جلسة مع المعلم الذكي</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setOnboardingStep(1)}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      إعادة تجربة الخطوات
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Value Prop Panel (5 cols on Desktop) */}
            <div className="lg:col-span-5 bg-emerald-100 text-emerald-50 p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-emerald-950">
                    منصة ثانوية عامة 2026/2027
                  </p>
                  <h4 className="text-xl font-extrabold text-slate-950 leading-snug">
                    ذاكر صح من كتب الوزارة، ونافس صحابك في تحديات سريعة
                  </h4>
                </div>

                <ul className="space-y-2.5 text-xs text-emerald-950 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-950 shrink-0 mt-0.5" />
                    <span>شرح خطوة بخطوة معتمد على الاسترجاع المعزز (RAG) من كتب الوزارة لمنع الهلوسة.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-950 shrink-0 mt-0.5" />
                    <span>تغطية شاملة لشعب علمي علوم، علمي رياضة، وأدبي + مواد البكالوريا الجديدة.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Trophy className="w-4 h-4 text-emerald-950 shrink-0 mt-0.5" />
                    <span>أكثر من 26 ألف سؤال تدريب مع تحديات جماعية ولوحة صدارة أسبوعية.</span>
                  </li>
                </ul>
              </div>

              {/* Store Download Buttons Preview */}
              <div className="space-y-2 pt-4 border-t border-emerald-300">
                <p className="text-[11px] font-semibold text-emerald-950">
                  تطبيق الموبايل (معاينة متاجر التحميل)
                </p>
                <div className="flex flex-wrap gap-2">
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-100 border border-emerald-300 text-xs font-bold text-slate-950 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-950" />
                    <span dir="ltr">Google Play</span>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-100 border border-emerald-300 text-xs font-bold text-slate-950 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-950" />
                    <span dir="ltr">App Store</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Track Subjects Matrix + Multiplayer Challenge & Leaderboard Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Track Subjects */}
            <section className="lg:col-span-7 rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-extrabold text-slate-950 dark:text-white">
                  توزيع المواد وبنك الأسئلة — شعبة {selectedTrack.nameAr}
                </h4>
                <div className="flex items-center gap-1.5">
                  {EGYPTIAN_TRACKS_2026.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedTrackId(t.id);
                        setChallengeAnswerKey(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors whitespace-nowrap ${
                        t.id === selectedTrackId
                          ? 'bg-emerald-700 text-white border-emerald-300'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {t.nameAr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-400">
                      <th className="py-2 font-bold">المادة</th>
                      <th className="py-2 font-bold">الوحدات</th>
                      <th className="py-2 font-bold">اختيار من متعدد</th>
                      <th className="py-2 font-bold">مقالي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {selectedTrack.coreSubjects.map((sub) => (
                      <tr key={sub.code} className="text-slate-900 dark:text-slate-100">
                        <td className="py-2.5 font-bold">
                          {sub.nameAr}
                          {sub.isBaccalaureate && (
                            <span className="mr-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              · بكالوريا
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 tabular-nums">{sub.unitsCount}</td>
                        <td className="py-2.5 tabular-nums">{sub.mcqCount.toLocaleString('ar-EG')}</td>
                        <td className="py-2.5 tabular-nums">{sub.essayCount.toLocaleString('ar-EG')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Multiplayer Challenge + Leaderboard Preview */}
            <section className="lg:col-span-5 rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <h4 className="text-sm font-extrabold text-slate-950 dark:text-white">
                    تحدي سريع مع صحابك (معاينة)
                  </h4>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-400">
                  كود: ZT-26
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <p className="text-[11px] font-bold text-slate-900 dark:text-slate-400">
                  {selectedTrack.sampleChallenge.subjectAr} · سؤال من النموذج التفاعلي
                </p>
                <div className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white leading-relaxed">
                  <MixedTextRenderer text={selectedTrack.sampleChallenge.questionAr} />
                </div>

                <div className="space-y-1.5">
                  {selectedTrack.sampleChallenge.options.map((opt) => {
                    const isPicked = challengeAnswerKey === opt.key;
                    const isCorrect = opt.key === selectedTrack.sampleChallenge.correctKey;
                    const reveal = challengeAnswerKey !== null;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setChallengeAnswerKey(opt.key)}
                        className={`w-full text-right px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                          reveal && isCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-950 dark:text-emerald-100 font-bold'
                            : reveal && isPicked && !isCorrect
                            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-950 dark:text-rose-100'
                            : 'bg-[#f4f6fa] dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-500'
                        }`}
                      >
                        {opt.text}
                      </button>
                    );
                  })}
                </div>

                {challengeAnswerKey !== null && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    <p className="font-bold text-emerald-800 dark:text-emerald-400">
                      {challengeAnswerKey === selectedTrack.sampleChallenge.correctKey
                        ? 'عاش يا بطل! إجابة صح.'
                        : 'ولا يهمك، شوف التفسير الرسمي وجرب تاني.'}
                    </p>
                    <p>{selectedTrack.sampleChallenge.explanationAr}</p>
                    <p className="text-[11px] font-semibold text-slate-900 dark:text-slate-400">
                      المرجع: {selectedTrack.sampleChallenge.sourceRefAr}
                    </p>
                  </div>
                )}
              </div>

              {/* Mini Leaderboard */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>لوحة الصدارة الأسبوعية (مثال توضيحي)</span>
                </p>
                <div className="space-y-1.5">
                  {LEADERBOARD_PREVIEW.map((entry) => (
                    <div
                      key={entry.rank}
                      className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    >
                      <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {entry.rank}. {entry.name}{' '}
                        <span className="font-normal text-slate-900 dark:text-slate-400">· {entry.gov}</span>
                      </span>
                      <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400 tabular-nums">
                        {entry.points} XP
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SECTION 2: Database Schema (PostgreSQL + pgvector) */}
      {section === 'schema' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {DATABASE_SCHEMA_TABLES.map((tbl) => (
              <div
                key={tbl.tableName}
                className="p-4 rounded-xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-xs"
              >
                <div className="space-y-0.5">
                  <h4 dir="ltr" className="text-sm font-mono font-extrabold text-emerald-800 dark:text-emerald-400 text-right">
                    {tbl.tableName}
                  </h4>
                  <p className="text-xs font-bold text-slate-950 dark:text-white">{tbl.roleAr}</p>
                </div>
                <ul className="space-y-1 text-[11px] font-mono text-slate-700 dark:text-slate-300" dir="ltr">
                  {tbl.keyColumns.map((col) => (
                    <li key={col} className="truncate">• {col}</li>
                  ))}
                </ul>
                <p className="text-xs text-slate-900 dark:text-slate-300 leading-relaxed pt-1 border-t border-slate-100 dark:border-slate-800">
                  {tbl.notesAr}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-slate-200 border border-slate-300 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-300 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                <Code2 className="w-4 h-4" />
                <span>مخطط SQL DDL مقترح (PostgreSQL + pgvector)</span>
              </div>
              <button
                type="button"
                onClick={handleCopySql}
                className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-950" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? 'تم النسخ' : 'نسخ SQL'}</span>
              </button>
            </div>
            <pre dir="ltr" className="p-4 text-[11px] sm:text-xs font-mono text-slate-950 overflow-x-auto leading-relaxed">
              {DATABASE_SCHEMA_SQL}
            </pre>
          </div>
        </div>
      )}

      {/* SECTION 3: User Flow */}
      {section === 'flow' && (
        <section className="rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="space-y-1">
            <h4 className="text-base font-extrabold text-slate-950 dark:text-white">
              تدفق الشاشات من التسجيل برقم الموبايل المصري حتى أول جلسة أو تحدٍ
            </h4>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              مسار خطي قصير يقلل الاحتكاك ويُدخل الطالب لأول قيمة تعليمية في أقل من دقيقة.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {USER_FLOW_STEPS.map((st) => (
              <div
                key={st.stepNumber}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-400 tabular-nums">
                    الخطوة {st.stepNumber}
                  </div>
                  <h5 className="text-sm font-bold text-slate-950 dark:text-white leading-snug">
                    {st.titleAr}
                  </h5>
                  <p className="text-[11px] font-semibold text-slate-900 dark:text-slate-400">
                    {st.screenNameAr}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {st.actionDetailsAr}
                  </p>
                </div>
                <p className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-emerald-900 dark:text-emerald-300 leading-relaxed">
                  {st.egyptianCopyAr}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 4: Tech Stack & Official Ministry RAG Pipeline */}
      {section === 'stack_rag' && (
        <div className="space-y-5">
          <section className="rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-xs">
            <h4 className="text-base font-extrabold text-slate-950 dark:text-white">
              التقنيات المقترحة (ويب + موبايل + AI + تحديات لحظية)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {TECH_STACK_LAYERS.map((layer) => (
                <div
                  key={layer.layerAr}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="text-xs font-bold text-emerald-800 dark:text-emerald-400">
                    {layer.layerAr}
                  </div>
                  <div className="text-sm font-extrabold text-slate-950 dark:text-white">
                    {layer.choiceAr}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {layer.rationaleAr}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-[#f4f6fa] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="space-y-1">
              <h4 className="text-base font-extrabold text-slate-950 dark:text-white">
                آلية ربط المساعد الذكي بكتب وزارة التربية والتعليم المصرية (RAG Pipeline)
              </h4>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                5 مراحل تضمن دقة الإجابات، الاستشهاد برقم الصفحة والدرس، ومنع أي معلومات خارج المنهج.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {OFFICIAL_RAG_PIPELINE.map((item) => (
                <div
                  key={item.stage}
                  className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-1.5"
                >
                  <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300 tabular-nums">
                    المرحلة {item.stage}
                  </div>
                  <h5 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white leading-snug">
                    {item.titleAr}
                  </h5>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {item.descAr}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default ZatoonahPlatformHub;
