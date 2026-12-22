import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

export const GEMINI_ASSISTANT_MODEL = 'gemini-4-hydrogen';
export const GEMINI_EMBEDDING_MODEL = 'gemini-embedding-2';

export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024; // 25MB max uploaded document
export const INLINE_DOCUMENT_THRESHOLD_BYTES = 14 * 1024 * 1024; // 14MB inline, Files API above
export const MAX_QUERY_MEDIA_BYTES = 10 * 1024 * 1024; // 10MB max image/audio search query

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
] as const;

export const ALLOWED_MULTIMODAL_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm'
] as const;

export type AllowedDocumentMime = (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number];
export type AllowedMultimodalMime = (typeof ALLOWED_MULTIMODAL_MIME_TYPES)[number];

export type AssistantSubjectCode =
  | 'ALL'
  | 'CALCULUS'
  | 'ALGEBRA'
  | 'SOLID_GEO'
  | 'STATICS'
  | 'DYNAMICS'
  | 'PHYSICS'
  | 'CHEMISTRY'
  | 'ARABIC'
  | 'ENGLISH'
  | 'LANGUAGES';

export interface TrustedPortalLink {
  id: string;
  titleAr: string;
  domain: string;
  url: string;
  accessType: 'direct_public' | 'login_required' | 'guided_portal';
  supportsDirectIndexing: boolean;
}

export interface SubjectTrustedResourceDirectory {
  subjectCode: AssistantSubjectCode;
  subjectNameAr: string;
  bookStatus: 'portal_available' | 'login_or_upload_recommended' | 'student_upload_required';
  availabilityNoteAr: string;
  missingResourcePromptAr: string;
  portals: TrustedPortalLink[];
}

