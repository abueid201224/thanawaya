import type { StorageBackend } from './studyPersistenceService';

export type SidebarGroupId = 'planning' | 'training' | 'references' | 'analytics_admin';

export type SidebarNavActionId =
  | 'planner'
  | 'practice_hub'
  | 'speed_drills'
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
  | 'admin'
  | 'diagnostics'
  | 'student_account'
  | 'api_key_security';

export interface SidebarGroupDefinition {
  id: SidebarGroupId;
  titleAr: string;
  subtitleAr: string;
  itemIds: SidebarNavActionId[];
}

export const SIDEBAR_GROUPS_STORAGE_KEY = 'thanaweya_sidebar_groups_v1';

export const SIDEBAR_GROUP_DEFINITIONS: SidebarGroupDefinition[] = [
  {
    id: 'planning',
    titleAr: 'التخطيط والجدولة',
    subtitleAr: 'اليوم الدراسي، الحصص، والتقدم',
    itemIds: ['planner', 'whatsapp_hub', 'progress']
  },
  {
    id: 'training',
    titleAr: 'التدريب والاختبارات',
    subtitleAr: 'سرعة 5د، ذكية، ودفتر الأخطاء',
    itemIds: ['practice_hub', 'speed_drills', 'skip_exam', 'monthly_exams', 'essay_grader']
  },
  {
    id: 'references',
    titleAr: 'المراجع والمفاهيم والذكاء الاصطناعي',
    subtitleAr: 'نوتبوك الفلاش كارد، الكتيب، والراسم',
    itemIds: ['research_notebook', 'concepts_booklet', 'curriculum', 'grapher', 'library', 'coding_buddy']
  },
  {
    id: 'analytics_admin',
    titleAr: 'التحليل والإدارة',
    subtitleAr: 'التحليلات، المشرف، والحساب',
    itemIds: ['heatmap', 'tutor', 'admin', 'diagnostics', 'student_account', 'api_key_security']
  }
];

export function findGroupForNavAction(actionId: SidebarNavActionId): SidebarGroupId {
  const match = SIDEBAR_GROUP_DEFINITIONS.find((group) =>
    group.itemIds.includes(actionId)
  );
  return match ? match.id : 'planning';
}

export function getDefaultSidebarGroupState(
  activeAction: SidebarNavActionId = 'planner'
): Record<SidebarGroupId, boolean> {
  const activeGroup = findGroupForNavAction(activeAction);
  return {
    planning: activeGroup === 'planning',
    training: activeGroup === 'training',
    references: activeGroup === 'references',
    analytics_admin: activeGroup === 'analytics_admin'
  };
}

export function loadSidebarGroupState(
  activeAction: SidebarNavActionId = 'planner',
  storage?: StorageBackend
): Record<SidebarGroupId, boolean> {
  const defaults = getDefaultSidebarGroupState(activeAction);
  const activeGroup = findGroupForNavAction(activeAction);

  const backend =
    storage ??
    (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage
      ? globalThis.localStorage
      : null);

  if (!backend) return defaults;

  try {
    const raw = backend.getItem(SIDEBAR_GROUPS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return defaults;
    }

    return {
      planning:
        activeGroup === 'planning'
          ? true
          : typeof parsed.planning === 'boolean'
            ? parsed.planning
            : defaults.planning,
      training:
        activeGroup === 'training'
          ? true
          : typeof parsed.training === 'boolean'
            ? parsed.training
            : defaults.training,
      references:
        activeGroup === 'references'
          ? true
          : typeof parsed.references === 'boolean'
            ? parsed.references
            : defaults.references,
      analytics_admin:
        activeGroup === 'analytics_admin'
          ? true
          : typeof parsed.analytics_admin === 'boolean'
            ? parsed.analytics_admin
            : defaults.analytics_admin
    };
  } catch {
    return defaults;
  }
}

export function saveSidebarGroupState(
  state: Record<SidebarGroupId, boolean>,
  storage?: StorageBackend
): void {
  const backend =
    storage ??
    (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage
      ? globalThis.localStorage
      : null);

  if (!backend) return;
  try {
    backend.setItem(SIDEBAR_GROUPS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
