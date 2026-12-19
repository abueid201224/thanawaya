export type EgyptianTrackId = 'sci_bio' | 'sci_math' | 'literary';

export interface TrackDefinition {
  id: EgyptianTrackId;
  nameAr: string;
  taglineAr: string;
  targetQuestionPool: number;
  coreSubjects: Array<{
    code: string;
    nameAr: string;
    unitsCount: number;
    mcqCount: number;
    essayCount: number;
    isBaccalaureate?: boolean;
  }>;
  sampleChallenge: {
    subjectAr: string;
    questionAr: string;
    options: Array<{ key: string; text: string }>;
    correctKey: string;
    explanationAr: string;
    sourceRefAr: string;
  };
}

export const EGYPTIAN_TRACKS_2026: TrackDefinition[] = [
  {
    id: 'sci_math',
    nameAr: 'علمي رياضة',
    taglineAr: 'تخصص الهندسة والرياضيات والفيزياء للنظام الجديد 2026/2027',
    targetQuestionPool: 9400,
    coreSubjects: [
      { code: 'CALC', nameAr: 'التفاضل والتكامل', unitsCount: 4, mcqCount: 1650, essayCount: 320 },
      { code: 'ALG', nameAr: 'الجبر والهندسة الفراغية', unitsCount: 4, mcqCount: 1580, essayCount: 290 },
      { code: 'STAT', nameAr: 'الاستاتيكا', unitsCount: 6, mcqCount: 1200, essayCount: 220 },
      { code: 'DYN', nameAr: 'الديناميكا', unitsCount: 4, mcqCount: 1250, essayCount: 240 },
      { code: 'PHY', nameAr: 'الفيزياء', unitsCount: 8, mcqCount: 1950, essayCount: 310 },
      { code: 'BAC_CS', nameAr: 'مواد البكالوريا (البرمجة وتحليل البيانات)', unitsCount: 4, mcqCount: 320, essayCount: 70, isBaccalaureate: true }
    ],
    sampleChallenge: {
      subjectAr: 'التفاضل والتكامل',
      questionAr: 'إذا كانت د(س) = س³ − ٣س² + ٤، فما هي القيمة العظمى المحلية للدالة على ح؟',
      options: [
        { key: 'a', text: '٤ عند س = ٠' },
        { key: 'b', text: '٠ عند س = ٢' },
        { key: 'c', text: '٢ عند س = ١' },
        { key: 'd', text: '−٢ عند س = −١' }
      ],
      correctKey: 'a',
      explanationAr: 'نشتق الدالة: د′(س) = ٣س² − ٦س = ٣س(س − ٢) = ٠ فتكون النقط الحرجة س = ٠، ٢. المشتقة الثانية د″(س) = ٦س − ٦، وعند س = ٠ تكون د″(٠) = −٦ < ٠ (عظمى محلية) وقيمتها د(٠) = ٤.',
      sourceRefAr: 'كتاب الوزارة — التفاضل والتكامل (الوحدة 3: سلوك الدالة)'
    }
  },
  {
    id: 'sci_bio',
    nameAr: 'علمي علوم',
    taglineAr: 'تخصص الطب والصيدلة والعلوم الحيوية والكيمياء والفيزياء',
    targetQuestionPool: 9200,
    coreSubjects: [
      { code: 'BIO', nameAr: 'الأحياء', unitsCount: 2, mcqCount: 2150, essayCount: 340 },
      { code: 'GEO', nameAr: 'علوم الأرض والجيولوجيا', unitsCount: 7, mcqCount: 1620, essayCount: 250 },
      { code: 'CHEM', nameAr: 'الكيمياء', unitsCount: 5, mcqCount: 2050, essayCount: 310 },
      { code: 'PHY', nameAr: 'الفيزياء', unitsCount: 8, mcqCount: 1850, essayCount: 290 },
      { code: 'BAC_MED', nameAr: 'مواد البكالوريا (الإحصاء الحيوي واللغات)', unitsCount: 4, mcqCount: 280, essayCount: 60, isBaccalaureate: true }
    ],
    sampleChallenge: {
      subjectAr: 'الأحياء',
      questionAr: 'أيٌّ مما يلي يُعد المسؤول الأساسي عن ربط خيوط الأكتين أثناء انقباض العضلة الهيكلية؟',
      options: [
        { key: 'a', text: 'الروابط المستعرضة الممتدة من خيوط الميوسين بمساعدة أيونات الكالسيوم و ATP' },
        { key: 'b', text: 'أيونات الصوديوم وحدها داخل الساركوبلازم' },
        { key: 'c', text: 'إنزيم الكولين إستيريز عند التشابك العصبي' },
        { key: 'd', text: 'خيوط التروبونين دون الحاجة لطاقة' }
      ],
      correctKey: 'a',
      explanationAr: 'طبقاً لنظرية الخيوط المنزلقة لهكسلي، تتحرر أيونات الكالسيوم لتكوين الروابط المستعرضة من خيوط الميوسين، ثم تعمل كمضخة تسحب مجموعات الأكتين باستخدام طاقة ATP.',
      sourceRefAr: 'كتاب الوزارة — الأحياء (الباب الأول: الحركة في الإنسان)'
    }
  },
  {
    id: 'literary',
    nameAr: 'أدبي',
    taglineAr: 'تخصص التاريخ والجغرافيا السياسية وعلم النفس والفلسفة',
    targetQuestionPool: 7800,
    coreSubjects: [
      { code: 'HIST', nameAr: 'التاريخ', unitsCount: 8, mcqCount: 1820, essayCount: 310 },
      { code: 'GEOG', nameAr: 'الجغرافيا السياسية', unitsCount: 4, mcqCount: 1550, essayCount: 280 },
      { code: 'PSY', nameAr: 'علم النفس والاجتماع', unitsCount: 6, mcqCount: 1620, essayCount: 270 },
      { code: 'PHIL', nameAr: 'الفلسفة والمنطق', unitsCount: 8, mcqCount: 1450, essayCount: 250 },
      { code: 'BAC_LANG', nameAr: 'مواد البكالوريا (المهارات واللغات والبحث)', unitsCount: 3, mcqCount: 200, essayCount: 50, isBaccalaureate: true }
    ],
    sampleChallenge: {
      subjectAr: 'الجغرافيا السياسية',
      questionAr: 'أيٌّ من المقومات الطبيعية التالية يُعزز من التماسك القومي وسهولة الاتصال بين أقاليم الدولة؟',
      options: [
        { key: 'a', text: 'الطابع السهلي للمناطق الداخلية' },
        { key: 'b', text: 'وجود سلاسل جبلية وعرة تفصل الأقاليم' },
        { key: 'c', text: 'تعدد الجيوب المعزولة داخل الدولة' },
        { key: 'd', text: 'الشكل الشريطي الطولي من الشمال للجنوب' }
      ],
      correctKey: 'a',
      explanationAr: 'الطابع السهلي يسهّل مد شبكات الطرق والمواصلات وتطوير الزراعة والاندماج الثقافي والاجتماعي بين سكان الدولة.',
      sourceRefAr: 'كتاب الوزارة — الجغرافيا السياسية (الوحدة 1: المقومات الطبيعية)'
    }
  }
];

