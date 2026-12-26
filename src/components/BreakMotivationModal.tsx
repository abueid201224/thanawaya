import React, { useState } from 'react';
import {
  Coffee,
  Sparkles,
  Brain,
  Repeat,
  FileText,
  Activity,
  X,
  Heart,
  Smile,
  Zap,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { breakGuidances } from '../data/curriculumData';
import { useAccessibleModal } from '../hooks/useAccessibleModal';

interface BreakMotivationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BreakMotivationModal: React.FC<BreakMotivationModalProps> = ({
  isOpen,
  onClose
}) => {
  const [breathingPhase, setBreathingPhase] = useState<'شهيق' | 'حبس النفس' | 'زفير' | 'استرخاء'>('شهيق');
  const [breathCount, setBreathCount] = useState(4);
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const dialogRef = useAccessibleModal<HTMLDivElement>({ isOpen, onClose });

  // Breathing Box Timer
  React.useEffect(() => {
    if (!isOpen || !isBreathingActive) return;
    const timer = setInterval(() => {
      setBreathCount((prev) => {
        if (prev > 1) return prev - 1;

        // Transition phase
        setBreathingPhase((current) => {
          if (current === 'شهيق') return 'حبس النفس';
          if (current === 'حبس النفس') return 'زفير';
          if (current === 'زفير') return 'استرخاء';
          return 'شهيق';
        });
        return 4;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, isBreathingActive]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="break-motivation-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-slate-100 border border-slate-300 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-300 bg-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-purple-100 text-purple-950 flex items-center justify-center border border-purple-500/30">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <h3 id="break-motivation-modal-title" className="text-base font-bold text-slate-950">
                واحة الاستراحة والتحفيز الذهني وطرق المذاكرة المثلى
              </h3>
              <p className="text-xs text-slate-800">
                استراحة بومودورو الذهبية لتجديد طاقة محارب الثانوية العامة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الاستراحة"
            className="p-1.5 rounded-xl hover:bg-slate-300/80 text-slate-800 hover:text-slate-950 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6 text-sm text-slate-950">
          {/* Interactive Breathing Relaxation Widget */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-100 via-slate-100 to-indigo-100 border border-purple-300 text-center space-y-3">
            <div className="text-xs font-bold text-purple-950 flex items-center justify-center gap-1.5">
              <Activity className="w-4 h-4 text-purple-950" />
              تمرين التنفس الصندوقي لخفض التوتر وإعادة شحن التركيز (Box Breathing)
            </div>

            <div className="w-24 h-24 mx-auto rounded-full border-4 border-purple-500/40 flex flex-col items-center justify-center bg-slate-200 shadow-inner">
              <div className="text-xs text-purple-950 font-bold">{breathingPhase}</div>
              <div className="text-2xl font-black text-slate-950 font-mono mt-0.5">{breathCount}</div>
            </div>

            <div className="flex justify-center gap-2">
              <button
                onClick={() => setIsBreathingActive(!isBreathingActive)}
                className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                {isBreathingActive ? 'إيقاف التمرين' : 'بدء تمرين التنفس (دقيقة واحدة)'}
              </button>
            </div>
          </div>

          {/* Golden Study Methods Overview */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5 uppercase tracking-wider">
              <Brain className="w-4 h-4" />
              أفضل الطرق العلمية المعتمدة للمذاكرة والمراجعة وتلخيص الدروس:
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {/* Method 1 */}
              <div className="p-3.5 rounded-xl bg-slate-200 border border-slate-300 space-y-1.5">
                <div className="font-bold text-blue-900 flex items-center gap-1">
                  <Brain className="w-3.5 h-3.5" />
                  1. تقنية فاينمان (The Feynman Technique)
                </div>
                <p className="text-slate-900 leading-relaxed">
                  اشرح المسألة أو القانون لنفسك بصوت مسموع كأنك تشرح لطالب مبتدئ. إذا تلعثمت في خطوة، فذلك هو موضع الخلل الذي يحتاج لمراجعة فورية.
                </p>
              </div>

              {/* Method 2 */}
              <div className="p-3.5 rounded-xl bg-slate-200 border border-slate-300 space-y-1.5">
                <div className="font-bold text-emerald-950 flex items-center gap-1">
                  <Repeat className="w-3.5 h-3.5" />
                  2. الاستدعاء النشط (Active Recall)
                </div>
                <p className="text-slate-900 leading-relaxed">
                  أغلق الملخص وحاول كتابة القوانين من ذاكرتك المجردة. القراءة السلبية المتكررة تمنحك إحساساً كاذباً بالفهم، بينما الاستدعاء النشط يرسخها بالامتحان.
                </p>
              </div>

              {/* Method 3 */}
              <div className="p-3.5 rounded-xl bg-slate-200 border border-slate-300 space-y-1.5">
                <div className="font-bold text-purple-950 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  3. التكرار المتباعد (Spaced Repetition)
                </div>
                <p className="text-slate-900 leading-relaxed">
                  راجع الدرس بعد 24 ساعة، ثم بعد 4 أيام، ثم بعد أسبوعين. هذا يكسر منحنى النسيان الطبيعي للدماغ ويجعل المعلومة في الذاكرة طويلة المدى.
                </p>
              </div>

              {/* Method 4 */}
              <div className="p-3.5 rounded-xl bg-slate-200 border border-slate-300 space-y-1.5">
                <div className="font-bold text-rose-900 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" />
                  4. تلخيص الخرائط وبطاقات القوانين
                </div>
                <p className="text-slate-900 leading-relaxed">
                  لخص كل وحدة في صفحة A4 واحدة تشمل فقط القوانين والخدع والوحدات. استخدم أوراق المكتبة الجاهزة للطباعة كمرجع أساسي.
                </p>
              </div>
            </div>
          </div>

          {/* Motivational Encouragement */}
          <div className="p-4 rounded-xl bg-blue-100 border border-blue-300 text-xs text-blue-900 space-y-2">
            <div className="font-bold text-blue-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-950" />
              رسالة تحفيزية لوجدانك:
            </div>
            <p className="leading-relaxed">
              "يا بطل.. إن التعب الذي تشعر به اليوم في حل المسائل وساعات السهر هو ذاته الفرح الذي ستعيشه يوم إعلان النتيجة وأنت ترى اسمك في قائمة كليات القمة والهندسة. كل خطوة وكل مسألة تتدرب عليها الآن تقربك من حلمك. خذ نفساً عميقاً وارجع بكل قوة!"
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-200 border-t border-slate-300 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer shadow-md"
          >
            جاهز ومتحمس لاستكمال الجدول الدراسي 🚀
          </button>
        </div>
      </div>
    </div>
  );
};
