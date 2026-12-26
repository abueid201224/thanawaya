export type CurriculumSubjectKey =
  | 'ARABIC'
  | 'ENGLISH'
  | 'CALCULUS'
  | 'ALGEBRA'
  | 'STATICS'
  | 'DYNAMICS'
  | 'PHYSICS'
  | 'CHEMISTRY';

export interface SubjectCatalogEntry {
  code: CurriculumSubjectKey;
  nameAr: string;
  shortNameAr: string;
  categoryAr: string;
  examMarksLabel: string;
  updateYear: string;
  officialSourceName: string;
  officialSourceUrl: string;
  isLtr?: boolean;
  accentBadgeClass: string;
  highlightTab?: boolean;
}

export interface StudyNoteSection {
  heading: string;
  points: string[];
  formulaOrExample?: string;
}

export interface CurriculumStudyNote {
  id: string;
  subjectCode: CurriculumSubjectKey;
  title: string;
  subtitle: string;
  supervisorLabel: string;
  readingMinutes: number;
  lastUpdatedDate: string;
  officialSource: string;
  direction: 'rtl' | 'ltr';
  sections: StudyNoteSection[];
  topStudentTip: string;
}

export interface CurriculumSummaryCapsule {
  id: string;
  subjectCode: CurriculumSubjectKey;
  title: string;
  examWeightTag: string;
  direction: 'rtl' | 'ltr';
  goldenRules: string[];
  examTraps: string[];
  checklistItems: string[];
}

export interface CurriculumFlashcard {
  id: string;
  subjectCode: CurriculumSubjectKey;
  topicTag: string;
  front: string;
  back: string;
  hint?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  direction: 'rtl' | 'ltr';
  sourceLabel: string;
  isCustom?: boolean;
}

export const CURRICULUM_SUBJECT_CATALOG: SubjectCatalogEntry[] = [
  {
    code: 'ARABIC',
    nameAr: 'اللغة العربية',
    shortNameAr: 'اللغة العربية',
    categoryAr: 'اللغات الأساسية',
    examMarksLabel: '80 درجة',
    updateYear: '2026/2027',
    officialSourceName: 'بوابة الكتب الدراسية - وزارة التربية والتعليم',
    officialSourceUrl: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    accentBadgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
    highlightTab: true
  },
  {
    code: 'ENGLISH',
    nameAr: 'اللغة الإنجليزية',
    shortNameAr: 'اللغة الإنجليزية',
    categoryAr: 'اللغة الأجنبية الأولى (New Hello!)',
    examMarksLabel: '60 درجة',
    updateYear: '2026/2027',
    officialSourceName: 'New Hello! - وزارة التربية والتعليم',
    officialSourceUrl: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    isLtr: true,
    accentBadgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    highlightTab: true
  },
  {
    code: 'CALCULUS',
    nameAr: 'التفاضل والتكامل',
    shortNameAr: 'التفاضل والتكامل',
    categoryAr: 'الرياضيات البحتة',
    examMarksLabel: 'ضمن 60 درجة رياضيات',
    updateYear: '2026/2027',
    officialSourceName: 'كتاب الوزارة - الرياضيات البحتة',
    officialSourceUrl: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    accentBadgeClass: 'bg-blue-100 text-blue-900 border-blue-300'
  },
  {
    code: 'ALGEBRA',
    nameAr: 'الجبر والهندسة الفراغية',
    shortNameAr: 'الجبر والفراغية',
    categoryAr: 'الرياضيات البحتة',
    examMarksLabel: 'ضمن 60 درجة رياضيات',
    updateYear: '2026/2027',
    officialSourceName: 'كتاب الوزارة - الجبر والهندسة الفراغية',
    officialSourceUrl: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    accentBadgeClass: 'bg-purple-100 text-purple-900 border-purple-300'
  },
  {
    code: 'STATICS',
    nameAr: 'الاستاتيكا',
    shortNameAr: 'الاستاتيكا',
    categoryAr: 'الرياضيات التطبيقية',
    examMarksLabel: 'ضمن 60 درجة رياضيات',
    updateYear: '2026/2027',
    officialSourceName: 'كتاب الوزارة - الاستاتيكا',
    officialSourceUrl: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    accentBadgeClass: 'bg-amber-100 text-amber-950 border-amber-300'
  },
  {
    code: 'DYNAMICS',
    nameAr: 'الديناميكا',
    shortNameAr: 'الديناميكا',
    categoryAr: 'الرياضيات التطبيقية',
    examMarksLabel: 'ضمن 60 درجة رياضيات',
    updateYear: '2026/2027',
    officialSourceName: 'كتاب الوزارة - الديناميكا',
    officialSourceUrl: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    accentBadgeClass: 'bg-orange-100 text-orange-950 border-orange-300'
  },
  {
    code: 'PHYSICS',
    nameAr: 'الفيزياء',
    shortNameAr: 'الفيزياء',
    categoryAr: 'العلوم الفيزيائية',
    examMarksLabel: '60 درجة',
    updateYear: '2026/2027',
    officialSourceName: 'كتاب الوزارة - الفيزياء',
    officialSourceUrl: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    accentBadgeClass: 'bg-emerald-100 text-emerald-950 border-emerald-300'
  },
  {
    code: 'CHEMISTRY',
    nameAr: 'الكيمياء',
    shortNameAr: 'الكيمياء',
    categoryAr: 'العلوم الفيزيائية',
    examMarksLabel: '60 درجة',
    updateYear: '2026/2027',
    officialSourceName: 'كتاب الوزارة - الكيمياء',
    officialSourceUrl: 'https://studentbooks.moe.gov.eg/books/Books-sec/',
    accentBadgeClass: 'bg-cyan-100 text-cyan-950 border-cyan-300'
  }
];