export interface SchemaTableSummary {
  tableName: string;
  roleAr: string;
  keyColumns: string[];
  notesAr: string;
}

export const DATABASE_SCHEMA_TABLES: SchemaTableSummary[] = [
  {
    tableName: 'users',
    roleAr: 'حسابات الطلاب والمصادقة',
    keyColumns: ['id (UUID PK)', 'phone_e164 (+20...)', 'whatsapp_verified_at', 'track_id (FK)', 'display_name', 'xp_points', 'streak_days'],
    notesAr: 'رقم الموبايل المصري بصيغة E.164 فريد، مع تفعيل واتساب وربط تلقائي بالشعبة.'
  },
  {
    tableName: 'tracks & subjects',
    roleAr: 'الشعب والمواد الدراسية (2026/2027)',
    keyColumns: ['tracks.id (sci_math|sci_bio|literary)', 'subjects.code', 'subjects.is_baccalaureate', 'subjects.exam_weight_pct'],
    notesAr: 'يدعم المواد الأساسية ومواد البكالوريا الجديدة مع ربط مباشر بوزن كل مادة بالامتحان.'
  },
  {
    tableName: 'units & lessons',
    roleAr: 'خريطة الوحدات والدروس',
    keyColumns: ['id (UUID)', 'subject_id (FK)', 'unit_number', 'title_ar', 'learning_outcomes (JSONB)', 'official_pdf_page_range'],
    notesAr: 'يربط كل درس بصفحات كتاب الوزارة الرسمية ونواتج التعلم المعتمدة.'
  },
  {
    tableName: 'curriculum_chunks (RAG)',
    roleAr: 'مقاطع كتب الوزارة المتجهة (pgvector)',
    keyColumns: ['id', 'lesson_id (FK)', 'source_type (textbook|model_exam|concept_booklet)', 'page_number', 'content_ar', 'embedding vector(768)'],
    notesAr: 'فهرسة HNSW على عمود embedding لمنع أي إجابة خارج المنهج الرسمي وضمان الاستشهاد برقم الصفحة.'
  },
  {
    tableName: 'question_bank',
    roleAr: 'بنك الـ 26,000+ سؤال',
    keyColumns: ['id', 'track_id', 'lesson_id', 'question_type (mcq|essay)', 'difficulty (A|B|C)', 'stem_ar', 'options (JSONB)', 'correct_key', 'model_solution_ar'],
    notesAr: 'مصنف بالشعبة والمادة والوحدة ومستوى الصعوبة مع توثيق مصدر كل سؤال.'
  },
  {
    tableName: 'quiz_challenges & participants',
    roleAr: 'التحديات الجماعية ولوحة الصدارة',
    keyColumns: ['room_code (6 chars)', 'host_user_id', 'subject_id', 'status (waiting|live|finished)', 'score', 'avg_response_ms', 'weekly_rank'],
    notesAr: 'غرف تحدي لحظية (Realtime) تحسب الدقة وسرعة الإجابة وتغذي لوحة الصدارة الأسبوعية.'
  }
];

