import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  BookOpen,
  FastForward,
  FileCheck2,
  Printer,
  MessageSquare,
  MessageCircle,
  Award,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Compass,
  Activity,
  Wifi,
  WifiOff,
  Layers,
  Brain,
  Terminal,
  Download,
  BookmarkCheck,
  Zap,
  User,
  KeyRound,
  Sparkles
} from 'lucide-react';
import { UserRole } from '../types';
import {
  SIDEBAR_GROUP_DEFINITIONS,
  findGroupForNavAction,
  loadSidebarGroupState,
  saveSidebarGroupState,
  type SidebarGroupId,
  type SidebarNavActionId
} from '../services/sidebarNavigationConfig';

export type ActiveNavService =
  | 'planner'
  | 'practice_hub'
  | 'curriculum'
  | 'skip_exam'
  | 'monthly_exams'
  | 'heatmap'
  | 'concepts_booklet'
  | 'research_notebook'
  | 'essay_grader'
  | 'grapher'
  | 'library'
  | 'coding_buddy'
  | 'whatsapp_hub'
  | 'tutor'
  | 'progress'
  | 'admin';

interface SidebarNavProps {
  activeService: ActiveNavService;
  isSpeedDrillActive?: boolean;
  onSelectService: (service: ActiveNavService) => void;
  onSelectSpeedDrills?: () => void;
  onOpenStudentAccount?: () => void;
  onOpenApiKeySecurity?: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  userRole: UserRole;
  pendingScoutCount: number;
  onOpenOfflineSync: () => void;
  onOpenDiagnostics?: () => void;
  onOpenDocumentExport?: () => void;
}

interface SidebarItemDescriptor {
  id: SidebarNavActionId;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  countLabel?: string;
}