export const CURRICULUM_STUDY_NOTES: CurriculumStudyNote[] = [
  // ARABIC
  {
    id: 'note_ar_1',
    subjectCode: 'ARABIC',
    title: 'مذكرة النحو المركّزة: الوحدات السبع ومفاتيح الإعراب السريع',
    subtitle: 'المشتقات العاملة، النواسخ، المنصوبات، إعراب المضارع، والممنوع من الصرف',
    supervisorLabel: 'إشراف نخبة معلمي اللغة العربية - المنهج الرسمي',
    readingMinutes: 14,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'كتاب الوزارة + الأداءات والتقييمات الرسمية',
    direction: 'rtl',
    sections: [
      {
        heading: '1. المشتقات العاملة وإعراب معمولها',
        points: [
          'اسم الفاعل وصيغ المبالغة (فعّال، مفعال، فعول، فعيل، فعِل) تعمل عمل الفعل المبني للمعلوم.',
          'اسم المفعول يعمل عمل الفعل المبني للمجهول وما بعده يُعرب نائب فاعل مرفوع.',
          'إذا لم يقترن المشتق بـ (ال) فيُشترط: الدلالة على الحال أو الاستقبال + الاعتماد على مبتدأ أو نفي أو استفهام أو موصوف أو نداء أو حال.'
        ]
      },
      {
        heading: '2. اقتران جواب الشرط بالفاء (بيت المراجعة الذهبي)',
        points: [
          'اسمية، طلبية، وبجامد (نعم/بئس/عسى/ليس)، وبما، ولن، وقد، وبالتسويف (السين/سوف).',
          'تنبيه هام: بعد الفاء يُعرب الفعل المضارع حسب موقعه (مرفوع أو منصوب أو مجزوم بلا الناهية)، وتكون الجملة كاملة في محل جزم.'
        ]
      },
      {
        heading: '3. النواسخ والممنوع من الصرف',
        points: [
          'حكم اقتران خبر كاد وأخواتها بـ (أن): يجب (حرى/اخلولق) | يكثر (عسى/أوشك) | يقل (كاد/كرب) | يمتنع (أفعال الشروع).',
          'الممنوع من الصرف يُجر بالفتحة إذا كان مجرداً من (ال) والإضافة، وبالكسرة إذا عُرّف بـ (ال) أو أُضيف.'
        ]
      }
    ],
    topStudentTip:
      'في امتحان الثانوية العامة، لا تعرب الكلمة معزولة: اقرأ الجملة من بدايتها، وحدّد الفعل أو الناسخ أو الأداة التي تحكم الإعراب، واستبعد خيارين غير منطقيين قبل الاختيار النهائي.'
  },
  {
    id: 'note_ar_2',
    subjectCode: 'ARABIC',
    title: 'مذكرة الأدب والبلاغة والنصوص المتحررة وقصة الأيام',
    subtitle: 'خريطة المدارس الشعرية الست، الصورة الممتدة والمركبة، ومفاتيح القراءة المتحررة',
    supervisorLabel: 'إشراف نخبة معلمي اللغة العربية - المنهج الرسمي',
    readingMinutes: 12,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'كتاب الوزارة + النماذج الاسترشادية',
    direction: 'rtl',
    sections: [
      {
        heading: '1. بوصلة التمييز السريع بين المدارس الشعرية',
        points: [
          'الإحياء والبعث: التزام الوزن والقافية، تصريع، خطاب الصاحبين، رصد قضايا العصر (شوقي).',
          'الديوان: غلبة الذهنية والفكر، التطلع للمثل العليا، نقد الإحيائيين، الوحدة العضوية.',
          'أبولو: اللغة الجديدة، الحنين لمواطن الذكريات، التشخيص والتجسيد، الطبيعة الحزينة.',
          'المهجر: النزعة الإنسانية، استبطان النفس، التأمل في الكون، الحنين للوطن.',
          'الواقعية: شعر التفعيلة، الرمز والأسطورة، التعبير عن الواقع بمتناقضاته، لغة قريبة من الحياة.'
        ]
      },
      {
        heading: '2. الصور البلاغية ووسائل القصر',
        points: [
          'الصورة الكلية: أجزاء مادية + خيوط فنية (صوت، لون، حركة).',
          'الصورة الممتدة: مشبه واحد تتوالى صفات المشبه به (ترشيح) أو صفات المشبه (تجريد).',
          'وسائل القصر: النفي والاستثناء، إنّما، العطف بـ (لا/بل/لكن)، التقديم والتأخير، تعريف طرفي الجملة.'
        ]
      }
    ],
    topStudentTip:
      'في الأدب المتحرّر، المفتاح هو المعنى السائد في الأبيات لا اسم الشاعر؛ ابحث عن كلمات دالة مثل (النور/العطر/الذكريات -> أبولو) أو (الكون/المثال/التأمل الفكري -> الديوان).'
  },

  // ENGLISH
  {
    id: 'note_en_1',
    subjectCode: 'ENGLISH',
    title: 'Units 1–6 Grammar & Traps Master Note (New Hello! 2026/2027)',
    subtitle: 'Past/Perfect/Future tenses, Passive, Modals, Relative Clauses, Causatives & Reported Speech',
    supervisorLabel: 'Supervised by Senior English Examiners',
    readingMinutes: 15,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'New Hello! 3rd Secondary Official Textbook',
    direction: 'ltr',
    sections: [
      {
        heading: '1. Tense Sequence & Inversion Rules (Units 1–3)',
        points: [
          'Past Perfect (had + p.p.) = earlier action before a Past Simple event.',
          'Negative inversion: No sooner had + S + p.p. ... than + Past Simple | Hardly/Scarcely had + S + p.p. ... when + Past Simple.',
          'Present Perfect Simple highlights result/quantity (3 emails); Continuous highlights duration (for 2 hours).',
          'Future Perfect (will have + p.p.) pairs with "By + future deadline". Never put "will" inside a time clause (when/after/before).'
        ]
      },
      {
        heading: '2. Passive, Deductions & Causatives (Units 4–6)',
        points: [
          'Passive gerund: being + p.p. (enjoy/dislike/avoid being asked). Intransitive verbs (happen, occur, arrive) have NO passive.',
          'Past deduction: must have + p.p. (certain) | can’t/couldn’t have + p.p. (impossible) | might/could have + p.p. (possible).',
          'Causatives: have/get + thing + p.p. (passive) | have + person + base | get + person + to + base.',
          'Reported questions revert to statement order (no do/does/did, no question mark).'
        ]
      }
    ],
    topStudentTip:
      'Before choosing any grammar option, check THREE things in order: (1) Time marker, (2) Active vs. Passive subject, and (3) Singular/plural or inversion trigger.'
  },
  {
    id: 'note_en_2',
    subjectCode: 'ENGLISH',
    title: 'Great Expectations, Essay Architecture & Translation Playbook',
    subtitle: 'Core themes, punctuation essentials, and high-scoring translation accuracy',
    supervisorLabel: 'Supervised by Senior English Examiners',
    readingMinutes: 10,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'MoE Official Novel & Writing Guide',
    direction: 'ltr',
    sections: [
      {
        heading: '1. Great Expectations Essential Takeaways',
        points: [
          'Pip learns that loyalty, gratitude, and honesty (Joe Gargery) define true gentility far more than London wealth.',
          'Miss Havisham represents bitterness frozen in time; Magwitch represents hidden sacrifice and redemption.',
          'Always support critical-thinking answers with a specific action or turning point from the novel.'
        ]
      },
      {
        heading: '2. Essay Structure & Punctuation Traps',
        points: [
          'Intro: Hook + Background + Thesis Statement. Body: Topic Sentence + Supporting Evidence. Conclusion: Restated thesis + Final thought.',
          'Use a semicolon (;) between two complete, closely linked clauses; never join them with only a comma (comma splice).',
          'In translation, focus on natural meaning and tense accuracy rather than word-for-word literal copying.'
        ]
      }
    ],
    topStudentTip:
      'In MCQ translation questions, compare all four options vertically word by word—usually one tiny tense, negation, or singular/plural mistake eliminates the wrong choices instantly.'
  },

  // CALCULUS
  {
    id: 'note_calc_1',
    subjectCode: 'CALCULUS',
    title: 'مذكرة التفاضل والتكامل: من الاشتقاق الضمني إلى الحجوم الدورانية',
    subtitle: 'خطة حل مسائل المعدلات الزمنية، سلوك الدالة، وطرق التكامل المحدد',
    supervisorLabel: 'إشراف لجنة الرياضيات البحتة',
    readingMinutes: 14,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'كتاب الوزارة - التفاضل والتكامل',
    direction: 'rtl',
    sections: [
      {
        heading: '1. منهجية المعدلات الزمنية المرتبطة والقيم القصوى',
        points: [
          'اكتب العلاقة الهندسية التي تربط المتغيرات أولاً وتخلّص من المتغير الزائد بعلاقة مساعدة قبل الاشتقاق.',
          'عند إيجاد القيم العظمى والصغرى المطلقة على $[a, b]$: قارن قيمة الدالة عند النقاط الحرجة وطرفي الفترة معاً.'
        ],
        formulaOrExample: '$$\\begin{gathered} \\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}, \\quad \\frac{d^2y}{dx^2} = \\frac{\\frac{d}{dt}\\left(\\frac{dy}{dx}\\right)}{dx/dt} \\end{gathered}$$'
      },
      {
        heading: '2. قواعد التكامل الذهبية والحجم الدوراني',
        points: [
          'افحص البسط دائماً: إذا كان مشتقة المقام فالناتج لوغاريتم طبيعي $\\ln|f(x)| + C$.',
          'التكامل بالتجزيء نختار $u$ للدالة التي تتبسط بالاشتقاق (مثل $x$ أو $\\ln x$).',
          'الدالة الفردية تكاملها على $[-a, a]$ يساوي صفراً، والزوجية ضعف التكامل على $[0, a]$.'
        ],
        formulaOrExample: '$$\\begin{gathered} \\int u\\,dv = uv - \\int v\\,du \\\\ V = \\pi \\int_a^b [y_1^2 - y_2^2]\\,dx \\end{gathered}$$'
      }
    ],
    topStudentTip:
      'تحقق دائماً من وحدات القياس والإشارة (موجبة للتزايد وسالبة للتناقص) ولا تنسَ ثابت التكامل $+C$ أو المعامل $\\pi$ في الحجم الدوراني.'
  },

  // ALGEBRA
  {
    id: 'note_alg_1',
    subjectCode: 'ALGEBRA',
    title: 'مذكرة الجبر والهندسة الفراغية: ذات الحدين، أوميجا، والمتجهات والمستويات',
    subtitle: 'القواعد الأساسية وأسرع طرق الحل في الامتحان الرسمي',
    supervisorLabel: 'إشراف لجنة الرياضيات البحتة',
    readingMinutes: 13,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'كتاب الوزارة - الجبر والهندسة الفراغية',
    direction: 'rtl',
    sections: [
      {
        heading: '1. ذات الحدين والأعداد المركبة وأوميجا',
        points: [
          'الترتيب مهم $\\implies$ تباديل؛ الترتيب غير مهم $\\implies$ توافيق.',
          'مجموع أي قوتين من $1, \\omega, \\omega^2$ يساوي سالب القوة الثالثة دائماً.'
        ],
        formulaOrExample: '$$\\begin{gathered} T_{r+1} = {}^nC_r\\,a^{n-r}b^r \\\\ 1 + \\omega + \\omega^2 = 0, \\quad \\omega^3 = 1 \\end{gathered}$$'
      },
      {
        heading: '2. الهندسة الفراغية والمستقيمات والمستويات',
        points: [
          'الضرب القياسي ينتج عدداً قياسياً (لاختبار التعامد والزاوية والمسقط الجبري).',
          'الضرب الاتجاهي ينتج متجهاً عمودياً (لاختبار التوازي وحساب المساحات).',
          'طول العمود من نقطة على مستوى يتحقق بالتعويض المباشر داخل القيمة المطلقة مقسوماً على معيار المتجه العمودي.'
        ],
        formulaOrExample: '$$\\begin{gathered} L = \\frac{|ax_1 + by_1 + cz_1 + d|}{\\sqrt{a^2 + b^2 + c^2}} \\end{gathered}$$'
      }
    ],
    topStudentTip:
      'في الأعداد المركبة، قبل تطبيق ديموافر تأكد أن الصورة مثلثية قياسية: المعامل أمام $\\cos$ و $i\\sin$ موجب، والسعة الأساسية $\\theta \\in (-\\pi, \\pi]$.'
  },

  // STATICS
  {
    id: 'note_stat_1',
    subjectCode: 'STATICS',
    title: 'مذكرة الاستاتيكا: الاحتكاك، العزوم، الازدواج، الاتزان العام ومركز الثقل',
    subtitle: 'منهجية التحليل الهندسي الدقيق لقوى الاتزان والسلالم والقضبان',
    supervisorLabel: 'إشراف لجنة الرياضيات التطبيقية',
    readingMinutes: 12,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'كتاب الوزارة - الاستاتيكا',
    direction: 'rtl',
    sections: [
      {
        heading: '1. الاحتكاك والاتزان العام',
        points: [
          'عند وشك الحركة فقط نعوّض $f_s = \\mu_s R$، أما في حالة الاتزان العادي فالمتباينة $f \\le \\mu_s R$.',
          'في مسائل السلالم والقضبان: خذ العزوم حول النقطة التي يمر بها أكبر عدد من المجاهيل (الأرض الخشنة أو المفصل).'
        ],
        formulaOrExample: '$$\\begin{gathered} R\' = R\\sqrt{1 + \\mu_s^2} = R\\sec\\lambda \\\\ \\sum F_x = 0, \\quad \\sum F_y = 0, \\quad \\sum M_O = 0 \\end{gathered}$$'
      },
      {
        heading: '2. العزوم والازدواج ومركز الثقل',
        points: [
          'الازدواج لا يمكن اتزانه بقوة مفردة، بل يتزن بازدواج آخر مساوٍ له في المقدار ومضاد في الاتجاه.',
          'في الصفائح المقطوعة أو المثقوبة استخدم طريقة الكتلة السالبة لإيجاد مركز الثقل بسرعة.'
        ],
        formulaOrExample: '$$\\begin{gathered} L = \\frac{|\\vec{r} \\times \\vec{F}|}{|\\vec{F}|}, \\quad x_G = \\frac{\\sum m_i x_i}{\\sum m_i} \\end{gathered}$$'
      }
    ],
    topStudentTip:
      'ارسم شكلاً هندسياً نظيفاً وضع عليه إشارات العزوم (عكس عقارب الساعة موجب، معها سالب) قبل كتابة أي معادلة.'
  },

  // DYNAMICS
  {
    id: 'note_dyn_1',
    subjectCode: 'DYNAMICS',
    title: 'مذكرة الديناميكا: المتجهات، نيوتن، البكرات، الدفع والشغل والطاقة',
    subtitle: 'خريطة القوانين والتحويلات الحاسمة لوحدات القياس',
    supervisorLabel: 'إشراف لجنة الرياضيات التطبيقية',
    readingMinutes: 12,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'كتاب الوزارة - الديناميكا',
    direction: 'rtl',
    sections: [
      {
        heading: '1. الكينماتيكا وقوانين نيوتن والبكرات',
        points: [
          'إذا أعطيت السرعة $v$ كدالة في الموضع $x$ نستخدم فوراً $a = v\\frac{dv}{dx}$.',
          'في نظام الوحدات المطلقة: $1\\text{ kg.wt} = 9.8\\text{ N}$ و $1\\text{ hp} = 75\\text{ kg.wt}\\cdot\\text{m/s} = 735\\text{ W}$.'
        ],
        formulaOrExample: '$$\\begin{gathered} a = v\\frac{dv}{dx}, \\quad \\sum F = ma \\\\ a_{\\text{pulley}} = \\frac{m_1 - m_2}{m_1 + m_2}\\,g \\end{gathered}$$'
      },
      {
        heading: '2. الدفع والتصادم ومبدأ الشغل والطاقة',
        points: [
          'عند ارتداد الجسم في الاتجاه المضاد: احرص على جمع مقداري السرعتين لحساب التغير في كمية الحركة.',
          'مبدأ الشغل والطاقة هو الأسرع لحساب المقاومة أو المسافة دون الحاجة لحساب العجلة أو الزمن.'
        ],
        formulaOrExample: '$$\\begin{gathered} I = Ft = m(v - v_0) \\\\ T - T_0 = \\sum W, \\quad P = Fv \\end{gathered}$$'
      }
    ],
    topStudentTip:
      'أكثر سبب لفقد الدرجات في الديناميكا هو خلط الوحدات (طن/كجم/جم أو كم/س وم/ث أو نيوتن وث.كجم). وحّد الوحدات في السطر الأول دائماً!'
  },

  // PHYSICS
  {
    id: 'note_phys_1',
    subjectCode: 'PHYSICS',
    title: 'مذكرة الفيزياء الشاملة: الكهربية والكهرومغناطيسية والفيزياء الحديثة',
    subtitle: 'الفصول الثمانية كاملة: كيرشوف، المغناطيسية، الحث، التيار المتردد، والحديثة',
    supervisorLabel: 'إشراف نخبة معلمي الفيزياء',
    readingMinutes: 15,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'كتاب الوزارة - الفيزياء للصف الثالث الثانوي',
    direction: 'rtl',
    sections: [
      {
        heading: '1. الكهربية والمغناطيسية والحث (الفصول 1–4)',
        points: [
          'في سحب السلك بانتظام (ثبات الحجم): $R_2 / R_1 = (L_2/L_1)^2 = (r_1/r_2)^4$.',
          'زاوية عزم الازدواج المغناطيسي $\\tau = BIAN\\sin\\theta$ تُقاس مع العمودي على مستوى الملف.',
          'في دائرة الرنين ($X_L = X_C$): المعوقة أقل ما يمكن ($Z = R$) والتيار أكبر ما يمكن.'
        ],
        formulaOrExample: '$$\\begin{gathered} R_s = \\frac{I_g R_g}{I - I_g}, \\quad emf = -N\\frac{\\Delta\\Phi_m}{\\Delta t} \\\\ Z = \\sqrt{R^2 + (X_L - X_C)^2} \\end{gathered}$$'
      },
      {
        heading: '2. الفيزياء الحديثة (الفصول 5–8)',
        points: [
          'التأثير الكهروضوئي يثبت الصفة الجسيمية للضوء؛ زيادة الشدة تزيد عدد الفوتونات لا طاقة الفوتون الواحد.',
          'في الترانزستور: $I_E = I_B + I_C$ و $\\alpha_e = \\frac{I_C}{I_E} = \\frac{\\beta_e}{1 + \\beta_e}$.'
        ],
        formulaOrExample: '$$\\begin{gathered} K.E._{\\max} = h\\nu - E_w, \\quad \\lambda = \\frac{h}{mv} \\end{gathered}$$'
      }
    ],
    topStudentTip:
      'اربط كل قانون بعلاقة التناسب والمنحنى البياني (الميل والجزء المقطوع) لأن أسئلة الفيزياء الحديثة تركز كثيراً على قراءة الرسوم البيانية.'
  },

  // CHEMISTRY
  {
    id: 'note_chem_1',
    subjectCode: 'CHEMISTRY',
    title: 'مذكرة الكيمياء الشاملة: الأبواب الخمسة (الانتقالية حتى العضوية)',
    subtitle: 'الحديد، التحليل الكمي، الاتزان ولوشاتيليه، فاراداي، وتفاعلات العضوية',
    supervisorLabel: 'إشراف نخبة معلمي الكيمياء',
    readingMinutes: 15,
    lastUpdatedDate: '2026-12-22',
    officialSource: 'كتاب الوزارة - الكيمياء للثانوية العامة',
    direction: 'rtl',
    sections: [
      {
        heading: '1. الكيمياء غير العضوية والتحليلية والاتزان والكهربية (الأبواب 1–4)',
        points: [
          'في العناصر الانتقالية يفقد العنصر إلكترونات $4s$ أولاً قبل $3d$.',
          'في مسائل المعايرة: اكتب المعادلة الموزونة أولاً لتحديد $n_a$ و $n_b$.',
          'ثابت الاتزان $K_c$ و $K_p$ يتأثر بدرجة الحرارة فقط؛ ولا تدخل المواد الصلبة أو السائلة النقية في التعبير الرياضي.',
          'في الكيمياء الكهربية: الأكسدة دائماً عند الأنود والاختزال عند الكاثود، و$1\\text{ F} = 96500\\text{ C}$.'
        ],
        formulaOrExample: '$$\\begin{gathered} \\frac{M_a V_a}{n_a} = \\frac{M_b V_b}{n_b}, \\quad pH + pOH = 14 \\end{gathered}$$'
      },
      {
        heading: '2. خريطة الكيمياء العضوية (الباب الخامس)',
        points: [
          'الألكان ($C_nH_{2n+2}$) مشبع ويتفاعل بالاستبدال؛ الألكين ($C_nH_{2n}$) والألكاين ($C_nH_{2n-2}$) يتفاعلان بالإضافة.',
          'عند إضافة $HBr$ لبروبين يُطبق ماركونيكوف (الهيدروجين للأكثر هيدروجيناً).',
          'الأسترة: حمض عضوي + كحول $\\rightleftharpoons$ إستر + ماء.'
        ]
      }
    ],
    topStudentTip:
      'ذاكر تحويلات الحديد وتحويلات الكيمياء العضوية على شكل مخطط أسهم موحد واكتب على كل سهم شروط التفاعل (حرارة، عامل حفاز، وسط حمضي أو قاعدي).'
  }
];

