import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Sparkles,
  BookOpen,
  Send,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Award,
  ExternalLink,
  ChevronDown,
  Layers,
  CheckCircle2,
  FileQuestion,
  HelpCircle,
  Clock,
  Mic,
  MicOff,
  Volume2,
  Camera,
  FileText,
  Download,
  Check,
  RotateCcw
} from 'lucide-react';
import { DailyScheduleSlot, ExamEssential } from '../types';
import { MathRenderer, MixedTextRenderer } from './MathRenderer';
import { MathLatexToolbar } from './MathLatexToolbar';
import { MathScanOcrModal } from './MathScanOcrModal';
import { voiceAssistant } from '../services/voiceAssistant';
import { offlineStorage } from '../services/offlineStorage';
import { ZatoonahPlatformHub } from './ZatoonahPlatformHub';

interface AiTutorScheduleViewProps {
  activeSlot: DailyScheduleSlot | null;
  examEssentials: ExamEssential[];
  onOpenBreakGuide: () => void;
}

type TutorTab = 'card' | 'tutor' | 'resources' | 'zatoonah_hub';

export const AiTutorScheduleView: React.FC<AiTutorScheduleViewProps> = ({
  activeSlot,
  examEssentials,
  onOpenBreakGuide
}) => {
  const currentSlot = activeSlot || {
    id: 'default_slot',
    timeStart: '16:00',
    timeEnd: '17:30',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    topic: 'تطبيقات القيم العظمى والصغرى والمعدلات الزمنية المرتبطة',
    slotType: 'study',
    priority: 'critical',
    isCompleted: false,
    examEssentialKey: 'ess_calc_1',
    aiPriorityReason: 'أولوية قصوى: هذا الدرس يشكل 14% من درجات ورقة التفاضل، ووردت منه مسألة مقالية في كل من 2022 و 2024 و 2025.'
  };

  const matchingEssential = examEssentials.find(
    (e) => e.id === currentSlot.examEssentialKey || e.subjectCode === currentSlot.subjectCode
  );

  // Tab State
  const [activeTab, setActiveTab] = useState<TutorTab>('tutor');

  // Math Toolbar & OCR Modal
  const [showMathToolbar, setShowMathToolbar] = useState(false);
  const [isOcrModalOpen, setIsOcrModalOpen] = useState(false);

  // Voice State
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  // Offline Caching State for current topic resources
  const [savedLocally, setSavedLocally] = useState(false);

  // Chat State
  const [chatMessages, setChatMessages] = useState<
    Array<{
      role: 'user' | 'assistant';
      text: string;
      time: string;
      links?: Array<{ title: string; url: string }>;
    }>
  >([
    {
      role: 'assistant',
      text: `مرحباً يا بطل! 📐 وفقاً لجدولك الدراسي اليوم، حان وقت مذاكرة: "${currentSlot.topic}" (${currentSlot.subjectNameAr}).\n\n🎯 **توجيه الأولوية الذكي:** ${currentSlot.aiPriorityReason || 'حل المسائل النموذجية لتثبيت نواتج التعلم'}.\n\n⚠️ **نقطة لا يخلو منها الامتحان:** وردت في امتحانات الثانوية العامة للأعوام (${matchingEssential?.pastExamOccurrences.join('، ') || '2021 إلى 2025'}).\n\nيمكنك استخدام لوحة الرموز الرياضية $LaTeX$، أو الضغط على زر الميكروفون للتحدث الصوتي، أو التقاط صورة للمسألة عبر Scan & Solve!`,
      time: 'الآن'
    }
  ]);

  const [chatInput, setChatInput] = useState('');
  const [inputNotice, setInputNotice] = useState<string | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAiThinking]);

  // Voice-to-Text Handler
  const handleToggleVoice = () => {
    if (isListening) {
      voiceAssistant.stopListening();
      setIsListening(false);
      setVoiceNotice(null);
    } else {
      setIsListening(true);
      setVoiceNotice('جاري الاستماع لصوتك باللغة العربية...');
      voiceAssistant.startListening({
        onResult: (transcript) => {
          setChatInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setIsListening(false);
          setVoiceNotice(null);
        },
        onError: (err) => {
          setIsListening(false);
          setVoiceNotice(`تنبيه: ${err}`);
          setTimeout(() => setVoiceNotice(null), 4000);
        },
        onEnd: () => {
          setIsListening(false);
          setVoiceNotice(null);
        }
      });
    }
  };

  const handleInsertLatex = (latex: string) => {
    setChatInput((prev) => `${prev} ${latex} `);
  };

  const handleSendMessage = async (textToSend?: string) => {
    if (!isOnline) {
      setInputNotice('أنت في وضع عدم الاتصال: أزرار المساعد التفاعلي معطلة حتى يعود الاتصال.');
      return;
    }
    const text = (textToSend || chatInput).trim();
    if (!text || isAiThinking) return;

    if (!textToSend) setChatInput('');
    setInputNotice(null);

    const newHistory = [...chatMessages, { role: 'user' as const, text, time: 'الآن' }];
    setChatMessages(newHistory);
    setIsAiThinking(true);

    try {
      const response = await fetch('/api/tutor-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          subjectNameAr: currentSlot.subjectNameAr,
          topic: currentSlot.topic,
          history: newHistory.slice(-6).map((m) => ({ role: m.role, text: m.text }))
        })
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errCode = String(payload?.code || '');
        const fallbackMsg =
          errCode === 'MISSING_API_KEY'
            ? 'مفتاح Gemini API غير مضبوط حالياً. افتح الإعدادات (Ctrl+,) لإضافة المفتاح، أو راجع «بطاقة الدرس والنقاط الامتحانية» التي تعمل بدون إنترنت.'
            : payload?.error || 'تعذر الحصول على رد من المعلم الذكي حالياً. يمكنك مراجعة بطاقة الدرس أو إعادة المحاولة.';
        setChatMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: fallbackMsg,
            time: 'الآن'
          }
        ]);
        return;
      }

      const replyText = typeof payload?.reply === 'string' && payload.reply.trim()
        ? payload.reply.trim()
        : 'لم يصل نص واضح من النموذج. يرجى إعادة صياغة سؤالك.';

      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: replyText,
          time: 'الآن'
        }
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'تعذر الاتصال بالخادم المحلي للمعلم الذكي (127.0.0.1). تأكد من تشغيل التطبيق أو راجع «بطاقة الدرس والنقاط الامتحانية».',
          time: 'الآن'
        }
      ]);
    } finally {
      setIsAiThinking(false);
    }
  };

  const handleSpeakText = (text: string) => {
    voiceAssistant.speak(text);
  };

  const handleSaveToOfflineCache = async () => {
    await offlineStorage.setItem(`topic_cache_${currentSlot.id}`, {
      slot: currentSlot,
      essential: matchingEssential,
      cachedDate: new Date().toLocaleDateString('ar-EG')
    }, 'curriculum');
    setSavedLocally(true);
    setTimeout(() => setSavedLocally(false), 3000);
  };

  return (
    <div className="space-y-4">
      {/* Top Context & 3-Tab Navigator */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center border border-blue-500/30 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold">
                {currentSlot.subjectNameAr}
              </span>
              <span className="font-mono text-xs text-slate-400">
                {currentSlot.timeStart} - {currentSlot.timeEnd}
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5 line-clamp-1">{currentSlot.topic}</h3>
          </div>
        </div>

        {/* 3 Tab Switchers */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('card')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'card'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>بطاقة الدرس والنقاط الامتحانية</span>
          </button>

          <button
            onClick={() => setActiveTab('tutor')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'tutor'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>المعلم الذكي والتفاعل</span>
          </button>

          <button
            onClick={() => setActiveTab('resources')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'resources'
                ? 'bg-purple-600/30 text-purple-200 border border-purple-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
            <span>المصادر والمراجع الحكومية</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('zatoonah_hub')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'zatoonah_hub'
                ? 'bg-emerald-700 text-white border border-emerald-500/60 shadow-sm'
                : 'text-emerald-300 hover:text-white hover:bg-emerald-900/40'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>منصة زتونة 2026/2027</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: بطاقة الدرس والنقاط الامتحانية (Exam Essential Card) */}
      {/* ============================================================== */}
      {activeTab === 'card' && matchingEssential && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card Left: Weight, Trap, and Golden Rule */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-800/40 bg-gradient-to-br from-amber-950/20 via-slate-900 to-slate-900 p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <Zap className="w-5 h-5 fill-amber-400" />
                  <span>الوزن النسبي وأهمية الدرس بالامتحان</span>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-bold">
                  تكرار {matchingEssential.importanceRating}%
                </span>
              </div>

              {/* Past Exam Occurrences */}
              <div className="space-y-1.5">
                <span className="text-xs text-slate-400">تكرر بالامتحانات الوزارية السابقة:</span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {matchingEssential.pastExamOccurrences.map((occ, i) => (
                    <span
                      key={i}
                      className="text-xs px-3 py-1 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 font-semibold"
                    >
                      {occ}
                    </span>
                  ))}
                </div>
              </div>

              {/* Golden Rule (القاعدة الذهبية) */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 space-y-2">
                <div className="font-bold text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>القاعدة الذهبية للحل السريع (كتيب المفاهيم):</span>
                </div>
                <MixedTextRenderer text={matchingEssential.coreConcept} className="text-slate-200 text-sm leading-relaxed" />
              </div>

              {/* Exam Trap Warning (الفخ الامتحاني) */}
              <div className="p-4 rounded-xl bg-rose-950/25 border border-rose-800/40 text-xs text-rose-200 space-y-1.5">
                <div className="font-bold text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>الفخ الامتحاني الشهير الذي يقع فيه أغلب الطلاب:</span>
                </div>
                <p className="leading-relaxed text-xs">{matchingEssential.examTrapWarning}</p>
              </div>
            </div>
          </div>

          {/* Card Right: Sample Official Question & Scaffolding Breakdown */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileQuestion className="w-4 h-4 text-blue-400" />
                  <span>نموذج مسألة وزارية واردة في الامتحانات:</span>
                </h4>
                <button
                  onClick={() => handleSpeakText(matchingEssential.sampleExamQuestion)}
                  title="استماع صوتي للمسألة"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm font-medium text-slate-100 leading-relaxed">
                <MixedTextRenderer text={matchingEssential.sampleExamQuestion} />
              </div>

              {/* Step by Step Breakdown */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-blue-400">خطوات الحل المعتمدة في نموذج الإجابة الرسمي:</span>
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  <MixedTextRenderer text={matchingEssential.stepByStepSolution} />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => {
                    setActiveTab('tutor');
                    handleSendMessage('هات لي مسألة مشابهة من امتحان سابق مع خطوات الحل');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-blue-600/20"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>ناقش هذه المسألة مع المعلم الذكي</span>
                </button>
                <button
                  onClick={handleSaveToOfflineCache}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border border-slate-700"
                >
                  {savedLocally ? <Check className="w-4 h-4 text-emerald-400" /> : <Download className="w-4 h-4" />}
                  <span>{savedLocally ? 'تم الحفظ للعمل دون اتصال' : 'حفظ دون اتصال'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: المعلم الذكي والتفاعل السقالي (Conversational Tutor) */}
      {/* ============================================================== */}
      {activeTab === 'tutor' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-col h-[640px] overflow-hidden shadow-2xl">
          {/* Quick Action Chips & Controls Bar */}
          <div className="p-3 bg-slate-950/80 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-slate-400 shrink-0 font-medium text-[11px]">مفاتيح تفاعلية:</span>
              <button
                disabled={!isOnline}
                onClick={() => handleSendMessage('ما هي الخدعة الامتحانية التي يقع فيها الطلاب في هذا الدرس؟')}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 hover:bg-amber-500/20 disabled:opacity-40 whitespace-nowrap transition-all cursor-pointer text-[11px]"
              >
                الفخ الامتحاني المتكرر
              </button>
              <button
                disabled={!isOnline}
                onClick={() => handleSendMessage('هات لي مسألة مشابهة من امتحان سابق مع خطوات الحل')}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/25 text-blue-300 hover:bg-blue-500/20 disabled:opacity-40 whitespace-nowrap transition-all cursor-pointer text-[11px]"
              >
                مسألة من امتحانات سابقة
              </button>
            </div>

            {/* OCR & LaTeX Toolbar Toggles */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsOcrModalOpen(true)}
                className="px-3 py-1 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm hover:opacity-90"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Scan & Solve (OCR)</span>
              </button>

              <button
                onClick={() => setShowMathToolbar(!showMathToolbar)}
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                  showMathToolbar
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                <MathRenderer latex="f(x)" className="text-xs" />
                <span>لوحة الرموز</span>
              </button>
            </div>
          </div>

          {/* Math LaTeX Toolbar (when open) */}
          {showMathToolbar && (
            <div className="p-2 bg-slate-950 border-b border-slate-800">
              <MathLatexToolbar onInsertLatex={handleInsertLatex} />
            </div>
          )}

          {/* Voice Listening Notice Banner */}
          {voiceNotice && (
            <div className="p-2 bg-blue-950/80 border-b border-blue-800/50 text-blue-300 text-xs flex items-center justify-center gap-2 animate-pulse">
              <Mic className="w-4 h-4 text-blue-400" />
              <span>{voiceNotice}</span>
            </div>
          )}

          {/* Message Feed */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl p-4 text-sm leading-relaxed shadow-md ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-bl-sm'
                      : 'bg-slate-800/90 text-slate-100 rounded-br-sm border border-slate-700/60'
                  }`}
                >
                  <MixedTextRenderer text={msg.text} />

                  {/* Speech Narration Button for Assistant */}
                  {msg.role === 'assistant' && (
                    <div className="mt-2 flex items-center justify-between border-t border-slate-700/60 pt-2 text-[11px] text-slate-400">
                      <button
                        onClick={() => handleSpeakText(msg.text)}
                        className="flex items-center gap-1 hover:text-cyan-300 transition-colors cursor-pointer"
                        title="استماع صوتي للشرح"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>استمع للشرح</span>
                      </button>
                      <span>{msg.time}</span>
                    </div>
                  )}

                  {/* Links from Assistant */}
                  {msg.links && msg.links.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-700/80 space-y-1.5">
                      <div className="text-xs font-bold text-emerald-400">
                        روابط ومذكرات معتمدة متوفرة:
                      </div>
                      {msg.links.map((link, lIdx) => (
                        <a
                          key={lIdx}
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 text-xs text-blue-300 hover:text-blue-200 underline font-mono"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{link.title}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isAiThinking && (
              <div className="flex items-center gap-2 text-xs text-blue-400 p-2">
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>المعلم الذكي يحلل العلاقة الرياضية ويربطها بنواتج التعلم...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Formula Preview Banner if chat input contains math */}
          {chatInput.includes('$') && (
            <div className="px-4 py-2 bg-slate-950 border-t border-cyan-900/40 flex items-center justify-between gap-3 text-xs animate-in fade-in">
              <div className="flex items-center gap-2 overflow-x-auto min-w-0">
                <span className="text-[11px] text-cyan-400 font-bold shrink-0">معاينة المعادلة الرياضية:</span>
                <div className="text-cyan-200 font-mono bg-slate-900 px-2.5 py-1 rounded-lg border border-cyan-800/40">
                  <MixedTextRenderer text={chatInput} />
                </div>
              </div>
              <button
                onClick={() => setChatInput('')}
                className="text-[10px] text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
              >
                مسح
              </button>
            </div>
          )}

          {/* Scanned Formula Loaded Notice */}
          {inputNotice && (
            <div className="px-4 py-1.5 bg-emerald-950/80 border-t border-emerald-800/50 text-emerald-300 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{inputNotice}</span>
              </div>
              <button
                onClick={() => setInputNotice(null)}
                className="text-emerald-500 hover:text-emerald-300 text-[10px] cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {!isOnline && (
            <div className="px-4 py-2 bg-amber-950/60 border-t border-amber-700/40 text-amber-200 text-xs">
              أنت في وضع عدم الاتصال: أزرار الإرسال التفاعلي معطلة، يمكنك مراجعة بطاقة الدرس المحفوظة محلياً.
            </div>
          )}

          {/* Chat Input Box with Camera, Voice Mic & Send */}
          <div className="p-3 border-t border-slate-800 bg-slate-950 flex items-center gap-2">
            {/* Quick Camera OCR button directly in the chat input bar */}
            <button
              onClick={() => setIsOcrModalOpen(true)}
              title="التقاط أو مسح مسألة رياضية بالكاميرا (Scan & Solve OCR)"
              className="p-2.5 rounded-xl bg-slate-900 text-cyan-400 border border-slate-800 hover:text-cyan-300 hover:bg-slate-800 hover:border-cyan-500/40 transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-sm"
            >
              <Camera className="w-5 h-5" />
            </button>

            <button
              onClick={handleToggleVoice}
              title={isListening ? 'إيقاف التسجيل' : 'تحدث صوتياً (Voice-to-Text)'}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                isListening
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              ref={inputRef}
              type="text"
              value={chatInput}
              disabled={!isOnline}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={
                isOnline
                  ? 'اكتب استفسارك، أو امسح مسألة بالكاميرا، أو استخدم لوحة الرموز...'
                  : 'الإرسال غير متاح في وضع عدم الاتصال'
              }
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-50"
            />

            <button
              onClick={() => handleSendMessage()}
              disabled={!isOnline || !chatInput.trim()}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-blue-600/30"
            >
              <Send className="w-4 h-4" />
              <span>إرسال</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: المصادر والمراجع الحكومية المعتمدة (Government Resources) */}
      {/* ============================================================== */}
      {activeTab === 'resources' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-purple-800/40 bg-slate-900 p-6 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-purple-400 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5 text-purple-400" />
                  <span>المصادر المعتمدة رسمياً لموضوع: {currentSlot.topic}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  روابط ومذكرات رقمية مستقاة ومطابقة لنواتج تعلم وزارة التربية والتعليم وبنك المعرفة المصري
                </p>
              </div>

              <button
                onClick={handleSaveToOfflineCache}
                className="px-4 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0"
              >
                {savedLocally ? <Check className="w-4 h-4 text-emerald-400" /> : <Download className="w-4 h-4" />}
                <span>{savedLocally ? 'تم التخزين دون اتصال (IndexedDB)' : 'تخزين المذكرات دون اتصال'}</span>
              </button>
            </div>

            {/* Resources List Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {/* Resource 1: Ministry of Education */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-blue-500/20 text-blue-300">
                      moe.gov.eg
                    </span>
                    <span className="text-[10px] text-emerald-400 font-bold">معتمد 100%</span>
                  </div>
                  <h5 className="text-sm font-bold text-white">كتيب المفاهيم والنماذج الاسترشادية</h5>
                  <p className="text-xs text-slate-400">
                    ملخص القوانين المسموح به في لجان الامتحانات مع نماذج البابل شيت الحديثة.
                  </p>
                </div>
                <a
                  href="https://moe.gov.eg"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 rounded-lg bg-slate-900 hover:bg-blue-600 hover:text-white text-blue-400 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-800"
                >
                  <span>فتح الرابط الرسمي</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Resource 2: EKB */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-amber-500/20 text-amber-300">
                      ekb.eg
                    </span>
                    <span className="text-[10px] text-amber-400 font-bold">بنك المعرفة المصري</span>
                  </div>
                  <h5 className="text-sm font-bold text-white">بنك أسئلة نواتج التعلم المتقدمة</h5>
                  <p className="text-xs text-slate-400">
                    تدريبات تفاعلية على المستويات العليا من التفكير والتطبيقات الرياضية الحياتية.
                  </p>
                </div>
                <a
                  href="https://ekb.eg"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 rounded-lg bg-slate-900 hover:bg-amber-600 hover:text-white text-amber-400 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-800"
                >
                  <span>فتح الرابط الرسمي</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Resource 3: Nagwa */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-purple-500/20 text-purple-300">
                      nagwa.com
                    </span>
                    <span className="text-[10px] text-purple-400 font-bold">تقييم 4.9 / 5</span>
                  </div>
                  <h5 className="text-sm font-bold text-white">أوراق عمل ومسائل تفاعلية خطوة بخطوة</h5>
                  <p className="text-xs text-slate-400">
                    تمارين متدرجة من المستوى A إلى C مع شروح تفصيلية بالفيديو والرسوم المتحركة.
                  </p>
                </div>
                <a
                  href="https://nagwa.com"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 rounded-lg bg-slate-900 hover:bg-purple-600 hover:text-white text-purple-400 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-800"
                >
                  <span>فتح الرابط الرسمي</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: منصة زتونة 2026/2027 (Auth Preview, Schema, Flow & RAG) */}
      {/* ============================================================== */}
      {activeTab === 'zatoonah_hub' && (
        <ZatoonahPlatformHub
          onSendPromptToTutor={(prompt) => {
            setActiveTab('tutor');
            if (isOnline) {
              void handleSendMessage(prompt);
            } else {
              setChatInput(prompt);
            }
          }}
        />
      )}

      {/* Math Scan & Solve OCR Modal */}
      <MathScanOcrModal
        isOpen={isOcrModalOpen}
        onClose={() => setIsOcrModalOpen(false)}
        onInsertToInput={(latexFormula, fullPrompt) => {
          setActiveTab('tutor');
          const formattedPrompt = fullPrompt || `$${latexFormula}$`;
          setChatInput(formattedPrompt);
          setInputNotice('تم استخراج المعادلة وإدراجها في مربع الكتابة بنجاح، يمكنك مراجعتها أو الضغط على إرسال ↵');
          setTimeout(() => {
            inputRef.current?.focus();
          }, 150);
        }}
        onSendToChat={(problemText) => {
          setActiveTab('tutor');
          handleSendMessage(problemText);
        }}
      />
    </div>
  );
};
