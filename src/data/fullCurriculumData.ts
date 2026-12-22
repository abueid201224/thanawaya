import { CurriculumUnit, MonthlyExam } from '../types';
import { updatedCurriculumUnits } from './updatedSubjectsData';

export const initialCurriculumUnits: CurriculumUnit[] = [
  // ==========================================
  // CALCULUS (التفاضل والتكامل) - PILOT REVIEWED UNITS 1 & 2
  // ==========================================
  {
    id: 'unit_calc_01',
    unitNumber: 1,
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    title: 'الوحدة الأولى: اشتقاق الدوال المثلثية والاشتقاق الضمني والبارامتري والمعدلات الزمنية',
    description:
      'مشتقات قا، قتا، ظتا، قاعدة السلسلة والاشتقاق الضمني، الاشتقاق البارامتري بالنسبة للزمن أو وسيط، وتطبيقات المعدلات الزمنية المرتبطة الهندسية والفيزيائية.',
    learningOutcomes: [
      'إتقان اشتقاق قا، قتا، ظتا ومعالجة مقلوباتها وزواياها المركبة',
      'تطبيق الاشتقاق الضمني لإيجاد ميل المماس والعمودي',
      'صياغة العلاقات الرياضية للمعدلات الزمنية المرتبطة وحلها بدقة'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'مشتقات الدوال المثلثية: $\\frac{d}{dx}(\\sin x) = \\cos x$، $\\frac{d}{dx}(\\cos x) = -\\sin x$، $\\frac{d}{dx}(\\tan x) = \\sec^2 x$، $\\frac{d}{dx}(\\cot x) = -\\csc^2 x$.',
      'في الاشتقاق الضمني: اشتق الطرفين بالنسبة إلى $x$ مع مراعاة ضرب مشتقة كل حد يحتوي على $y$ في $\\frac{dy}{dx}$.',
      'في المعدلات الزمنية: اكتب العلاقة الهندسية المساعدة أولاً ثم اشتق الطرفين بالنسبة للزمن $t$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: '2026-10-20',
    practiceQuestions: [
      {
        id: 'pq_calc_1_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: '2026-10-20',
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'إذا كانت $y = \\cot^2(3x)$، فإن $\\frac{dy}{dx}$ تساوي:',
        options: [
          { key: 'A', text: '$-3\\cot(3x)\\csc^2(3x)$' },
          { key: 'B', text: '$6\\cot(3x)\\csc(3x)$' },
          { key: 'C', text: '$-6\\cot(3x)\\csc^2(3x)$' },
          { key: 'D', text: '$-6\\cot^2(3x)\\csc^2(3x)$' }
        ],
        correctKey: 'C',
        explanation:
          'بتطبيق قاعدة السلسلة: $\\frac{dy}{dx} = 2\\cot(3x) \\cdot (-\\csc^2(3x)) \\cdot 3 = -6\\cot(3x)\\csc^2(3x)$.',
        solutionSteps: [
          'اعتبر الدالة مرفوعة للأس 2: $y = [\\cot(3x)]^2$.',
          'اشتق القوس أولاً: $2\\cot(3x) \\cdot \\frac{d}{dx}(\\cot(3x))$.',
          'مشتقة $\\cot(3x)$ هي $-\\csc^2(3x) \\cdot 3$.',
          'بضرب المعاملات معاً ينتج: $-6\\cot(3x)\\csc^2(3x)$.'
        ],
        hints: [
          'تذكّر أن $\\cot^2(3x)$ تعني $[\\cot(3x)]^2$، أي أنها دالة مركبة من ثلاث طبقات.',
          'استخدم قاعدة القوس $\\frac{d}{dx}[u(x)]^n = n[u(x)]^{n-1} u\'(x)$ مع قاعدة $\\frac{d}{dx}(\\cot \\theta) = -\\csc^2 \\theta$.',
          'ابدأ بكتابة: $2\\cot(3x) \\times \\frac{d}{dx}(\\cot(3x))$ ولا تنسَ ضرب الناتج في مشتقة الزاوية $3x$.'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'تطبيق قاعدة مشتقة القوس ومشتقات الدوال المثلثية',
        examSource: 'ثانوية عامة 2021 دور أول'
      },
      {
        id: 'pq_calc_1_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: '2026-10-20',
        verifiedBySympy: true,
        questionNumber: 2,
        questionText:
          'سلم طوله $10$ أمتار يستند بطرفه العلوي على حائط رأسي وبطرفه السفلي على أرض أفقية، فإذا انزلق الطرف السفلي مبتعداً عن الحائط بمعدل $2\\text{ m/s}$، فإن معدل تغير ارتفاع الطرف العلوي عندما يبعد الطرف السفلي $6$ أمتار عن الحائط يساوي:',
        options: [
          { key: 'A', text: '$-2\\text{ m/s}$' },
          { key: 'B', text: '$-1.5\\text{ m/s}$' },
          { key: 'C', text: '$1.5\\text{ m/s}$' },
          { key: 'D', text: '$-0.75\\text{ m/s}$' }
        ],
        correctKey: 'B',
        explanation:
          'من نظرية فيثاغورس: $x^2 + y^2 = 100$. عندما $x = 6$ يكون $y = 8$. بالاشتقاق بالنسبة للزمن: $2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0 \\implies 6(2) + 8\\frac{dy}{dt} = 0 \\implies \\frac{dy}{dt} = -1.5\\text{ m/s}$.',
        solutionSteps: [
          'العلاقة الهندسية بين البعد الأفقي $x$ والارتفاع الرأسي $y$: $x^2 + y^2 = 10^2 = 100$.',
          'عند اللحظة $x = 6$: نحسب $y = \\sqrt{100 - 36} = 8$ أمتار.',
          'نشتق طرفي العلاقة بالنسبة للزمن $t$: $2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$.',
          'بالتعويض ($x=6, y=8, \\frac{dx}{dt}=2$): $12 + 8\\frac{dy}{dt} = 0 \\implies \\frac{dy}{dt} = -\\frac{12}{8} = -1.5\\text{ m/s}$.'
        ],
        hints: [
          'ارسم المثلث القائم الذي يشكله السلم مع الحائط والأرض وحدد الثوابت والمتغيرات.',
          'اربط بين $x$ و $y$ وطول السلم الثابت $10$ باستخدام نظرية فيثاغورس قبل الاشتقاق.',
          'احسب قيمة $y$ لحظة $x = 6$ أولاً، ثم اشتق المعادلة $x^2 + y^2 = 100$ بالنسبة للزمن $t$.'
        ],
        difficulty: 'A',
        targetedLearningOutcome: 'حل مسائل السلالم والمعدلات الزمنية المرتبطة',
        examSource: 'ثانوية عامة 2023 دور أول'
      },
      {
        id: 'pq_calc_1_3',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: '2026-10-20',
        verifiedBySympy: true,
        questionNumber: 3,
        questionText: 'ميل المماس للمنحنى البارامتري $x = t^2 - 1$ ، $y = t^3 - 4$ عند $t = 2$ يساوي:',
        options: [
          { key: 'A', text: '$6$' },
          { key: 'B', text: '$4$' },
          { key: 'C', text: '$1.5$' },
          { key: 'D', text: '$3$' }
        ],
        correctKey: 'D',
        explanation:
          '$\\frac{dx}{dt} = 2t$ و $\\frac{dy}{dt} = 3t^2$. إذن $\\frac{dy}{dx} = \\frac{3t^2}{2t} = \\frac{3}{2}t$. عند $t = 2$: ميل المماس يساوي $\\frac{3}{2}(2) = 3$.',
        solutionSteps: [
          'نحسب مشتقة $x$ بالنسبة للوسيط $t$: $\\frac{dx}{dt} = 2t$.',
          'نحسب مشتقة $y$ بالنسبة للوسيط $t$: $\\frac{dy}{dt} = 3t^2$.',
          'نطبق قاعدة الاشتقاق البارامتري: $\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt} = \\frac{3t^2}{2t}$.',
          'نعوض عن $t = 2$: $\\frac{3(4)}{2(2)} = \\frac{12}{4} = 3$.'
        ],
        hints: [
          'ميل المماس هو $\\frac{dy}{dx}$، لكن كلّاً من $x$ و $y$ دالة في الوسيط $t$.',
          'استخدم قاعدة الاشتقاق البارامتري: $\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}$ بشرط $\\frac{dx}{dt} \\neq 0$.',
          'أوجد $\\frac{dx}{dt}$ و $\\frac{dy}{dt}$ بشكل مستقل، ثم اقسمهما قبل أو بعد التعويض بقيمة $t = 2$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'الاشتقاق البارامتري وحساب ميل المماس',
        examSource: 'تجريبي 2024'
      }
    ]
  },
  {
    id: 'unit_calc_02',
    unitNumber: 2,
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    title: 'الوحدة الثانية: الدوال الأسية واللوغاريتمية والعدد النيبيري e وتكاملاتها',
    description:
      'نهايات العدد النيبيري، اشتقاق وتكامل الدوال الأسية ذات الأساس الطبيعي والعام، اشتقاق وتكامل الدوال اللوغاريتمية، والتكامل بالتجزيء.',
    learningOutcomes: [
      'استخدام نهايات العدد النيبيري لحساب النهايات المتقدمة',
      'تطبيق قوانين اشتقاق الدوال الأسية واللوغاريتمية',
      'إتقان التكامل بالتجزيء وتكامل الكسور التي بسطها مشتقة مقامها'
    ],
    status: 'not_started',
    studyNotesSummary: [
      '$\\lim_{x \\to 0}(1 + x)^{1/x} = e$ و $\\lim_{x \\to \\infty}(1 + \\frac{1}{x})^x = e$.',
      '$\\frac{d}{dx}(e^x) = e^x$ و $\\frac{d}{dx}(\\ln|x|) = \\frac{1}{x}$.',
      'تكامل كسر بسطه مشتقة مقامه: $\\int \\frac{f\'(x)}{f(x)}\\,dx = \\ln|f(x)| + C$.',
      'التكامل بالتجزيء: $\\int u\\,dv = u v - \\int v\\,du$.'
    ],
    localResourcesCount: 3,
    lastUpdatedDate: '2026-10-22',
    practiceQuestions: [
      {
        id: 'pq_calc_2_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: '2026-10-22',
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'قيمة التكامل $\\int \\frac{2x + 3}{x^2 + 3x + 5}\\,dx$ تساوي:',
        options: [
          { key: 'A', text: '$\\ln|x^2 + 3x + 5| + C$' },
          { key: 'B', text: '$(x^2 + 3x + 5)^2 + C$' },
          { key: 'C', text: '$2\\ln|x^2 + 3x + 5| + C$' },
          { key: 'D', text: '$e^{x^2 + 3x + 5} + C$' }
        ],
        correctKey: 'A',
        explanation:
          'مشتقة المقام $f(x) = x^2 + 3x + 5$ هي $f\'(x) = 2x + 3$، وهي مطابقة تماماً للبسط. إذن التكامل يساوي $\\ln|x^2 + 3x + 5| + C$.',
        solutionSteps: [
          'نفرض $f(x) = x^2 + 3x + 5$.',
          'نشتق المقام: $f\'(x) = 2x + 3$.',
          'نلاحظ أن البسط يساوي تماماً $f\'(x)$، فنطبق قاعدة اللوغاريتم الطبيعي للتكامل.'
        ],
        hints: [
          'افحص العلاقة بين مشتقة المقام والبسط قبل التفكير في تحليل الكسر.',
          'تذكّر القاعدة: $\\int \\frac{f\'(x)}{f(x)}\\,dx = \\ln|f(x)| + C$.',
          'احسب $\\frac{d}{dx}(x^2 + 3x + 5)$ وقارن الناتج ببسط الكسر.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'تكامل البسط مشتقة المقام',
        examSource: 'ثانوية عامة 2022'
      },
      {
        id: 'pq_calc_2_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: '2026-10-22',
        verifiedBySympy: true,
        questionNumber: 2,
        questionText: 'ناتج التكامل بالتجزيء $\\int x e^x\\,dx$ يساوي:',
        options: [
          { key: 'A', text: '$x e^x + e^x + C$' },
          { key: 'B', text: '$x e^x - e^x + C$' },
          { key: 'C', text: '$\\frac{1}{2}x^2 e^x + C$' },
          { key: 'D', text: '$e^x - x + C$' }
        ],
        correctKey: 'B',
        explanation:
          'نفرض $u = x \\implies du = dx$، و $dv = e^x\\,dx \\implies v = e^x$. إذن التكامل $= u v - \\int v\\,du = x e^x - \\int e^x\\,dx = x e^x - e^x + C$.',
        solutionSteps: [
          'نختار $u = x$ للتبسيط بالاشتقاق: $du = dx$.',
          'نختار $dv = e^x\\,dx$ ونكاملها: $v = e^x$.',
          'نعوض في صيغة التجزيء: $u v - \\int v\\,du = x e^x - \\int e^x\\,dx$.',
          'نجري التكامل المتبقي لنحصل على $x e^x - e^x + C$.'
        ],
        hints: [
          'هذا حاصل ضرب كثيرة حدود في دالة أسية؛ نختار الدالة التي تتبسط بالاشتقاق لتكون $u$.',
          'استخدم صيغة التكامل بالتجزيء: $\\int u\\,dv = u v - \\int v\\,du$.',
          'ضع $u = x$ و $dv = e^x\\,dx$ ثم أوجد $du$ و $v$ وعوّض في القانون.'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'تطبيق التكامل بالتجزيء',
        examSource: 'ثانوية عامة 2023 دور ثان'
      }
    ]
  },
  {
    id: 'unit_calc_03',
    unitNumber: 3,
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    title: 'الوحدة الثالثة: سلوك الدالة وتطبيقات القيم العظمى والصغرى ورسم المنحنيات',
    description:
      'التزايد والتناقص، القيم العظمى والصغرى المحلية والمطلقة، التحدب لأعلى ولأسفل ونقاط الانقلاب، وخطوات رسم المنحنيات العامة.',
    learningOutcomes: [
      'تحديد فترات التزايد والتناقص والنقاط الحرجة من إشارة المشتقة الأولى',
      'تحديد التحدب ونقاط الانقلاب من إشارة المشتقة الثانية',
      'حل المسائل الهندسية للقيم العظمى والصغرى المطلقة'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'النقاط الحرجة: عندما $f\'(x) = 0$ أو غير معرفة مع انتمائها لمجال الدالة.',
      'نقاط الانقلاب: $f\'\'(x) = 0$ وتغير إشارة $f\'\'(x)$ حول النقطة.'
    ],
    localResourcesCount: 5,
    lastUpdatedDate: '2026-10-25',
    practiceQuestions: [
      {
        id: 'pq_calc_3_1',
        questionVersion: 1,
        reviewStatus: 'unreviewed',
        questionNumber: 1,
        questionText: 'نقطة الانقلاب للمنحنى $y = x^3 - 3x^2 + 5$ هي:',
        options: [
          { key: 'A', text: '$(0, 5)$' },
          { key: 'B', text: '$(1, 3)$' },
          { key: 'C', text: '$(2, 1)$' },
          { key: 'D', text: '$(-1, 1)$' }
        ],
        correctKey: 'B',
        explanation:
          '$y\' = 3x^2 - 6x$ و $y\'\' = 6x - 6 = 0 \\implies x = 1$. بالتعويض في الدالة الأصلية: $y = 1 - 3 + 5 = 3$.',
        difficulty: 'C',
        targetedLearningOutcome: 'إيجاد نقاط الانقلاب',
        examSource: 'ثانوية عامة 2021'
      }
    ]
  },

  // ==========================================
  // STATICS (الاستاتيكا) - PILOT REVIEWED UNIT 1
  // ==========================================
  {
    id: 'unit_stat_01',
    unitNumber: 1,
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    title: 'الوحدة الأولى: الاحتكاك واتزان جسم على مستوى أفقي ومائل خشن',
    description:
      'قوى الاحتكاك السكوني والحركي، معامل الاحتكاك السكوني وزاوية الاحتكاك، رد الفعل المحصل، واتزان جسم على مستوى أفقي أو مائل خشن.',
    learningOutcomes: [
      'التمييز بدقة بين قوة الاحتكاك العادية وقوة الاحتكاك السكوني النهائي $f_s = \\mu_s R$',
      'حساب رد الفعل المحصل وزاوية الاحتكاك $\\lambda$',
      'تحليل القوى على المستوى المائل وإيجاد القوة التي تجعل الجسم على وشك الحركة'
    ],
    status: 'not_started',
    studyNotesSummary: [
      '$f_s = \\mu_s R = \\tan(\\lambda) R$.',
      'رد الفعل المحصل: $R\' = \\sqrt{R^2 + f_s^2} = R\\sqrt{1 + \\mu_s^2} = R\\sec(\\lambda)$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: '2026-10-18',
    practiceQuestions: [
      {
        id: 'pq_stat_1_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الاستاتيكا - التوجيه الفني',
        reviewedAt: '2026-10-18',
        verifiedBySympy: true,
        questionNumber: 1,
        questionText:
          'جسم وزنه $40\\text{ N}$ موضوع على مستوى أفقي خشن معامل الاحتكاك السكوني بينهما $\\mu_s = 0.25$. فإن أقل قوة أفقية تجعل الجسم على وشك الحركة تساوي:',
        options: [
          { key: 'A', text: '$20\\text{ N}$' },
          { key: 'B', text: '$40\\text{ N}$' },
          { key: 'C', text: '$160\\text{ N}$' },
          { key: 'D', text: '$10\\text{ N}$' }
        ],
        correctKey: 'D',
        explanation:
          'من الاتزان الرأسي: رد الفعل العمودي $R = W = 40\\text{ N}$. القوة الأفقية اللازمة لوشك الحركة تساوي قوة الاحتكاك السكوني النهائي: $F = f_s = \\mu_s R = 0.25 \\times 40 = 10\\text{ N}$.',
        solutionSteps: [
          'نوازن القوى الرأسية على المستوى الأفقي: $R = W = 40\\text{ N}$.',
          'عندما يكون الجسم على وشك الحركة أفقياً فإن $F = f_s = \\mu_s R$.',
          'بالتعويض: $F = 0.25 \\times 40 = 10\\text{ N}$.'
        ],
        hints: [
          'على مستوى أفقي وبقوة أفقية، القوى الرأسية هي الوزن ورد الفعل العمودي فقط.',
          'تذكّر أن أقصى قوة احتكاك سكوني تُعطى بالعلاقة $f_s = \\mu_s R$.',
          'أوجد رد الفعل العمودي $R$ أولاً من الاتزان الرأسي ثم اضربه في معامل الاحتكاك $0.25$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب قوة الاحتكاك النهائي على مستوى أفقي',
        examSource: 'ثانوية عامة 2021 دور ثان'
      }
    ]
  },
  {
    id: 'unit_stat_04',
    unitNumber: 4,
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    title: 'الوحدة الرابعة: الاتزان العام وتطبيقات القضبان والسلالم',
    description:
      'شروط الاتزان العام لجسم صلب وتطبيقات القضبان المرتكزة والمفصلية والسلالم وتحديد ردود الأفعال.',
    learningOutcomes: [
      'تطبيق شروط الاتزان العام: $\\sum F_x = 0$ ، $\\sum F_y = 0$ ، $\\sum M = 0$',
      'حل مسائل السلالم والقضبان المستندة على حوائط رأسية ملساء وأرضيات خشنة'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'شروط الاتزان العام: $\\sum F_x = 0$ و $\\sum F_y = 0$ و $\\sum M_O = 0$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: '2026-10-24',
    practiceQuestions: [
      {
        id: 'pq_stat_4_1',
        questionVersion: 1,
        reviewStatus: 'unreviewed',
        questionNumber: 1,
        questionText:
          'قضيب منتظم $AB$ وزنه $W$ متزن في وضع أفقي على وتدين عند $A$ و $C$ (حيث $C$ تبعد ربع طول القضيب عن $B$). فإن النسبة $R_A : R_C$ تساوي:',
        options: [
          { key: 'A', text: '$2 : 3$' },
          { key: 'B', text: '$1 : 3$' },
          { key: 'C', text: '$1 : 2$' },
          { key: 'D', text: '$1 : 1$' }
        ],
        correctKey: 'C',
        explanation:
          'بأخذ العزوم حول $A$ لطول $4L$: $R_C(3L) = W(2L) \\implies R_C = \\frac{2}{3}W$ و $R_A = \\frac{1}{3}W$.',
        difficulty: 'B',
        targetedLearningOutcome: 'حساب ردود الأفعال في الاتزان العام',
        examSource: 'ثانوية عامة 2023 دور أول'
      }
    ]
  },

  // ==========================================
  // DYNAMICS (الديناميكا) - UNREVIEWED CONTENT GATE TEST UNIT
  // ==========================================
  {
    id: 'unit_dyn_01',
    unitNumber: 1,
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    title: 'الوحدة الأولى: تفاضل وتكامل الدوال المتجهة وكمية الحركة',
    description:
      'متجه الموضع، الإزاحة، السرعة $v = \\frac{dx}{dt}$، العجلة $a = \\frac{dv}{dt} = v\\frac{dv}{dx}$، وكمية الحركة.',
    learningOutcomes: [
      'التفرقة بين العجلة كدالة في الزمن وكدالة في الموضع $a = v\\frac{dv}{dx}$',
      'تطبيق التكامل المحدد لحساب الإزاحة والمسافة الكلية المقطوعة'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'عندما تكون $v$ دالة في $x$ نستخدم $a = v\\frac{dv}{dx}$.'
    ],
    localResourcesCount: 3,
    lastUpdatedDate: '2026-10-15',
    practiceQuestions: [
      {
        id: 'pq_dyn_1_1',
        questionVersion: 1,
        reviewStatus: 'unreviewed',
        questionNumber: 1,
        questionText:
          'جسيم يتحرك في خط مستقيم بحيث كانت سرعته $v$ تعطى بالعلاقة $v^2 = 9 - x^2$، فإن عجلته $a$ عند $x = 2$ تساوي:',
        options: [
          { key: 'A', text: '$2\\text{ m/s}^2$' },
          { key: 'B', text: '$-2\\text{ m/s}^2$' },
          { key: 'C', text: '$-4\\text{ m/s}^2$' },
          { key: 'D', text: '$5\\text{ m/s}^2$' }
        ],
        correctKey: 'B',
        explanation:
          'باشتقاق الطرفين بالنسبة إلى $x$: $2v\\frac{dv}{dx} = -2x \\implies a = -x = -2\\text{ m/s}^2$.',
        difficulty: 'A',
        targetedLearningOutcome: 'إيجاد العجلة عندما تكون السرعة دالة في الموضع',
        examSource: 'ثانوية عامة 2022 دور أول'
      }
    ]
  },

  // ==========================================
  // PHYSICS (الفيزياء) - UNREVIEWED CONTENT GATE TEST UNIT
  // ==========================================
  {
    id: 'unit_phys_01',
    unitNumber: 1,
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'الفصل الأول: التيار الكهربي وقانون أوم وقوانين كيرشوف',
    description:
      'شدة التيار، فرق الجهد، المقاومة النوعية، قانون أوم للدائرة المغلقة، وقانونا كيرشوف.',
    learningOutcomes: [
      'حساب المقاومة المكافئة للدائرة وإيجاد التيارات',
      'تطبيق قانون أوم للدائرة المغلقة $V = V_B - I r$'
    ],
    status: 'not_started',
    studyNotesSummary: [
      '$R = \\rho_e \\frac{L}{A}$ و $\\sigma = \\frac{1}{\\rho_e}$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: '2026-10-23',
    practiceQuestions: [
      {
        id: 'pq_phys_1_1',
        questionVersion: 1,
        reviewStatus: 'unreviewed',
        questionNumber: 1,
        questionText:
          'سُحب سلك معدني بانتظام حتى زاد طوله بنسبة $50\\%$ من طوله الأصلي، فإن مقاومته الكهربية تصبح:',
        options: [
          { key: 'A', text: '$0.5$ من قيمتها الأصلية' },
          { key: 'B', text: '$1.5$ من قيمتها الأصلية' },
          { key: 'C', text: '$3$ من قيمتها الأصلية' },
          { key: 'D', text: '$2.25$ من قيمتها الأصلية' }
        ],
        correctKey: 'D',
        explanation:
          'بثبات الحجم: $L_2 = 1.5 L_1$ و $A_2 = \\frac{A_1}{1.5}$، وبالتالي $R_2 / R_1 = (1.5)^2 = 2.25$.',
        difficulty: 'B',
        targetedLearningOutcome: 'تأثير سحب وتشكيل السلك على المقاومة',
        examSource: 'ثانوية عامة 2021 دور أول'
      }
    ]
  },
  ...updatedCurriculumUnits
];

export const initialMonthlyExams: MonthlyExam[] = [
  {
    id: 'exam_oct_2026',
    monthName: 'اختبار شهر أكتوبر ٢٠٢٦ (مراجَع)',
    targetMonth: '2026-10',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل والاستاتيكا',
    title: 'الاختبار التشخيصي لشهر أكتوبر: اشتقاق الدوال المثلثية والاحتكاك',
    durationMinutes: 45,
    totalMarks: 20,
    isCompleted: false,
    questions: [
      {
        id: 'mq_oct_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: '2026-10-20',
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'إذا كانت $y = \\sec(x)\\tan(x)$، فإن $\\frac{dy}{dx}$ عند $x = 0$ تساوي:',
        options: [
          { key: 'A', text: '$0$' },
          { key: 'B', text: '$1$' },
          { key: 'C', text: '$2$' },
          { key: 'D', text: '$-1$' }
        ],
        correctKey: 'B',
        explanation:
          'بقاعدة مشتقة الضرب: $\\frac{dy}{dx} = \\sec(x)\\tan^2(x) + \\sec^3(x)$. عند $x = 0$: $\\tan(0) = 0$ و $\\sec(0) = 1$، إذن الناتج $0 + 1^3 = 1$.',
        solutionSteps: [
          'طبق قاعدة مشتقة حاصل ضرب دالتين: $(fg)\' = f\'g + fg\'$.',
          'مشتقة $\\sec x$ هي $\\sec x \\tan x$، ومشتقة $\\tan x$ هي $\\sec^2 x$.',
          'إذن $\\frac{dy}{dx} = \\sec x \\tan^2 x + \\sec^3 x$.',
          'بالتعويض عند $x = 0$: $1 \\cdot 0^2 + 1^3 = 1$.'
        ],
        hints: [
          'هذه الدالة حاصل ضرب دالتين مثلثيتين: $\\sec x$ و $\\tan x$.',
          'استخدم قاعدة مشتقة الضرب مع $\\frac{d}{dx}(\\sec x) = \\sec x \\tan x$ و $\\frac{d}{dx}(\\tan x) = \\sec^2 x$.',
          'اكتب المشتقة بدلالة $\\sec x$ و $\\tan x$ ثم عوض بـ $x = 0$ حيث $\\cos(0)=1$ و $\\sin(0)=0$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'مشتقة حاصل ضرب دالتين مثلثيتين'
      },
      {
        id: 'mq_oct_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الاستاتيكا - التوجيه الفني',
        reviewedAt: '2026-10-20',
        verifiedBySympy: true,
        questionNumber: 2,
        questionText:
          'جسم وزنه $60\\text{ kg.wt}$ موضوع على مستوى خشن يميل على الأفقي بزاوية $30^\\circ$، فإذا كان معامل الاحتكاك السكوني $\\mu_s = \\frac{\\sqrt{3}}{3}$، فإن القوة الموازية لخط أكبر ميل وتجعل الجسم على وشك الحركة لأعلى تساوي:',
        options: [
          { key: 'A', text: '$40\\text{ kg.wt}$' },
          { key: 'B', text: '$30\\text{ kg.wt}$' },
          { key: 'C', text: '$60\\text{ kg.wt}$' },
          { key: 'D', text: '$50\\text{ kg.wt}$' }
        ],
        correctKey: 'C',
        explanation:
          '$R = 60\\cos 30^\\circ = 30\\sqrt{3}$، وقوة الاحتكاك $f_s = \\frac{\\sqrt{3}}{3}\\cdot 30\\sqrt{3} = 30$. إذن $P = 60\\sin 30^\\circ + f_s = 30 + 30 = 60\\text{ kg.wt}$.',
        solutionSteps: [
          'حلل الوزن $W = 60$ إلى مركبتين: $60\\cos 30^\\circ$ عمودية و $60\\sin 30^\\circ$ موازية للمستوى لأسفل.',
          'أوجد رد الفعل العمودي: $R = 60\\cos 30^\\circ = 30\\sqrt{3}$.',
          'احسب قوة الاحتكاك السكوني النهائي لأسفل: $f_s = \\mu_s R = \\frac{\\sqrt{3}}{3}(30\\sqrt{3}) = 30$.',
          'اجمع القوتين المؤثرتين لأسفل لإيجاد القوة لأعلى: $P = 60(0.5) + 30 = 60\\text{ kg.wt}$.'
        ],
        hints: [
          'عندما يكون الجسم على وشك الحركة لأعلى، يكون اتجاه قوة الاحتكاك السكوني لأسفل المستوى.',
          'القوة الموازية لأعلى تساوي مجموع مركبة الوزن لأسفل وقوة الاحتكاك: $P = W\\sin\\theta + \\mu_s W\\cos\\theta$.',
          'احسب $R = 60\\cos 30^\\circ$ ثم اضربها في $\\frac{\\sqrt{3}}{3}$ قبل جمعها مع $60\\sin 30^\\circ$.'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'اتزان جسم على مستوى مائل خشن'
      }
    ]
  },
  {
    id: 'exam_nov_2026',
    monthName: 'اختبار شهر نوفمبر ٢٠٢٦ (قيد المراجعة)',
    targetMonth: '2026-11',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا والفيزياء',
    title: 'اختبار نوفمبر التقييمي: الدوال المتجهة وقوانين نيوتن',
    durationMinutes: 60,
    totalMarks: 25,
    isCompleted: false,
    questions: [
      {
        id: 'mq_nov_1',
        questionVersion: 1,
        reviewStatus: 'unreviewed',
        questionNumber: 1,
        questionText:
          'قطار كتلته $200$ طن يتحرك على طريق أفقي بسرعة منتظمة $72\\text{ km/h}$ ضد مقاومات تعادل $5\\text{ kg.wt}$ لكل طن، فإن قدرة آلة القطار بالحصان تساوي تقريباً:',
        options: [
          { key: 'A', text: '$150$ حصان' },
          { key: 'B', text: '$200$ حصان' },
          { key: 'C', text: '$266.7$ حصان' },
          { key: 'D', text: '$350$ حصان' }
        ],
        correctKey: 'C',
        explanation:
          'السرعة $v = 72 \\times \\frac{5}{18} = 20\\text{ m/s}$، والمقاومة $R = 1000\\text{ kg.wt}$، إذن القدرة $= \\frac{1000 \\times 20}{75} \\approx 266.7$ حصان.',
        difficulty: 'B',
        targetedLearningOutcome: 'حساب القدرة بالحصان في الحركة المنتظمة'
      }
    ]
  },
  {
    id: 'exam_midyear_2027',
    monthName: 'اختبار نصف العام (قيد المراجعة)',
    targetMonth: '2027-01',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'الرياضيات البحتة والتطبيقية',
    title: 'مراجعة منتصف العام: ذات الحدين والتفاضل',
    durationMinutes: 120,
    totalMarks: 60,
    isCompleted: false,
    questions: [
      {
        id: 'mq_mid_1',
        questionVersion: 1,
        reviewStatus: 'unreviewed',
        questionNumber: 1,
        questionText: 'في مفكوك $(x + \\frac{1}{x})^{10}$، الحد الخالي من $x$ هو الحد رقم:',
        options: [
          { key: 'A', text: 'الخامس ($T_5$)' },
          { key: 'B', text: 'السادس ($T_6$)' },
          { key: 'C', text: 'السابع ($T_7$)' },
          { key: 'D', text: 'الرابع ($T_4$)' }
        ],
        correctKey: 'B',
        explanation:
          'الحد العام $T_{r+1} = \\binom{10}{r} x^{10-2r}$؛ وبوضع $10 - 2r = 0$ ينتج $r = 5$ أي الحد السادس.',
        difficulty: 'C',
        targetedLearningOutcome: 'نظرية ذات الحدين وإيجاد الحد الخالي من المتغير'
      }
    ]
  },
  {
    id: 'exam_ar_2026',
    monthName: 'اختبار اللغة العربية الشامل ٢٠٢٦/٢٠٢٧ (مراجَع)',
    targetMonth: '2026-12',
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    title: 'اختبار شامل في النحو والأدب والبلاغة والنصوص المتحررة',
    durationMinutes: 60,
    totalMarks: 20,
    isCompleted: false,
    questions: [
      {
        id: 'mq_ar_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: '2026-12-22',
        questionNumber: 1,
        questionText: 'في جملة: «إنْ تتَّقِ اللهَ فسوفَ تنالُ رضا ربِّك»، سبب اقتران جواب الشرط بالفاء هو:',
        options: [
          { key: 'A', text: 'جملة اسمية مثبتة' },
          { key: 'B', text: 'جملة فعلية مبدوءة بالتسويف (سوف)' },
          { key: 'C', text: 'جملة فعلية فعلها جامد' },
          { key: 'D', text: 'جملة فعلية مبدوءة بـ (قد)' }
        ],
        correctKey: 'B',
        explanation: 'يقترن جواب الشرط بالفاء إذا كان جملة فعلية مسبوقة بالتسويف (السين أو سوف)، ويعود الفعل «تنالُ» مرفوعاً بعد الفاء.',
        solutionSteps: [
          'نحدد أسلوب الشرط: الأداة (إنْ)، فعل الشرط (تتَّقِ)، وجواب الشرط (فسوفَ تنالُ).',
          'نسترجع قاعدة: «اسمية طلبية وبجامد وبما ولن وقد وبالتسويف».',
          'بما أن الجواب مبدوء بـ (سوف) فقد وجب اقترانه بالفاء.'
        ],
        hints: [
          'انظر إلى الكلمة التي تلت الفاء مباشرة في جملة جواب الشرط.',
          'تذكر بيت الشعر: اسمية طلبية وبجامد وبما ولن وقد وبالتسويف.',
          'الفعل بعد (فسوف) يكون مرفوعاً وليس مجزوماً.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'اقتران جواب الشرط بالفاء وإعراب الفعل بعدها'
      },
      {
        id: 'mq_ar_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: '2026-12-22',
        questionNumber: 2,
        questionText: 'أي من الجمل الآتية اشتملت على اسم ممنوع من الصرف مجرور بالفتحة؟',
        options: [
          { key: 'A', text: 'صلَّيتُ في المساجدِ الأثرية' },
          { key: 'B', text: 'مررتُ بمساجدَ أثريةٍ كثيرة' },
          { key: 'C', text: 'مررتُ بمساجدِ المدينةِ القديمة' },
          { key: 'D', text: 'المساجدُ عامرةٌ بالمصلين' }
        ],
        correctKey: 'B',
        explanation: 'كلمة «مساجدَ» صيغة منتهى الجموع ممنوعة من الصرف، وقد جاءت نكرة غير معرّفة بـ (ال) وغير مضافة فجُرّت بالفتحة نيابة عن الكسرة.',
        solutionSteps: [
          'الممنوع من الصرف يُجر بالفتحة إذا خلا من (ال) والإضافة.',
          'في (A) عُرِّف بـ (ال)، وفي (C) أُضيف إلى (المدينة)، وفي (D) مرفوع مبتدأ.',
          'إذن الإجابة الصحيحة هي (B): بمساجدَ.'
        ],
        hints: [
          'الممنوع من الصرف يُجر بالكسرة مع (ال) أو الإضافة.',
          'ابحث عن كلمة «مساجد» نكرة بعد حرف الجر ويتبعها نعت لا مضاف إليه.',
          'في «بمساجدَ أثريةٍ»، «أثرية» نعت وليست مضافاً إليه فالجَر بالفتحة.'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'إعراب الممنوع من الصرف بالفتحة والكسرة'
      }
    ]
  },
  {
    id: 'exam_en_2026',
    monthName: 'New Hello! English Assessment 2026/2027 (مراجَع)',
    targetMonth: '2026-12',
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'Comprehensive Grammar, Vocabulary & Reading Check (Units 1–6)',
    durationMinutes: 45,
    totalMarks: 20,
    isCompleted: false,
    questions: [
      {
        id: 'mq_en_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة الإنجليزية - مراجعة معتمدة',
        reviewedAt: '2026-12-22',
        questionNumber: 1,
        questionText: 'No sooner _____ the final report than she sent it to the manager.',
        options: [
          { key: 'A', text: 'she had finished' },
          { key: 'B', text: 'had she finished' },
          { key: 'C', text: 'she finished' },
          { key: 'D', text: 'has she finished' }
        ],
        correctKey: 'B',
        explanation: 'عند بدء الجملة بـ No sooner نستخدم صيغة القلب (Inversion): No sooner + had + subject + p.p. ... than + past simple.',
        solutionSteps: [
          'Notice the sentence starts with the negative adverbial phrase "No sooner".',
          'Inversion is required: auxiliary verb (had) comes before the subject (she).',
          'Therefore "had she finished" is the only grammatically correct choice.'
        ],
        hints: [
          'Negative adverbials at the start of a sentence trigger inversion.',
          'Use: No sooner + had + subject + past participle.',
          'Compare "she had finished" (normal order) vs "had she finished" (inverted order).'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'Inversion with No sooner / Hardly / Scarcely'
      },
      {
        id: 'mq_en_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة الإنجليزية - مراجعة معتمدة',
        reviewedAt: '2026-12-22',
        questionNumber: 2,
        questionText: 'The lights are completely off and his car is gone. He _____ left for the airport.',
        options: [
          { key: 'A', text: 'can’t have' },
          { key: 'B', text: 'must have' },
          { key: 'C', text: 'shouldn’t have' },
          { key: 'D', text: 'might not have' }
        ],
        correctKey: 'B',
        explanation: 'الاستنتاج الإيجابي القوي في الماضي مع وجود دليل ملموس (الأنوار مطفأة والسيارة غير موجودة) يستخدم must have + p.p.',
        solutionSteps: [
          'Identify the context: strong evidence about a past action.',
          'For near-certain positive deduction in the past, use "must have + p.p.".',
          'Correct option: B.'
        ],
        hints: [
          'Is the speaker certain or expressing impossibility?',
          'Positive certainty in the past uses must have + p.p.',
          'Rule out "can’t have" because the evidence supports that he left.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'Modal verbs for deduction in the past'
      }
    ]
  },
  {
    id: 'exam_alg_2026',
    monthName: 'اختبار الجبر والهندسة الفراغية ٢٠٢٦/٢٠٢٧ (مراجَع)',
    targetMonth: '2026-12',
    subjectCode: 'ALGEBRA',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    title: 'اختبار شامل في الجذور التكعيبية للواحد الصحيح والمتجهات والمستوى',
    durationMinutes: 50,
    totalMarks: 20,
    isCompleted: false,
    questions: [
      {
        id: 'mq_alg_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الجبر والهندسة الفراغية - التوجيه الفني',
        reviewedAt: '2026-12-22',
        questionNumber: 1,
        questionText: 'إذا كانت $\\omega$ أحد الجذور التكعيبية غير الحقيقية للواحد الصحيح، فإن قيمة $(1 + \\omega - \\omega^2)^3$ تساوي:',
        options: [
          { key: 'A', text: '$8$' },
          { key: 'B', text: '$-8$' },
          { key: 'C', text: '$0$' },
          { key: 'D', text: '$-1$' }
        ],
        correctKey: 'B',
        explanation: 'من الخاصية $1 + \\omega + \\omega^2 = 0$ نجد $1 + \\omega = -\\omega^2$. إذن المقدار $(-2\\omega^2)^3 = -8\\omega^6 = -8(1) = -8$.',
        solutionSteps: [
          'استبدل $1 + \\omega$ بـ $-\\omega^2$.',
          'اجمع داخل القوس: $-\\omega^2 - \\omega^2 = -2\\omega^2$.',
          'ارفع للأس $3$: $(-2)^3 \\cdot \\omega^6 = -8 \\cdot (\\omega^3)^2 = -8$.'
        ],
        hints: [
          'استخدم العلاقة الأساسية $1 + \\omega + \\omega^2 = 0$.',
          'حوّل المقدار داخل القوس إلى حد واحد بدلالة $\\omega^2$.',
          'تذكر أن $\\omega^3 = 1$ وبالتالي $\\omega^6 = 1$ عند الرفع للأس الثالث.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'خواص الجذور التكعيبية للواحد الصحيح (أوميجا)'
      },
      {
        id: 'mq_alg_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الجبر والهندسة الفراغية - التوجيه الفني',
        reviewedAt: '2026-12-22',
        questionNumber: 2,
        questionText: 'إذا كان المتجهان $\\vec{a} = (2, k, -1)$ و $\\vec{b} = (3, -2, 4)$ متعامدين، فإن قيمة $k$ تساوي:',
        options: [
          { key: 'A', text: '$1$' },
          { key: 'B', text: '$2$' },
          { key: 'C', text: '$-1$' },
          { key: 'D', text: '$5$' }
        ],
        correctKey: 'A',
        explanation: 'شرط التعامد هو $\\vec{a} \\cdot \\vec{b} = 0$: $(2)(3) + (k)(-2) + (-1)(4) = 0 \\Rightarrow 6 - 2k - 4 = 0 \\Rightarrow k = 1$.',
        solutionSteps: [
          'اضرب المركبات المتناظرة واجمعها: $2(3) + k(-2) + (-1)(4) = 0$.',
          'بسط المعادلة: $2 - 2k = 0$.',
          'إذن $k = 1$.'
        ],
        hints: [
          'متى يكون الضرب القياسي لمتجهين مساوياً للصفر؟',
          'طبّق $\\vec{a} \\cdot \\vec{b} = x_1 x_2 + y_1 y_2 + z_1 z_2 = 0$.',
          'بسّط المعادلة $6 - 2k - 4 = 0$ لإيجاد $k$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'الضرب القياسي وشرط التعامد في الفراغ'
      }
    ]
  },
  {
    id: 'exam_chem_2026',
    monthName: 'اختبار الكيمياء الشامل ٢٠٢٦/٢٠٢٧ (مراجَع)',
    targetMonth: '2026-12',
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    title: 'اختبار العناصر الانتقالية والاتزان الأيوني والكيمياء الكهربية والعضوية',
    durationMinutes: 45,
    totalMarks: 20,
    isCompleted: false,
    questions: [
      {
        id: 'mq_chem_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الكيمياء - مراجعة معتمدة',
        reviewedAt: '2026-12-22',
        questionNumber: 1,
        questionText: 'إذا كانت قيمة $\\text{pOH}$ لمحلول مائي عند $25^\\circ\\text{C}$ تساوي $4$، فإن قيمة $\\text{pH}$ للمحلول ونوعه هما:',
        options: [
          { key: 'A', text: '$\\text{pH} = 4$ (حمضي)' },
          { key: 'B', text: '$\\text{pH} = 10$ (قاعدي)' },
          { key: 'C', text: '$\\text{pH} = 7$ (متعادل)' },
          { key: 'D', text: '$\\text{pH} = 10$ (حمضي)' }
        ],
        correctKey: 'B',
        explanation: 'عند $25^\\circ\\text{C}$ يكون $\\text{pH} + \\text{pOH} = 14$، ومنه $\\text{pH} = 14 - 4 = 10 > 7$، إذن المحلول قاعدي.',
        solutionSteps: [
          'استخدم قانون الحاصل الأيوني للماء: $\\text{pH} = 14 - \\text{pOH}$.',
          'بالتعويض: $\\text{pH} = 14 - 4 = 10$.',
          'بما أن $\\text{pH} > 7$ فالمحلول قاعدي.'
        ],
        hints: [
          'تذكر العلاقة $\\text{pH} + \\text{pOH} = 14$ عند $25^\\circ\\text{C}$.',
          'احسب $\\text{pH} = 14 - 4$.',
          'قارن قيمة $\\text{pH}$ بالرقم $7$ لتحديد هل المحلول حمضي أم قاعدي.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب الأس الهيدروجيني pH وتحديد نوع المحلول'
      },
      {
        id: 'mq_chem_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الكيمياء - مراجعة معتمدة',
        reviewedAt: '2026-12-22',
        questionNumber: 2,
        questionText: 'الصيغة الجزيئية العامة للألكينات ذات السلسلة المفتوحة والرابطة المزدوجة الواحدة هي:',
        options: [
          { key: 'A', text: '$\\text{C}_n\\text{H}_{2n+2}$' },
          { key: 'B', text: '$\\text{C}_n\\text{H}_{2n}$' },
          { key: 'C', text: '$\\text{C}_n\\text{H}_{2n-2}$' },
          { key: 'D', text: '$\\text{C}_n\\text{H}_{2n+1}$' }
        ],
        correctKey: 'B',
        explanation: 'الألكانات صيغتها $\\text{C}_n\\text{H}_{2n+2}$، والألكينات $\\text{C}_n\\text{H}_{2n}$، والألكاينات $\\text{C}_n\\text{H}_{2n-2}$.',
        solutionSteps: [
          'اختر أبسط ألكين (الإيثين $\\text{C}_2\\text{H}_4$) للتحقق.',
          'بوضع $n=2$ في $\\text{C}_n\\text{H}_{2n}$ نحصل على $\\text{C}_2\\text{H}_4$.'
        ],
        hints: [
          'الألكانات مشبعة وذات روابط أحادية، والألكينات تحتوي على رابطة مزدوجة واحدة.',
          'جرّب التعويض بـ $n = 2$ للإيثين $\\text{C}_2\\text{H}_4$.',
          'كل رابطة مزدوجة تُنقص ذرتي هيدروجين عن صيغة الألكان $\\text{C}_n\\text{H}_{2n+2}$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'الصيغ العامة للهيدروكربونات الأليفاتية'
      }
    ]
  },
  {
    id: 'exam_phys_2026',
    monthName: 'اختبار الفيزياء الشامل ٢٠٢٦/٢٠٢٧ (مراجَع)',
    targetMonth: '2026-12',
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'اختبار التيار الكهربي والحث الكهرومغناطيسي والتيار المتردد',
    durationMinutes: 50,
    totalMarks: 20,
    isCompleted: false,
    questions: [
      {
        id: 'mq_phys_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الفيزياء - مراجعة معتمدة',
        reviewedAt: '2026-12-22',
        questionNumber: 1,
        questionText: 'في دائرة تيار متردد تحتوي على مقاومة $R = 3\\,\\Omega$ ومفاعلة حثية $X_L = 8\\,\\Omega$ ومفاعلة سعوية $X_C = 4\\,\\Omega$ متصلة على التوالي، فإن المعاوقة الكلية $Z$ تساوي:',
        options: [
          { key: 'A', text: '$5\\,\\Omega$' },
          { key: 'B', text: '$7\\,\\Omega$' },
          { key: 'C', text: '$15\\,\\Omega$' },
          { key: 'D', text: '$4\\,\\Omega$' }
        ],
        correctKey: 'A',
        explanation: '$Z = \\sqrt{R^2 + (X_L - X_C)^2} = \\sqrt{3^2 + (8 - 4)^2} = \\sqrt{9 + 16} = 5\\,\\Omega$.',
        solutionSteps: [
          'احسب الفرق بين المفاعلتين: $X_L - X_C = 8 - 4 = 4\\,\\Omega$.',
          'طبّق قانون المعاوقة: $Z = \\sqrt{R^2 + (X_L - X_C)^2} = \\sqrt{9 + 16} = 5\\,\\Omega$.'
        ],
        hints: [
          'المفاعلة الحثية والسعوية متعاكستان في الطور ($180^\\circ$).',
          'استخدم قانون المعاوقة الكلية $Z = \\sqrt{R^2 + (X_L - X_C)^2}$.',
          'احسب $\\sqrt{3^2 + 4^2}$ (مثلث فيثاغورس الشهير).'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب المعاوقة الكلية في دائرة RLC على التوالي'
      }
    ]
  },
  {
    id: 'exam_dyn_2026',
    monthName: 'اختبار الديناميكا الشامل ٢٠٢٦/٢٠٢٧ (مراجَع)',
    targetMonth: '2026-12',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    title: 'اختبار كمية الحركة وقوانين نيوتن والشغل والطاقة',
    durationMinutes: 45,
    totalMarks: 20,
    isCompleted: false,
    questions: [
      {
        id: 'mq_dyn_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الديناميكا - مراجعة معتمدة',
        reviewedAt: '2026-12-22',
        questionNumber: 1,
        questionText: 'جسم كتلته $4\\text{ kg}$ تتحرك بسرعة ثابتة، أثرت عليه قوة ثابتة $F = 20\\text{ N}$ لمدة $3\\text{ s}$ في اتجاه حركته، فإن التغير في سرعته $\\Delta v$ يساوي:',
        options: [
          { key: 'A', text: '$10\\text{ m/s}$' },
          { key: 'B', text: '$15\\text{ m/s}$' },
          { key: 'C', text: '$20\\text{ m/s}$' },
          { key: 'D', text: '$60\\text{ m/s}$' }
        ],
        correctKey: 'B',
        explanation: 'الدفع $I = F \\cdot \\Delta t = 20 \\times 3 = 60\\text{ N}\\cdot\\text{s} = m\\Delta v \\Rightarrow \\Delta v = \\frac{60}{4} = 15\\text{ m/s}$.',
        solutionSteps: [
          'احسب الدفع: $I = F \\cdot t = 20 \\times 3 = 60$.',
          'ساوي الدفع بالتغير في كمية الحركة: $m\\Delta v = 60$.',
          'اقسم على الكتلة $4$: $\\Delta v = 15\\text{ m/s}$.'
        ],
        hints: [
          'استخدم علاقة الدفع والتغير في كمية الحركة: $F\\Delta t = m\\Delta v$.',
          'احسب أولاً الدفع $I = 20 \\times 3$.',
          'اقسم الناتج على الكتلة $m = 4\\text{ kg}$ للحصول على $\\Delta v$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'تطبيق قانون الدفع والتغير في كمية الحركة'
      }
    ]
  }
];