const GROUP_ICONS: Record<SidebarGroupId, React.ComponentType<{ className?: string }>> = {
  planning: Calendar,
  training: BookmarkCheck,
  references: Layers,
  analytics_admin: ShieldCheck
};

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeService,
  isSpeedDrillActive = false,
  onSelectService,
  onSelectSpeedDrills,
  onOpenStudentAccount,
  onOpenApiKeySecurity,
  isCollapsed,
  onToggleCollapse,
  pendingScoutCount,
  onOpenOfflineSync,
  onOpenDiagnostics,
  onOpenDocumentExport
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(true);

  const effectiveActiveAction: SidebarNavActionId =
    activeService === 'monthly_exams' && isSpeedDrillActive ? 'speed_drills' : activeService;

  const activeGroupId = useMemo(
    () => findGroupForNavAction(effectiveActiveAction),
    [effectiveActiveAction]
  );

  const [openGroups, setOpenGroups] = useState<Record<SidebarGroupId, boolean>>(() =>
    loadSidebarGroupState(effectiveActiveAction)
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);
      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, []);

  // Automatically expand the group containing the currently active page
  useEffect(() => {
    setOpenGroups((prev) => {
      if (prev[activeGroupId]) return prev;
      const next = { ...prev, [activeGroupId]: true };
      saveSidebarGroupState(next);
      return next;
    });
  }, [activeGroupId]);

  // Refresh group state if student JSON backup is restored
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleBackupRestored = () => {
      setOpenGroups(loadSidebarGroupState(effectiveActiveAction));
    };
    window.addEventListener('thanaweya-backup-restored', handleBackupRestored);
    return () => {
      window.removeEventListener('thanaweya-backup-restored', handleBackupRestored);
    };
  }, [effectiveActiveAction]);

  const handleToggleGroup = (groupId: SidebarGroupId) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [groupId]: !prev[groupId] };
      saveSidebarGroupState(next);
      return next;
    });
  };

  const itemsById: Record<SidebarNavActionId, SidebarItemDescriptor> = useMemo(
    () => ({
      planner: {
        id: 'planner',
        label: 'المخطط والجدول اليومي',
        icon: Calendar,
        desc: 'إدارة اليوم الدراسي وجلسات المذاكرة'
      },
      whatsapp_hub: {
        id: 'whatsapp_hub',
        label: 'منصات الواتساب ومكتبة الحصص',
        icon: MessageCircle,
        desc: 'تنظيم الحصص والجدولة الشهرية'
      },
      tutor: {
        id: 'tutor',
        label: 'المعلم المساعد والتوجيه',
        icon: MessageSquare,
        desc: 'توجيه الجلسات ونقاط المراجعة'
      },
      practice_hub: {
        id: 'practice_hub',
        label: 'حلقة التدريب ودفتر الأخطاء',
        icon: BookmarkCheck,
        desc: 'تدريب موجّه، دفتر الأخطاء، مراجعة متباعدة'
      },
      speed_drills: {
        id: 'speed_drills',
        label: 'اختبارات السرعة (5 دقائق)',
        icon: Zap,
        desc: 'تحدي سرعة التفاضل والتكامل السريع'
      },
      monthly_exams: {
        id: 'monthly_exams',
        label: 'الاختبارات الشهرية والذكية',
        icon: FileCheck2,
        desc: 'اختبارات شهرية واختبارات ذكية من أخطائك'
      },
      skip_exam: {
        id: 'skip_exam',
        label: 'اختبارات التخطي والإتقان',
        icon: FastForward,
        desc: 'تقييم إتقان الوحدة قبل الانتقال'
      },
      essay_grader: {
        id: 'essay_grader',
        label: 'التقييم الذاتي للمقالي',
        icon: Brain,
        desc: 'مقارنة خطواتك بمعيار المعلم المرجعي'
      },
      concepts_booklet: {
        id: 'concepts_booklet',
        label: 'كتيب المفاهيم والبطاقات',
        icon: Layers,
        desc: 'الكتيب الرسمي، البطاقات، وملاحظات الطالب'
      },
      research_notebook: {
        id: 'research_notebook',
        label: 'المساعد الذكي والفلاش كارد',
        icon: Sparkles,
        desc: 'بحث المصادر الرسمية، تحليل PDF/Office، ونوتبوك'
      },
      curriculum: {
        id: 'curriculum',
        label: 'مكتبة المناهج والتدريبات',
        icon: BookOpen,
        desc: 'فهرس الوحدات ونواتج التعلم المراجَعة'
      },
      library: {
        id: 'library',
        label: 'الملخصات المطبوعة والوسائط',
        icon: Printer,
        desc: 'كبسولات القوانين الجاهزة للطباعة A4'
      },
      grapher: {
        id: 'grapher',
        label: 'الراسم الهندسي والبياني',
        icon: Compass,
        desc: 'منحنيات التفاضل ومخططات القوى'
      },
      coding_buddy: {
        id: 'coding_buddy',
        label: 'مساعد البرمجة والتطبيقات',
        icon: Terminal,
        desc: 'مفاهيم بايثون والربط بالرياضيات'
      },
      heatmap: {
        id: 'heatmap',
        label: 'الإحصاءات وتحليل الأخطاء',
        icon: Activity,
        desc: 'ملخص الأداء الفعلي والنسب من المحاولات'
      },
      progress: {
        id: 'progress',
        label: 'سجل التقدم والنسب الدراسية',
        icon: Award,
        desc: 'متابعة المحاولات والوحدات المنجزة'
      },
      admin: {
        id: 'admin',
        label: 'كشاف المواقع ولوحة المشرف',
        icon: ShieldCheck,
        countLabel: pendingScoutCount > 0 ? `${pendingScoutCount}` : undefined,
        desc: 'المواقع المعتمدة واعتماد المصادر'
      },
      diagnostics: {
        id: 'diagnostics',
        label: 'فحص الخدمات والتشخيص',
        icon: Activity,
        desc: 'اختبار جاهزية المحركات والاتصال المحلي'
      },
      student_account: {
        id: 'student_account',
        label: 'حساب الطالب والنسخ الاحتياطي',
        icon: User,
        desc: 'الملف الشخصي والنسخ الاحتياطي JSON'
      },
      api_key_security: {
        id: 'api_key_security',
        label: 'أمان المفتاح والنسخ الاحتياطي',
        icon: KeyRound,
        desc: 'تشفير مفتاح Gemini والنسخ الاحتياطي JSON'
      }
    }),
    [pendingScoutCount]
  );

  const handleItemClick = (itemId: SidebarNavActionId) => {
    if (itemId === 'speed_drills') {
      if (onSelectSpeedDrills) {
        onSelectSpeedDrills();
      } else {
        onSelectService('monthly_exams');
      }
      return;
    }
    if (itemId === 'diagnostics') {
      onOpenDiagnostics?.();
      return;
    }
    if (itemId === 'student_account') {
      onOpenStudentAccount?.();
      return;
    }
    if (itemId === 'api_key_security') {
      onOpenApiKeySecurity?.();
      return;
    }
    onSelectService(itemId);
  };

  return (
    <aside
      dir="rtl"
      aria-label="قائمة الخدمات والأنظمة"
      className={`no-print app-sidebar border-l border-slate-300 bg-[#f2f5f9] flex flex-col justify-between transition-all duration-300 ease-in-out motion-reduce:transition-none z-40 select-none shadow-xs shrink-0 ${
        isCollapsed ? 'w-16 sm:w-20' : 'w-64 md:w-72'
      }`}
    >
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Sidebar Header with Collapse Button */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 flex items-center justify-between gap-2">
          {!isCollapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="w-5 h-5 text-blue-700 shrink-0" />
              <div className="min-w-0">
                <span className="block text-xs font-bold text-slate-900 truncate">
                  قائمة الخدمات والأنظمة
                </span>
                <span className="block text-[10px] font-semibold text-slate-600 truncate">
                  4 مجموعات رئيسية قابلة للطي
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 hover:text-slate-950 transition-colors cursor-pointer mx-auto shadow-xs flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            title={isCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
            aria-label={isCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
          >
            {isCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="p-2.5 sm:p-3 space-y-2.5 flex-1 overflow-y-auto" aria-label="المجموعات الرئيسية">
          {SIDEBAR_GROUP_DEFINITIONS.map((group, groupIdx) => {
            const GroupIcon = GROUP_ICONS[group.id];
            const isGroupOpen = openGroups[group.id];
            const containsActive = group.id === activeGroupId;

            if (isCollapsed) {
              return (
                <div
                  key={group.id}
                  className={groupIdx > 0 ? 'pt-2 border-t border-slate-200 space-y-1.5' : 'space-y-1.5'}
                >
                  {group.itemIds.map((itemId) => {
                    const item = itemsById[itemId];
                    const Icon = item.icon;
                    const isActive = effectiveActiveAction === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-sidebar-action={item.id}
                        onClick={() => handleItemClick(item.id)}
                        title={item.label}
                        aria-label={item.label}
                        className={`w-full min-h-[40px] flex items-center justify-center p-2 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              );
            }

            return (
              <div
                key={group.id}
                data-sidebar-group={group.id}
                className={`rounded-2xl border transition-colors ${
                  containsActive
                    ? 'border-blue-300 bg-blue-50/50'
                    : 'border-slate-200 bg-slate-50/80'
                }`}
              >
                {/* Collapsible Group Header */}
                <button
                  type="button"
                  data-sidebar-group-toggle={group.id}
                  onClick={() => handleToggleGroup(group.id)}
                  aria-expanded={isGroupOpen}
                  aria-controls={`sidebar-group-panel-${group.id}`}
                  className={`w-full min-h-[44px] px-3 py-2.5 flex items-center justify-between gap-2 text-right rounded-2xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    containsActive
                      ? 'text-blue-950 hover:bg-blue-100/60'
                      : 'text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        containsActive
                          ? 'bg-blue-700 text-white'
                          : 'bg-white border border-slate-300 text-slate-700'
                      }`}
                    >
                      <GroupIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 text-right">
                      <div className="text-xs font-bold truncate leading-snug">
                        {group.titleAr}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate font-medium">
                        {group.subtitleAr}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-mono font-bold tabular-nums text-slate-700">
                      {group.itemIds.length}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-600 transition-transform duration-200 motion-reduce:transition-none ${
                        isGroupOpen ? 'rotate-180 text-blue-700' : ''
                      }`}
                    />
                  </div>
                </button>

                {/* Strict Collapsible Accordion Items */}
                <div
                  id={`sidebar-group-panel-${group.id}`}
                  aria-hidden={!isGroupOpen}
                  hidden={!isGroupOpen}
                  className={isGroupOpen ? 'block border-t border-slate-200/80' : 'hidden'}
                >
                  <div className="px-2 pb-2 pt-1.5 space-y-1">
                      {group.itemIds.map((itemId) => {
                        const item = itemsById[itemId];
                        const Icon = item.icon;
                        const isActive = effectiveActiveAction === item.id;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-sidebar-action={item.id}
                            tabIndex={isGroupOpen ? 0 : -1}
                            onClick={() => handleItemClick(item.id)}
                            className={`w-full min-h-[42px] text-right flex items-center gap-2.5 p-2 rounded-xl transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                              isActive
                                ? 'bg-blue-600 text-white font-bold shadow-xs'
                                : 'text-slate-700 hover:text-slate-950 hover:bg-white'
                            }`}
                          >
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-white border border-slate-200/80 text-slate-600 group-hover:border-slate-300'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </div>

                            <div className="flex-1 min-w-0 text-right">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs truncate font-bold">{item.label}</span>
                                {item.countLabel && (
                                  <span
                                    className={`text-[11px] font-bold font-mono tabular-nums shrink-0 ${
                                      isActive ? 'text-white' : 'text-amber-700'
                                    }`}
                                  >
                                    ({item.countLabel})
                                  </span>
                                )}
                              </div>
                              <div
                                className={`text-[11px] truncate mt-0.5 leading-snug font-medium ${
                                  isActive ? 'text-blue-50' : 'text-slate-800'
                                }`}
                              >
                                {item.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Footer Tools & Connection State */}
      {!isCollapsed && (
        <div className="p-3 m-2.5 sm:m-3 space-y-2 border-t border-slate-100">
          <div className="grid grid-cols-2 gap-1.5">
            {onOpenDiagnostics && (
              <button
                type="button"
                onClick={onOpenDiagnostics}
                className="min-h-[40px] p-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-cyan-900 flex items-center justify-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                <span className="truncate">فحص الخدمات</span>
              </button>
            )}
            {onOpenDocumentExport && (
              <button
                type="button"
                onClick={onOpenDocumentExport}
                className="min-h-[40px] p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 flex items-center justify-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="truncate">تصدير PDF</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenOfflineSync}
            className="w-full min-h-[40px] text-right p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between text-[11px] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="text-slate-800 font-bold truncate">متصل بالشبكة</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span className="text-amber-900 font-bold truncate">وضع دون اتصال</span>
                </>
              )}
            </div>
            <span className="text-[11px] text-slate-800 font-semibold font-mono shrink-0">تخزين محلي</span>
          </button>
        </div>
      )}
    </aside>
  );
};
