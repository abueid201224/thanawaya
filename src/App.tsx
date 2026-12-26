import React, { lazy, Suspense, useState } from 'react';
import {
  Calendar,
  BookOpen,
  MessageSquare,
  Award,
  ShieldCheck,
  Layers,
  FileCode,
  CheckCircle2,
  Cpu,
  Video,
  X,
  FastForward,
  FileCheck2,
  Printer
} from 'lucide-react';

import {
  UserProfile,
  UserRole,
  DailyScheduleSlot,
  MultimediaLibraryItem,
  SubjectProgress,
  DisciplineMetrics,
  ScoutedOfficialResource,
  CurriculumUnit,
  MonthlyExam
} from './types';

import {
  initialUser,
  initialDailySchedule,
  initialExamEssentials,
  initialMultimediaLibrary,
  initialSubjectProgress,
  initialDisciplineMetrics,
  initialScoutedResources
} from './data/curriculumData';

import {
  initialCurriculumUnits,
  initialMonthlyExams
} from './data/fullCurriculumData';

import { Navbar } from './components/Navbar';
import { SidebarNav, ActiveNavService } from './components/SidebarNav';
import { DailyPlannerView } from './components/DailyPlannerView';
import type { AssistantTab } from './components/ResearchNotebookAssistantView';
import { SplashLoader } from './components/SplashLoader';
import { nativeDesktop } from './services/nativeDesktopBridge';
import { authService } from './services/authService';
import { getReviewedExamsForStudent, getReviewedUnitsForStudent } from './services/contentGate';
import { studyPersistenceService } from './services/studyPersistenceService';
import { hybridSyncService } from './services/hybridSyncService';

// Performance (Stage 5): service views are code-split so the initial bundle stays small.
// The planner (default view) stays eager to keep first paint fast.
// Keeps each view's prop types: the lazy wrapper is typed as the original component type.
const lazyNamed = <M extends Record<string, unknown>, K extends keyof M & string>(
  loader: () => Promise<M>,
  key: K,
): M[K] => lazy(() => loader().then((m) => ({ default: m[key] as never }))) as unknown as M[K];

const PracticeAndMistakesView = lazyNamed(() => import('./components/PracticeAndMistakesView'), 'PracticeAndMistakesView');
const FullCurriculumExplorer = lazyNamed(() => import('./components/FullCurriculumExplorer'), 'FullCurriculumExplorer');
const SkipExamEngine = lazyNamed(() => import('./components/SkipExamEngine'), 'SkipExamEngine');
const MonthlyExamsView = lazyNamed(() => import('./components/MonthlyExamsView'), 'MonthlyExamsView');
const HeatmapAnalyticsView = lazyNamed(() => import('./components/HeatmapAnalyticsView'), 'HeatmapAnalyticsView');
const OfficialConceptBookletView = lazyNamed(() => import('./components/OfficialConceptBookletView'), 'OfficialConceptBookletView');
const ResearchNotebookAssistantView = lazyNamed(() => import('./components/ResearchNotebookAssistantView'), 'ResearchNotebookAssistantView');
const HandwrittenEssayGraderView = lazyNamed(() => import('./components/HandwrittenEssayGraderView'), 'HandwrittenEssayGraderView');
const InteractiveGrapherView = lazyNamed(() => import('./components/InteractiveGrapherView'), 'InteractiveGrapherView');
const SubjectLibraryView = lazyNamed(() => import('./components/SubjectLibraryView'), 'SubjectLibraryView');
const CodingBuddyAssistantView = lazyNamed(() => import('./components/CodingBuddyAssistantView'), 'CodingBuddyAssistantView');
const WhatsAppEducationalHubView = lazyNamed(() => import('./components/WhatsAppEducationalHubView'), 'WhatsAppEducationalHubView');
const AiTutorScheduleView = lazyNamed(() => import('./components/AiTutorScheduleView'), 'AiTutorScheduleView');
const ProgressDisciplineView = lazyNamed(() => import('./components/ProgressDisciplineView'), 'ProgressDisciplineView');
const AdminPanel = lazyNamed(() => import('./components/AdminPanel'), 'AdminPanel');
const OnboardingWizardView = lazyNamed(() => import('./components/OnboardingWizardView'), 'OnboardingWizardView');
const ResilientMediaModal = lazyNamed(() => import('./components/ResilientMediaModal'), 'ResilientMediaModal');
const UniversalDocumentExportModal = lazyNamed(() => import('./components/UniversalDocumentExportModal'), 'UniversalDocumentExportModal');
const ServiceDiagnosticsModal = lazyNamed(() => import('./components/ServiceDiagnosticsModal'), 'ServiceDiagnosticsModal');
const SecureApiKeyModal = lazyNamed(() => import('./components/SecureApiKeyModal'), 'SecureApiKeyModal');
const BreakMotivationModal = lazyNamed(() => import('./components/BreakMotivationModal'), 'BreakMotivationModal');
const AuthModal = lazyNamed(() => import('./components/AuthModal'), 'AuthModal');
const OfflineSyncModal = lazyNamed(() => import('./components/OfflineSyncModal'), 'OfflineSyncModal');
import {
  isOnboardingCompleted,
  loadOnboardingProfile,
  loadSmartCoachingPlan,
  saveOnboardingResult,
  skipOnboardingWithDefaults,
  type OnboardingProfile,
  type SmartCoachingPlan
} from './services/onboardingScheduleService';