export const TRUSTED_SUBJECT_SOURCES: SubjectTrustedResourceDirectory[] = [
  {
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    bookStatus: 'portal_available',
    availabilityNoteAr:
      'كتاب الوزارة والأداءات الأسبوعية والتقييمات الشهرية متاحة عبر بوابة التعليم الإلكتروني، ويمكنك رفع ملف PDF للكتاب أو مذكرتك هنا لتحليله فوراً.',
    missingResourcePromptAr:
      'في حال تعذر فتح رابط الكتاب مباشرة أو رغبت في تحليل ملزمة معينة في التفاضل والتكامل، يرجى رفع ملف PDF أو Word/PowerPoint هنا.',
    portals: [
      {
        id: 'calc_moe_books',
        titleAr: 'بوابة الكتب الدراسية — التفاضل والتكامل (3 ثانوي)',
        domain: 'studentbooks.moe.gov.eg',
        url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'calc_moe_assessments',
        titleAr: 'الأداءات والتقييمات الأسبوعية الرسمية — رياضيات بحتة',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'calc_ekb',
        titleAr: 'بنك المعرفة المصري (EKB) — مصادر التفاضل التفاعلية',
        domain: 'ekb.eg',
        url: 'https://www.ekb.eg/',
        accessType: 'login_required',
        supportsDirectIndexing: false
      }
    ]
  },
  {
    subjectCode: 'ALGEBRA',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    bookStatus: 'portal_available',
    availabilityNoteAr:
      'منهج الجبر والأعداد المركبة والمحددات والمصفوفات متاح عبر المكتبة الإلكترونية للوزارة مع إمكانية رفع ملخصاتك لتحويلها لفلاش كارد.',
    missingResourcePromptAr:
      'لتحليل مسائل الجبر والهندسة الفراغية من كتاب خارجي أو ملف اختبارات الوزارة، ارفع ملف PDF أو DOCX ليقوم المساعد بتلخيصه واستخراج القوانين.',
    portals: [
      {
        id: 'alg_ellibrary',
        titleAr: 'المكتبة الإلكترونية لكتب المرحلة الثانوية — الجبر والفراغية',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'alg_nagwa',
        titleAr: 'منصة نجوى التعليمية المعتمدة — شروحات وتدريبات الجبر',
        domain: 'nagwa.com',
        url: 'https://www.nagwa.com/ar/eg/',
        accessType: 'guided_portal',
        supportsDirectIndexing: true
      }
    ]
  },
  {
    subjectCode: 'SOLID_GEO',
    subjectNameAr: 'الهندسة الفراغية والمتجهات',
    bookStatus: 'login_or_upload_recommended',
    availabilityNoteAr:
      'بعض نماذج الرسوم الفراغية وبنوك الأسئلة التفاعلية على بنك المعرفة تتطلب تسجيل دخول الطالب، لذا يُنصح برفع ملف PDF عند الحاجة.',
    missingResourcePromptAr:
      'تنبيه: بعض شروحات الهندسة الفراغية التفاعلية محمية بتسجيل الدخول في EKB؛ يرجى رفع ملف الدرس (PDF / PPTX) لتوليد الملخص والفلاش كارد.',
    portals: [
      {
        id: 'geo_ellibrary',
        titleAr: 'بوابة الكتب الدراسية — الهندسة الفراغية',
        domain: 'studentbooks.moe.gov.eg',
        url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'geo_ekb',
        titleAr: 'بنك المعرفة المصري — نماذج المتجهات والمستقيمات',
        domain: 'ekb.eg',
        url: 'https://www.ekb.eg/',
        accessType: 'login_required',
        supportsDirectIndexing: false
      }
    ]
  },
  {
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    bookStatus: 'portal_available',
    availabilityNoteAr:
      'كتاب الرياضيات التطبيقية (الاستاتيكا) وتقييمات الوزارة الأسبوعية متاحة عبر البوابة الرسمية.',
    missingResourcePromptAr:
      'ارفع ملف PDF لمسائل الاستاتيكا (الاحتكاك، العزوم، الاتزان العام) لتحليل خطوات الحل وتوليد تدريبات وفلاش كارد.',
    portals: [
      {
        id: 'stat_ellibrary',
        titleAr: 'كتب المرحلة الثانوية — الرياضيات التطبيقية (الاستاتيكا)',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'stat_assessments',
        titleAr: 'التقييمات الأسبوعية والنماذج الاسترشادية — الاستاتيكا',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      }
    ]
  },
  {
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    bookStatus: 'portal_available',
    availabilityNoteAr:
      'موارد الديناميكا (الحركة في خط مستقيم، قوانين نيوتن، البكرات، الشغل والطاقة) متاحة عبر بوابة الكتب والتقييمات.',
    missingResourcePromptAr:
      'إذا كنت تذاكر من ملف مراجعة نهائية في الديناميكا (PDF أو Word)، ارفعه هنا لاستخلاص القوانين وبناء اختبارات مطابقة لمواصفات الوزارة.',
    portals: [
      {
        id: 'dyn_ellibrary',
        titleAr: 'المكتبة الإلكترونية — كتاب الديناميكا والنماذج الاسترشادية',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'dyn_nagwa',
        titleAr: 'شروحات وتدريبات الديناميكا — نجوى التعليمية',
        domain: 'nagwa.com',
        url: 'https://www.nagwa.com/ar/eg/',
        accessType: 'guided_portal',
        supportsDirectIndexing: true
      }
    ]
  },
  {
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    bookStatus: 'login_or_upload_recommended',
    availabilityNoteAr:
      'الكتاب المدرسي وكراسات التجارب العملية متاحة على بوابة الوزارة، بينما تتطلب وحدات المحاكاة المتقدمة تسجيل دخول على بنك المعرفة.',
    missingResourcePromptAr:
      'تنبيه: في حال عدم توفر ملف تجربة أو مذكرة فيزياء (دوائر كيرشوف / الحث / الفيزياء الحديثة) بصيغة مفتوحة، يرجى رفع ملف PDF أو PPTX لتحليله.',
    portals: [
      {
        id: 'phys_studentbooks',
        titleAr: 'بوابة الكتب الدراسية — الفيزياء للصف الثالث الثانوي',
        domain: 'studentbooks.moe.gov.eg',
        url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'phys_ekb',
        titleAr: 'بنك المعرفة المصري (EKB) — مصادر الفيزياء وبيرسون/ديسكفري',
        domain: 'ekb.eg',
        url: 'https://www.ekb.eg/',
        accessType: 'login_required',
        supportsDirectIndexing: false
      }
    ]
  },
  {
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    bookStatus: 'login_or_upload_recommended',
    availabilityNoteAr:
      'مصادر الكيمياء (العناصر الانتقالية، التحليل الكيميائي، الاتزان، الكيمياء الكهربية، العضوية) موزعة بين بوابة الكتب وبنك المعرفة.',
    missingResourcePromptAr:
      'تنبيه: قد تحتاج ملفات المعادلات وجداول الكيمياء التحليلية والعضوية (Excel / PDF) إلى رفع مباشر هنا ليتمكن المساعد من فهرستها وتحويلها لبطاقات مراجعة.',
    portals: [
      {
        id: 'chem_studentbooks',
        titleAr: 'بوابة الكتب الدراسية — الكيمياء للصف الثالث الثانوي',
        domain: 'studentbooks.moe.gov.eg',
        url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'chem_assessments',
        titleAr: 'الأداءات والتقييمات الأسبوعية — الكيمياء',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'chem_ekb',
        titleAr: 'بنك المعرفة المصري — الكيمياء التفاعلية',
        domain: 'ekb.eg',
        url: 'https://www.ekb.eg/',
        accessType: 'login_required',
        supportsDirectIndexing: false
      }
    ]
  },
  {
    subjectCode: 'LANGUAGES',
    subjectNameAr: 'اللغة العربية واللغة الإنجليزية',
    bookStatus: 'student_upload_required',
    availabilityNoteAr:
      'نصوص القراءة المتحررة والقصة ومذكرات النحو والقواعد (Grammar) غالباً ما تكون موزعة في ملازم مراجعة خاصة أو منصات مقيدة؛ يمكنك البحث في بوابة الوزارة ورفع ملفاتك مباشرة.',
    missingResourcePromptAr:
      'تنبيه هام للمواد اللغوية: لتوليد تدريبات نصوص متحررة أو قواعد نحو/Grammar أو فلاش كارد مفردات دقيقة، يُرجى رفع ملف الدرس (PDF أو Word) أو لصق النص المستهدف.',
    portals: [
      {
        id: 'lang_studentbooks',
        titleAr: 'بوابة الكتب الدراسية — اللغة العربية والإنجليزية',
        domain: 'studentbooks.moe.gov.eg',
        url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'lang_assessments',
        titleAr: 'التقييمات الأسبوعية الرسمية — اللغات',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      }
    ]
  },
  {
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    bookStatus: 'portal_available',
    availabilityNoteAr:
      'كتاب الوزارة والتقييمات الأسبوعية للغة العربية (النحو، الأدب، البلاغة، القصة، النصوص والقراءة المتحررة) متاحة عبر البوابة الرسمية 2026/2027.',
    missingResourcePromptAr:
      'لتحليل نص متحرر أو قصيدة أو مذكرة نحو متخصصة في اللغة العربية، ارفع ملف PDF أو Word هنا لتحويله لملخص وفلاش كارد.',
    portals: [
      {
        id: 'ar_studentbooks',
        titleAr: 'بوابة الكتب الدراسية — اللغة العربية (3 ثانوي)',
        domain: 'studentbooks.moe.gov.eg',
        url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'ar_assessments',
        titleAr: 'الأداءات والتقييمات الأسبوعية الرسمية — اللغة العربية',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'ar_ekb',
        titleAr: 'بنك المعرفة المصري (EKB) — مصادر اللغة العربية والأدب',
        domain: 'ekb.eg',
        url: 'https://www.ekb.eg/',
        accessType: 'login_required',
        supportsDirectIndexing: false
      }
    ]
  },
  {
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    bookStatus: 'portal_available',
    availabilityNoteAr:
      'منهج New Hello! للصف الثالث الثانوي (Units 1–6 وGreat Expectations) والتقييمات الرسمية متاحة عبر بوابة الكتب والمكتبة الإلكترونية.',
    missingResourcePromptAr:
      'لتوليد بطاقات مفردات أو تمارين Grammar/Translation أو تحليل فصل من رواية Great Expectations، ارفع ملف PDF/DOCX هنا.',
    portals: [
      {
        id: 'en_studentbooks',
        titleAr: 'بوابة الكتب الدراسية — New Hello! اللغة الإنجليزية',
        domain: 'studentbooks.moe.gov.eg',
        url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'en_assessments',
        titleAr: 'الأداءات والتقييمات الأسبوعية الرسمية — اللغة الإنجليزية',
        domain: 'ellibrary.moe.gov.eg',
        url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
        accessType: 'direct_public',
        supportsDirectIndexing: true
      },
      {
        id: 'en_nagwa',
        titleAr: 'منصة نجوى التعليمية — تدريبات وقواعد اللغة الإنجليزية',
        domain: 'nagwa.com',
        url: 'https://www.nagwa.com/ar/eg/',
        accessType: 'guided_portal',
        supportsDirectIndexing: true
      }
    ]
  }
];