export const DATABASE_SCHEMA_SQL = `-- منصة زتونة التعليمية للثانوية العامة 2026/2027 (PostgreSQL + pgvector)
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE tracks (
  id TEXT PRIMARY KEY CHECK (id IN ('sci_bio', 'sci_math', 'literary')),
  name_ar TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2026/2027'
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 TEXT UNIQUE NOT NULL CHECK (phone_e164 ~ '^\\+201[0125][0-9]{8}$'),
  whatsapp_verified_at TIMESTAMPTZ,
  display_name TEXT NOT NULL,
  track_id TEXT REFERENCES tracks(id),
  governorate TEXT,
  xp_points INT NOT NULL DEFAULT 0,
  streak_days INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  consumed_at TIMESTAMPTZ
);

CREATE TABLE subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  is_baccalaureate BOOLEAN NOT NULL DEFAULT false,
  exam_weight_pct NUMERIC(5,2) NOT NULL DEFAULT 0
);

CREATE TABLE track_subjects (
  track_id TEXT REFERENCES tracks(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  PRIMARY KEY (track_id, subject_id)
);

CREATE TABLE lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  unit_number INT NOT NULL,
  lesson_number INT NOT NULL,
  title_ar TEXT NOT NULL,
  official_page_start INT,
  official_page_end INT
);

CREATE TABLE curriculum_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('textbook', 'model_exam', 'concept_booklet')),
  source_title_ar TEXT NOT NULL,
  page_number INT NOT NULL,
  content_ar TEXT NOT NULL,
  embedding vector(768) NOT NULL
);
CREATE INDEX idx_chunks_embedding ON curriculum_chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE question_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id TEXT REFERENCES tracks(id),
  subject_id UUID REFERENCES subjects(id),
  lesson_id UUID REFERENCES lessons(id),
  question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'essay')),
  difficulty CHAR(1) NOT NULL CHECK (difficulty IN ('A', 'B', 'C')),
  stem_ar TEXT NOT NULL,
  options_json JSONB,
  correct_key TEXT,
  model_solution_ar TEXT NOT NULL,
  official_source_ref TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_qbank_filter ON question_bank (track_id, subject_id, lesson_id, difficulty);

CREATE TABLE quiz_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code VARCHAR(8) UNIQUE NOT NULL,
  host_user_id UUID REFERENCES users(id),
  track_id TEXT REFERENCES tracks(id),
  subject_id UUID REFERENCES subjects(id),
  question_ids UUID[] NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'live', 'finished')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE challenge_participants (
  challenge_id UUID REFERENCES quiz_challenges(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  score INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  avg_response_ms INT NOT NULL DEFAULT 0,
  finished_at TIMESTAMPTZ,
  PRIMARY KEY (challenge_id, user_id)
);`;