const STORAGE_KEYS = {
  schedule: 'thanaweya_schedule_v1',
  units: 'thanaweya_units_state_v1',
  exams: 'thanaweya_exams_state_v1',
  progress: 'thanaweya_subject_progress_v1',
  library: 'thanaweya_library_items_v1',
  scouted: 'thanaweya_scouted_resources_v1'
};

function loadJsonState<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Navigation: Active Service Only (No clutter)
  const [activeService, setActiveService] = useState<ActiveNavService>('planner');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 1024;
    }
    return false;
  });

  // App State
  const [user, setUser] = useState<UserProfile>(initialUser);
  const [verifiedAdmin, setVerifiedAdmin] = useState<boolean>(false);
  const [schedule, setSchedule] = useState<DailyScheduleSlot[]>(() =>
    loadJsonState<DailyScheduleSlot[]>(STORAGE_KEYS.schedule, initialDailySchedule)
  );
  const [activeSlotForTutor, setActiveSlotForTutor] = useState<DailyScheduleSlot | null>(schedule[0] || null);
  const [libraryItems, setLibraryItems] = useState<MultimediaLibraryItem[]>(() => {
    const saved = loadJsonState<MultimediaLibraryItem[]>(STORAGE_KEYS.library, []);
    if (!Array.isArray(saved) || saved.length === 0) return initialMultimediaLibrary;
    const existingIds = new Set(saved.map((item) => item.id));
    const missingDefaults = initialMultimediaLibrary.filter((item) => !existingIds.has(item.id));
    return missingDefaults.length > 0 ? [...saved, ...missingDefaults] : saved;
  });
  const [curriculumUnits, setCurriculumUnits] = useState<CurriculumUnit[]>(() => {
    const saved = loadJsonState<Array<{ id: string; status: CurriculumUnit['status']; skipExamScore?: number; lastAssessmentDate?: string; localResourcesCount: number; lastUpdatedDate?: string }>>(STORAGE_KEYS.units, []);
    if (!Array.isArray(saved) || saved.length === 0) return initialCurriculumUnits;
    const byId = new Map(saved.map((item) => [item.id, item]));
    return initialCurriculumUnits.map((unit) => {
      const match = byId.get(unit.id);
      return match
        ? {
            ...unit,
            status: match.status,
            skipExamScore: match.skipExamScore,
            lastAssessmentDate: match.lastAssessmentDate,
            localResourcesCount: match.localResourcesCount,
            lastUpdatedDate: match.lastUpdatedDate ?? unit.lastUpdatedDate
          }
        : unit;
    });
  });
  const [monthlyExams, setMonthlyExams] = useState<MonthlyExam[]>(() => {
    const saved = loadJsonState<Array<{ id: string; isCompleted: boolean; scoreAwarded?: number }>>(STORAGE_KEYS.exams, []);
    if (!Array.isArray(saved) || saved.length === 0) return initialMonthlyExams;
    const byId = new Map(saved.map((item) => [item.id, item]));
    return initialMonthlyExams.map((exam) => {
      const match = byId.get(exam.id);
      return match ? { ...exam, isCompleted: match.isCompleted, scoreAwarded: match.scoreAwarded } : exam;
    });
  });
  const mergeSubjectProgress = (saved: SubjectProgress[]): SubjectProgress[] => {
    if (!Array.isArray(saved) || saved.length === 0) return initialSubjectProgress;
    const byCode = new Map(saved.map((item) => [item.subjectCode, item]));
    return initialSubjectProgress.map((def) => {
      const match = byCode.get(def.subjectCode);
      if (!match) return def;
      const completed = Math.min(def.totalChapters, match.completedChapters ?? 0);
      return {
        ...def,
        completedChapters: completed,
        quizzesTaken: match.quizzesTaken ?? 0,
        averageScore: match.averageScore ?? 0,
        masteryPercentage: Math.round((completed / Math.max(1, def.totalChapters)) * 100),
        lastStudiedDate: match.lastStudiedDate || def.lastStudiedDate,
        learningOutcomesMastered: Math.min(def.learningOutcomesTotal, match.learningOutcomesMastered ?? 0)
      };
    });
  };
  const mergeScoutedResources = (saved: ScoutedOfficialResource[]): ScoutedOfficialResource[] => {
    if (!Array.isArray(saved) || saved.length === 0) return initialScoutedResources;
    const existingIds = new Set(saved.map((r) => r.id));
    const missing = initialScoutedResources.filter((r) => !existingIds.has(r.id));
    return missing.length > 0 ? [...saved, ...missing] : saved;
  };
  const [subjectProgressList, setSubjectProgressList] = useState<SubjectProgress[]>(() =>
    mergeSubjectProgress(loadJsonState<SubjectProgress[]>(STORAGE_KEYS.progress, []))
  );
  const [disciplineMetrics] = useState<DisciplineMetrics>(initialDisciplineMetrics);
  const [scoutedResources, setScoutedResources] = useState<ScoutedOfficialResource[]>(() =>
    mergeScoutedResources(loadJsonState<ScoutedOfficialResource[]>(STORAGE_KEYS.scouted, []))
  );

  // Skip assessment target, Exams view initial mode, focused concept card, & backup refresh token
  const [targetSkipUnit, setTargetSkipUnit] = useState<CurriculumUnit | null>(null);
  const [examsInitialMode, setExamsInitialMode] = useState<'monthly' | 'smart_mistakes' | 'speed_drills'>('monthly');
  const [focusedConceptId, setFocusedConceptId] = useState<string | null>(null);
  const [notebookInitialTab, setNotebookInitialTab] = useState<AssistantTab>('sources_search');

  // Auto-collapse sidebar on smaller screens on resize
  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarCollapsed(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeService]);
  const [dataRevision, setDataRevision] = useState<number>(0);

  // Modals & Diagnostic/Export Suites
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isBreakModalOpen, setIsBreakModalOpen] = useState(false);
  const [isOfflineSyncModalOpen, setIsOfflineSyncModalOpen] = useState(false);
  const [isDiagnosticsModalOpen, setIsDiagnosticsModalOpen] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isDocumentExportModalOpen, setIsDocumentExportModalOpen] = useState(false);
  const [selectedExportDocId, setSelectedExportDocId] = useState<string | undefined>(undefined);
  const [activeVideoModal, setActiveVideoModal] = useState<MultimediaLibraryItem | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // First-time Onboarding & Smart Coaching State (Local-First)
  const [isOnboardingDone, setIsOnboardingDone] = useState<boolean>(() => isOnboardingCompleted());
  const [onboardingProfile, setOnboardingProfile] = useState<OnboardingProfile>(() =>
    loadOnboardingProfile()
  );
  const [coachingPlan, setCoachingPlan] = useState<SmartCoachingPlan | null>(() =>
    loadSmartCoachingPlan()
  );
  const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState<boolean>(false);

  // Persist mutable curriculum/schedule/progress slices locally
  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.schedule, JSON.stringify(schedule));
    } catch { /* ignore quota error */ }
  }, [schedule]);

  React.useEffect(() => {
    try {
      const compactUnits = curriculumUnits.map((u) => ({
        id: u.id,
        status: u.status,
        skipExamScore: u.skipExamScore,
        lastAssessmentDate: u.lastAssessmentDate,
        localResourcesCount: u.localResourcesCount,
        lastUpdatedDate: u.lastUpdatedDate
      }));
      window.localStorage.setItem(STORAGE_KEYS.units, JSON.stringify(compactUnits));
    } catch { /* ignore */ }
  }, [curriculumUnits]);

  React.useEffect(() => {
    try {
      const compactExams = monthlyExams.map((e) => ({
        id: e.id,
        isCompleted: e.isCompleted,
        scoreAwarded: e.scoreAwarded
      }));
      window.localStorage.setItem(STORAGE_KEYS.exams, JSON.stringify(compactExams));
    } catch { /* ignore */ }
  }, [monthlyExams]);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(subjectProgressList));
    } catch { /* ignore */ }
  }, [subjectProgressList]);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.library, JSON.stringify(libraryItems));
    } catch { /* ignore */ }
  }, [libraryItems]);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.scouted, JSON.stringify(scoutedResources));
    } catch { /* ignore */ }
  }, [scoutedResources]);

  // Handlers
  const handleSwitchRole = (newRole: UserRole) => {
    // Only an authenticated server-verified admin can toggle between admin and student preview
    if (newRole === 'admin' && !verifiedAdmin) {
      return;
    }
    setUser((prev) => ({ ...prev, role: newRole }));
  };

  const handleUpdateSchedule = (newSchedule: DailyScheduleSlot[]) => {
    setSchedule(newSchedule);
    studyPersistenceService.mirrorScheduleToStore(newSchedule);
  };

  const handleSelectSlotForTutor = (slot: DailyScheduleSlot) => {
    setActiveSlotForTutor(slot);
    setActiveService('tutor');
  };

  const handleOpenSkipExam = (unit: CurriculumUnit) => {
    setTargetSkipUnit(unit);
    setActiveService('skip_exam');
  };

  const handleConfirmSkipUnit = (unitId: string, score: number) => {
    // 1. Update curriculum units status
    setCurriculumUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? {
              ...u,
              status: 'skipped_by_exam',
              skipExamScore: score,
              lastAssessmentDate: 'اليوم'
            }
          : u
      )
    );

    // 2. Award progress to matching subject
    const skippedUnit = curriculumUnits.find((u) => u.id === unitId);
    if (skippedUnit) {
      setSubjectProgressList((prev) =>
        prev.map((sub) => {
          if (sub.subjectCode === skippedUnit.subjectCode) {
            const nextCompleted = Math.min(sub.totalChapters, sub.completedChapters + 1);
            return {
              ...sub,
              completedChapters: nextCompleted,
              masteryPercentage: Math.round((nextCompleted / sub.totalChapters) * 100),
              learningOutcomesMastered: Math.min(
                sub.learningOutcomesTotal,
                sub.learningOutcomesMastered + 3
              )
            };
          }
          return sub;
        })
      );
    }
  };

  const handleUpdateUnitResources = (unitId: string) => {
    // Increment local resources count & sync date
    setCurriculumUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? {
              ...u,
              localResourcesCount: u.localResourcesCount + 2,
              lastUpdatedDate: new Date().toISOString().split('T')[0]
            }
          : u
      )
    );
  };

  const handleCompleteMonthlyExam = (examId: string, score: number) => {
    setMonthlyExams((prev) =>
      prev.map((e) =>
        e.id === examId
          ? {
              ...e,
              isCompleted: true,
              scoreAwarded: score
            }
          : e
      )
    );
  };

  const handleUpdateSubjectProgress = (
    subjectCode: string,
    chaptersCompleted: number,
    score: number
  ) => {
    setSubjectProgressList((prev) =>
      prev.map((sub) =>
        sub.subjectCode === subjectCode
          ? {
              ...sub,
              completedChapters: chaptersCompleted,
              averageScore: score,
              masteryPercentage: Math.round((chaptersCompleted / sub.totalChapters) * 100),
              lastStudiedDate: 'اليوم'
            }
          : sub
      )
    );
  };

  const handleApproveResource = (resourceId: string) => {
    const resource = scoutedResources.find((r) => r.id === resourceId);
    if (!resource) return;

    setScoutedResources((prev) =>
      prev.map((r) => (r.id === resourceId ? { ...r, status: 'approved' } : r))
    );

    // Infer subject code from scouted resource label
    const subjLabel = resource.suggestedSubject || '';
    const inferredSubjectCode = /عربي|العربية|نحو|أدب/.test(subjLabel)
      ? 'ARABIC'
      : /إنجليزي|انجليزي|English|Hello/i.test(subjLabel)
        ? 'ENGLISH'
        : /كيمياء|الكيمياء/.test(subjLabel)
          ? 'CHEMISTRY'
          : /فيزياء|الفيزياء/.test(subjLabel)
            ? 'PHYSICS'
            : /ديناميكا|الديناميكا/.test(subjLabel)
              ? 'DYNAMICS'
              : /استاتيكا|الاستاتيكا/.test(subjLabel)
                ? 'STATICS'
                : /جبر|فراغية/.test(subjLabel)
                  ? 'ALGEBRA_SOLID_GEO'
                  : 'CALCULUS';

    // Merge into local library
    const newItem: MultimediaLibraryItem = {
      id: `lib_${Date.now()}`,
      subjectCode: inferredSubjectCode,
      subjectNameAr: resource.suggestedSubject,
      title: resource.title,
      description: resource.summary,
      fileType: resource.fileType,
      url: resource.url,
      sourceName: resource.platform,
      rating: resource.ratingScore,
      durationOrPages: 'معتمد وزارياً',
      isVerifiedByMinistry: true,
      uploadDate: new Date().toISOString().split('T')[0],
      isPrintable: resource.fileType === 'printable_doc',
      printableCheatSheet: [
        'وثيقة ونماذج امتحانية معتمدة من بوابة وزارة التربية والتعليم.',
        'نواتج تعلم مطابقة لمواصفات الورقة الامتحانية الحديثة.'
      ]
    };

    setLibraryItems((prev) => [newItem, ...prev]);
  };

  const handleRejectResource = (resourceId: string) => {
    setScoutedResources((prev) =>
      prev.map((r) => (r.id === resourceId ? { ...r, status: 'rejected' } : r))
    );
  };

  const handleAddNewLibraryItem = (newItem: MultimediaLibraryItem) => {
    setLibraryItems((prev) => [newItem, ...prev]);
  };

  const handleTargetTopicForStudy = (topicName: string, subjectCode: string) => {
    const matchingSubject = subjectProgressList.find((s) => s.subjectCode === subjectCode);
    const remedialSlot: DailyScheduleSlot = {
      id: `remedial_${Date.now()}`,
      timeStart: '18:00',
      timeEnd: '19:15',
      subjectCode,
      subjectNameAr: matchingSubject?.nameAr || 'الرياضيات',
      topic: topicName,
      slotType: 'study',
      priority: 'critical',
      isCompleted: false,
      aiPriorityReason: 'حصة علاجية بؤرية ناتجة عن تشخيص خريطة الحرارة (Heatmap Analytics).'
    };
    setActiveSlotForTutor(remedialSlot);
    setActiveService('tutor');
  };

  const handleAddToDailySchedule = (slot: DailyScheduleSlot) => {
    setSchedule((prev) => {
      const next = [slot, ...prev];
      studyPersistenceService.mirrorScheduleToStore(next);
      return next;
    });
  };

  const handleBackupRestored = () => {
    const nextSchedule = loadJsonState<DailyScheduleSlot[]>(
      STORAGE_KEYS.schedule,
      initialDailySchedule
    );
    setSchedule(nextSchedule);
    setActiveSlotForTutor(nextSchedule[0] || null);
    studyPersistenceService.mirrorScheduleToStore(nextSchedule);

    setLibraryItems(() => {
      const savedLib = loadJsonState<MultimediaLibraryItem[]>(STORAGE_KEYS.library, []);
      if (!Array.isArray(savedLib) || savedLib.length === 0) return initialMultimediaLibrary;
      const existingIds = new Set(savedLib.map((item) => item.id));
      const missingDefaults = initialMultimediaLibrary.filter((item) => !existingIds.has(item.id));
      return missingDefaults.length > 0 ? [...savedLib, ...missingDefaults] : savedLib;
    });
    setSubjectProgressList(
      mergeSubjectProgress(loadJsonState<SubjectProgress[]>(STORAGE_KEYS.progress, []))
    );
    setScoutedResources(
      mergeScoutedResources(loadJsonState<ScoutedOfficialResource[]>(STORAGE_KEYS.scouted, []))
    );

    const savedUnits = loadJsonState<
      Array<{
        id: string;
        status: CurriculumUnit['status'];
        skipExamScore?: number;
        lastAssessmentDate?: string;
        localResourcesCount: number;
        lastUpdatedDate?: string;
      }>
    >(STORAGE_KEYS.units, []);
    if (Array.isArray(savedUnits) && savedUnits.length > 0) {
      const byId = new Map(savedUnits.map((item) => [item.id, item]));
      setCurriculumUnits(
        initialCurriculumUnits.map((unit) => {
          const match = byId.get(unit.id);
          return match
            ? {
                ...unit,
                status: match.status,
                skipExamScore: match.skipExamScore,
                lastAssessmentDate: match.lastAssessmentDate,
                localResourcesCount: match.localResourcesCount,
                lastUpdatedDate: match.lastUpdatedDate ?? unit.lastUpdatedDate
              }
            : unit;
        })
      );
    } else {
      setCurriculumUnits(initialCurriculumUnits);
    }

    const savedExams = loadJsonState<
      Array<{ id: string; isCompleted: boolean; scoreAwarded?: number }>
    >(STORAGE_KEYS.exams, []);
    if (Array.isArray(savedExams) && savedExams.length > 0) {
      const byId = new Map(savedExams.map((item) => [item.id, item]));
      setMonthlyExams(
        initialMonthlyExams.map((exam) => {
          const match = byId.get(exam.id);
          return match
            ? { ...exam, isCompleted: match.isCompleted, scoreAwarded: match.scoreAwarded }
            : exam;
        })
      );
    } else {
      setMonthlyExams(initialMonthlyExams);
    }

    setIsOnboardingDone(isOnboardingCompleted());
    setOnboardingProfile(loadOnboardingProfile());
    setCoachingPlan(loadSmartCoachingPlan());

    setDataRevision((prev) => prev + 1);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('thanaweya-backup-restored'));
    }
  };

  // Register PWA Service Worker (production web runtime only, skipped in dev/preview & Electron desktop)
  React.useEffect(() => {
    if (
      import.meta.env.PROD &&
      !nativeDesktop.isNativeDesktop &&
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service worker registration failed:', err);
      });
    }
  }, []);

  React.useEffect(() => {
    // Initial Supabase Auth session bootstrap (No screen flicker)
    authService.getInitialSession().then(({ user: authUser }) => {
      if (authUser) {
        setUser(authUser);
        setVerifiedAdmin(authUser.role === 'admin');
      }
    }).catch(() => {
      // offline fallback
    }).finally(() => {
      setIsCheckingSession(false);
    });

    // Subscribe to session transitions (reset to default profile on sign-out)
    const unsubAuth = authService.onAuthStateChange((authUser) => {
      if (authUser) {
        setUser(authUser);
        setVerifiedAdmin(authUser.role === 'admin');
      } else {
        setUser(initialUser);
        setVerifiedAdmin(false);
      }
    });

    // Start Local-First Hybrid Sync background worker & initial store hydration
    const stopSyncWorker = hybridSyncService.startBackgroundWorker(45_000);
    void studyPersistenceService
      .hydrateFromStore()
      .then(() => hybridSyncService.syncNow())
      .catch(() => {});

    return () => {
      unsubAuth();
      stopSyncWorker();
    };
  }, []);

  React.useEffect(() => {
    // First run auto-open (Desktop Electron only): if Gemini API key not configured, guide student to settings
    if (!nativeDesktop.isNativeDesktop) return;
    nativeDesktop.getApiKeyStatus().then((status) => {
      if (!status.isConfigured) {
        setIsApiKeyModalOpen(true);
      }
    }).catch(() => {});
  }, []);

  // Global Windows Desktop Keyboard Shortcuts (Ctrl+P, Ctrl+F, Ctrl+,, Esc)
  React.useEffect(() => {
    const triggerEscape = () => {
      setIsDocumentExportModalOpen(false);
      setIsDiagnosticsModalOpen(false);
      setIsApiKeyModalOpen(false);
      setActiveVideoModal(null);
      setIsBreakModalOpen(false);
      setIsAuthModalOpen(false);
      setIsOfflineSyncModalOpen(false);
      setIsOnboardingModalOpen(false);
      window.dispatchEvent(new CustomEvent('close-all-modals'));
    };

    const triggerPrint = () => {
      if (activeService === 'concepts_booklet') {
        window.dispatchEvent(new CustomEvent('open-booklet-print-modal'));
      } else {
        const docMapping: Record<string, string> = {
          planner: 'doc_schedule_a4',
          research_notebook: 'doc_exam_essentials_a4',
          curriculum: 'doc_calc_a4',
          skip_exam: 'doc_calc_a4',
          monthly_exams: 'doc_exam_essentials_a4',
          heatmap: 'doc_exam_essentials_a4',
          essay_grader: 'doc_essay_rubric_a4',
          grapher: 'doc_calc_a4',
          library: 'doc_calc_a4',
          coding_buddy: 'doc_coding_a4',
          whatsapp_hub: 'doc_schedule_a4',
          tutor: 'doc_exam_essentials_a4',
          progress: 'doc_schedule_a4',
          admin: 'doc_exam_essentials_a4'
        };
        setSelectedExportDocId(docMapping[activeService] || 'doc_calc_a4');
        setIsDocumentExportModalOpen(true);
      }
    };

    const triggerSearch = () => {
      const searchInput = document.querySelector<HTMLInputElement>(
        '#contextual-search-input, [data-search-input="true"]'
      );
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      } else {
        setActiveService('library');
        setTimeout(() => {
          const input = document.querySelector<HTMLInputElement>(
            '#contextual-search-input, [data-search-input="true"]'
          );
          if (input) {
            input.focus();
            input.select();
          }
        }, 150);
      }
    };

    const triggerSettings = () => {
      setIsApiKeyModalOpen(true);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Esc: Closes any open modal dialog
      if (e.key === 'Escape') {
        triggerEscape();
        return;
      }

      // 2. Ctrl + P: Triggers BookletPrintModal or direct PDF export for current view
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        triggerPrint();
        return;
      }

      // 3. Ctrl + F: Focuses contextual search bar across subject libraries
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        triggerSearch();
        return;
      }

      // 4. Ctrl + ,: Opens Gemini API & Model Settings Modal
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        triggerSettings();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // Bind native desktop IPC events when running inside Electron
    const unsubPrint = nativeDesktop.onShortcut('print', triggerPrint);
    const unsubSearch = nativeDesktop.onShortcut('search', triggerSearch);
    const unsubEscape = nativeDesktop.onShortcut('escape', triggerEscape);
    const unsubSettings = nativeDesktop.onShortcut('settings', triggerSettings);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      unsubPrint();
      unsubSearch();
      unsubEscape();
      unsubSettings();
    };
  }, [activeService]);

  const pendingScoutCount = scoutedResources.filter((r) => r.status === 'pending').length;

  if (isCheckingSession) {
    return <SplashLoader />;
  }

  const handleOnboardingComplete = (result: {
    profile: OnboardingProfile;
    schedule: DailyScheduleSlot[];
    coachingPlan: SmartCoachingPlan;
  }) => {
    saveOnboardingResult(result.profile, result.coachingPlan);
    setOnboardingProfile(result.profile);
    setCoachingPlan(result.coachingPlan);
    handleUpdateSchedule(result.schedule);
    setIsOnboardingDone(true);
    setIsOnboardingModalOpen(false);
    setActiveService('planner');
  };

  const handleOnboardingSkip = () => {
    skipOnboardingWithDefaults();
    setIsOnboardingDone(true);
  };

  if (!isOnboardingDone) {
    return (
      <Suspense fallback={<div role="status" aria-live="polite" className="p-8 text-center text-slate-500">جارٍ التحميل...</div>}>
        <OnboardingWizardView
          initialStage="welcome"
          initialProfile={onboardingProfile}
          onComplete={handleOnboardingComplete}
          onSkip={handleOnboardingSkip}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#dce4ee] text-slate-950 flex flex-col font-sans" dir="rtl">
      {/* Top Navbar */}
      <Navbar
        user={user}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onSwitchRole={handleSwitchRole}
        activeTab={activeService}
        onOpenPracticeHub={() => setActiveService('practice_hub')}
        onOpenDiagnostics={() => setIsDiagnosticsModalOpen(true)}
        onOpenApiKeySettings={() => setIsApiKeyModalOpen(true)}
        onOpenDocumentExport={() => {
          setSelectedExportDocId(undefined);
          setIsDocumentExportModalOpen(true);
        }}
      />

      {/* Main Workspace: Sidebar + Single Active Service Canvas */}
      <div className="flex flex-1 overflow-hidden">
        {/* Collapsible Services Sidebar */}
        <SidebarNav
          activeService={activeService}
          isSpeedDrillActive={activeService === 'monthly_exams' && examsInitialMode === 'speed_drills'}
          onSelectService={(srv) => {
            if (srv === 'monthly_exams') setExamsInitialMode('monthly');
            setActiveService(srv);
          }}
          onSelectSpeedDrills={() => {
            setExamsInitialMode('speed_drills');
            setActiveService('monthly_exams');
          }}
          onOpenStudentAccount={() => setIsAuthModalOpen(true)}
          onOpenApiKeySecurity={() => setIsApiKeyModalOpen(true)}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          userRole={user.role}
          pendingScoutCount={pendingScoutCount}
          onOpenOfflineSync={() => setIsOfflineSyncModalOpen(true)}
          onOpenDiagnostics={() => setIsDiagnosticsModalOpen(true)}
          onOpenDocumentExport={() => {
            setSelectedExportDocId(undefined);
            setIsDocumentExportModalOpen(true);
          }}
        />

        {/* Focused Main Stage: ONLY THE ACTIVE SERVICE IS DISPLAYED */}
        <main className="flex-1 min-w-0 p-4 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full transition-all">
          <Suspense fallback={<div role="status" aria-live="polite" className="p-8 text-center text-slate-500">جارٍ تحميل القسم...</div>}>
          {/* SERVICE 1: DAILY STUDY PLANNER */}
          {activeService === 'planner' && (
            <DailyPlannerView
              schedule={schedule}
              onUpdateSchedule={handleUpdateSchedule}
              onSelectSlotForTutor={handleSelectSlotForTutor}
              onOpenBreakGuide={() => setIsBreakModalOpen(true)}
              coachingPlan={coachingPlan}
              reminderPreferences={onboardingProfile.reminders}
              onEditOnboarding={() => setIsOnboardingModalOpen(true)}
            />
          )}

          {/* SERVICE 1.5: PRACTICE LOOP, MISTAKE NOTEBOOK & SPACED REPETITION */}
          {activeService === 'practice_hub' && (
            <PracticeAndMistakesView
              key={`practice-${dataRevision}`}
              units={curriculumUnits}
              exams={getReviewedExamsForStudent(monthlyExams)}
              onOpenSmartMistakeExam={() => {
                setExamsInitialMode('smart_mistakes');
                setActiveService('monthly_exams');
              }}
              onOpenConceptCard={(conceptId) => {
                setFocusedConceptId(conceptId);
                setActiveService('concepts_booklet');
              }}
              onOpenResearchNotebook={() => {
                setNotebookInitialTab('flashcards_notebook');
                setActiveService('research_notebook');
              }}
              onOpenSpeedDrills={() => {
                setExamsInitialMode('speed_drills');
                setActiveService('monthly_exams');
              }}
            />
          )}

          {/* SERVICE 2: FULL CURRICULUM & PRACTICE QUESTIONS */}
          {activeService === 'curriculum' && (
            <FullCurriculumExplorer
              units={getReviewedUnitsForStudent(curriculumUnits)}
              onOpenSkipExam={handleOpenSkipExam}
              onUpdateUnitResources={handleUpdateUnitResources}
            />
          )}

          {/* SERVICE 3: SKIP DIAGNOSTIC EXAM ENGINE */}
          {activeService === 'skip_exam' && (
            <SkipExamEngine
              units={getReviewedUnitsForStudent(curriculumUnits)}
              initialSelectedUnit={targetSkipUnit}
              onConfirmSkipUnit={handleConfirmSkipUnit}
              onNavigateToSchedule={() => setActiveService('planner')}
            />
          )}

          {/* SERVICE 4: MONTHLY & MILESTONE EXAMS */}
          {activeService === 'monthly_exams' && (
            <MonthlyExamsView
              key={`exams-${dataRevision}`}
              exams={getReviewedExamsForStudent(monthlyExams)}
              units={getReviewedUnitsForStudent(curriculumUnits)}
              initialMode={examsInitialMode}
              onCompleteExam={handleCompleteMonthlyExam}
              onNavigateToPractice={() => setActiveService('practice_hub')}
            />
          )}

          {/* SERVICE 4.5: HEATMAP ANALYTICS & PREDICTIVE ASSESSMENT ENGINE */}
          {activeService === 'heatmap' && (
            <HeatmapAnalyticsView
              key={`heatmap-${dataRevision}`}
              curriculumUnits={curriculumUnits}
              monthlyExams={monthlyExams}
              onTargetTopicForStudy={handleTargetTopicForStudy}
            />
          )}

          {/* SERVICE 4.6: OFFICIAL MINISTRY CONCEPT BOOKLET (كتيب المفاهيم الرسمي) */}
          {activeService === 'concepts_booklet' && (
            <OfficialConceptBookletView
              key={`booklet-${dataRevision}`}
              initialFocusedConceptId={focusedConceptId}
              onConsumeFocusedConcept={() => setFocusedConceptId(null)}
            />
          )}

          {/* SERVICE 4.6b: SMART RESEARCH ASSISTANT & GEMINI NOTEBOOK FLASHCARDS */}
          {activeService === 'research_notebook' && (
            <ResearchNotebookAssistantView
              key={`notebook-${dataRevision}`}
              initialTab={notebookInitialTab}
              onOpenApiKeySettings={() => setIsApiKeyModalOpen(true)}
            />
          )}

          {/* SERVICE 4.7: HANDWRITTEN ESSAY VISION GRADER (مصحح المقالي وخط اليد) */}
          {activeService === 'essay_grader' && (
            <HandwrittenEssayGraderView key={`essay-${dataRevision}`} />
          )}

          {/* SERVICE 4.8: INTERACTIVE MATH & PHYSICS CANVAS (الراسم الهندسي والبياني) */}
          {activeService === 'grapher' && (
            <InteractiveGrapherView />
          )}

          {/* SERVICE 5: MULTIMEDIA & PRINTABLE A4 SHEETS */}
          {activeService === 'library' && (
            <SubjectLibraryView
              items={libraryItems}
              onOpenVideo={(item) => setActiveVideoModal(item)}
              onOpenDiagnostics={() => setIsDiagnosticsModalOpen(true)}
              onOpenDocumentExport={(code) => {
                setSelectedExportDocId(code ? `doc_${code.toLowerCase().slice(0, 4)}_a4` : undefined);
                setIsDocumentExportModalOpen(true);
              }}
            />
          )}

          {/* SERVICE 5.5: EDUTAINMENT CODING BUDDY & TRICKS ASSISTANT */}
          {activeService === 'coding_buddy' && (
            <CodingBuddyAssistantView
              onNavigateToService={(service) => setActiveService(service)}
            />
          )}

          {/* SERVICE 5.8: WHATSAPP EDUCATIONAL HUB & DOWNLOADED MEDIA LIBRARY */}
          {activeService === 'whatsapp_hub' && (
            <WhatsAppEducationalHubView
              onAddToDailySchedule={handleAddToDailySchedule}
              onOpenDocumentExport={(code) => {
                setSelectedExportDocId(code ? `doc_${code.toLowerCase().slice(0, 4)}_a4` : 'doc_schedule_a4');
                setIsDocumentExportModalOpen(true);
              }}
            />
          )}

          {/* SERVICE 6: AI TUTOR WITH EXAM ESSENTIALS */}
          {activeService === 'tutor' && (
            <AiTutorScheduleView
              activeSlot={activeSlotForTutor}
              examEssentials={initialExamEssentials}
              onOpenBreakGuide={() => setIsBreakModalOpen(true)}
            />
          )}

          {/* SERVICE 7: PROGRESS & DISCIPLINE TRACKER */}
          {activeService === 'progress' && (
            <ProgressDisciplineView
              progressList={subjectProgressList}
              metrics={disciplineMetrics}
              onUpdateSubjectProgress={handleUpdateSubjectProgress}
            />
          )}

          {/* SERVICE 8: ADMIN & AI SCOUT SUPERVISOR CONTROL */}
          {activeService === 'admin' && (
            <AdminPanel
              scoutedResources={scoutedResources}
              onApproveResource={handleApproveResource}
              onRejectResource={handleRejectResource}
              onAddNewLibraryItem={handleAddNewLibraryItem}
              userRole={user.role}
            />
          )}
          </Suspense>
        </main>
      </div>

      <Suspense fallback={null}>
      {/* Resilient Media Modal with Multi-tier Fallbacks (Direct Video, YouTube Embed, Audio & Interactive Capsules) */}
      {activeVideoModal && (
        <ResilientMediaModal
          item={activeVideoModal}
          onClose={() => setActiveVideoModal(null)}
          onOpenDocumentExport={(code) => {
            setSelectedExportDocId(code ? `doc_${code.toLowerCase().slice(0, 4)}_a4` : undefined);
            setIsDocumentExportModalOpen(true);
          }}
        />
      )}

      {/* Universal Document Export & Standardized A4 Print Suite */}
      {isDocumentExportModalOpen && (
        <UniversalDocumentExportModal
          isOpen={isDocumentExportModalOpen}
          onClose={() => setIsDocumentExportModalOpen(false)}
          defaultDocumentId={selectedExportDocId}
        />
      )}

      {/* Services Health & Live Diagnostics Test Suite */}
      {isDiagnosticsModalOpen && (
        <ServiceDiagnosticsModal
          isOpen={isDiagnosticsModalOpen}
          onClose={() => setIsDiagnosticsModalOpen(false)}
          onOpenDocumentExport={() => setIsDocumentExportModalOpen(true)}
        />
      )}

      {/* Secure Gemini API Key Settings Modal (Windows DPAPI) */}
      {isApiKeyModalOpen && (
        <SecureApiKeyModal
          isOpen={isApiKeyModalOpen}
          onClose={() => setIsApiKeyModalOpen(false)}
          onBackupRestored={handleBackupRestored}
        />
      )}

      {/* Break Motivation Modal */}
      {isBreakModalOpen && (
        <BreakMotivationModal
          isOpen={isBreakModalOpen}
          onClose={() => setIsBreakModalOpen(false)}
        />
      )}

      {/* User Auth & Profile Modal */}
      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          currentUser={user}
          onUpdateUser={(updated) => {
            setUser(updated);
            if (updated.role === 'admin') {
              setVerifiedAdmin(true);
            } else if (updated.id === initialUser.id) {
              setVerifiedAdmin(false);
            }
          }}
          onBackupRestored={handleBackupRestored}
          onOpenOnboardingWizard={() => setIsOnboardingModalOpen(true)}
        />
      )}

      {/* Re-openable Onboarding & Smart Schedule Generator Modal */}
      {isOnboardingModalOpen && (
        <Suspense fallback={null}>
          <OnboardingWizardView
            isModal
            initialStage="wizard"
            initialProfile={onboardingProfile}
            onComplete={handleOnboardingComplete}
            onCancel={() => setIsOnboardingModalOpen(false)}
          />
        </Suspense>
      )}

      {/* Offline Storage & PWA Sync Modal */}
      {isOfflineSyncModalOpen && (
        <OfflineSyncModal
          isOpen={isOfflineSyncModalOpen}
          onClose={() => setIsOfflineSyncModalOpen(false)}
          cachedResourcesCount={libraryItems.length}
        />
      )}
      </Suspense>
    </div>
  );
}
