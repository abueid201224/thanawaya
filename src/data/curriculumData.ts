import {
  DailyScheduleSlot,
  MultimediaLibraryItem,
  ExamEssential,
  SubjectProgress,
  DisciplineMetrics,
  BreakGuidance,
  ScoutedOfficialResource,
  UserProfile
} from '../types';

export const initialUser: UserProfile = {
  id: 'usr_student_local',
  name: 'طالب الثانوية العامة',
  email: '',
  role: 'student',
  seatingNumber: '—',
  school: 'مدرسة الثانوية العامة',
  governorate: 'القاهرة',
  targetFaculty: 'كلية الهندسة',
  dailyStreak: 0,
  disciplineScore: 0,
  preferredStudyHours: 6,
};

export const initialDailySchedule: DailyScheduleSlot[] = [
  {
    id: 'slot_1',
    timeStart: '15:30',
    timeEnd: '17:00',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    topic: 'تطبيقات القيم العظمى والصغرى والمعدلات الزمنية المرتبطة',
    slotType: 'study',
    priority: 'critical',
    isCompleted: true,
    aiPriorityReason: 'أولوية قصوى: هذا الدرس يشكل 14% من درجات ورقة التفاضل، ووردت منه مسألة مقالية في كل من 2022 و 2024 و 2025.',
    examEssentialKey: 'ess_calc_1'
  },
  {
    id: 'slot_2',
    timeStart: '17:00',
    timeEnd: '17:20',
    subjectCode: 'BREAK',
    subjectNameAr: 'استراحة وتجديد النشاط',
    topic: 'راحة بومودورو + تقنية الاسترجاع النشط الفوري (Active Recall)',
    slotType: 'break',
    priority: 'medium',
    isCompleted: true,
  },
  {
    id: 'slot_3',
    timeStart: '17:20',
    timeEnd: '18:45',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    topic: 'الاتزان العام وتطبيقات القضبان والسلالم المرتكزة على حائط أملس وأرض خشنة',
    slotType: 'practice',
    priority: 'high',
    isCompleted: false,
    aiPriorityReason: 'تدريب عملي: حل 6 مسائل وزارية متدرجة الصعوبة لتثبيت معادلات الاتزان وحساب العزوم.',
    examEssentialKey: 'ess_stat_1'
  },
  {
    id: 'slot_4',
    timeStart: '18:45',
    timeEnd: '19:30',
    subjectCode: 'BREAK',
    subjectNameAr: 'صلاة المغرب واستراحة عشاء وتحفيز ذهني',
    topic: 'تغذية صحية وشرب ماء وتمارين استرخاء وتنفس عميق',
    slotType: 'break',
    priority: 'medium',
    isCompleted: false,
  },
  {
    id: 'slot_5',
    timeStart: '19:30',
    timeEnd: '21:00',
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    topic: 'قوانين كيرشوف المعقدة وحساب التيارات في الدوائر ثلاثية الحلقات',
    slotType: 'study',
    priority: 'high',
    isCompleted: false,
    aiPriorityReason: 'فهم وتطبيق: ضرورة التدرب على استخدام الآلة الحاسبة لحل معادلات كيرشوف الثلاثية لتوفير الوقت.',
    examEssentialKey: 'ess_phys_1'
  },
  {
    id: 'slot_6',
    timeStart: '21:10',
    timeEnd: '22:15',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    topic: 'البكرات البسيطة والمصاعد وحركة جسمين على مستوى أملس وخشن',
    slotType: 'revision',
    priority: 'critical',
    isCompleted: false,
    aiPriorityReason: 'مراجعة ختامية سريعة: نقطة لا يخلو منها الامتحان الرسمي (مسألة بكرات ومصاعد مؤكدة).',
    examEssentialKey: 'ess_dyn_1'
  }
];