export interface UserFlowStep {
  stepNumber: number;
  titleAr: string;
  screenNameAr: string;
  egyptianCopyAr: string;
  actionDetailsAr: string;
}

export const USER_FLOW_STEPS: UserFlowStep[] = [
  {
    stepNumber: 1,
    titleAr: 'الدخول برقم الموبايل المصري',
    screenNameAr: 'شاشة Auth المقسمة (Desktop Split)',
    egyptianCopyAr: '«الامتحان بكرة؟ رقم موبايلك إيه عشان نبدأ فوراً؟»',
    actionDetailsAr: 'إدخال الرقم مع رمز الدولة الثابت +20 والتحقق الفوري من صيغة شبكات مصر (010 / 011 / 012 / 015).'
  },
  {
    stepNumber: 2,
    titleAr: 'التفعيل عبر واتساب (OTP)',
    screenNameAr: 'شاشة تأكيد الكود (6 أرقام)',
    egyptianCopyAr: '«بعتنالك الكود على واتساب، اكتبه هنا ويلا بينا!»',
    actionDetailsAr: 'إرسال رمز تحقق مؤقت (صلاحية 5 دقائق + إعادة إرسال بعد 60 ثانية) مع حفظ هاش الكود فقط وتقليل محاولات التخمين.'
  },
  {
    stepNumber: 3,
    titleAr: 'اختيار الشعبة وتخصيص المنهج',
    screenNameAr: 'خطوة Track Onboarding',
    egyptianCopyAr: '«أنت في شعبة إيه يا بطل؟ عشان نجهزلك كتبك وبنك أسئلتك.»',
    actionDetailsAr: 'اختيار (علمي علوم / علمي رياضة / أدبي) مع ربط تلقائي بمواد 2026/2027 ومواد البكالوريا وبنك الـ 26 ألف سؤال.'
  },
  {
    stepNumber: 4,
    titleAr: 'الواجهة الرئيسية الهادئة',
    screenNameAr: 'لوحة المذاكرة الخضراء المريحة للعين',
    egyptianCopyAr: '«يلا نكمّل مكان ما وقفنا — عندك خطة اليوم جاهزة.»',
    actionDetailsAr: 'وصول بضغطة واحدة لمسارين: المعلم الذكي (RAG من كتب الوزارة) أو تحدي الأصدقاء الجماعي.'
  },
  {
    stepNumber: 5,
    titleAr: 'أول جلسة شرح أو تحدٍ جماعي',
    screenNameAr: 'RAG Tutor أو Multiplayer Room',
    egyptianCopyAr: '«اسألني أي سؤال في الدرس وهشرحلك من كتاب الوزارة، أو ابعت كود الغرفة لصاحبك!»',
    actionDetailsAr: 'في الشرح: استرجاع مقاطع الكتاب مع رقم الصفحة وحل خطوة بخطوة. في التحدي: أسئلة موقتة + لوحة صدارة فورية.'
  }
];

export interface TechStackLayer {
  layerAr: string;
  choiceAr: string;
  rationaleAr: string;
}