export function createGeminiAssistantClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

export function getTrustedSourcesDirectory(
  subjectCode?: string
): SubjectTrustedResourceDirectory[] {
  if (!subjectCode || subjectCode === 'ALL') {
    return TRUSTED_SUBJECT_SOURCES;
  }
  const normalized = subjectCode.trim().toUpperCase();
  const matched = TRUSTED_SUBJECT_SOURCES.filter(
    (item) => item.subjectCode === normalized
  );
  return matched.length > 0 ? matched : TRUSTED_SUBJECT_SOURCES;
}

export function resolveAllowedDocumentMime(
  mimeType?: string,
  fileName?: string
): AllowedDocumentMime | null {
  const normalizedMime = (mimeType || '').trim().toLowerCase().split(';')[0];
  if (
    (ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(normalizedMime)
  ) {
    return normalizedMime as AllowedDocumentMime;
  }

  const ext = (fileName || '').trim().toLowerCase().split('.').pop();
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'docx') {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (ext === 'xlsx') {
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  }
  if (ext === 'pptx') {
    return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  }
  return null;
}

export function resolveAllowedMultimodalMime(
  mimeType?: string,
  fileName?: string
): AllowedMultimodalMime | null {
  const normalizedMime = (mimeType || '').trim().toLowerCase().split(';')[0];
  if (
    (ALLOWED_MULTIMODAL_MIME_TYPES as readonly string[]).includes(normalizedMime)
  ) {
    return normalizedMime as AllowedMultimodalMime;
  }

  const ext = (fileName || '').trim().toLowerCase().split('.').pop();
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'mp3') return 'audio/mpeg';
  if (ext === 'wav') return 'audio/wav';
  if (ext === 'ogg') return 'audio/ogg';
  if (ext === 'webm') return 'audio/webm';
  return null;
}

export function stripDataUrlPrefix(rawBase64: string): string {
  const idx = rawBase64.indexOf(',');
  if (rawBase64.startsWith('data:') && idx !== -1) {
    return rawBase64.slice(idx + 1).trim();
  }
  return rawBase64.trim();
}

export function estimateBase64ByteLength(cleanBase64: string): number {
  const trimmed = cleanBase64.replace(/\s+/g, '');
  if (!trimmed) return 0;
  const padding = trimmed.endsWith('==') ? 2 : trimmed.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((trimmed.length * 3) / 4) - padding);
}

const TRUSTED_PORTAL_DOMAIN_SUFFIXES = [
  '.moe.gov.eg',
  '.ekb.eg',
  '.nagwa.com',
  '.azhar.eg'
];

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  if (/^127\./.test(host)) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^169\.254\./.test(host)) return true;
  if (/^0\./.test(host)) return true;
  const m172 = /^172\.(\d{1,3})\./.exec(host);
  if (m172) {
    const secondOctet = Number(m172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }
  if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
    return true;
  }
  return false;
}

export function isSafeTrustedEducationalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (isPrivateOrLocalHostname(host)) return false;
    return TRUSTED_PORTAL_DOMAIN_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