export const initialExamEssentials: ExamEssential[] = [
  {
    id: 'ess_calc_1',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    topic: 'المعدلات الزمنية المرتبطة وتطبيقات القيم العظمى والصغرى',
    importanceRating: 100,
    pastExamOccurrences: ['دور أول 2021', 'دور أول 2022', 'دور ثان 2023', 'دور أول 2024', 'تجريبي 2025'],
    coreConcept: 'عند إيجاد أكبر مساحة أو أصغر تكلفة، اجعل الدالة في متغير واحد فقط باستخدام العلاقة المساعدة، ثم ساوي المشتقة الأولى بالصفر (دَ(س) = 0)، وتأكد باختبار المشتقة الثانية أن دً(س) < 0 للعظمى و دً(س) > 0 للصغرى.',
    examTrapWarning: 'فخ شهير: ينسى الطالب التحقق من مجال المسألة الهندسي (س > 0 ومحدود بأبعاد الشكل)، مما يؤدي لاختيار نقطة حرجة خارج النطاق الفعلي!',
    sampleExamQuestion: 'نافذة على شكل مستطيل يعلوه نصف دائرة ينطبق قطرها على أحد أبعاده، فإذا كان محيط النافذة الكلي ٦ أمتار، أوجد أبعاد المستطيل التي تجعل مساحة سطح النافذة أكبر ما يمكن.',
    stepByStepSolution: '1. نفرض بعدي المستطيل 2س و ص، حيث نصف قطر الدائرة س.\n2. المحيط ح = 2ص + 2س + π س = 6 => ص = (6 - (2+π)س) / 2.\n3. المساحة م = مساحة المستطيل + مساحة نصف الدائرة = 2س ص + (1/2) π س².\n4. نعوض عن ص بدلالة س فتصبح م = 6س - (2 + π/2)س².\n5. نشتق بالنسبة لـ س: دم/دس = 6 - (4 + π)س = 0 => س = 6 / (4 + π) متر.\n6. نتحقق من أن د²م/دس² = -(4 + π) < 0، إذن المساحة عظمى مطلقة عند هذه الأبعاد.'
  },
  {
    id: 'ess_stat_1',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    topic: 'اتزان قضيب أو سلم منتظم مستند على حائط رأسي أملس وأرض أفقية خشنة',
    importanceRating: 98,
    pastExamOccurrences: ['دور أول 2021', 'دور ثان 2022', 'دور أول 2023', 'دور أول 2024'],
    coreConcept: 'شروط الاتزان العام: مجموع القوى الأفقية = 0 (س = 0)، مجموع القوى الرأسية = 0 (ص = 0)، ومجموع العزوم حول أي نقطة (يُفضل نقطة الاتصال مع الأرض لإلغاء رد الفعل وقوة الاحتكاك) = 0.',
    examTrapWarning: 'فخ شهير: عدم الانتباه لما إذا كان السلم "على وشك الانزلاق" (استخدام ح = م_س × ر) أو "متزناً فقط" (ح ≤ م_س × ر)، كما يخطئ الطلاب في إشارات العزوم بالنسبة لاتجاه دوران عقارب الساعة.',
    sampleExamQuestion: 'سلم منتظم وزنه ٢٠ ثقل كجم يستند بطرفه العلوي على حائط رأسي أملس وبطرفه السفلي على أرض أفقية خشنة معامل الاحتكاك بينها وبين السلم ٠٫٥. إذا كان السلم يميل بزاوية ٤٥° على الأفقي، أثبت أن رجلاً وزنه ٦٠ ث.كجم لا يمكنه الصعود لأعلى قمة السلم دون أن ينزلق.',
    stepByStepSolution: '1. رد الفعل عند الحائط الأملس ر_2 أفقي، ورد الفعل عند الأرض ر_1 رأسي لأعلى وقوة الاحتكاك ح أفقية للداخل.\n2. من الاتزان الرأسي: ر_1 = وزن السلم + وزن الرجل = 20 + 60 = 80 ث.كجم.\n3. أقصى قوة احتكاك سكوني نهائي: ح_س = م_س × ر_1 = 0.5 × 80 = 40 ث.كجم.\n4. بأخذ العزوم حول النقطة السفلية (أ): ر_2 × ل جا(45) - 20 × (ل/2) جتا(45) - 60 × ف جتا(45) = 0.\n5. عند وصول الرجل للقمة (ف = ل): ر_2 = 10 + 60 = 70 ث.كجم. ولكن من الاتزان الأفقي ر_2 = ح، فيلزم أن تكون ح = 70 ث.كجم وهي أكبر من ح_س (40)، إذن سينزلق السلم حتماً قبل الوصول للقمة.'
  },
  {
    id: 'ess_phys_1',
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    topic: 'قوانين كيرشوف وحساب القوة الدافعة الكهربية وفرق الجهد بين نقطتين',
    importanceRating: 95,
    pastExamOccurrences: ['دور أول 2021', 'دور ثان 2021', 'دور أول 2022', 'دور أول 2023', 'دور أول 2024'],
    coreConcept: 'القانون الأول (حفظ الشحنة): مجموع التيارات الداخلة = مجموع التيارات الخارجة عند أي عقدة. القانون الثاني (حفظ الطاقة): المجموع الجبري للقوى الدافعة الكهربية في أي مسار مغلق = المجموع الجبري لفروق الجهد (ΣVB = ΣIR).',
    examTrapWarning: 'فخ شهير: إهمال المقاومة الداخلية للبطارية (r)، أو الخلط في إشارة الجهد عند الانتقال بين نقطتين مفتوحتين (مسار مفتوح V_A - V_B).',
    sampleExamQuestion: 'في دائرة كيرشوف الموضحة، احسب فرق الجهد بين النقطتين أ و ب، والقدرة المستنفذة في الدائرة.',
    stepByStepSolution: '1. تطبيق قانون كيرشوف الأول عند العقدة الرئيسية: ت1 + ت2 = ت3.\n2. اختيار اتجاه دوران محدد لكل حلقة وكتابة معادلات الجهد بدقة.\n3. القدرة المستنفذة = مجموع القدرة المستهلكة في المقاومات الخارجية والداخلية (Σ I² R) + القدرة المستهلكة في شحن البطاريات التي في حالة شحن (I × VB).'
  },
  {
    id: 'ess_dyn_1',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    topic: 'حركة الأجسام على المستويات المائلة والمصاعد ومبدأ الشغل والطاقة',
    importanceRating: 96,
    pastExamOccurrences: ['دور أول 2022', 'دور أول 2023', 'دور ثان 2024'],
    coreConcept: 'مبدأ الشغل والطاقة: التغير في طاقة الحركة = مجموع الشغل المبذول من جميع القوى المؤثرة (ط - ط₀ = ش). في المصاعد: قراءة الميزان (الوزن الظاهري) ر = ك(د + جـ) عند الصعود بعجلة، و ر = ك(د - جـ) عند الهبوط بعجلة.',
    examTrapWarning: 'فخ شهير: نسيان تحويل الكتلة والوزن بين وحدة الكيلوجرام والنيوتن (الضرب في عجلة الجاذبية 9.8 م/ث²).',
    sampleExamQuestion: 'ميزان زنبركي مثبت في سقف مصعد يحمل جسماً كتلته ك كجم، فإذا كانت قراءة الميزان أثناء الصعود بعجلة منتظمة جـ هي ٤٩ نيوتن، وكانت قراءته أثناء الهبوط بنفس العجلة جـ هي ٣٩٫٢ نيوتن، أوجد كتلة الجسم ك والعجلة جـ.',
    stepByStepSolution: '1. أثناء الصعود: ر1 = ك(د + جـ) = 49 نيوتن.\n2. أثناء الهبوط: ر2 = ك(د - جـ) = 39.2 نيوتن.\n3. بجمع المعادلتين: 2 ك د = 49 + 39.2 = 88.2 => ك = 88.2 / (2 × 9.8) = 4.5 كجم.\n4. بالطرح: 2 ك جـ = 49 - 39.2 = 9.8 => جـ = 9.8 / (2 × 4.5) = 1.09 م/ث².'
  }
];