export const TECH_STACK_LAYERS: TechStackLayer[] = [
  {
    layerAr: 'تطبيق الويب (Web App)',
    choiceAr: 'React / Next.js + TypeScript + Tailwind CSS (RTL)',
    rationaleAr: 'دعم أصيل لـ RTL وتقسيم شاشة سطح المكتب، مع عرض معادلات KaTeX وأداء سريع على الاتصالات الضعيفة.'
  },
  {
    layerAr: 'تطبيق الموبايل (iOS & Android)',
    choiceAr: 'React Native (Expo) مع كود مشترك للخدمات والأنواع',
    rationaleAr: 'بناء نسخة واحدة لمتجري Google Play وApp Store مع إشعارات Push ودعم المذاكرة أوفلاين.'
  },
  {
    layerAr: 'قاعدة البيانات والمصادقة',
    choiceAr: 'PostgreSQL + pgvector + Redis (للمؤقتات والصدارة)',
    rationaleAr: 'فهرسة العلاقات وبنك الـ 26 ألف سؤال بجانب المتجهات في قاعدة واحدة، مع Redis لحساب لوحة الصدارة اللحظية.'
  },
  {
    layerAr: 'التفعيل عبر واتساب (OTP)',
    choiceAr: 'WhatsApp Business Cloud API (Authentication Template)',
    rationaleAr: 'معدل وصول أعلى وأرخص في مصر من رسائل SMS التقليدية مع تجربة موثوقة ومألوفة لطلاب الثانوية.'
  },
  {
    layerAr: 'التحديات اللحظية (Multiplayer)',
    choiceAr: 'WebSockets / Realtime Channels (Server-Authoritative)',
    rationaleAr: 'تزامن العداد التنازلي والأسئلة ومنع الغش بحساب الدرجات والسرعة على الخادم فقط.'
  },
  {
    layerAr: 'المساعد الذكي الموثق (RAG)',
    choiceAr: 'Grounded Interactions API + Multilingual Embeddings',
    rationaleAr: 'يحصر إجابات المعلم داخل المقاطع المسترجعة من كتب الوزارة فقط، ويرفض الإجابة أو ينبّه إن كان السؤال خارج المنهج.'
  }
];

export interface RagPipelineStage {
  stage: number;
  titleAr: string;
  descAr: string;
}

export const OFFICIAL_RAG_PIPELINE: RagPipelineStage[] = [
  {
    stage: 1,
    titleAr: 'تجميع المصادر الرسمية المعتمدة',
    descAr: 'استيراد ملفات PDF الرسمية لكتب وزارة التربية والتعليم المصرية 2026/2027، كتيب المفاهيم، والنماذج الاسترشادية لكل شعبة.'
  },
  {
    stage: 2,
    titleAr: 'استخراج النصوص العربية والمعادلات بدقة',
    descAr: 'تحويل الصفحات العربية والجداول والمعادلات الرياضية/العلمية إلى Markdown + LaTeX مع الحفاظ على رقم كل صفحة ووحدة.'
  },
  {
    stage: 3,
    titleAr: 'تقطيع دلالي مرتبط بالفهرس (Semantic Chunking)',
    descAr: 'تقسيم كل درس لمقاطع مركزة (300–500 كلمة) مع بيانات وصفية: الشعبة، المادة، الوحدة، الدرس، ونوع المصدر، ورقم الصفحة.'
  },
  {
    stage: 4,
    titleAr: 'التحويل لمتجهات والفهرسة الهجينة',
    descAr: 'تخزين التضمينات في pgvector (HNSW) مع دمج البحث الدلالي والبحث النصي الكامل (BM25/Arabic) لالتقاط المصطلحات والقوانين بدقة.'
  },
  {
    stage: 5,
    titleAr: 'التوليد المقيد مع الاستشهاد بالصفحة',
    descAr: 'يسترجع المعلم أعلى 5 مقاطع مطابقة فقط، ويبني الحل خطوة بخطوة باللهجة المصرية الودودة مع ذكر رقم الصفحة والدرس المرجعي، ويمنع التخمين خارج المنهج.'
  }
];