export function sanitizeDisplayFileName(fileName?: string): string {
  const base = (fileName || 'uploaded-document')
    .replace(/[/\\?%*:|"<>]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return base.slice(0, 120) || 'uploaded-document';
}

/**
 * Pure cosine similarity function in [-1, 1], clamped for numeric precision.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    const a = Number(vecA[i]);
    const b = Number(vecB[i]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }
  if (normA === 0 || normB === 0) return 0;
  const raw = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  return Math.max(-1, Math.min(1, raw));
}

export interface SearchableCorpusItem {
  id: string;
  title: string;
  subjectCode: string;
  sourceType: 'curriculum' | 'concept_card' | 'uploaded_doc' | 'official_source' | 'flashcard';
  text: string;
  metadata?: Record<string, string>;
}

export interface RankedSemanticMatch extends SearchableCorpusItem {
  similarity: number;
  matchPercent: number;
}

export function rankCorpusBySimilarity(
  queryEmbedding: number[],
  itemsWithEmbeddings: Array<{ item: SearchableCorpusItem; embedding: number[] }>,
  topK: number = 8
): RankedSemanticMatch[] {
  const safeTopK = Math.max(1, Math.min(25, Math.floor(topK)));
  return itemsWithEmbeddings
    .map(({ item, embedding }) => {
      const similarity = cosineSimilarity(queryEmbedding, embedding);
      const matchPercent = Math.max(0, Math.min(100, Math.round(similarity * 100)));
      return {
        ...item,
        similarity: Number(similarity.toFixed(4)),
        matchPercent
      };
    })
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, safeTopK);
}

// Bounded in-memory cache for unchanged corpus text embeddings
const textEmbeddingCache = new Map<string, number[]>();
const MAX_EMBEDDING_CACHE_ENTRIES = 300;

function getCacheKey(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function setCachedEmbedding(key: string, vector: number[]): void {
  if (textEmbeddingCache.size >= MAX_EMBEDDING_CACHE_ENTRIES) {
    const firstKey = textEmbeddingCache.keys().next().value;
    if (firstKey) textEmbeddingCache.delete(firstKey);
  }
  textEmbeddingCache.set(key, vector);
}

export function clearEmbeddingCacheForTests(): void {
  textEmbeddingCache.clear();
}

export interface SemanticSearchResult {
  matches: RankedSemanticMatch[];
  embeddingModel: string;
  corpusCount: number;
  cachedHits: number;
  queryMode: 'text' | 'multimodal' | 'hybrid';
}

export async function semanticSearchWithGemini(
  ai: GoogleGenAI,
  params: {
    queryText?: string;
    queryMediaBase64?: string;
    queryMediaMimeType?: AllowedMultimodalMime;
    items: SearchableCorpusItem[];
    topK?: number;
  }
): Promise<SemanticSearchResult> {
  const cleanQueryText = (params.queryText || '').trim();
  const hasMedia = Boolean(params.queryMediaBase64 && params.queryMediaMimeType);
  if (!cleanQueryText && !hasMedia) {
    throw new Error('QUERY_REQUIRED');
  }

  const boundedItems = params.items.slice(0, 60);
  if (boundedItems.length === 0) {
    return {
      matches: [],
      embeddingModel: GEMINI_EMBEDDING_MODEL,
      corpusCount: 0,
      cachedHits: 0,
      queryMode: hasMedia && cleanQueryText ? 'hybrid' : hasMedia ? 'multimodal' : 'text'
    };
  }

  // 1. Compute query embedding (supports text, image, audio, or hybrid parts)
  const queryParts: Array<string | { inlineData: { data: string; mimeType: string } }> = [];
  if (cleanQueryText) {
    queryParts.push(cleanQueryText);
  }
  if (hasMedia && params.queryMediaBase64 && params.queryMediaMimeType) {
    queryParts.push({
      inlineData: {
        data: stripDataUrlPrefix(params.queryMediaBase64),
        mimeType: params.queryMediaMimeType
      }
    });
  }

  const queryEmbedRes = await ai.models.embedContent({
    model: GEMINI_EMBEDDING_MODEL,
    contents: queryParts.length === 1 && typeof queryParts[0] === 'string' ? queryParts[0] : queryParts
  });

  const queryVector = queryEmbedRes.embeddings?.[0]?.values;
  if (!Array.isArray(queryVector) || queryVector.length === 0) {
    throw new Error('EMPTY_EMBEDDING_RESPONSE');
  }

  // 2. Resolve corpus item embeddings (with SHA-256 text caching)
  const itemVectors: Array<{ item: SearchableCorpusItem; embedding: number[] }> = new Array(boundedItems.length);
  const missingIndices: number[] = [];
  const missingTexts: string[] = [];
  let cachedHits = 0;

  boundedItems.forEach((item, idx) => {
    const normalizedText = `${item.title}\n${item.subjectCode}\n${item.text}`.slice(0, 2500);
    const cacheKey = getCacheKey(normalizedText);
    const cached = textEmbeddingCache.get(cacheKey);
    if (cached) {
      cachedHits += 1;
      itemVectors[idx] = { item, embedding: cached };
    } else {
      missingIndices.push(idx);
      missingTexts.push(normalizedText);
    }
  });

  // Batch embed uncached items in chunks of 20
  for (let start = 0; start < missingTexts.length; start += 20) {
    const batchTexts = missingTexts.slice(start, start + 20);
    const batchIndices = missingIndices.slice(start, start + 20);
    const batchRes = await ai.models.embedContent({
      model: GEMINI_EMBEDDING_MODEL,
      contents: batchTexts
    });

    const vectors = batchRes.embeddings || [];
    for (let i = 0; i < batchIndices.length; i++) {
      const targetIdx = batchIndices[i];
      const vec = vectors[i]?.values || [];
      if (vec.length > 0) {
        setCachedEmbedding(getCacheKey(batchTexts[i]), vec);
      }
      itemVectors[targetIdx] = {
        item: boundedItems[targetIdx],
        embedding: vec
      };
    }
  }

  const matches = rankCorpusBySimilarity(queryVector, itemVectors, params.topK ?? 8);
  return {
    matches,
    embeddingModel: GEMINI_EMBEDDING_MODEL,
    corpusCount: boundedItems.length,
    cachedHits,
    queryMode: hasMedia && cleanQueryText ? 'hybrid' : hasMedia ? 'multimodal' : 'text'
  };
}

export interface DocumentAnalysisResult {
  fileName: string;
  mimeType: AllowedDocumentMime;
  subjectCode: string;
  summaryPoints: string[];
  structuredEntities: Array<{ label: string; value: string; category: string }>;
  extractedFormulas: Array<{ title: string; latex: string; note: string }>;
  qaAnswer: string;
  suggestedTopics: string[];
  missingContextAlert?: string;
}

const DOCUMENT_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    summaryPoints: {
      type: 'array',
      items: { type: 'string' },
      description: 'أهم نقاط الملخص من المستند باللغة العربية الفصحى الواضحة'
    },
    structuredEntities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          value: { type: 'string' },
          category: { type: 'string' }
        },
        required: ['label', 'value', 'category']
      },
      description: 'البيانات المنظمة والتعريفات والثوابت المستخرجة من الملف (PDF/Word/Excel/PowerPoint)'
    },
    extractedFormulas: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          latex: { type: 'string' },
          note: { type: 'string' }
        },
        required: ['title', 'latex', 'note']
      },
      description: 'القوانين والمعادلات المستخلصة بصيغة LaTeX صحيحة دون علامات $ خارجية'
    },
    qaAnswer: {
      type: 'string',
      description: 'إجابة مباشرة وموثقة على سؤال الطالب اعتماداً على الملف المرفوع فقط'
    },
    suggestedTopics: {
      type: 'array',
      items: { type: 'string' },
      description: 'موضوعات المنهج المرتبطة بالمستند للتحويل إلى فلاش كارد أو اختبارات'
    },
    missingContextAlert: {
      type: 'string',
      description: 'تنبيه للطالب إذا كانت هناك صفحات ناقصة أو صورة غير واضحة أو جزء يحتاج ملفاً مكملاً'
    }
  },
  required: ['summaryPoints', 'structuredEntities', 'extractedFormulas', 'qaAnswer', 'suggestedTopics']
};

export async function analyzeDocumentWithGemini(
  ai: GoogleGenAI,
  params: {
    fileName: string;
    mimeType: AllowedDocumentMime;
    base64Data: string;
    subjectCode: string;
    subjectNameAr: string;
    question?: string;
    analysisMode?: 'summary' | 'structured' | 'qa' | 'full';
  }
): Promise<DocumentAnalysisResult> {
  const cleanBase64 = stripDataUrlPrefix(params.base64Data);
  const byteLength = estimateBase64ByteLength(cleanBase64);
  if (byteLength === 0) {
    throw new Error('EMPTY_DOCUMENT_DATA');
  }
  if (byteLength > MAX_DOCUMENT_BYTES) {
    throw new Error('DOCUMENT_TOO_LARGE');
  }

  const safeName = sanitizeDisplayFileName(params.fileName);
  const questionText = (params.question || '').trim();
  const mode = params.analysisMode || 'full';

  const modeInstruction =
    mode === 'summary'
      ? 'ركز على تلخيص أهم الأفكار والنقاط الأساسية للامتحان.'
      : mode === 'structured'
        ? 'ركز على استخراج الجداول والبيانات المنظمة والتعريفات والقوانين بدقة.'
        : mode === 'qa'
          ? 'أجب بدقة عن سؤال الطالب استناداً إلى محتوى المستند المرفق فقط مع ذكر الموضع أو الفكرة.'
          : 'نفذ تحليلاً شاملاً للمستند: ملخص مركز + بيانات منظمة + قوانين LaTeX + إجابة على أي سؤال مطروح.';

  const promptText = [
    `المادة الدراسية: ${params.subjectNameAr} (${params.subjectCode})`,
    `اسم الملف المرفق: ${safeName}`,
    `وضع التحليل المطلوب: ${modeInstruction}`,
    questionText
      ? `سؤال الطالب المحدد حول الملف: "${questionText}"`
      : 'اذكر في qaAnswer خلاصة توجيهية لكيفية استغلال هذا المستند في المراجعة لثانوية عامة 2026/2027.',
    'التزم بالدقة العلمية، واكتب المعادلات بصيغة LaTeX سليمة، وإذا كان الملف ناقصاً أو لا يحتوي على إجابة السؤال فنبّه الطالب بوضوح في missingContextAlert ولا تخترع معلومات من خارج الملف.'
  ].join('\n');

  let uploadedFileName: string | null = null;
  try {
    let documentBlock: Record<string, unknown>;
    if (byteLength > INLINE_DOCUMENT_THRESHOLD_BYTES) {
      const buffer = Buffer.from(cleanBase64, 'base64');
      const blob = new Blob([buffer], { type: params.mimeType });
      const uploaded = await ai.files.upload({
        file: blob,
        config: {
          mimeType: params.mimeType,
          displayName: safeName
        }
      });
      uploadedFileName = uploaded.name || null;
      documentBlock = {
        type: 'document',
        uri: uploaded.uri,
        mime_type: params.mimeType
      };
    } else {
      documentBlock = {
        type: 'document',
        data: cleanBase64,
        mime_type: params.mimeType
      };
    }

    const interaction = await ai.interactions.create({
      model: GEMINI_ASSISTANT_MODEL,
      system_instruction:
        'أنت خبير مناهج الثانوية العامة المصرية (2026/2027) ومتخصص في تحليل المستندات التعليمية (PDF, Word, Excel, PowerPoint). التزم بصيغة JSON المطلوبة بالضبط دون أي نص خارج JSON.',
      input: [
        { type: 'text', text: promptText },
        documentBlock as any
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: DOCUMENT_ANALYSIS_SCHEMA
      },
      store: false
    });

    const rawText = (interaction.output_text || '').trim();
    if (!rawText) {
      throw new Error('EMPTY_MODEL_RESPONSE');
    }

    const parsed = JSON.parse(rawText) as Partial<DocumentAnalysisResult>;
    return {
      fileName: safeName,
      mimeType: params.mimeType,
      subjectCode: params.subjectCode,
      summaryPoints: Array.isArray(parsed.summaryPoints) ? parsed.summaryPoints.map(String) : [],
      structuredEntities: Array.isArray(parsed.structuredEntities) ? parsed.structuredEntities : [],
      extractedFormulas: Array.isArray(parsed.extractedFormulas) ? parsed.extractedFormulas : [],
      qaAnswer: typeof parsed.qaAnswer === 'string' ? parsed.qaAnswer : '',
      suggestedTopics: Array.isArray(parsed.suggestedTopics) ? parsed.suggestedTopics.map(String) : [],
      missingContextAlert:
        typeof parsed.missingContextAlert === 'string' && parsed.missingContextAlert.trim()
          ? parsed.missingContextAlert.trim()
          : undefined
    };
  } finally {
    if (uploadedFileName) {
      try {
        await ai.files.delete({ name: uploadedFileName });
      } catch {
        // best-effort cleanup of temporary Gemini Files API asset
      }
    }
  }
}

export interface DiscoveredCitation {
  title: string;
  url: string;
  citedText?: string;
  isTrustedOfficial: boolean;
}

export interface DiscoverSourcesResult {
  subjectCode: string;
  subjectNameAr: string;
  query: string;
  answerMarkdown: string;
  citations: DiscoveredCitation[];
  missingResourceAlert?: string;
  requiresStudentUpload: boolean;
}

export function extractUrlCitationsFromInteraction(interaction: any): DiscoveredCitation[] {
  const seen = new Set<string>();
  const citations: DiscoveredCitation[] = [];

  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  for (const step of steps) {
    const blocks = Array.isArray(step?.content)
      ? step.content
      : Array.isArray(step?.outputs)
        ? step.outputs
        : [];
    for (const block of blocks) {
      const annotations = Array.isArray(block?.annotations) ? block.annotations : [];
      for (const ann of annotations) {
        if (ann?.type === 'url_citation' && typeof ann?.url === 'string' && ann.url.startsWith('http')) {
          const url = ann.url.trim();
          if (seen.has(url)) continue;
          seen.add(url);
          citations.push({
            title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : url,
            url,
            citedText: typeof ann.cited_text === 'string' ? ann.cited_text : undefined,
            isTrustedOfficial: isSafeTrustedEducationalUrl(url)
          });
        }
      }
    }
  }

  return citations;
}

export async function discoverOfficialSourcesWithGemini(
  ai: GoogleGenAI,
  params: {
    subjectCode: string;
    subjectNameAr: string;
    topicQuery: string;
    trustedUrlsToInspect?: string[];
  }
): Promise<DiscoverSourcesResult> {
  const safeUrls = (params.trustedUrlsToInspect || [])
    .filter((u) => typeof u === 'string' && isSafeTrustedEducationalUrl(u))
    .slice(0, 3);

  const directory = getTrustedSourcesDirectory(params.subjectCode)[0];

  const tools: Array<{ type: 'google_search' } | { type: 'url_context' }> = [
    { type: 'google_search' }
  ];
  if (safeUrls.length > 0) {
    tools.push({ type: 'url_context' });
  }

  const prompt = [
    `ابحث في المصادر التعليمية المصرية الرسمية والموثوقة (مثل: moe.gov.eg، studentbooks.moe.gov.eg، ellibrary.moe.gov.eg، ekb.eg، nagwa.com) عن:`,
    `المادة: ${params.subjectNameAr} (${params.subjectCode})`,
    `الموضوع / الدرس: ${params.topicQuery}`,
    safeUrls.length > 0 ? `الروابط الرسمية المراد فحص محتواها إن أمكن: ${safeUrls.join(' , ')}` : '',
    `المطلوب باللغة العربية:`,
    `1. تلخيص ما توفر من نواتج تعلم ومحاور رسمية من المصادر المعتمدة.`,
    `2. تحديد الروابط الرسمية المتاحة للطالب.`,
    `3. في نهاية الإجابة أضف سطراً يبدأ بـ "تنبيه الموارد:" يوضح بصراحة هل الكتاب/المورد قابل للوصول المباشر أم يتطلب من الطالب تسجيل دخول (مثل بنك المعرفة) أو رفع ملف PDF/Word خاص به لتحليله داخل المساعد.`
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: GEMINI_ASSISTANT_MODEL,
    system_instruction:
      'أنت باحث تربوي مصري متخصص في مناهج الثانوية العامة المصرية 2026/2027. استشهد فقط بالروابط الموثوقة التي تجدها عبر البحث ولا تخترع روابط غير موجودة. إذا كان المورد محمياً بتسجيل دخول أو غير متاح للتنزيل المباشر نبّه الطالب لرفع ملفه.',
    input: prompt,
    tools,
    store: false
  });

  const answerText = (interaction.output_text || '').trim();
  if (!answerText) {
    throw new Error('EMPTY_SEARCH_RESPONSE');
  }

  const citations = extractUrlCitationsFromInteraction(interaction);
  const hasTrustedCitation = citations.some((c) => c.isTrustedOfficial);
  const directoryNeedsUpload =
    directory?.bookStatus === 'student_upload_required' ||
    directory?.bookStatus === 'login_or_upload_recommended';

  const requiresStudentUpload = !hasTrustedCitation || directoryNeedsUpload;

  let missingResourceAlert: string | undefined;
  const alertMatch = answerText.match(/تنبيه الموارد[:：]\s*(.+)/);
  if (alertMatch && alertMatch[1]) {
    missingResourceAlert = alertMatch[1].trim();
  } else if (requiresStudentUpload && directory) {
    missingResourceAlert = directory.missingResourcePromptAr;
  }

  return {
    subjectCode: params.subjectCode,
    subjectNameAr: params.subjectNameAr,
    query: params.topicQuery,
    answerMarkdown: answerText,
    citations,
    missingResourceAlert,
    requiresStudentUpload
  };
}

export interface GeneratedFlashcardItem {
  id: string;
  subjectCode: string;
  subjectNameAr: string;
  topic: string;
  front: string;
  back: string;
  hint: string;
  formulaLatex?: string;
}

export interface StudyPackGenerationResult {
  subjectCode: string;
  subjectNameAr: string;
  topic: string;
  summary: {
    title: string;
    keyTakeaways: string[];
    examTraps: string[];
    formulas: Array<{ title: string; latex: string }>;
  };
  exercises: Array<{
    question: string;
    hint1: string;
    hint2: string;
    finalAnswer: string;
    difficulty: 'A' | 'B' | 'C';
  }>;
  quizQuestions: Array<{
    questionText: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    learningOutcome: string;
  }>;
  flashcards: GeneratedFlashcardItem[];
}

const STUDY_PACK_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        keyTakeaways: { type: 'array', items: { type: 'string' } },
        examTraps: { type: 'array', items: { type: 'string' } },
        formulas: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              latex: { type: 'string' }
            },
            required: ['title', 'latex']
          }
        }
      },
      required: ['title', 'keyTakeaways', 'examTraps', 'formulas']
    },
    exercises: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          hint1: { type: 'string' },
          hint2: { type: 'string' },
          finalAnswer: { type: 'string' },
          difficulty: { type: 'string', enum: ['A', 'B', 'C'] }
        },
        required: ['question', 'hint1', 'hint2', 'finalAnswer', 'difficulty']
      }
    },
    quizQuestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          questionText: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctIndex: { type: 'number' },
          explanation: { type: 'string' },
          learningOutcome: { type: 'string' }
        },
        required: ['questionText', 'options', 'correctIndex', 'explanation', 'learningOutcome']
      }
    },
    flashcards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          front: { type: 'string' },
          back: { type: 'string' },
          hint: { type: 'string' },
          formulaLatex: { type: 'string' }
        },
        required: ['front', 'back', 'hint']
      }
    }
  },
  required: ['summary', 'exercises', 'quizQuestions', 'flashcards']
};

export async function generateStudyPackWithGemini(
  ai: GoogleGenAI,
  params: {
    subjectCode: string;
    subjectNameAr: string;
    topic: string;
    sourceContext: string;
    flashcardsCount?: number;
    quizCount?: number;
    exercisesCount?: number;
  }
): Promise<StudyPackGenerationResult> {
  const flashcardsCount = Math.max(3, Math.min(12, params.flashcardsCount ?? 6));
  const quizCount = Math.max(2, Math.min(8, params.quizCount ?? 4));
  const exercisesCount = Math.max(2, Math.min(6, params.exercisesCount ?? 3));

  const prompt = [
    `أنت مستشار مناهج وواضع امتحانات الثانوية العامة المصرية 2026/2027 ومصمم بطاقات استذكار (Gemini Notebook Flashcards).`,
    `المادة: ${params.subjectNameAr} (${params.subjectCode})`,
    `الدرس / المحور: ${params.topic}`,
    `السياق / المصادر المستند إليها:`,
    params.sourceContext.slice(0, 12000),
    ``,
    `المطلوب إنتاجه وفق نواتج التعلم ومواصفات الورقة الامتحانية المصرية:`,
    `1) ملخص منظم (summary): العنوان، أهم النقاط الفهمية، فخاخ الامتحانات الشائعة (examTraps)، وأهم القوانين بصيغة LaTeX صحيحة.`,
    `2) ${exercisesCount} تدريبات موجّهة (exercises) بتدرج صعوبة (A فهم، B تطبيق، C مستويات عليا) مع تلميحين متدرجين (hint1, hint2) والحل النهائي.`,
    `3) ${quizCount} أسئلة اختيار من متعدد (quizQuestions) بأربعة بدائل لكل سؤال مع رقم الإجابة الصحيحة (0..3) وشرح سبب الاختيار وناتج التعلم المستهدف.`,
    `4) ${flashcardsCount} بطاقات فلاش كارد تعليمية (flashcards) بنمط جيمناي نوتبوك: سؤال/مفهوم مركز في الوجه (front)، إجابة دقيقة وموجزة في الظهر (back)، تلميح تذكر (hint)، وصيغة LaTeX عند الحاجة.`,
    `ملاحظة: ضع أي رمز أو معادلة رياضية داخل $...$ داخل النصوص العربية، واكتب formulaLatex بصيغة LaTeX نقية دون $.`
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: GEMINI_ASSISTANT_MODEL,
    system_instruction:
      'التزم بخبرة التوجيه التربوي المصري للثانوية العامة (التدرج المعرفي، تجنب الحفظ الأعمى، التركيز على أفكار امتحانات الدور الأول والثاني والنماذج الاسترشادية). أعد JSON مطابقاً للمخطط فقط.',
    input: prompt,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: STUDY_PACK_SCHEMA
    },
    store: false
  });

  const rawText = (interaction.output_text || '').trim();
  if (!rawText) {
    throw new Error('EMPTY_GENERATION_RESPONSE');
  }

  const parsed = JSON.parse(rawText) as Omit<
    StudyPackGenerationResult,
    'subjectCode' | 'subjectNameAr' | 'topic' | 'flashcards'
  > & {
    flashcards?: Array<{ front: string; back: string; hint: string; formulaLatex?: string }>;
  };

  const nowTs = Date.now();
  const flashcards: GeneratedFlashcardItem[] = (parsed.flashcards || []).map((card, index) => ({
    id: `fc_${nowTs}_${index}`,
    subjectCode: params.subjectCode,
    subjectNameAr: params.subjectNameAr,
    topic: params.topic,
    front: String(card.front || ''),
    back: String(card.back || ''),
    hint: String(card.hint || ''),
    formulaLatex:
      typeof card.formulaLatex === 'string' && card.formulaLatex.trim()
        ? card.formulaLatex.trim()
        : undefined
  }));

  return {
    subjectCode: params.subjectCode,
    subjectNameAr: params.subjectNameAr,
    topic: params.topic,
    summary: parsed.summary || {
      title: params.topic,
      keyTakeaways: [],
      examTraps: [],
      formulas: []
    },
    exercises: Array.isArray(parsed.exercises) ? parsed.exercises : [],
    quizQuestions: Array.isArray(parsed.quizQuestions)
      ? parsed.quizQuestions.map((q) => ({
          ...q,
          options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
          correctIndex:
            typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4
              ? q.correctIndex
              : 0
        }))
      : [],
    flashcards
  };
}

export function classifyGeminiRouteError(err: any): {
  status: number;
  code: string;
  error: string;
} {
  const rawMessage = String(err?.message || err || '');
  const lower = rawMessage.toLowerCase();

  if (lower === 'empty_document_data') {
    return { status: 400, code: 'EMPTY_DOCUMENT_DATA', error: 'بيانات الملف المرفق فارغة أو تالفة.' };
  }
  if (lower === 'document_too_large') {
    return {
      status: 413,
      code: 'DOCUMENT_TOO_LARGE',
      error: 'حجم الملف يتجاوز الحد المسموح (25 ميجابايت). يرجى ضغط الملف أو تقسيمه.'
    };
  }
  if (lower === 'query_required') {
    return {
      status: 400,
      code: 'QUERY_REQUIRED',
      error: 'يرجى إدخال نص بحث أو رفع صورة/مقطع صوتي للمطابقة الدلالية.'
    };
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      error: 'تم تجاوز حد الطلبات المسموح به حالياً. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.'
    };
  }
  if (lower.includes('timeout') || lower.includes('aborted') || lower.includes('etimedout')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      error: 'انتهت مهلة الاتصال بالخادم أثناء تحليل الملف. يرجى المحاولة بملف أصغر أو إعادة المحاولة.'
    };
  }
  if (lower.includes('api key') || lower.includes('401') || lower.includes('403')) {
    return {
      status: 401,
      code: 'INVALID_API_KEY',
      error: 'تعذر التحقق من صلاحية مفتاح Gemini API. يرجى مراجعة الإعدادات.'
    };
  }
  if (err instanceof SyntaxError) {
    return {
      status: 502,
      code: 'MALFORMED_MODEL_JSON',
      error: 'استجاب النموذج بصيغة غير منتظمة. يرجى إعادة المحاولة.'
    };
  }
  return {
    status: 502,
    code: 'ASSISTANT_UPSTREAM_ERROR',
    error: 'تعذر إتمام الطلب عبر خادم الذكاء الاصطناعي حالياً. يرجى المحاولة مرة أخرى.'
  };
}