export const CURRICULUM_SUMMARY_CAPSULES: CurriculumSummaryCapsule[] = [
  {
    id: 'cap_ar_1',
    subjectCode: 'ARABIC',
    title: 'كبسولة ليلة الامتحان — اللغة العربية (80 درجة)',
    examWeightTag: '80 درجة كاملة',
    direction: 'rtl',
    goldenRules: [
      'إعمال المشتقات: اسم الفاعل وصيغة المبالغة ← فاعل/مفعول به | اسم المفعول ← نائب فاعل.',
      'أفعال الشروع يمتنع اقتران خبرها بـ (أن)، وحرى/اخلولق يجب اقتران خبرهما بـ (أن).',
      'الممنوع من الصرف: يُجر بالفتحة إذا خلا من (ال) والإضافة، وبالكسرة إذا أُضيف أو عُرّف بـ (ال).',
      'الصورة الكلية: أجزاء مادية + خطوط فنية (صوت، لون، حركة).',
      'السمة الحاسمة للقصة القصيرة: التكثيف والتركيز ووحدة الانطباع.'
    ],
    examTraps: [
      'خلط الاسم المنسوب (الواقع نعتاً) بالمصدر الصناعي.',
      'اعتبار الفعل المضارع بعد الفاء في جواب الشرط مجزوماً مباشرة (الصواب: حسب موقعه، والجملة في محل جزم).',
      'إهمال قراءة النصوص المتحررة بالكامل قبل الحكم على المغزى الضمني أو العلاقة بين الجمل.'
    ],
    checklistItems: [
      'مراجعة الوحدات السبع في النحو وإعراب المشتقات والمصادر',
      'حفظ مفاتيح المدارس الشعرية الست وفنون النثر',
      'مراجعة الصور البيانية الممتدة والمركبة ووسائل القصر',
      'قراءة أهم مواقف وفصول قصة الأيام لطه حسين',
      'التدرب على نص شعري متحرر وقطعة قراءة متحررة'
    ]
  },
  {
    id: 'cap_en_1',
    subjectCode: 'ENGLISH',
    title: 'Exam Night Capsule — English (New Hello! — 60 Marks)',
    examWeightTag: '60 Marks',
    direction: 'ltr',
    goldenRules: [
      'No sooner had + S + p.p. ... than + Past Simple.',
      'Present Perfect Simple = result / number | Continuous = duration / ongoing activity.',
      'By + future time -> Future Perfect (will have + p.p.).',
      'Passive gerund = being + p.p. | Intransitive verbs have NO passive.',
      'Past Deduction: must have + p.p. (certain) | can’t have + p.p. (impossible).',
      'Causative: have/get + obj + p.p. | have + person + base | get + person + to + base.'
    ],
    examTraps: [
      'Using "that" after a comma in non-defining relative clauses (never allowed).',
      'Keeping question word order (did/was + S) in reported questions.',
      'Confusing bias by omission (leaving out facts) with bias by spin (emotional wording).'
    ],
    checklistItems: [
      'Review Units 1–6 tense triggers & inversion patterns',
      'Review Passive Voice, Causatives & Relative Clauses',
      'Memorize high-yield collocations & phrasal verbs',
      'Review Great Expectations themes & key characters',
      'Practice punctuation rules & MCQ translation eliminations'
    ]
  },
  {
    id: 'cap_calc_1',
    subjectCode: 'CALCULUS',
    title: 'كبسولة التفاضل والتكامل السريعة',
    examWeightTag: 'رياضيات بحتة',
    direction: 'rtl',
    goldenRules: [
      'مشتقة $\\sec x = \\sec x\\tan x$ ، ومشتقة $\\cot x = -\\csc^2 x$.',
      'تكامل كسر بسطه مشتقة مقامه: $\\int \\frac{f\'(x)}{f(x)}\\,dx = \\ln|f(x)| + C$.',
      'التكامل بالتجزيء: $\\int u\\,dv = uv - \\int v\\,du$.',
      'نقطة الانقلاب تتطلب $f\'\'(x) = 0$ مع تغير إشارة التحدب حولها.',
      'الحجم الدوراني حول $x$: $V = \\pi \\int_a^b y^2\\,dx$.'
    ],
    examTraps: [
      'نسيان ضرب مشتقة الزاوية أو مشتقة $y$ في $\\frac{dy}{dx}$ عند الاشتقاق الضمني.',
      'نسيان حدود المجال الهندسي في مسائل القيم العظمى والصغرى.',
      'نسيان القيمة المطلقة عند حساب المساحة بين منحنيين متقاطعين.'
    ],
    checklistItems: [
      'إتقان اشتقاق الدوال المثلثية والضمني والبارامتري',
      'حل مسألتين على المعدلات الزمنية المرتبطة',
      'مراجعة سلوك الدالة ورسم المنحنيات',
      'التدرب على التكامل بالتجزيء والحجوم الدورانية'
    ]
  },
  {
    id: 'cap_alg_1',
    subjectCode: 'ALGEBRA',
    title: 'كبسولة الجبر والهندسة الفراغية السريعة',
    examWeightTag: 'رياضيات بحتة',
    direction: 'rtl',
    goldenRules: [
      'قانون باسكال: ${}^nC_r + {}^nC_{r-1} = {}^{n+1}C_r$.',
      'الحد العام: $T_{r+1} = {}^nC_r\\,a^{n-r}b^r$.',
      'خواص أوميجا: $1 + \\omega + \\omega^2 = 0$ ، $\\omega^3 = 1$.',
      'التعامد: $\\vec{a}\\cdot\\vec{b} = 0$ | التوازي: $\\vec{a}\\times\\vec{b} = \\vec{0}$.',
      'بُعد نقطة عن مستوى: $L = \\frac{|ax_1+by_1+cz_1+d|}{\\sqrt{a^2+b^2+c^2}}$.'
    ],
    examTraps: [
      'اعتبار رتبة الحد الخالي من $x$ هي $r$ بدلاً من $r + 1$.',
      'تطبيق ديموافر على صورة غير قياسية مثل $\\sin\\theta + i\\cos\\theta$.',
      'الخلط بين متجه اتجاه المستقيم والمتجه العمودي على المستوى.'
    ],
    checklistItems: [
      'حل مسائل الحد الخالي من x والنسبة بين حدين',
      'مراجعة ديموافر وتبسيطات أوميجا',
      'مراجعة الضرب القياسي والاتجاهي والثلاثي القياسي',
      'التدرب على معادلات المستقيم والمستوى وطول العمود'
    ]
  },
  {
    id: 'cap_stat_1',
    subjectCode: 'STATICS',
    title: 'كبسولة الاستاتيكا السريعة',
    examWeightTag: 'رياضيات تطبيقية',
    direction: 'rtl',
    goldenRules: [
      'قوة الاحتكاك السكوني النهائي: $f_s = \\mu_s R = R\\tan\\lambda$.',
      'رد الفعل المحصل: $R\' = R\\sqrt{1 + \\mu_s^2} = R\\sec\\lambda$.',
      'طول العمود الساقط: $L = \\frac{|\\vec{M}_O|}{|\\vec{F}|}$.',
      'عزم الازدواج: $|M| = F \\times d$.',
      'شروط الاتزان العام: $\\sum F_x = 0, \\sum F_y = 0, \\sum M_O = 0$.'
    ],
    examTraps: [
      'فرض أن الاحتكاك يساوي $\\mu_s R$ دون أن يذكر السؤال أن الجسم على وشك الحركة.',
      'الخطأ في إشارة العزم عند الدوران مع أو عكس عقارب الساعة.',
      'استخدام مجموع قوتي الازدواج بدلاً من إحدى القوتين فقط.'
    ],
    checklistItems: [
      'مسائل المستوى المائل والاحتكاك',
      'العزوم ثلاثية الأبعاد وطول العمود',
      'اتزان القضبان والسلالم (الاتزان العام)',
      'مركز الثقل بطريقة الكتل السالبة'
    ]
  },
  {
    id: 'cap_dyn_1',
    subjectCode: 'DYNAMICS',
    title: 'كبسولة الديناميكا السريعة',
    examWeightTag: 'رياضيات تطبيقية',
    direction: 'rtl',
    goldenRules: [
      'العجلة كدالة في الموضع: $a = v\\frac{dv}{dx}$.',
      'المصعد: صعود بعجلة $R = m(g + a)$ | هبوط بعجلة $R = m(g - a)$.',
      'البكرة الرأسية: $a = \\frac{m_1 - m_2}{m_1 + m_2} g$.',
      'الدفع: $I = Ft = m(v_2 - v_1)$ (انتبه للاتجاه عند الارتداد).',
      'مبدأ الشغل والطاقة: $T - T_0 = \\sum W$.'
    ],
    examTraps: [
      'نسيان تحويل السرعة من $\\text{km/h}$ إلى $\\text{m/s}$ بالضرب في $\\frac{5}{18}$.',
      'طرح سرعتي الارتداد بدلاً من جمعهما.',
      'الخلط بين الثقل كيلوجرام والنيوتن (الضرب في $9.8$).'
    ],
    checklistItems: [
      'تفاضل وتكامل الدوال المتجهة والفرق بين المسافة والإزاحة',
      'مسائل المصاعد والبكرات وقوانين نيوتن',
      'الدفع والتصادم والمنحنيات البيانية',
      'الشغل والطاقة والقدرة بالحصان'
    ]
  },
  {
    id: 'cap_phys_1',
    subjectCode: 'PHYSICS',
    title: 'كبسولة الفيزياء السريعة (الفصول 1–8)',
    examWeightTag: '60 درجة كاملة',
    direction: 'rtl',
    goldenRules: [
      'سحب السلك: $R_2 / R_1 = (L_2 / L_1)^2$.',
      'قانون أوم للدائرة المغلقة: $V = V_B - Ir$ (تفريغ) و $V = V_B + Ir$ (شحن).',
      'مجزئ التيار: $R_s = \\frac{I_g R_g}{I - I_g}$ | مضاعف الجهد: $R_m = \\frac{V - V_g}{I_g}$.',
      'دائرة الرنين: $X_L = X_C$ و $f = \\frac{1}{2\\pi\\sqrt{LC}}$.',
      'معادلة أينشتاين الكهروضوئية: $K.E._{\\max} = h\\nu - E_w$.'
    ],
    examTraps: [
      'قياس الزاوية في عزم الازدواج مع مستوى الملف بدلاً من العمودي عليه.',
      'نسيان قسمة القيمة العظمى على $\\sqrt{2}$ للحصول على القيمة الفعالة في التيار المتردد.',
      'اعتبار زيادة شدة الضوء تزيد طاقة حركة الإلكترونات المنبعثة.'
    ],
    checklistItems: [
      'مراجعة كيرشوف وقانون أوم للدائرة المغلقة',
      'أجهزة القياس الكهربي وقواعد اليد اليمنى واليسرى',
      'الحث الكهرومغناطيسي والدينامو والمحول',
      'دوائر التيار المتردد والرنين والفيزياء الحديثة'
    ]
  },
  {
    id: 'cap_chem_1',
    subjectCode: 'CHEMISTRY',
    title: 'كبسولة الكيمياء السريعة (الأبواب 1–5)',
    examWeightTag: '60 درجة كاملة',
    direction: 'rtl',
    goldenRules: [
      'شذوذ التوزيع: $Cr: [Ar]4s^1 3d^5$ | $Cu: [Ar]4s^1 3d^{10}$.',
      'المعايرة: $\\frac{M_a V_a}{n_a} = \\frac{M_b V_b}{n_b}$.',
      'الاتزان الأيوني: $pH + pOH = 14$ عند $25^\\circ C$.',
      'فاراداي: $1\\text{ F} = 96500\\text{ C}$ لترسيب كتلة مكافئة جرامية واحدة.',
      'الصيغ العامة: ألكان $C_nH_{2n+2}$ | ألكين $C_nH_{2n}$ | ألكاين $C_nH_{2n-2}$.'
    ],
    examTraps: [
      'إدخال المواد الصلبة أو السائلة النقية في قانون ثابت الاتزان $K_c$.',
      'نسيان وزن معادلة المعايرة لتحديد $n_a$ و $n_b$.',
      'الحكم على نوع المحلول من قيمة $pOH$ بدلاً من $pH$.'
    ],
    checklistItems: [
      'مراجعة خواص السلسلة الانتقالية ومخطط أكاسيد الحديد',
      'مراجعة كشف الأنيونات والكاتيونات ومسائل المعايرة',
      'قاعدة لوشاتيليه وحسابات pH و Ksp',
      'قوانين فاراداي ومخططات الكيمياء العضوية'
    ]
  }
];