export const initialMultimediaLibrary: MultimediaLibraryItem[] = [
  // CALCULUS
  {
    id: 'med_calc_01',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    title: 'مرجع الوزارة: الاشتقاق الضمني والبارامتري وحل مسائل الامتحانات السابقة',
    description: 'دليل الطالب الرسمي لقواعد اشتقاق الدوال المثلثية والضمنية والبارامترية والمعدلات الزمنية المرتبطة.',
    fileType: 'printable_doc',
    url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    sourceName: 'بوابة الكتب المدرسية - وزارة التربية والتعليم',
    rating: 4.9,
    durationOrPages: '12 صفحة A4',
    isPrintable: true,
    printableCheatSheet: [
      'مشتقة الدالة الضمنية: اشتق كل حد يحتوي على ص بالنسبة إلى س ثم اضرب في (دص/دس).',
      'الاشتقاق البارامتري: دص/دس = (دص/دن) ÷ (دس/دن) بشرط دس/دن ≠ 0.',
      'المشتقة الثانية للدالة البارامترية: د²ص/دس² = [د/دن (دص/دس)] ÷ (دس/دن).'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-10-15'
  },
  {
    id: 'med_calc_02',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    title: 'بطاقة استرجاع: قوانين تفاضل وتكامل الدوال الأسية واللوغاريتمية والعدد e',
    description: 'ملخص مركز لنهايات العدد النيبيري (e) وتكاملات الدوال الكسرية التي بسطها مشتقة مقامها.',
    fileType: 'printable_doc',
    url: 'https://ellibrary.moe.gov.eg/Books/Books-sec/',
    sourceName: 'المكتبة الإلكترونية - وزارة التربية والتعليم',
    rating: 4.8,
    durationOrPages: '8 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'نهاية أساسية: نهـا_(س←∞) (1 + 1/س)^س = هـ ≈ 2.71828.',
      'تكامل دالة أسية: ∫ هـ^(أ س + ب) دس = (1/أ) هـ^(أ س + ب) + ث.',
      'لوغاريتم النسبة: ∫ دَ(س)/د(س) دس = لو_هـ |د(س)| + ث.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-10-20'
  },
  {
    id: 'med_calc_03',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    title: 'ملخص وقوانين التفاضل والتكامل الشاملة جاهز للطباعة (Cheat Sheet A4)',
    description: 'وثيقة PDF ملخصة تضم كافة قواعد الاشتقاق، قوانين التكامل، جدول الدوال المثلثية والنيبيرية، وخطوات رسم المنحنيات بصيغة مهيأة للطباعة المباشرة.',
    fileType: 'printable_doc',
    url: 'https://moe.gov.eg/media/calculus_summary_printable.pdf',
    sourceName: 'كتيب المفاهيم الرسمي الصادر عن وزارة التربية والتعليم',
    rating: 5.0,
    durationOrPages: '6 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'قاعدة السلسلة: دص/دس = (دص/دع) × (دع/دس).',
      'مشتقات الدوال المثلثية: [جا س]َ = جتا س ، [جتا س]َ = -جا س ، [ظا س]َ = قا² س ، [ظتا س]َ = -قتا² س ، [قا س]َ = قا س ظا س ، [قتا س]َ = -قتا س ظتا س.',
      'مشتقات الدوال الأسية واللوغاريتمية: [هـ^س]َ = هـ^س ، [أ^س]َ = أ^س لو_هـ(أ) ، [لو_هـ(س)]َ = 1/س.',
      'تكامل البسط مشتقة المقام: ∫ (دَ(س) / د(س)) دس = لو_هـ |د(س)| + ث.',
      'التكامل بالتجزيء: ∫ ص د ع = ص ع - ∫ ع د ص.',
      'حجم الجسم الدوراني حول محور السينات: ح = π ∫ (ص)² دس.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-10-05'
  },

  // STATICS
  {
    id: 'med_stat_01',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    title: 'تقييمات وأداءات: الاحتكاك والاتزان العام والازدواجات المحصلة',
    description: 'تحليل مسائل القضبان والسلالم المرتكزة مع توضيح شروط الاتزان العام وإيجاد مركز الثقل بطريقة الكتل الموجبة والسالبة.',
    fileType: 'printable_doc',
    url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
    sourceName: 'التقييمات الأسبوعية والشهرية - وزارة التربية والتعليم',
    rating: 4.9,
    durationOrPages: '10 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'عند وشك الانزلاق على حائط أملس وأرض خشنة: رد فعل الحائط أفقي والاحتكاك ح_س = م_س ر عند الأرض.',
      'عزم الازدواج: متجه العزم عمودي على مستوى الازدواج ومعياره يساوي إحدى القوتين × الذراع العمودي.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-10-18'
  },
  {
    id: 'med_stat_02',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    title: 'ملخص كبسولة قوانين الاستاتيكا الذهبية للطباعة (Cheat Sheet)',
    description: 'ورقة مفاهيم استاتيكا شاملة وموجزة لكافة وحدات المنهج: الاحتكاك، العزوم في ثنائي وثلاثي الأبعاد، القوى المتوازية، الاتزان العام، والازدواجات.',
    fileType: 'printable_doc',
    url: 'https://moe.gov.eg/media/statics_formulas_printable.pdf',
    sourceName: 'إدارة التعليم العام - توجيه الرياضيات',
    rating: 5.0,
    durationOrPages: '4 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'قوة الاحتكاك السكوني النهائي: ح_س = م_س × ر ، حيث م_س = ظا(ل) و ل هي زاوية الاحتكاك.',
      'رد الفعل الكلي المحصل: ر_ش = ر √(1 + م_س²) = ر قا(ل).',
      'عزم قوة حول نقطة في الفراغ: جـ_و = ر × ق = محدد المتجهات (س، ص، ع).',
      'طول العمود الساقط من نقطة العزم على خط عمل القوة: ل = |جـ_و| / |ق|.',
      'شروط الاتزان العام: Σ ق_س = 0 ، Σ ق_ص = 0 ، Σ جـ حول أي نقطة = 0.',
      'معيار عزم الازدواج: جـ = ± إحدى القوتين × البعد العمودي بينهما.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-10-10'
  },

  // PHYSICS
  {
    id: 'med_phys_01',
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'مرجع الفيزياء: قوانين كيرشوف وقانونا فاراداي ولينز في الحث الكهرومغناطيسي',
    description: 'نماذج وحلول تطبيقية لأفكار امتحانات الأعوام 2021 إلى 2025 مع التركيز على اتجاه التيار المستحث وقاعدة اليد اليمنى لفليمنج.',
    fileType: 'printable_doc',
    url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    sourceName: 'المكتبة الإلكترونية - وزارة التربية والتعليم',
    rating: 4.9,
    durationOrPages: '14 صفحة A4',
    isPrintable: true,
    printableCheatSheet: [
      'كيرشوف الأول عند عقدة: Σ I_in = Σ I_out (حفظ الشحنة الكهربية).',
      'كيرشوف الثاني في مسار مغلق: Σ V_B = Σ I·R (حفظ الطاقة الكهربية).',
      'قانون فاراداي للحث: emf = -N (ΔΦ_m / Δt) وتعكس الإشارة السالبة التغير المسبب لها وفق قاعدة لينز.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-10-22'
  },
  {
    id: 'med_phys_02',
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'كتيب مفاهيم وقوانين الفيزياء للثانوية العامة جاهز للطباعة المباشرة',
    description: 'ملخص شامل لكل فصول الفيزياء: التيار الكهربي، التأثير المغناطيسي، الحث الكهرومغناطيسي، دوائر التيار المتردد، وفصول الفيزياء الحديثة.',
    fileType: 'printable_doc',
    url: 'https://moe.gov.eg/media/physics_formula_sheet.pdf',
    sourceName: 'مستشار مادة الفيزياء بوزارة التربية والتعليم',
    rating: 5.0,
    durationOrPages: '8 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'المقاومة النوعية والتوصيلية: R = ρ_e (L / A) ، σ = 1 / ρ_e.',
      'قانون أوم للدائرة المغلقة: I = V_B / (R_eq + r).',
      'كثافة الفيض المغناطيسي لسلك مستقيم: B = (μ I) / (2 π d) ، وللملف الدائري: B = (μ N I) / (2 r).',
      'القوة المغناطيسية: F = B I L جا(θ) ، وعزم الازدواج المغناطيسي: τ = B I A N جتا(θ).',
      'قانون فاراداي للحث: emf = -N (ΔΦ_m / Δt) ، والدينامو: emf_inst = N B A ω جا(θ).',
      'طاقة الفوتون وظاهرة كومتون: E = h ν = h c / λ ، كمية حركة الفوتون: p_L = h / λ.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-10-12'
  },

  // ARABIC
  {
    id: 'med_ar_01',
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    title: 'كبسولة النحو والأدب والبلاغة الشاملة (منهج اللغة العربية 2026/2027)',
    description: 'ملخص معتمد للوحدات السبع في النحو، وسمات المدارس الشعرية الست، ومفاتيح البلاغة والنصوص المتحررة وقصة الأيام لطه حسين.',
    fileType: 'printable_doc',
    url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    sourceName: 'بوابة الكتب الدراسية - وزارة التربية والتعليم',
    rating: 5.0,
    durationOrPages: '16 صفحة A4',
    isPrintable: true,
    printableCheatSheet: [
      'المشتقات العاملة: اسم الفاعل وصيغ المبالغة (ترفع فاعلاً وتنصب مفعولاً) | اسم المفعول (يرفع نائب فاعل).',
      'اقتران جواب الشرط بالفاء: اسمية طلبية وبجامد وبما ولن وقد وبالتسويف.',
      'الممنوع من الصرف: يُجر بالفتحة إذا خلا من (ال) والإضافة، وبالكسرة إذا عُرّف بـ (ال) أو أُضيف.',
      'وسائل القصر الخمس: النفي والاستثناء، إنّما، العطف بـ (لا/بل/لكن)، التقديم والتأخير، تعريف طرفي الجملة.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },

  // ENGLISH
  {
    id: 'med_en_01',
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'New Hello! Complete Grammar, Essay & Great Expectations Summary Sheet',
    description: 'High-yield summary covering Units 1–6 grammar tenses, Passive, Causatives, Relative Clauses, Modal Deductions, and key novel themes.',
    fileType: 'printable_doc',
    url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    sourceName: 'New Hello! 3rd Secondary - MoE Official Guide',
    rating: 5.0,
    durationOrPages: '12 صفحة A4',
    isPrintable: true,
    printableCheatSheet: [
      'No sooner had + S + p.p. ... than + Past Simple | Hardly / Scarcely had + S + p.p. ... when + Past Simple.',
      'Future Perfect (by + future time): will have + p.p. | Passive Gerund: being + p.p.',
      'Past Deduction: must have + p.p. (certain) | can’t have + p.p. (impossible) | might have + p.p. (possible).',
      'Causatives: have/get + obj + p.p. | have + person + base | get + person + to + base.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },

  // ALGEBRA & SOLID GEO
  {
    id: 'med_alg_01',
    subjectCode: 'ALGEBRA_SOLID_GEO',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    title: 'ملخص قوانين الجبر والهندسة الفراغية (ذات الحدين، أوميجا، المتجهات، المستويات)',
    description: 'كبسولة مراجعة شاملة لقوانين التباديل والتوافيق والعدد المركب والضرب القياسي والاتجاهي وبعد نقطة عن مستوى.',
    fileType: 'printable_doc',
    url: 'https://ellibrary.moe.gov.eg/Books/Books-sec/',
    sourceName: 'المكتبة الإلكترونية - وزارة التربية والتعليم',
    rating: 4.9,
    durationOrPages: '8 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'خواص أوميجا: 1 + ω + ω² = 0 ، ω³ = 1.',
      'الحد العام في ذات الحدين: T_(r+1) = nCr × a^(n-r) × b^r.',
      'شرط التعامد: a·b = 0 | شرط التوازي: a×b = 0 | حجم متوازي السطوح = |a·(b×c)|.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },

  // CHEMISTRY
  {
    id: 'med_chem_01',
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    title: 'خريطة قوانين ومخططات الكيمياء (الأبواب الخمسة كاملة 2026/2027)',
    description: 'ملخص مركز للعناصر الانتقالية والحديد، قوانين المعايرة والتطاير والترسيب، الاتزان الأيوني، فاراداي، والصيغ العامة في الكيمياء العضوية.',
    fileType: 'printable_doc',
    url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    sourceName: 'بوابة الكتب الدراسية - وزارة التربية والتعليم',
    rating: 4.9,
    durationOrPages: '10 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'المعايرة: (Ma Va)/na = (Mb Vb)/nb مع وزن المعادلة أولاً.',
      'الاتزان الأيوني (عند 25°C): pH + pOH = 14.',
      'فاراداي: 1 F = 96500 C لترسيب كتلة مكافئة جرامية واحدة.',
      'الهيدروكربونات: ألكان CnH(2n+2) | ألكين CnH(2n) | ألكاين CnH(2n-2).'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },

  // ADDITIONAL OFFICIAL & TRUSTED PLATFORM RESOURCES (ALL 8 SUBJECTS)
  {
    id: 'med_ar_02',
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    title: 'الأداءات والتقييمات الأسبوعية الرسمية — اللغة العربية (قراءة ونصوص متحررة)',
    description: 'نماذج الوزارة المعتمدة للتدريب على أسئلة الفهم والاستدلال في القراءة والنصوص المتحررة والتعبير الوظيفي والإبداعي.',
    fileType: 'printable_doc',
    url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
    sourceName: 'المكتبة الإلكترونية والتقييمات - وزارة التربية والتعليم',
    rating: 4.9,
    durationOrPages: '14 صفحة A4',
    isPrintable: true,
    printableCheatSheet: [
      'عند الإجابة عن النصوص المتحررة: اربط بين الفكرة الجزئية والدلالة المعنوية للفظ داخل سياق البيت.',
      'المقال الإقناعي يعتمد على عرض الفكرة ودعمها بالأدلة المنطقية والرد على الرأي المخالف بموضوعية.',
      'في الأدب: اربط سمات كل مدرسة شعرية (الإحياء، الوجداني، الديوان، أبولو، المهاجر، الواقعية) بالنص المرفق.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },
  {
    id: 'med_en_02',
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'EKB & MoE Official Practice — Reading Comprehension, Translation & Essay',
    description: 'Official Ministry assessments and Egyptian Knowledge Bank practice guides for New Hello! 3rd Secondary.',
    fileType: 'printable_doc',
    url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
    sourceName: 'MoE Performance Assessments & EKB',
    rating: 4.9,
    durationOrPages: '10 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'Essay structure: Hook + Background + Thesis | 2–3 Body Paragraphs (Topic + Evidence) | Restated Thesis & Conclusion.',
      'Translation tip: Start Arabic sentences with a verb when possible, avoid literal word-for-word idioms.',
      'Great Expectations key themes: Ambition, loyalty, social class, guilt, and true gentility.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },
  {
    id: 'med_dyn_01',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    title: 'مرجع الديناميكا: قوانين نيوتن والبكرات والشغل والطاقة والقدرة (منهج 2026/2027)',
    description: 'تجميع رسمي لقوانين الحركة في خط مستقيم، كمية الحركة، الدفع والتصادم، ومبدأ الشغل والطاقة مع تدريبات منصة نجوى.',
    fileType: 'printable_doc',
    url: 'https://www.nagwa.com/ar/eg/',
    sourceName: 'منصة نجوى التعليمية وبوابة الوزارة',
    rating: 4.9,
    durationOrPages: '10 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'كمية الحركة: H = m v ، والدفع I = F Δt = m(v2 - v1).',
      'معادلة نيوتن الثاني: F - R = m a (مع توحيد الوحدات إلى نيوتن وكجم وم/ث²).',
      'مبدأ الشغل والطاقة: T - T0 = W ، والقدرة P = F · v (1 حصان = 735 وات).'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },
  {
    id: 'med_alg_02',
    subjectCode: 'ALGEBRA_SOLID_GEO',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    title: 'تقييمات الوزارة ومنصة نجوى — المحددات والمصفوفات ومعادلة المستقيم والمستوى',
    description: 'بنك تدريبات وأفكار عليا للتمييز بين أوضاع المستقيمين والمستويين في الفراغ وحل أنظمة المعادلات الخطية.',
    fileType: 'printable_doc',
    url: 'https://www.nagwa.com/ar/eg/',
    sourceName: 'منصة نجوى التعليمية - شروحات الجبر والفراغية',
    rating: 4.9,
    durationOrPages: '9 صفحات A4',
    isPrintable: true,
    printableCheatSheet: [
      'الزاوية بين مستقيمين: cos θ = |d1 · d2| ÷ (|d1| |d2|).',
      'الزاوية بين مستوى ومستقيم: sin θ = |n · d| ÷ (|n| |d|).',
      'بعد نقطة (x1,y1,z1) عن المستوى ax+by+cz+d=0 يساوي |ax1+by1+cz1+d| ÷ √(a²+b²+c²).'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },
  {
    id: 'med_chem_02',
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    title: 'بنك المعرفة المصري (EKB) — الكشف عن الكاتيونات والأنيونات ومخططات العضوية',
    description: 'مرجع شامل لمقارنة مجموعات الكشف التحليلي وتفاعلات الألكانات والألكينات والألكاينات والبنزين والكحولات والإسترات.',
    fileType: 'printable_doc',
    url: 'https://www.ekb.eg/',
    sourceName: 'بنك المعرفة المصري (EKB)',
    rating: 4.9,
    durationOrPages: '12 صفحة A4',
    isPrintable: true,
    printableCheatSheet: [
      'مجموعة HCl المخفف: الكربونات، البيكربونات، الكبريتيت، الكبريتيد، الثيوكبريتات، النيتريت.',
      'مجموعة H2SO4 المركز: الكلوريد، البروميد، اليوديد، النترات.',
      'قاعدة ماركونيكوف: عند إضافة H-X إلى ألكين غير متماثل ترتبط H بذرة الكربون الغنية بالهيدروجين.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  },
  {
    id: 'med_phys_03',
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'مصادر EKB الرسمية — دوائر التيار المتردد والفيزياء الحديثة والليزر والإلكترونيات',
    description: 'دليل تفاعلي للممانعة والمعاوقة والرنين وظاهرة كومتون ودي برولي ونموذج بور ومستويات الطاقة والترانزستور.',
    fileType: 'printable_doc',
    url: 'https://www.ekb.eg/',
    sourceName: 'بنك المعرفة المصري (EKB) - الفيزياء',
    rating: 4.9,
    durationOrPages: '11 صفحة A4',
    isPrintable: true,
    printableCheatSheet: [
      'المعاوقة الكلية لدائرة RLC: Z = √(R² + (XL - XC)²).',
      'تردد الرنين: f = 1 ÷ (2π√(LC)).',
      'معادلة دي برولي: λ = h ÷ (m v) ، والتأثير الكهروضوئي: K.E = hν - Ew.'
    ],
    isVerifiedByMinistry: true,
    uploadDate: '2026-12-22'
  }
];

export const initialSubjectProgress: SubjectProgress[] = [
  {
    subjectCode: 'ARABIC',
    nameAr: 'اللغة العربية',
    category: 'لغات',
    totalChapters: 5,
    completedChapters: 0,
    quizzesTaken: 0,
    averageScore: 0,
    masteryPercentage: 0,
    colorHex: '#0F766E',
    lastStudiedDate: 'لم يبدأ بعد',
    learningOutcomesTotal: 25,
    learningOutcomesMastered: 0
  },
  {
    subjectCode: 'ENGLISH',
    nameAr: 'اللغة الإنجليزية',
    category: 'لغات',
    totalChapters: 7,
    completedChapters: 0,
    quizzesTaken: 0,
    averageScore: 0,
    masteryPercentage: 0,
    colorHex: '#4F46E5',
    lastStudiedDate: 'لم يبدأ بعد',
    learningOutcomesTotal: 28,
    learningOutcomesMastered: 0
  },
  {
    subjectCode: 'CALCULUS',
    nameAr: 'التفاضل والتكامل',
    category: 'رياضيات بحتة',
    totalChapters: 4,
    completedChapters: 0,
    quizzesTaken: 0,
    averageScore: 0,
    masteryPercentage: 0,
    colorHex: '#2563EB',
    lastStudiedDate: 'لم يبدأ بعد',
    learningOutcomesTotal: 24,
    learningOutcomesMastered: 0
  },
  {
    subjectCode: 'ALGEBRA_SOLID_GEO',
    nameAr: 'الجبر والهندسة الفراغية',
    category: 'رياضيات بحتة',
    totalChapters: 4,
    completedChapters: 0,
    quizzesTaken: 0,
    averageScore: 0,
    masteryPercentage: 0,
    colorHex: '#7C3AED',
    lastStudiedDate: 'لم يبدأ بعد',
    learningOutcomesTotal: 22,
    learningOutcomesMastered: 0
  },
  {
    subjectCode: 'STATICS',
    nameAr: 'الاستاتيكا',
    category: 'رياضيات تطبيقية',
    totalChapters: 5,
    completedChapters: 0,
    quizzesTaken: 0,
    averageScore: 0,
    masteryPercentage: 0,
    colorHex: '#D97706',
    lastStudiedDate: 'لم يبدأ بعد',
    learningOutcomesTotal: 20,
    learningOutcomesMastered: 0
  },
  {
    subjectCode: 'DYNAMICS',
    nameAr: 'الديناميكا',
    category: 'رياضيات تطبيقية',
    totalChapters: 4,
    completedChapters: 0,
    quizzesTaken: 0,
    averageScore: 0,
    masteryPercentage: 0,
    colorHex: '#EA580C',
    lastStudiedDate: 'لم يبدأ بعد',
    learningOutcomesTotal: 22,
    learningOutcomesMastered: 0
  },
  {
    subjectCode: 'PHYSICS',
    nameAr: 'الفيزياء',
    category: 'علوم فيزيائية',
    totalChapters: 5,
    completedChapters: 0,
    quizzesTaken: 0,
    averageScore: 0,
    masteryPercentage: 0,
    colorHex: '#059669',
    lastStudiedDate: 'لم يبدأ بعد',
    learningOutcomesTotal: 32,
    learningOutcomesMastered: 0
  },
  {
    subjectCode: 'CHEMISTRY',
    nameAr: 'الكيمياء',
    category: 'علوم فيزيائية',
    totalChapters: 5,
    completedChapters: 0,
    quizzesTaken: 0,
    averageScore: 0,
    masteryPercentage: 0,
    colorHex: '#0891B2',
    lastStudiedDate: 'لم يبدأ بعد',
    learningOutcomesTotal: 26,
    learningOutcomesMastered: 0
  }
];

export const initialDisciplineMetrics: DisciplineMetrics = {
  totalStudyMinutesToday: 0,
  targetStudyMinutesToday: 360,
  weeklyAttendancePercent: 0,
  homeworkCompleted: 0,
  homeworkTotal: 0,
  currentStreakDays: 0,
  bestStreakDays: 0,
  disciplineScore: 0,
  badgesEarned: []
};

export const breakGuidances: BreakGuidance[] = [
  {
    id: 'bg_1',
    title: 'استراحة الاستدعاء النشط (Active Recall Refresh)',
    scientificMethod: 'الاسترجاع الذهني بدون النظر للكتاب',
    motivationalAdvice: 'أنت الآن تبني مسارات عصبية قوية في دماغك! أغمض عينيك لمدة دقيقتين واسترجع في ذهنك القوانين الثلاثة الأساسية التي ذاكرتها للتو دون فتح الورقة.',
    recommendedPhysicalAction: 'قف واشرب كوباً كبيراً من الماء البارد، وقم بتمارين تمديد الكتف والرقبة لمدة 3 دقائق.',
    durationMinutes: 15
  },
  {
    id: 'bg_2',
    title: 'تقنية فاينمان للشرح المبسط (Feynman Technique)',
    scientificMethod: 'تبسيط المفهوم المعقد كأنك تشرحه لشخص مبتدئ',
    motivationalAdvice: 'العالم ريتشارد فاينمان الحائز على نوبل أثبت: إذا استطعت شرح قانون كيرشوف أو الاتزان العام بكلماتك البسيطة في دقيقة واحدة، فقد امتلكت ناصية المفهوم للأبد!',
    recommendedPhysicalAction: 'تحدث بصوت مسموع واشرح الفكرة لغرفتك أو اكتب ملخصاً في سطرين فقط على ورقة جانبية.',
    durationMinutes: 10
  },
  {
    id: 'bg_3',
    title: 'استراحة محاربي الثانوية العامة والتنفس الصندوقي',
    scientificMethod: 'تقنية التنفس الرباعي لخفض هرمون الكورتيزول',
    motivationalAdvice: 'تذكر هدفك: حلم كلية الهندسة يستحق كل دقيقة تعب وبذل. التوتر طبيعي ولكن تنفسك المنتظم يمنح عقلك أكسجيناً إضافياً للتفوق.',
    recommendedPhysicalAction: 'استنشق بعمق لـ 4 ثوان، احبس النفس لـ 4 ثوان، اخرج الزفير في 4 ثوان، وانتظر لـ 4 ثوان. كررها 4 مرات.',
    durationMinutes: 10
  }
];

export const initialScoutedResources: ScoutedOfficialResource[] = [
  {
    id: 'sc_01',
    title: 'بوابة الكتب الدراسية للمرحلة الثانوية - وزارة التربية والتعليم',
    platform: 'moe.gov.eg',
    url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    summary: 'البوابة الرسمية لتحميل كتب الطالب في الرياضيات البحتة والتطبيقية والفيزياء للمرحلة الثانوية وفق النسخ المعتمدة من الوزارة.',
    suggestedSubject: 'الرياضيات البحتة والتطبيقية',
    ratingScore: 5.0,
    dateDiscovered: '2026-11-24',
    status: 'approved',
    fileType: 'printable_doc'
  },
  {
    id: 'sc_02',
    title: 'المكتبة الإلكترونية لكتب المرحلة الثانوية - وزارة التربية والتعليم',
    platform: 'moe.gov.eg',
    url: 'https://ellibrary.moe.gov.eg/Books/Books-sec/',
    summary: 'المصدر الرسمي بالمكتبة الإلكترونية للكتب المدرسية والأدلة الدراسية للمرحلة الثانوية بجميع شعبها.',
    suggestedSubject: 'الرياضيات والفيزياء',
    ratingScore: 5.0,
    dateDiscovered: '2026-11-24',
    status: 'approved',
    fileType: 'printable_doc'
  },
  {
    id: 'sc_03',
    title: 'الأداءات والتقييمات الأسبوعية والشهرية الرسمية - وزارة التربية والتعليم',
    platform: 'moe.gov.eg',
    url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
    summary: 'بوابة الأداءات الصفية والمنزلية والتقييمات الأسبوعية والشهرية الرسمية الصادرة عن وزارة التربية والتعليم لقياس نواتج التعلم.',
    suggestedSubject: 'التقييمات والأداءات',
    ratingScore: 5.0,
    dateDiscovered: '2026-11-24',
    status: 'approved',
    fileType: 'printable_doc'
  },
  {
    id: 'sc_04',
    title: 'بنك المعرفة المصري (EKB) — المصادر التفاعلية للفيزياء والكيمياء والرياضيات',
    platform: 'ekb.eg',
    url: 'https://www.ekb.eg/',
    summary: 'المنصة الوطنية للتعلم الرقمي: تضم تجارب ومراجعات تفاعلية واختبارات قياس الفهم في الفيزياء والكيمياء واللغات.',
    suggestedSubject: 'الفيزياء والكيمياء',
    ratingScore: 5.0,
    dateDiscovered: '2026-12-22',
    status: 'approved',
    fileType: 'printable_doc'
  },
  {
    id: 'sc_05',
    title: 'منصة نجوى التعليمية المعتمدة (Nagwa) — شروحات وتدريبات الرياضيات البحتة والتطبيقية',
    platform: 'nagwa.com',
    url: 'https://www.nagwa.com/ar/eg/',
    summary: 'شروحات متدرجة وبنك أسئلة مطابق لمنهج الثانوية العامة المصرية في التفاضل والتكامل والجبر والفراغية والاستاتيكا والديناميكا.',
    suggestedSubject: 'التفاضل والتكامل والجبر والديناميكا',
    ratingScore: 4.9,
    dateDiscovered: '2026-12-22',
    status: 'approved',
    fileType: 'printable_doc'
  },
  {
    id: 'sc_06',
    title: 'المصادر الرسمية للغة العربية — كتاب النحو والأدب والبلاغة وقصة الأيام',
    platform: 'moe.gov.eg',
    url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    summary: 'المرجع الرسمي المعتمد لمنهج اللغة العربية 2026/2027 متضمناً وحدات النحو السبعة والمدارس الأدبية والتعبير والقصة.',
    suggestedSubject: 'اللغة العربية',
    ratingScore: 5.0,
    dateDiscovered: '2026-12-22',
    status: 'approved',
    fileType: 'printable_doc'
  },
  {
    id: 'sc_07',
    title: 'New Hello! 3rd Secondary — Official Student Book & Workbook Portal',
    platform: 'moe.gov.eg',
    url: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    summary: 'الكتاب الرسمي لمنهج اللغة الإنجليزية للصف الثالث الثانوي (New Hello!) شامل القواعد والمفردات ورواية Great Expectations.',
    suggestedSubject: 'اللغة الإنجليزية',
    ratingScore: 5.0,
    dateDiscovered: '2026-12-22',
    status: 'approved',
    fileType: 'printable_doc'
  },
  {
    id: 'sc_08',
    title: 'مراجعات وتقييمات الكيمياء التحليلية والكهربية والعضوية — الوزارة',
    platform: 'moe.gov.eg',
    url: 'https://ellibrary.moe.gov.eg/Performance_Assessments',
    summary: 'نماذج الوزارة الرسمية لتغطية الأبواب الخمسة في الكيمياء: الانتقالية، التحليل، الاتزان، الكهربية، والكيمياء العضوية.',
    suggestedSubject: 'الكيمياء',
    ratingScore: 5.0,
    dateDiscovered: '2026-12-22',
    status: 'approved',
    fileType: 'printable_doc'
  },
  {
    id: 'sc_09',
    title: 'نماذج الاستاتيكا والديناميكا الاسترشادية الرسمية للثانوية العامة',
    platform: 'moe.gov.eg',
    url: 'https://ellibrary.moe.gov.eg/Books/Books-sec/',
    summary: 'تجميع الكتب والنماذج الاسترشادية المعتمدة في الرياضيات التطبيقية (الاستاتيكا والديناميكا) ومطابقتها لمواصفات الورقة الامتحانية.',
    suggestedSubject: 'الاستاتيكا والديناميكا',
    ratingScore: 5.0,
    dateDiscovered: '2026-12-22',
    status: 'approved',
    fileType: 'printable_doc'
  }
];