export const CURRICULUM_FLASHCARDS: CurriculumFlashcard[] = [
  // ARABIC (6)
  {
    id: 'fc_ar_1',
    subjectCode: 'ARABIC',
    topicTag: 'النحو — المشتقات',
    front: 'ما الفرق بين معمول اسم الفاعل ومعمول اسم المفعول؟',
    back: 'اسم الفاعل يعمل عمل الفعل المبني للمعلوم (يرفع فاعلاً وينصب مفعولاً به)، أما اسم المفعول فيعمل عمل الفعل المبني للمجهول (يرفع نائب فاعل).',
    hint: 'اربط كل مشتق بنوع الفعل الذي يُشتق منه.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'كتاب الوزارة - النحو'
  },
  {
    id: 'fc_ar_2',
    subjectCode: 'ARABIC',
    topicTag: 'النحو — المصادر',
    front: 'متى تكون الكلمة المنتهية بـ (ـيّة) اسماً منسوباً لا مصدراً صناعياً؟',
    back: 'عندما تقع نعتاً أو معطوفاً على نعت (مثل: المشروعات القومية والإنتاجية). أما إذا وقعت غير ذلك فهي مصدر صناعي (مثل: القومية العربية وحدة).',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'ثانوية عامة متكرر'
  },
  {
    id: 'fc_ar_3',
    subjectCode: 'ARABIC',
    topicTag: 'النحو — الشرط',
    front: 'اذكر حالات اقتران جواب الشرط بالفاء.',
    back: 'اسمية، طلبية، وبجامد (نعم/بئس/ليس/عسى)، وبما، ولن، وقد، وبالتسويف (السين/سوف).',
    hint: 'تذكّر البيت المشهور الذي يبدأ بـ: اسمية طلبية...',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الخامسة'
  },
  {
    id: 'fc_ar_4',
    subjectCode: 'ARABIC',
    topicTag: 'النحو — الممنوع من الصرف',
    front: 'متى يُجر الممنوع من الصرف بالفتحة ومتى يُجر بالكسرة؟',
    back: 'يُجر بالفتحة إذا كان مجرداً من (ال) والإضافة. ويُجر بالكسرة إذا عُرّف بـ (ال) أو أُضيف إلى اسم بعده.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة السابعة'
  },
  {
    id: 'fc_ar_5',
    subjectCode: 'ARABIC',
    topicTag: 'الأدب — المدارس',
    front: 'ما أهم سمة فنية تميّز مدرسة الديوان عن مدرسة أبولو؟',
    back: 'مدرسة الديوان يغلب عليها الجانب الفكري والذهني والتأمل العقلي، بينما مدرسة أبولو يغلب عليها الوجدان والحنين لمواطن الذكريات واستعمال اللغة استعمالاً جديداً.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الأدب الرسمي'
  },
  {
    id: 'fc_ar_6',
    subjectCode: 'ARABIC',
    topicTag: 'البلاغة — الصورة الكلية',
    front: 'مم تتكون الصورة الكلية (اللوحة الفنية)؟',
    back: 'من أجزاء مادية (عناصر محسوسة في الأبيات) + خطوط فنية وهي: الصوت، واللون، والحركة.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'البلاغة'
  },

  // ENGLISH (6)
  {
    id: 'fc_en_1',
    subjectCode: 'ENGLISH',
    topicTag: 'Unit 1 — Inversion',
    front: 'Complete the exact inversion structure: "No sooner ______ than ______."',
    back: 'No sooner + had + subject + past participle ... than + Past Simple. Example: No sooner had I arrived than it rained.',
    hint: 'Remember: negative opener = auxiliary before subject.',
    difficulty: 'medium',
    direction: 'ltr',
    sourceLabel: 'New Hello! Unit 1'
  },
  {
    id: 'fc_en_2',
    subjectCode: 'ENGLISH',
    topicTag: 'Unit 2 — Perfect Tenses',
    front: 'When do we choose Present Perfect Simple instead of Continuous?',
    back: 'When focusing on a completed RESULT, an exact QUANTITY (e.g., three essays), or with stative verbs (know, own, believe).',
    difficulty: 'easy',
    direction: 'ltr',
    sourceLabel: 'New Hello! Unit 2'
  },
  {
    id: 'fc_en_3',
    subjectCode: 'ENGLISH',
    topicTag: 'Unit 3 — Future Perfect',
    front: 'Which tense matches "By 2030" or "By next month"?',
    back: 'Future Perfect: will + have + past participle (e.g., By 2030, engineers will have built smarter grids).',
    difficulty: 'easy',
    direction: 'ltr',
    sourceLabel: 'New Hello! Unit 3'
  },
  {
    id: 'fc_en_4',
    subjectCode: 'ENGLISH',
    topicTag: 'Unit 4 — Passive Gerund',
    front: 'How do we form the passive gerund after verbs like "enjoy / dislike / avoid"?',
    back: 'being + past participle (e.g., She dislikes being interrupted). Remember: intransitive verbs like "happen/occur" have no passive.',
    difficulty: 'medium',
    direction: 'ltr',
    sourceLabel: 'New Hello! Unit 4'
  },
  {
    id: 'fc_en_5',
    subjectCode: 'ENGLISH',
    topicTag: 'Unit 5 — Past Deduction',
    front: 'Distinguish: must have + p.p. vs. can’t have + p.p. vs. might have + p.p.',
    back: 'must have + p.p. = certain it happened. can’t have + p.p. = certain it did NOT happen. might have + p.p. = possible.',
    difficulty: 'easy',
    direction: 'ltr',
    sourceLabel: 'New Hello! Unit 5'
  },
  {
    id: 'fc_en_6',
    subjectCode: 'ENGLISH',
    topicTag: 'Unit 6 — Causatives',
    front: 'Compare: have/get + thing vs. have + person vs. get + person.',
    back: 'have/get + thing + p.p. (passive) | have + person + bare infinitive (active) | get + person + to + infinitive (active).',
    difficulty: 'hard',
    direction: 'ltr',
    sourceLabel: 'New Hello! Unit 6'
  },

  // CALCULUS (5)
  {
    id: 'fc_calc_1',
    subjectCode: 'CALCULUS',
    topicTag: 'اشتقاق الدوال المثلثية',
    front: 'ما مشتقة $\\tan(ax)$ و $\\cot(ax)$ و $\\sec(ax)$؟',
    back: '$\\frac{d}{dx}\\tan(ax) = a\\sec^2(ax)$ ، $\\frac{d}{dx}\\cot(ax) = -a\\csc^2(ax)$ ، $\\frac{d}{dx}\\sec(ax) = a\\sec(ax)\\tan(ax)$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الأولى'
  },
  {
    id: 'fc_calc_2',
    subjectCode: 'CALCULUS',
    topicTag: 'العدد النيبيري e',
    front: 'ما قيمة النهاية الأساسية $\\lim_{x\\to 0}(1+x)^{1/x}$؟',
    back: 'تساوي العدد النيبيري $e \\approx 2.71828$. وبالمثل $\\lim_{x\\to\\infty}\\left(1+\\frac{1}{x}\\right)^x = e$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثانية'
  },
  {
    id: 'fc_calc_3',
    subjectCode: 'CALCULUS',
    topicTag: 'طرق التكامل',
    front: 'متى يكون ناتج التكامل لوغاريتمياً طبيعياً $\\ln|f(x)| + C$؟',
    back: 'عندما يكون التكامل على صورة كسر بسطه مشتقة مقامه تماماً: $\\int \\frac{f\'(x)}{f(x)}\\,dx = \\ln|f(x)| + C$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثانية'
  },
  {
    id: 'fc_calc_4',
    subjectCode: 'CALCULUS',
    topicTag: 'التكامل بالتجزيء',
    front: 'اكتب صيغة التكامل بالتجزيء.',
    back: '$\\int u\\,dv = u v - \\int v\\,du$. اختر $u$ للدالة التي تتبسط بالاشتقاق.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثانية'
  },
  {
    id: 'fc_calc_5',
    subjectCode: 'CALCULUS',
    topicTag: 'الحجوم الدورانية',
    front: 'ما قانون حجم الجسم الناتج من دوران منحنى $y = f(x)$ حول محور $x$؟',
    back: '$V = \\pi \\int_{a}^{b} y^2\\,dx$. وفي حالة منطقتين نطرح مربعي البعدين: $\\pi\\int_a^b (y_1^2 - y_2^2)\\,dx$.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الوحدة الرابعة'
  },

  // ALGEBRA (5)
  {
    id: 'fc_alg_1',
    subjectCode: 'ALGEBRA',
    topicTag: 'ذات الحدين',
    front: 'اكتب صيغة الحد العام في مفكوك $(a + b)^n$.',
    back: '$T_{r+1} = {}^nC_r\\,a^{n-r}b^r$. وتذكّر أن رتبة الحد هي $r + 1$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الأولى'
  },
  {
    id: 'fc_alg_2',
    subjectCode: 'ALGEBRA',
    topicTag: 'التوافيق — باسكال',
    front: 'ما ناتج جمع التوفيقتين ${}^nC_r + {}^nC_{r-1}$؟',
    back: 'يساوي ${}^{n+1}C_r$ (نزيد الدليل العلوي 1 ونأخذ الدليل السفلي الأكبر).',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الوحدة الأولى'
  },
  {
    id: 'fc_alg_3',
    subjectCode: 'ALGEBRA',
    topicTag: 'أوميجا',
    front: 'ما الخواص الأساسية للجذور التكعيبية للواحد الصحيح ($\\omega$)؟',
    back: '$1 + \\omega + \\omega^2 = 0$ ، $\\omega^3 = 1$ ، $\\omega - \\omega^2 = \\pm\\sqrt{3}\\,i$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثانية'
  },
  {
    id: 'fc_alg_4',
    subjectCode: 'ALGEBRA',
    topicTag: 'المتجهات',
    front: 'ما شرط تعامد متجهين وشرط توازيهما في الفراغ؟',
    back: 'التعامد: $\\vec{a}\\cdot\\vec{b} = 0$. التوازي: $\\vec{a}\\times\\vec{b} = \\vec{0}$ (أو تناسب المركبات).',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثالثة'
  },
  {
    id: 'fc_alg_5',
    subjectCode: 'ALGEBRA',
    topicTag: 'المستويات في الفراغ',
    front: 'كيف تحسب بُعد النقطة $(x_1, y_1, z_1)$ عن المستوى $ax+by+cz+d=0$؟',
    back: '$L = \\frac{|ax_1 + by_1 + cz_1 + d|}{\\sqrt{a^2 + b^2 + c^2}}$.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الوحدة الرابعة'
  },

  // STATICS (4)
  {
    id: 'fc_stat_1',
    subjectCode: 'STATICS',
    topicTag: 'الاحتكاك',
    front: 'ما العلاقة بين رد الفعل المحصل $R\'$ وزاوية الاحتكاك $\\lambda$؟',
    back: '$R\' = \\sqrt{R^2 + f_s^2} = R\\sqrt{1 + \\mu_s^2} = R\\sec\\lambda$ حيث $\\mu_s = \\tan\\lambda$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الأولى'
  },
  {
    id: 'fc_stat_2',
    subjectCode: 'STATICS',
    topicTag: 'العزوم',
    front: 'ما قانون طول العمود الساقط من نقطة $O$ على خط عمل القوة $\\vec{F}$؟',
    back: '$L = \\frac{|\\vec{M}_O|}{|\\vec{F}|} = \\frac{|\\vec{r}\\times\\vec{F}|}{|\\vec{F}|}$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثانية'
  },
  {
    id: 'fc_stat_3',
    subjectCode: 'STATICS',
    topicTag: 'الازدواج',
    front: 'كيف تحسب عزم القوى الممثلة بأضلاع مضلع مغلق في ترتيب دوري واحد؟',
    back: '$M = \\pm 2 \\times A_{\\text{polygon}} \\times k$ حيث $k = \\frac{F}{\\text{side}}$.',
    difficulty: 'hard',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثالثة'
  },
  {
    id: 'fc_stat_4',
    subjectCode: 'STATICS',
    topicTag: 'مركز الثقل',
    front: 'ما الفكرة الأساسية لطريقة الكتل السالبة في مركز الثقل؟',
    back: 'نحسب مركز ثقل الشكل الأصلي الكامل بكتلة موجبة ونعتبر الجزء المقطوع أو المثقوب كتلة سالبة مطروحة.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الوحدة الخامسة'
  },

  // DYNAMICS (4)
  {
    id: 'fc_dyn_1',
    subjectCode: 'DYNAMICS',
    topicTag: 'المتجهات',
    front: 'أي قانون نستخدم لإيجاد العجلة $a$ عندما تكون السرعة $v$ دالة في الموضع $x$؟',
    back: '$a = v\\frac{dv}{dx}$. أما إذا كانت دالة في الزمن فنستخدم $a = \\frac{dv}{dt}$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الأولى'
  },
  {
    id: 'fc_dyn_2',
    subjectCode: 'DYNAMICS',
    topicTag: 'البكرات والمصاعد',
    front: 'ما قانون عجلة حركة كتلتين $m_1 > m_2$ عبر بكرة رأسية ملساء؟',
    back: '$a = \\frac{m_1 - m_2}{m_1 + m_2}\\,g$. وفي المصعد الصاعد بعجلة: $R = m(g + a)$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثانية'
  },
  {
    id: 'fc_dyn_3',
    subjectCode: 'DYNAMICS',
    topicTag: 'الدفع والتصادم',
    front: 'ما قانون الدفع عند ارتداد كرة في عكس اتجاه حركتها؟',
    back: '$I = m(v_{\\text{after}} + v_{\\text{before}})$ لأن عكس الاتجاه يحوّل الطرح إلى جمع للمقادير.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الوحدة الثالثة'
  },
  {
    id: 'fc_dyn_4',
    subjectCode: 'DYNAMICS',
    topicTag: 'القدرة والوحدات',
    front: 'كم يساوي الحصان الميكانيكي بوحدتي $\\text{kg.wt}\\cdot\\text{m/s}$ والواط؟',
    back: '$1\\text{ hp} = 75\\text{ kg.wt}\\cdot\\text{m/s} = 735\\text{ W}$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الوحدة الرابعة'
  },

  // PHYSICS (5)
  {
    id: 'fc_phys_1',
    subjectCode: 'PHYSICS',
    topicTag: 'الكهربية — المقاومة',
    front: 'ماذا يحدث لمقاومة سلك معدني عند سحبه ليزيد طوله إلى الضعف؟',
    back: 'تزداد إلى $4$ أمثال قيمتها الأصلية لأن الحجم ثابت: $R_2 / R_1 = (L_2/L_1)^2 = 2^2 = 4$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الفصل الأول'
  },
  {
    id: 'fc_phys_2',
    subjectCode: 'PHYSICS',
    topicTag: 'أجهزة القياس',
    front: 'اكتب قانوني مجزئ التيار $R_s$ ومضاعف الجهد $R_m$.',
    back: 'مجزئ التيار (توازي): $R_s = \\frac{I_g R_g}{I - I_g}$. مضاعف الجهد (توالي): $R_m = \\frac{V - V_g}{I_g}$.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الفصل الثاني'
  },
  {
    id: 'fc_phys_3',
    subjectCode: 'PHYSICS',
    topicTag: 'الحث الكهرومغناطيسي',
    front: 'ما العلاقة بين القوة الدافعة العظمى والفعالة في الدينامو؟',
    back: '$emf_{\\text{eff}} = \\frac{emf_{\\max}}{\\sqrt{2}} \\approx 0.707\\,emf_{\\max}$ حيث $emf_{\\max} = NBA\\omega$.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الفصل الثالث'
  },
  {
    id: 'fc_phys_4',
    subjectCode: 'PHYSICS',
    topicTag: 'التيار المتردد — الرنين',
    front: 'ما شروط حالة الرنين في دائرة $RLC$ وقانون تردد الرنين؟',
    back: '$X_L = X_C$ وتكون المعوقة $Z = R$ (أقل قيمة) والتيار أكبر ما يمكن، وتردد الرنين $f = \\frac{1}{2\\pi\\sqrt{LC}}$.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الفصل الرابع'
  },
  {
    id: 'fc_phys_5',
    subjectCode: 'PHYSICS',
    topicTag: 'الفيزياء الحديثة',
    front: 'ما الخصائص الأربع المميزة لأشعة الليزر؟',
    back: '1) النقاء الطيفي (طول موجي واحد)، 2) التوازي، 3) الترابط (نفس الطور)، 4) الشدة العالية (لا تخضع لقانون التربيع العكسي).',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الفصل السابع'
  },

  // CHEMISTRY (5)
  {
    id: 'fc_chem_1',
    subjectCode: 'CHEMISTRY',
    topicTag: 'العناصر الانتقالية',
    front: 'أي أيونات السلسلة الانتقالية الأولى دايامغناطيسية وعديمة اللون؟',
    back: 'الأيونات التي يكون فيها المستوى الفرعي $3d$ فارغاً ($3d^0$) مثل $Sc^{3+}, Ti^{4+}$ أو ممتلئاً تماماً ($3d^{10}$) مثل $Cu^+, Zn^{2+}$.',
    difficulty: 'medium',
    direction: 'rtl',
    sourceLabel: 'الباب الأول'
  },
  {
    id: 'fc_chem_2',
    subjectCode: 'CHEMISTRY',
    topicTag: 'التحليل الكمي',
    front: 'اكتب قانون المعايرة وأهم خطوة قبل التعويض فيه.',
    back: '$\\frac{M_a V_a}{n_a} = \\frac{M_b V_b}{n_b}$. وأهم خطوة هي وزن المعادلة الكيميائية لتحديد $n_a$ و $n_b$ بدقة.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الباب الثاني'
  },
  {
    id: 'fc_chem_3',
    subjectCode: 'CHEMISTRY',
    topicTag: 'الاتزان الكيميائي',
    front: 'ما العامل الوحيد الذي يغيّر قيمة ثابت الاتزان $K_c$ أو $K_p$؟',
    back: 'درجة الحرارة فقط! أما تغير التركيز أو الضغط أو إضافة عامل حفاز فلا يغيّر قيمة ثابت الاتزان.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الباب الثالث'
  },
  {
    id: 'fc_chem_4',
    subjectCode: 'CHEMISTRY',
    topicTag: 'الكيمياء الكهربية',
    front: 'كم فاراداي يلزم لترسيب مول واحد من $Al^{3+}$ أو $Cu^{2+}$؟',
    back: 'يساوي عدد شحنات الأيون (التكافؤ): $3\\text{ F}$ لمول ألومنيوم ($Al^{3+}$)، و$2\\text{ F}$ لمول نحاس ($Cu^{2+}$).',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الباب الرابع'
  },
  {
    id: 'fc_chem_5',
    subjectCode: 'CHEMISTRY',
    topicTag: 'الكيمياء العضوية',
    front: 'اذكر نص قاعدة ماركونيكوف في تفاعلات الإضافة.',
    back: 'عند إضافة متفاعل غير متماثل (مثل $HBr$) إلى ألكين غير متماثل، تُضاف ذرة الهيدروجين إلى ذرة الكربون الأغنى بالهيدروجين.',
    difficulty: 'easy',
    direction: 'rtl',
    sourceLabel: 'الباب الخامس'
  }
];
