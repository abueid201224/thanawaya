import type { CurriculumUnit } from '../types';

const REVIEW_DATE = '2026-12-22';
const UPDATE_YEAR = '2026/2027';
const MOE_BOOKS_URL = 'https://studentbooks.moe.gov.eg/books/Books-sec/';
const MOE_LIB_URL = 'https://ellibrary.moe.gov.eg/Books/Books-sec/';
const MOE_ASSESS_URL = 'https://ellibrary.moe.gov.eg/Performance_Assessments';

export const updatedCurriculumUnits: CurriculumUnit[] = [
  // =========================================================================
  // ARABIC (اللغة العربية - 80 درجة - المنهج المعتمد 2026/2027)
  // =========================================================================
  {
    id: 'unit_ar_01',
    unitNumber: 1,
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    title: 'النحو (الوحدتان 1 و 2): النطق والإملاء، الأبنية والمشتقات والمصادر',
    description:
      'همزة القطع وألف الوصل، ال الشمسية والقمرية، التاء المربوطة والهاء، قواعد رسم الهمزة المتوسطة والمتطرفة، المشتقات العاملة (اسم الفاعل، صيغ المبالغة، اسم المفعول)، اسم التفضيل، اسم الآلة والزمان والمكان، والمصادر الصريحة والمؤولة والصناعية.',
    learningOutcomes: [
      'التمييز الدقيق بين همزة القطع وألف الوصل ورسم الهمزة في مختلف المواضع الإعرابية',
      'إعمال المشتقات (اسم الفاعل، صيغة المبالغة، اسم المفعول) وإعراب معمولها بدقة',
      'التفريق بين المصدر الصريح والمؤول والميمي والصناعي واسم المرة واسم الهيئة'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'اسم الفاعل وصيغة المبالغة يعملان عمل الفعل المبني للمعلوم؛ فما بعدهما فاعل أو مفعول به. أما اسم المفعول فيعمل عمل الفعل المبني للمجهول وما بعده نائب فاعل.',
      'حالات إعمال المشتق النكرة: أن يدل على الحال أو الاستقبال ويُعتمد على مبتدأ أو نفي أو استفهام أو موصوف أو نداء أو حال.',
      'الاسم المنسوب إذا وقع نعتاً يُعرب اسماً منسوباً لا مصدراً صناعياً؛ والمصدر الصناعي لا يكون نعتاً ولا معطوفاً على نعت.',
      'ألف الوصل تكون في: أمر الثلاثي، ماضي وأمر ومصدر الخماسي والسداسي، والأسماء العشرة، و(ال) التعريف.'
    ],
    localResourcesCount: 5,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - اللغة العربية للثانوية العامة',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 80,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_ar_1_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'في قول الشاعر: «أَمُعطِيَ الكِتابَ صَديقَك حقَّه»، إعراب كلمة «الكتاب» هو:',
        options: [
          { key: 'A', text: 'فاعل مرفوع وعلامة رفعه الضمة' },
          { key: 'B', text: 'مفعول به أول منصوب وعلامة نصبه الفتحة' },
          { key: 'C', text: 'مضاف إليه مجرور وعلامة جره الكسرة' },
          { key: 'D', text: 'نائب فاعل مرفوع وعلامة رفعه الضمة' }
        ],
        correctKey: 'B',
        explanation:
          'كلمة «معطيَ» اسم فاعل من الفعل (أعطى) الذي ينصب مفعولين، وقد اعتمدت على استفهام ودلّت على الحال والاستقبال ومنوّنة/عاملة، فـ «الكتابَ» مفعول به أول منصوب، و«حقَّه» مفعول به ثانٍ.',
        solutionSteps: [
          'نحدد المشتق العامل: «معطي» اسم فاعل من غير الثلاثي (أعطى).',
          'نتأكد من شرط العمل: نكرة اعتمدت على استفهام (الهمزة) ودلّت على الحال.',
          'الفعل «أعطى» متعدٍّ لمفعولين: فالأول «الكتابَ» مفعول به أول منصوب بالفتحة.'
        ],
        hints: [
          'ابحث عن المشتق الذي سبقه حرف استفهام.',
          'تذكّر عدد المفاعيل التي ينصبها الفعل (أعطى).',
          'استبدل اسم الفاعل بالفعل المضارع (يُعطي) لإعراب ما بعده بسهولة.'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'إعمال اسم الفاعل المتعدي لمفعولين',
        examSource: 'نمط ثانوية عامة 2024'
      },
      {
        id: 'pq_ar_1_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 2,
        questionText: 'أي الجمل الآتية تشتمل على «مصدر صناعي» صحيح وفق القواعد النحوية؟',
        options: [
          { key: 'A', text: 'الاتجاهات الإنسانية ترفع شأن المجتمعات.' },
          { key: 'B', text: 'تُعد الديمقراطية ركيزةً للحكم الرشيد.' },
          { key: 'C', text: 'قرأتُ مقالةً علميةً ووطنيةً معاً.' },
          { key: 'D', text: 'المشروعات القومية والإنتاجية تدعم الاقتصاد.' }
        ],
        correctKey: 'B',
        explanation:
          'كلمة «الديمقراطية» اسم مختوم بياء مشددة وتاء مربوطة، وقد وقعت اسماً لمُتعدٍّ (نائب فاعل) ولم تقع نعتاً ولا معطوفاً على نعت، فهي مصدر صناعي. أما بقية الكلمات فوقعت نعتاً أو معطوفاً على نعت فصارت أسماء منسوبة.',
        hints: [
          'المصدر الصناعي ينتهي بياء مشددة وتاء مربوطة بشرط نحوي مهم.',
          'فرّق بين الاسم المنسوب والمصدر الصناعي بموقعه الإعرابي (النعت).',
          'ابحث عن الجملة التي لا تقع فيها الكلمة المنتهية بـ (ـية) نعتاً ولا معطوفاً على نعت.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'التمييز بين المصدر الصناعي والاسم المنسوب',
        examSource: 'ثانوية عامة 2023 دور أول'
      }
    ]
  },
  {
    id: 'unit_ar_02',
    unitNumber: 2,
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    title: 'النحو (الوحدات 3 إلى 7): النواسخ، المنصوبات والمجرورات، إعراب الفعل، الأدوات والممنوع من الصرف',
    description:
      'كان وأخواتها الناقصة والتامة، كاد وأخواتها وحكم اقتران خبرها بـ (أن)، إنَّ وأخواتها ومواضع كسر وفتح همزتها، لا النافية للجنس، المفعول به والمطلق ولأجله ومعه، الحال والتمييز والاستثناء، رفع ونصب وجزم الفعل المضارع، وأسلوب الشرط والتوكيد، والأدوات والممنوع من الصرف.',
    learningOutcomes: [
      'ضبط أحكام كان التامة والناقصة، واقتران خبر كاد وأخواتها بـ (أن)، ومواضع كسر همزة إنَّ',
      'إعراب المنصوبات والتمييز وأساليب الاستثناء والتفضيل والاختصاص والمدح والذم',
      'إتقان إعراب الفعل المضارع (نواصب وجوازم المضارع وجواب الطلب) والممنوع من الصرف'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'اقتران خبر أفعال المقاربة والرجاء والشروع بـ (أن): يجب مع (حرى، اخلولق)، يكثر مع (عسى، أوشك)، يقل مع (كاد، كرب)، يمتنع مع أفعال الشروع (بدأ، أخذ، شرع...).',
      'يُكسر همزة (إنَّ) في أول الكلام، بعد (ألا)، بعد القول، بعد القسم، أول جملة الصلة، وبعد (حيث) و(إذ).',
      'الممنوع من الصرف يُجر بالفتحة إذا كان مجرداً من (ال) والإضافة، ويُجر بالكسرة إذا عُرّف بـ (ال) أو أُضيف.',
      'أسلوب الشرط الجازم: إذا كان جواب الشرط جملة اسمية أو طلبية أو فعلية فعلها جامد أو مسبوق بـ (ما، لن، قد، السين، سوف) وجب اقترانه بالفاء.'
    ],
    localResourcesCount: 6,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'الأداءات والتقييمات الرسمية - وزارة التربية والتعليم',
    officialSourceUrl: MOE_ASSESS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 80,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_ar_2_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'قال تعالى: «متى تخلصْ في عملك فستنالُ رضى الله». إعراب الفعل «تنالُ» هو:',
        options: [
          { key: 'A', text: 'فعل مضارع مجزوم وعلامة جزمه السكون' },
          { key: 'B', text: 'فعل مضارع مرفوع وعلامة رفعه الضمة الظاهرة' },
          { key: 'C', text: 'فعل مضارع منصوب وعلامة نصبه الفتحة' },
          { key: 'D', text: 'فعل مضارع مجزوم بحذف حرف العلة' }
        ],
        correctKey: 'B',
        explanation:
          'لما اقترن جواب الشرط بالفاء (لوجود السين)، فإن الجملة الفعلية كاملة (فستنال رضى الله) في محل جزم جواب الشرط، أما الفعل المضارع نفسه بعد السين فيُعرب مرفوعاً بالضمة الظاهرة.',
        hints: [
          'لاحظ الفاء والسين المتصلتين بفعل جواب الشرط.',
          'قاعدة: الفاء الواقعة في جواب الشرط تمنع الجزم المباشر عن الفعل بعدها.',
          'الجملة كلها في محل جزم، فما إعراب الفعل المفرد بعد (سـ) التسويف؟'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'إعراب الفعل المضارع في جواب الشرط المقترن بالفاء',
        examSource: 'ثانوية عامة 2022 دور أول'
      },
      {
        id: 'pq_ar_2_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 2,
        questionText: 'أي الجمل الآتية جُرّ فيها الممنوع من الصرف بالفتحة؟',
        options: [
          { key: 'A', text: 'سلمتُ على المساكينِ المحتاجين.' },
          { key: 'B', text: 'صليتُ في مساجدِ المدينةِ العريقة.' },
          { key: 'C', text: 'مررتُ بمصانعَ حديثةٍ في العاشر من رمضان.' },
          { key: 'D', text: 'تأملتُ في حدائقِنا الغنّاء.' }
        ],
        correctKey: 'C',
        explanation:
          'كلمة «مصانعَ» صيغة منتهى الجموع (ممنوعة من الصرف) وجاءت مجردة من (ال) والإضافة (فكلمة حديثة نعت لها لا مضاف إليه)، ولذلك تُجر بالفتحة نيابة عن الكسرة.',
        hints: [
          'استخرج الكلمة الممنوعة من الصرف في كل خيار.',
          'تحقق من شرطي الجر بالكسرة: وجود (ال) أو الإضافة لما بعدها.',
          'الاسم النكرة بعد الممنوع من الصرف إذا كان صفةً له لا يمنعه من الجر بالفتحة.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'إعراب الممنوع من الصرف بالفتحة أو الكسرة',
        examSource: 'نماذج استرشادية 2025'
      }
    ]
  },
  {
    id: 'unit_ar_03',
    unitNumber: 3,
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    title: 'الأدب العربي: المدارس الشعرية الست وفنون النثر الحديث',
    description:
      'مدرسة الإحياء والبعث وجيل التطوير (البارودي وشوقي)، الاتجاه الوجداني (خليل مطران)، مدرسة الديوان، مدرسة أبولو، مدرسة المهجر، المدرسة الواقعية (الشعر الجديد)، وفنون النثر (المقال، الرواية، القصة القصيرة، المسرحية).',
    learningOutcomes: [
      'استنتاج سمات كل مدرسة شعرية من خلال أبيات غير مألوفة في الامتحان',
      'الموازنة بين الاتجاهات الرومانتيكية (مطران، الديوان، أبولو، المهجر) من حيث المضمون والشكل',
      'تحديد خصائص القصة القصيرة والرواية والمسرحية والفرق بينها في التكثيف والزمان والمكان'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'الإحياء والبعث: التزام الوزن والقافية، التصريع، خطاب الصاحبين، معالجة قضايا العصر والمخترعات الحديثة (شوقي).',
      'الديوان (العقاد، المازني، شكري): غلبة الجانب الفكري والذهني على العاطفي، التطلع للمثل العليا، والوحدة العضوية.',
      'أبولو (أحمد زكي أبو شادي، إبراهيم ناجي): استعمال اللغة استعمالاً جديداً، الحنين لمواطن الذكريات، التشخيص والتجسيد، والشعر المرسل.',
      'المهجر (الرابطة القلمية والعصبة الأندلسية): النزعة الإنسانية، استبطان النفس البشرية، الحنين للوطن، والتساهل اللغوي.',
      'الواقعية: التفعيلة، التعبير عن الواقع بمتناقضاته، استخدام الرمز والأسطورة، واللغة الحية القريبة من الكلام العادي.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'بنك المعرفة المصري - الأدب والنقد',
    officialSourceUrl: MOE_LIB_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 80,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_ar_3_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'أي مما يلي يميّز «القصة القصيرة» عن «الرواية» بوصفها فناً نثرياً مستقلاً؟',
        options: [
          { key: 'A', text: 'تعدّد الشخصيات وتشابك الأحداث على مدى زمني طويل' },
          { key: 'B', text: 'مبدأ التكثيف والتركيز وإيصال رسالة واحدة في زمن وجيز' },
          { key: 'C', text: 'الاعتماد الكلي على الحوار المسرحي دون السرد' },
          { key: 'D', text: 'استخدام المحاكاة التفصيلية للواقع وتعدد اللغات' }
        ],
        correctKey: 'B',
        explanation:
          'المبدأ البنائي الأهم في القصة القصيرة هو «التكثيف والتركيز»؛ فكل لفظة فيها لها دلالة، وتهدف إلى توصيل فكرة أو انطباع واحد للقارئ، بخلاف الرواية التي تتسم بالطول وتعدد الشخصيات والأحداث.',
        hints: [
          'تذكّر تعريف إدجار آلان بو وخصائص القصة القصيرة في كتاب الوزارة.',
          'القصة القصيرة تُقرأ في دقائق معدودة، فما السمة الفنية التي تحقق ذلك؟',
          'قارن بين «محدودية الشخصيات والتركيز» مقابل «الامتداد الزماني والمكاني».'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'التمييز الفني بين القصة القصيرة والرواية',
        examSource: 'ثانوية عامة 2023 دور ثان'
      }
    ]
  },
  {
    id: 'unit_ar_04',
    unitNumber: 4,
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    title: 'البلاغة والنقد: التجربة الشعرية، الصور البيانية، البديع والأساليب',
    description:
      'عناصر التجربة الشعرية (الوجدان، الفكر، الصورة التعبيرية)، الوحدة الفنية، الصور الجزئية والكلية والممتدة والمركبة، التشبيه والاستعارة والكناية والمجاز المرسل، المحسنات البديعية، القصر والتوكيد والإيجاز والإطناب.',
    learningOutcomes: [
      'التمييز بين الصورة الممتدة (الترشيح والتجريد) والصورة المركبة المتداخلة',
      'تحديد القيمة الفنية للمحسنات البديعية (الطباق، المقابلة، التصريع، حسن التقسيم، الجناس)',
      'استخراج وسائل القصر وأغراض الأساليب الخبرية والإنشائية والإيجاز والإطناب'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'الصورة الكلية (اللوحة الفنية): أجزاء مادية + خطوط فنية وهي (صوت، لون، حركة).',
      'الصورة الممتدة: مشبَّه واحد له أكثر من مشبَّه به (أو صفات متتابعة للمشبَّه به تُسمى ترشيحاً).',
      'الصورة المركبة: جملة تجمع صورتين بيانيّتين وتشتركان غالباً في كلمة واحدة (مثل: عالج الإسلام الفقر بأسلوب راقٍ — تداخل بين استعارتين).',
      'من وسائل القصر الخمس: النفي والاستثناء، إنّما، العطف بـ (لا/بل/لكن)، التقديم والتأخير، تعريف طرفي الجملة.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - البلاغة والتذوق',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 80,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_ar_4_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'في قولنا: «إنّما الحياةُ كفاحٌ مستمرٌ»، وسيلة القصر والغرض منه هما:',
        options: [
          { key: 'A', text: 'تقديم ما حقه التأخير، للتشويق' },
          { key: 'B', text: 'استخدام (إنّما)، للتخصيص والتوكيد' },
          { key: 'C', text: 'النفي والاستثناء، للتنبيه' },
          { key: 'D', text: 'تعريف طرفي الجملة، للتعظيم' }
        ],
        correctKey: 'B',
        explanation:
          'جاءت أداة القصر «إنّما» (المكوّنة من إنّ وما الكافّة) فحصرت الحياة في معنى الكفاح المستمر، وغرض القصر البلاغي دائماً هو التخصيص والتوكيد.',
        hints: [
          'انظر إلى بداية الجملة: ما الأداة المستخدمة؟',
          'أدوات القصر خمس، وأشهرها بعد النفي والاستثناء هي (إنّما).',
          'القصر يُفيد البلاغة بتأكيد المعنى وتخصيصه.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'استخراج وسائل القصر وأغراضها البلاغية',
        examSource: 'تدريب وزاري معتمد 2025'
      }
    ]
  },
  {
    id: 'unit_ar_05',
    unitNumber: 5,
    subjectCode: 'ARABIC',
    subjectNameAr: 'اللغة العربية',
    title: 'النصوص والقراءة المتحررة وقصة الأيام لطه حسين',
    description:
      'منهجية حل النصوص الشعرية والنثرية المتحررة والقراءة المتحررة (المغزى الضمني، علاقات الجمل، الفكرة الرئيسة، الموازنة)، مع إضاءات على النصوص المقررة (غربة وحنين، المساء، التكافل الاجتماعي، أبو الريحان البيروني) وفصول قصة الأيام (الجزء الأول والثاني).',
    learningOutcomes: [
      'استنباط العلاقات المنطقية بين الجمل (تعليل، نتيجة، تفصيل بعد إجمال، توضيح، استدراك)',
      'تحليل الشخصيات والمواقف في قصة الأيام والموازنة بين ذكريات طه حسين وتجارب الكتّاب الآخرين',
      'توظيف مهارات التعبير الوظيفي والإبداعي وفق معايير التصحيح الرسمية'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'لإيجاد المغزى الضمني: اسأل نفسك «ما الرسالة غير المباشرة التي أراد الكاتب إيصالها عبر هذا المثال أو التعبير؟» ولا تكتفِ بالمعنى الحرفي.',
      'علاقة «نتيجة»: تأتي كثيراً في جواب الشرط وجواب الطلب وبعض الجمل المسبوقة بفاء السببية.',
      'قصة الأيام: يتميّز أسلوب طه حسين بالموضوعية الظاهرية (استخدام ضمير الغائب)، والإيقاع الموسيقي (السجع غير المتكلف والازدواج)، ومخاطبة القارئ وتعدّد الحواس (خاصة السمع).'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'المكتبة الإلكترونية - وزارة التربية والتعليم',
    officialSourceUrl: MOE_LIB_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 80,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_ar_5_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي اللغة العربية - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'استخدام طه حسين لضمير الغائب «الصبي / صاحبنا» في كتاب «الأيام» يهدف فنياً إلى:',
        options: [
          { key: 'A', text: 'إخفاء هويته وعدم رغبته في معرفة القارئ له' },
          { key: 'B', text: 'إضفاء مسحة من الموضوعية والحياد في سرد ذكرياته' },
          { key: 'C', text: 'التقليل من شأن طفولته أمام قراء عصره' },
          { key: 'D', text: 'الالتزام بقواعد الرواية التاريخية القديمة' }
        ],
        correctKey: 'B',
        explanation:
          'يتخذ طه حسين ضمير الغائب أسلوباً فنياً يمنح السيرة الذاتية طابع الموضوعية والحياد النسبي، كما يسمح له بالنقد الساخر الهادئ لذاته في مرحلة الطفولة.',
        hints: [
          'السيرة الذاتية تُروى عادة بضمير المتكلم (أنا).',
          'لماذا يفضّل أديب مثل طه حسين الحديث عن نفسه كأنه شخص آخر؟',
          'فكّر في أثر ذلك على مصداقية القارئ وحياد الكاتب.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'تحليل الخصائص الفنية لسيرة الأيام لطه حسين',
        examSource: 'ثانوية عامة 2024'
      }
    ]
  },

  // =========================================================================
  // ENGLISH (اللغة الإنجليزية - New Hello! - 60 درجة - 2026/2027)
  // =========================================================================
  {
    id: 'unit_en_01',
    unitNumber: 1,
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'Unit 1: Read all about it (Past Tenses & Journalism)',
    description:
      'Past Simple, Past Continuous, Past Perfect, and Past Perfect Continuous; used to / would / be used to; journalism, bias, broadsheet vs. tabloid vocabulary.',
    learningOutcomes: [
      'Distinguish clearly between Past Simple, Past Continuous, and Past Perfect sequences',
      'Use journalism collocations and identify types of media bias (omission, placement, spin)',
      'Master past habit structures (used to, would, be used to + V-ing)'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'Past Perfect (had + p.p.) describes the FIRST completed action before another Past Simple action.',
      'By the time / Before + Past Simple -> Past Perfect. After / As soon as + Past Perfect -> Past Simple.',
      'No sooner had + Subj + p.p. ... than + Past Simple. Hardly / Scarcely had + Subj + p.p. ... when + Past Simple.',
      'Broadsheet newspapers are formal and serious; tabloid newspapers use sensational headlines and smaller pages.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'New Hello! 3rd Secondary - MoE Official Book',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'ltr',
    practiceQuestions: [
      {
        id: 'pq_en_1_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'Senior English Curriculum Supervisors',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'No sooner ______ the report than the editor asked for two major revisions.',
        options: [
          { key: 'A', text: 'I had finished' },
          { key: 'B', text: 'had I finished' },
          { key: 'C', text: 'I finished' },
          { key: 'D', text: 'did I finish' }
        ],
        correctKey: 'B',
        explanation:
          'When a sentence begins with a negative adverbial phrase like "No sooner", inversion is required: No sooner + had + subject + past participle + than + Past Simple.',
        solutionSteps: [
          'Spot the opener "No sooner" at the start of the sentence.',
          'Apply inverted Past Perfect word order: had + subject + p.p.',
          'Match the correlative pair "No sooner ... than".'
        ],
        hints: [
          'Notice the sentence begins with the negative expression "No sooner".',
          'Negative openers trigger auxiliary-subject inversion in formal English.',
          'Use "had" directly before the subject "I".'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'Inversion with No sooner / Hardly / Scarcely',
        examSource: 'Thanaweya Amma 2023 First Session'
      },
      {
        id: 'pq_en_1_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'Senior English Curriculum Supervisors',
        reviewedAt: REVIEW_DATE,
        questionNumber: 2,
        questionText: 'Leaving out facts that support the opposite opinion is known as bias by ______.',
        options: [
          { key: 'A', text: 'placement' },
          { key: 'B', text: 'spin' },
          { key: 'C', text: 'omission' },
          { key: 'D', text: 'headline' }
        ],
        correctKey: 'C',
        explanation:
          'Bias by omission happens when a journalist intentionally leaves out certain facts or viewpoints to mislead the reader.',
        hints: [
          'Look at the key phrase "Leaving out facts".',
          'Distinguish between placement (position), spin (tone), and omission (leaving out).',
          'Choose the noun derived from the verb "omit".'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'Unit 1 core journalism vocabulary',
        examSource: 'MoE Sample Exam 2025'
      }
    ]
  },
  {
    id: 'unit_en_02',
    unitNumber: 2,
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'Unit 2: Her story (Present Perfect Simple & Continuous)',
    description:
      'Present Perfect Simple (has/have + p.p.) vs. Present Perfect Continuous (has/have been + V-ing); since/for/just/already/yet; inspiring women, stereotypes, and achievements.',
    learningOutcomes: [
      'Choose correctly between Present Perfect Simple (result/number) and Continuous (duration/ongoing activity)',
      'Contrast "has gone to" vs. "has been to" vs. "has been in" in exam sentences',
      'Use comparatives, superlatives, and adjectives accurately when profiling achievements'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'Present Perfect Simple focuses on RESULT, completion, or HOW MANY times (I have written 3 essays).',
      'Present Perfect Continuous focuses on DURATION or ongoing effort (I have been writing for 2 hours).',
      'Stative verbs (know, believe, own, belong, like) are NOT used in continuous tenses.',
      'Since + specific starting point (2020, Monday, Past Simple clause). For + duration (three years, a long time).'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'New Hello! 3rd Secondary - MoE Official Book',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'ltr',
    practiceQuestions: [
      {
        id: 'pq_en_2_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'Senior English Curriculum Supervisors',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'Dr. Samira ______ three groundbreaking papers since she joined the laboratory.',
        options: [
          { key: 'A', text: 'has been publishing' },
          { key: 'B', text: 'has published' },
          { key: 'C', text: 'was publishing' },
          { key: 'D', text: 'published' }
        ],
        correctKey: 'B',
        explanation:
          'When the sentence specifies an exact number of completed results ("three groundbreaking papers") with "since", use Present Perfect Simple (has published), not Continuous.',
        hints: [
          'Check both the time marker "since" and the quantity "three papers".',
          'Exact counts of completed achievements require Simple, not Continuous.',
          'Remember: have/has + past participle.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'Present Perfect Simple vs. Continuous with quantities',
        examSource: 'Thanaweya Amma 2024'
      }
    ]
  },
  {
    id: 'unit_en_03',
    unitNumber: 3,
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'Unit 3: Beyond imagination (Future Forms & AI/Space)',
    description:
      'Will, be going to, Present Continuous, Present Simple, Future Continuous, and Future Perfect; space exploration, innovation, and AI ethics vocabulary.',
    learningOutcomes: [
      'Select the exact future form for predictions with/without evidence, arrangements, timetables, and intentions',
      'Use Future Perfect (will have + p.p.) with "by + future time" accurately',
      'Apply time-clause rule: Present Simple or Present Perfect after when/after/before/as soon as'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'By 2030 / By next June -> Future Perfect: will have + p.p.',
      'At this time tomorrow -> Future Continuous: will be + V-ing.',
      'Timetables (trains, flights, lessons) -> Present Simple. Fixed personal arrangements -> Present Continuous.',
      'Never put "will" inside time clauses beginning with when, after, before, until, or as soon as.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'New Hello! 3rd Secondary - MoE Official Book',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'ltr',
    practiceQuestions: [
      {
        id: 'pq_en_3_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'Senior English Curriculum Supervisors',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'By the end of this decade, scientists ______ cleaner battery storage systems.',
        options: [
          { key: 'A', text: 'will develop' },
          { key: 'B', text: 'will be developing' },
          { key: 'C', text: 'will have developed' },
          { key: 'D', text: 'are going to develop' }
        ],
        correctKey: 'C',
        explanation:
          'The marker "By the end of this decade" indicates an action completed before a specific point in the future, requiring Future Perfect (will have + p.p.).',
        hints: [
          'Focus on the preposition "By" followed by a future deadline.',
          'Which tense expresses completion before a future deadline?',
          'Pattern: will + have + past participle.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'Future Perfect with "by" time expressions',
        examSource: 'Thanaweya Amma 2022 Second Session'
      }
    ]
  },
  {
    id: 'unit_en_04',
    unitNumber: 4,
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'Unit 4: Taking care of ourselves (Passive Voice & Wellbeing)',
    description:
      'Active and Passive forms across all tenses, modals, infinitives, and gerunds; verbs with two objects; intransitive verbs; burnout, mental health, and self-care vocabulary.',
    learningOutcomes: [
      'Transform active sentences into passive across Simple, Continuous, Perfect, and Modal tenses',
      'Recognize intransitive verbs (happen, occur, arrive, sleep, disappear) that cannot be made passive',
      'Use "being + p.p." and "to be + p.p." correctly in advanced grammar items'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'Core Passive formula: Object + form of (be) in the matching tense + p.p.',
      'Passive Continuous: is/are/was/were + being + p.p. | Passive Perfect: have/has/had + been + p.p.',
      'Modal Passive: modal + be + p.p. (or modal + have been + p.p. for the past).',
      'Intransitive verbs like "occur, happen, vanish, sleep, collapse" have NO object and NO passive form.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'New Hello! 3rd Secondary - MoE Official Book',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'ltr',
    practiceQuestions: [
      {
        id: 'pq_en_4_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'Senior English Curriculum Supervisors',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'I dislike ______ like a child whenever I ask for advice.',
        options: [
          { key: 'A', text: 'treating' },
          { key: 'B', text: 'to treat' },
          { key: 'C', text: 'being treated' },
          { key: 'D', text: 'having treated' }
        ],
        correctKey: 'C',
        explanation:
          'The verb "dislike" is followed by a gerund (V-ing). Because the speaker receives the action ("like a child"), the passive gerund "being treated" is required.',
        hints: [
          'What verb form follows "dislike"?',
          'Decide whether the subject "I" performs the treating or receives it.',
          'Passive gerund formula: being + past participle.'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'Passive gerunds after verbs like enjoy/dislike/avoid',
        examSource: 'MoE Sample Exam 2024'
      }
    ]
  },
  {
    id: 'unit_en_05',
    unitNumber: 5,
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'Unit 5: The future of work (Modal Deductions & Relative Clauses)',
    description:
      'Present and past deduction (must/can’t/might + infinitive or have + p.p.); defining and non-defining relative clauses (who, whom, whose, which, where, when) and reduced clauses.',
    learningOutcomes: [
      'Use modal verbs accurately for certainty, impossibility, and possibility in present and past',
      'Distinguish between defining and non-defining relative clauses and choose prepositions correctly',
      'Reduce relative clauses cleanly using V-ing (active) or p.p. (passive)'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'Past certainty: must have + p.p. | Past impossibility: can’t / couldn’t have + p.p. | Past possibility: might / may / could have + p.p.',
      'Whose shows possession (never use a pronoun after it). Where = in/at which. When = on/in/at which.',
      'Never use "that" after a comma in a non-defining relative clause.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'New Hello! 3rd Secondary - MoE Official Book',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'ltr',
    practiceQuestions: [
      {
        id: 'pq_en_5_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'Senior English Curriculum Supervisors',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'The lights are completely off and his car is gone; he ______ home already.',
        options: [
          { key: 'A', text: 'can’t have left' },
          { key: 'B', text: 'must have left' },
          { key: 'C', text: 'shouldn’t have left' },
          { key: 'D', text: 'might leave' }
        ],
        correctKey: 'B',
        explanation:
          'Strong positive evidence in the present ("lights are off, car is gone") leads to a certain deduction about a past action: must have + past participle.',
        hints: [
          'Is the speaker expressing advice, impossibility, or strong deduction?',
          'Notice the clues: lights off + car gone.',
          'For near-certainty about the past, use must + have + p.p.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'Past modal deduction with must have + p.p.',
        examSource: 'Thanaweya Amma 2023 First Session'
      }
    ]
  },
  {
    id: 'unit_en_06',
    unitNumber: 6,
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'Unit 6: Let’s get it done (Causatives & Reported Speech)',
    description:
      'Causative verbs (have/get + object + p.p.; have + person + base; get + person + to + base; make/let/allow); Reported statements, questions, and commands; productivity vocabulary.',
    learningOutcomes: [
      'Master passive and active causative structures with have, get, make, and let',
      'Convert direct statements, yes/no and wh-questions, and orders into indirect speech accurately',
      'Use phrasal verbs related to productivity, focus, and procrastination'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'Passive causative: have / get + something + p.p. (I had my laptop repaired).',
      'Active causative: have + someone + bare infinitive | get + someone + to + infinitive.',
      'Reported questions follow STATEMENT word order (Subject + Verb) with NO auxiliary "do/did" and NO question mark.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'New Hello! 3rd Secondary - MoE Official Book',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'ltr',
    practiceQuestions: [
      {
        id: 'pq_en_6_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'Senior English Curriculum Supervisors',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'The manager finally got the technician ______ the server before noon.',
        options: [
          { key: 'A', text: 'restart' },
          { key: 'B', text: 'restarted' },
          { key: 'C', text: 'to restart' },
          { key: 'D', text: 'restarting' }
        ],
        correctKey: 'C',
        explanation:
          'Active causative with "get" requires: get + person (the technician) + to + infinitive (to restart). Compare with "have + person + bare infinitive".',
        hints: [
          'Identify whether the object "the technician" performs the action (active) or receives it (passive).',
          'Compare "have someone do" with "get someone to do".',
          'Since "the technician" is the doer, choose the full infinitive.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'Active causative structure: get + person + to-infinitive',
        examSource: 'Thanaweya Amma 2024'
      }
    ]
  },
  {
    id: 'unit_en_07',
    unitNumber: 7,
    subjectCode: 'ENGLISH',
    subjectNameAr: 'اللغة الإنجليزية',
    title: 'Story: Great Expectations & Writing / Translation Skills',
    description:
      'Key themes, plot turning points, and character analysis of Charles Dickens’ Great Expectations (Pip, Estella, Miss Havisham, Magwitch, Joe Gargery), plus essay organization, punctuation, and Arabic-English translation.',
    learningOutcomes: [
      'Analyze character motivation, guilt, loyalty, and social class themes in Great Expectations',
      'Identify essay components (hook, thesis statement, topic sentence, coherence transitions)',
      'Avoid literal translation errors and apply accurate punctuation rules'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'Core theme: True gentility comes from kindness, honesty, and loyalty (Joe Gargery), not wealth or social rank.',
      'Essay writing: Introductory paragraph ends with a clear Thesis Statement; body paragraphs start with Topic Sentences.',
      'Punctuation traps: Use a semicolon (;) to join two closely related independent clauses; use a colon (:) to introduce a list or explanation.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'MoE Official Novel & Writing Guide',
    officialSourceUrl: MOE_LIB_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'ltr',
    practiceQuestions: [
      {
        id: 'pq_en_7_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'Senior English Curriculum Supervisors',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'Which sentence expresses the central moral lesson of Great Expectations?',
        options: [
          { key: 'A', text: 'Wealth alone guarantees lasting happiness and honor.' },
          { key: 'B', text: 'Loyalty and goodness define a true gentleman more than money.' },
          { key: 'C', text: 'Forgiving enemies is a sign of weakness in society.' },
          { key: 'D', text: 'Forgetting your humble origins leads to true success.' }
        ],
        correctKey: 'B',
        explanation:
          'Dickens contrasts Pip’s pursuit of wealth and status with Joe Gargery’s humble loyalty, showing that moral character is the true measure of a gentleman.',
        hints: [
          'Think about how Pip behaves toward Joe after moving to London, and how he feels at the end.',
          'Who consistently remains kind and forgiving throughout the novel?',
          'Select the statement that values inner virtue over social status.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'Central themes of Great Expectations',
        examSource: 'Thanaweya Amma Writing & Novel Standard'
      }
    ]
  },

  // =========================================================================
  // ALGEBRA & SOLID GEOMETRY (الجبر والهندسة الفراغية - رياضيات بحتة)
  // =========================================================================
  {
    id: 'unit_alg_01',
    unitNumber: 1,
    subjectCode: 'ALGEBRA',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    title: 'الوحدة الأولى: مبدأ العد والتباديل والتوافيق ونظرية ذات الحدين',
    description:
      'مبدأ العد الأساسي (مع وبدون تكرار/ترتيب)، التباديل والتوافيق وقوانين التبسيط، نظرية ذات الحدين بأس صحيح موجب، الحد العام، الحد الخالي من المتغير، والنسبة بين حدين متتاليين.',
    learningOutcomes: [
      'التمييز الدقيق بين مسائل التباديل (الترتيب مهم) والتوافيق (الترتيب غير مهم)',
      'استخراج الحد العام $T_{r+1}$ والحد الأوسط والحد الخالي من $x$ في مفكوك ذات الحدين',
      'تطبيق قانون النسبة بين حدين متتاليين لتحديد أكبر حد عددي ومعاملات المفكوك'
    ],
    status: 'not_started',
    studyNotesSummary: [
      '$^nP_r = \\frac{n!}{(n-r)!}$ و $^nC_r = \\frac{n!}{r!(n-r)!} = {}^nC_{n-r}$.',
      'قانون جمع التوافيق (باسكال): $^nC_r + {}^nC_{r-1} = {}^{n+1}C_r$.',
      'الحد العام في مفكوك $(a + b)^n$: $T_{r+1} = {}^nC_r \\, a^{n-r} b^r$.',
      'النسبة بين حدين متتاليين: $\\frac{T_{r+1}}{T_r} = \\frac{n - r + 1}{r} \\cdot \\frac{b}{a}$.'
    ],
    localResourcesCount: 5,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الجبر والهندسة الفراغية',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_alg_1_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'في مفكوك $(x + \\frac{2}{x})^6$، قيمة الحد الخالي من $x$ تساوي:',
        options: [
          { key: 'A', text: '$80$' },
          { key: 'B', text: '$160$' },
          { key: 'C', text: '$240$' },
          { key: 'D', text: '$60$' }
        ],
        correctKey: 'B',
        explanation:
          'الحد العام: $T_{r+1} = {}^6C_r \\cdot x^{6-r} \\cdot (2x^{-1})^r = {}^6C_r \\cdot 2^r \\cdot x^{6-2r}$. بوضع $6 - 2r = 0$ ينتج $r = 3$. إذن الحد الخالي من $x$ هو $T_4 = {}^6C_3 \\cdot 2^3 = 20 \\times 8 = 160$.',
        solutionSteps: [
          'نكتب الحد العام: $T_{r+1} = {}^6C_r \\, x^{6-r} \\left(\\frac{2}{x}\\right)^r$.',
          'نجمع أسس $x$: $6 - 2r = 0 \\implies r = 3$.',
          'نحسب المعامل: ${}^6C_3 \\times 2^3 = 20 \\times 8 = 160$.'
        ],
        hints: [
          'اكتب صيغة الحد العام $T_{r+1}$ ثم اجمع أسس $x$.',
          'الحد الخالي من $x$ يتحقق عندما يساوي أس $x$ صفراً.',
          'تذكّر حساب قيمة $2^r$ بجانب ${}^6C_r$.'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'إيجاد قيمة الحد الخالي من x في ذات الحدين',
        examSource: 'ثانوية عامة 2023 دور أول'
      },
      {
        id: 'pq_alg_1_2',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 2,
        questionText: 'إذا كان ${}^nC_2 = 28$، فإن قيمة $n$ تساوي:',
        options: [
          { key: 'A', text: '$7$' },
          { key: 'B', text: '$8$' },
          { key: 'C', text: '$9$' },
          { key: 'D', text: '$6$' }
        ],
        correctKey: 'B',
        explanation:
          '${}^nC_2 = \\frac{n(n-1)}{2} = 28 \\implies n(n-1) = 56 = 8 \\times 7 \\implies n = 8$.',
        hints: [
          'استخدم الصيغة المختصرة للتوفيقة ${}^nC_2 = \\frac{n(n-1)}{2}$.',
          'اضرب الطرفين في $2$ لتحصل على حاصل ضرب عددين صحيحين متتاليين.',
          'ما العددان المتتاليان اللذان حاصل ضربهما $56$؟'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حل معادلات التوافيق',
        examSource: 'تجريبي 2024'
      }
    ]
  },
  {
    id: 'unit_alg_02',
    unitNumber: 2,
    subjectCode: 'ALGEBRA',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    title: 'الوحدة الثانية: الأعداد المركبة ونظرية ديموافر وأوميجا',
    description:
      'الصورة الجبرية والمثلثية والأسية للعدد المركب، العمليات على الأعداد المركبة، نظرية ديموافر وإيجاد الجذور التكعيبية والرابعية، وخواص الجذور التكعيبية للواحد الصحيح ($1, \\omega, \\omega^2$).',
    learningOutcomes: [
      'التحويل السريع بين الصورة الجبرية والمثلثية والأسية ($r e^{i\\theta}$)',
      'تطبيق نظرية ديموافر لحساب القوى والجذور للأعداد المركبة',
      'تبسيط المقادير التي تحتوي على $\\omega$ و $\\omega^2$ باستخدام خواصها الأساسية'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'الصورة الأسية (أويلر): $z = r(\\cos\\theta + i\\sin\\theta) = r e^{i\\theta}$ حيث $\\theta \\in (-\\pi, \\pi]$.',
      'ديموافر: $[r(\\cos\\theta + i\\sin\\theta)]^n = r^n(\\cos n\\theta + i\\sin n\\theta)$.',
      'خواص أوميجا: $1 + \\omega + \\omega^2 = 0$ ، $\\omega^3 = 1$ ، $\\omega - \\omega^2 = \\pm\\sqrt{3}\\,i$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الجبر والهندسة الفراغية',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_alg_2_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'قيمة المقدار $(1 + \\omega - \\omega^2)^3$ تساوي:',
        options: [
          { key: 'A', text: '$8$' },
          { key: 'B', text: '$-8$' },
          { key: 'C', text: '$0$' },
          { key: 'D', text: '$-1$' }
        ],
        correctKey: 'B',
        explanation:
          'بما أن $1 + \\omega + \\omega^2 = 0$ فإن $1 + \\omega = -\\omega^2$. إذن المقدار $= (-\\omega^2 - \\omega^2)^3 = (-2\\omega^2)^3 = -8\\omega^6 = -8(1) = -8$.',
        hints: [
          'استبدل $1 + \\omega$ باستخدام الخاصية $1 + \\omega + \\omega^2 = 0$.',
          'بسط ما داخل القوس ليصبح حداً واحداً بدلالة $\\omega^2$.',
          'تذكّر أن $\\omega^6 = (\\omega^3)^2 = 1$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'التبسيط باستخدام خواص الجذور التكعيبية للواحد الصحيح',
        examSource: 'ثانوية عامة 2022'
      }
    ]
  },
  {
    id: 'unit_alg_03',
    unitNumber: 3,
    subjectCode: 'ALGEBRA',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    title: 'الوحدة الثالثة: الإحداثيات والمتجهات في الفراغ والضرب القياسي والاتجاهي',
    description:
      'النظام الإحداثي ثلاثي الأبعاد، معادلة الكرة، المتجهات في الفراغ وزوايا الاتجاه، الضرب القياسي ($\\vec{a}\\cdot\\vec{b}$) والمسقط الجبري، الضرب الاتجاهي ($\\vec{a}\\times\\vec{b}$) ومساحة المثلث ومتوازي الأضلاع، والضرب الثلاثي القياسي.',
    learningOutcomes: [
      'كتابة معادلة الكرة القياسية والعامة وإيجاد مركزها ونصف قطرها',
      'استخدام الضرب القياسي لإثبات التعامد وحساب الزاوية بين متجهين والمركبة الجبرية',
      'استخدام الضرب الاتجاهي والثلاثي القياسي لحساب المساحات وحجم متوازي السطوح'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'مجموع مربعات جيوب تمام زوايا الاتجاه: $\\cos^2\\theta_x + \\cos^2\\theta_y + \\cos^2\\theta_z = 1$.',
      'شرط التعامد: $\\vec{a}\\cdot\\vec{b} = 0$. شرط التوازي: $\\vec{a}\\times\\vec{b} = \\vec{0}$.',
      'مساحة المثلث $= \\frac{1}{2}|\\vec{a}\\times\\vec{b}|$، وحجم متوازي السطوح $= |\\vec{a}\\cdot(\\vec{b}\\times\\vec{c})|$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الهندسة الفراغية',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_alg_3_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'إذا كان المتجهان $\\vec{a} = (2, k, -3)$ و $\\vec{b} = (4, -2, 2)$ متعامدين، فإن قيمة $k$ تساوي:',
        options: [
          { key: 'A', text: '$2$' },
          { key: 'B', text: '$1$' },
          { key: 'C', text: '$-1$' },
          { key: 'D', text: '$7$' }
        ],
        correctKey: 'B',
        explanation:
          'من شرط التعامد: $\\vec{a}\\cdot\\vec{b} = 0 \\implies 2(4) + k(-2) + (-3)(2) = 0 \\implies 8 - 2k - 6 = 0 \\implies 2k = 2 \\implies k = 1$.',
        hints: [
          'ما شرط تعامد متجهين في الفراغ؟',
          'اضرب كل مركبة في نظيرتها واجمع النواتج وساوِ المجموع بالصفر.',
          'بسط $8 - 2k - 6 = 0$ لحساب $k$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'تطبيق شرط التعامد بالضرب القياسي',
        examSource: 'ثانوية عامة 2021 دور أول'
      }
    ]
  },
  {
    id: 'unit_alg_04',
    unitNumber: 4,
    subjectCode: 'ALGEBRA',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    title: 'الوحدة الرابعة: المستقيمات والمستويات في الفراغ',
    description:
      'الصور المتجهة والبارامترية والإحداثية لمعادلة الخط المستقيم، الأوضاع النسبية لمستقيمين، معادلة المستوى في الفراغ، الزاوية بين مستقيم ومستوى أو مستويين، وبُعد نقطة عن مستوى.',
    learningOutcomes: [
      'استنتاج الصور الثلاث لمعادلة الخط المستقيم والمستوى في الفراغ',
      'حساب طول العمود الساقط من نقطة معلومة على مستوى معلوم',
      'تحديد الزاوية بين مستقيمين أو بين مستويين باستخدام متجهي الاتجاه والعمودي'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'معادلة المستقيم المتجهة: $\\vec{r} = \\vec{r}_0 + t\\vec{d}$.',
      'معادلة المستوى المتجهة: $\\vec{n}\\cdot\\vec{r} = \\vec{n}\\cdot\\vec{r}_0$ حيث $\\vec{n}$ المتجه العمودي.',
      'بعد النقطة $(x_1, y_1, z_1)$ عن المستوى $ax+by+cz+d=0$: $L = \\frac{|ax_1+by_1+cz_1+d|}{\\sqrt{a^2+b^2+c^2}}$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الهندسة الفراغية',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_alg_4_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'طول العمود الساقط من النقطة $(1, 2, -2)$ على المستوى $2x - 2y + z + 7 = 0$ يساوي:',
        options: [
          { key: 'A', text: '$1$' },
          { key: 'B', text: '$2$' },
          { key: 'C', text: '$3$' },
          { key: 'D', text: '$4$' }
        ],
        correctKey: 'A',
        explanation:
          '$L = \\frac{|2(1) - 2(2) + (-2) + 7|}{\\sqrt{2^2 + (-2)^2 + 1^2}} = \\frac{|2 - 4 - 2 + 7|}{\\sqrt{9}} = \\frac{3}{3} = 1$.',
        hints: [
          'استخدم قانون بُعد نقطة عن مستوى.',
          'احسب البسط بالتعويض المباشر داخل القيمة المطلقة.',
          'احسب معيار المتجه العمودي $\\sqrt{a^2+b^2+c^2}$ في المقام.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب بعد نقطة عن مستوى في الفراغ',
        examSource: 'ثانوية عامة 2023'
      }
    ]
  },

  // =========================================================================
  // CALCULUS UNIT 4 (إكمال التفاضل والتكامل)
  // =========================================================================
  {
    id: 'unit_calc_04',
    unitNumber: 4,
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    title: 'الوحدة الرابعة: التكامل المحدد وتطبيقاته (المساحات والحجوم الدورانية)',
    description:
      'خواص التكامل المحدد، الدوال الفردية والزوجية، حساب المساحات المستوية المحصورة بين منحنيات، وحجوم الأجسام الدورانية حول محوري السينات والصادات.',
    learningOutcomes: [
      'استخدام خواص الدوال الزوجية والفردية وتجزئة الفترة لتبسيط التكامل المحدد',
      'حساب المساحة المحصورة بين منحنيين بتحديد نقاط التقاطع وإشارة الفرق',
      'تطبيق قانون الحجم الدوراني بطريقة الأقراص والحلقات بدقة'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'إذا كانت $f$ فردية فإن $\\int_{-a}^{a} f(x)\\,dx = 0$؛ وإذا كانت زوجية فإن $\\int_{-a}^{a} f(x)\\,dx = 2\\int_{0}^{a} f(x)\\,dx$.',
      'المساحة بين منحنيين: $A = \\int_{a}^{b} |f(x) - g(x)|\\,dx$.',
      'الحجم الدوراني حول محور $x$: $V = \\pi \\int_{a}^{b} [y_1^2 - y_2^2]\\,dx$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - التفاضل والتكامل',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_calc_4_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الرياضيات - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'حجم الجسم الناشئ من دوران المنطقة المحصورة بين $y = x$ و $x = 0$ و $x = 3$ دورة كاملة حول محور $x$ يساوي:',
        options: [
          { key: 'A', text: '$3\\pi$' },
          { key: 'B', text: '$9\\pi$' },
          { key: 'C', text: '$27\\pi$' },
          { key: 'D', text: '$6\\pi$' }
        ],
        correctKey: 'B',
        explanation:
          '$V = \\pi \\int_0^3 y^2\\,dx = \\pi \\int_0^3 x^2\\,dx = \\pi \\left[\\frac{x^3}{3}\\right]_0^3 = \\pi \\cdot \\frac{27}{3} = 9\\pi$.',
        hints: [
          'استخدم قانون الحجم الدوراني حول محور السينات: $V = \\pi \\int_a^b y^2\\,dx$.',
          'ربّع الدالة $y = x$ قبل التكامل.',
          'عوّض بحدي التكامل من $0$ إلى $3$ ولا تنسَ $\\pi$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب حجم الجسم الدوراني حول محور السينات',
        examSource: 'ثانوية عامة 2022 دور أول'
      }
    ]
  },

  // =========================================================================
  // STATICS UNITS 2, 3, 5 (إكمال الاستاتيكا)
  // =========================================================================
  {
    id: 'unit_stat_02',
    unitNumber: 2,
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    title: 'الوحدة الثانية: العزوم في بُعدين وثلاثة أبعاد والقوى المتوازية',
    description:
      'عزم قوة بالنسبة لنقطة في المستوى وفي الفراغ ثلاثي الأبعاد، نظرية فارينيون، طول العمود الساقط من نقطة على خط عمل القوة، ومحصلة القوى المتوازية المستوية.',
    learningOutcomes: [
      'حساب عزم قوة في الفراغ باستخدام المحدد الثلاثي $\\vec{M}_O = \\vec{r} \\times \\vec{F}$',
      'تحديد طول العمود الساقط من نقطة على خط عمل قوة: $L = \\frac{|\\vec{M}_O|}{|\\vec{F}|}$',
      'إيجاد مقدار واتجاه وخط عمل محصلة مجموعة من القوى المتوازية'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'العزم حول نقطة $O$: $\\vec{M}_O = \\vec{r} \\times \\vec{F}$ حيث $\\vec{r} = \\vec{A} - \\vec{O}$ ($A$ نقطة على خط عمل القوة).',
      'إذا كان خط عمل المحصلة يمر بنقطة $O$ فإن $\\sum M_O = 0$.',
      'إذا كان خط عمل المحصلة يوازي $AB$ فإن $M_A = M_B$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الاستاتيكا',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_stat_2_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الاستاتيكا - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'إذا كانت القوة $\\vec{F} = (3, -4)$ تؤثر في النقطة $A(2, 1)$، فإن طول العمود الساقط من نقطة الأصل $O(0,0)$ على خط عمل القوة يساوي:',
        options: [
          { key: 'A', text: '$2.2$' },
          { key: 'B', text: '$1.8$' },
          { key: 'C', text: '$3.0$' },
          { key: 'D', text: '$1.0$' }
        ],
        correctKey: 'A',
        explanation:
          '$\\vec{r} = (2, 1)$، والعزم حول الأصل: $M_O = (2)(-4) - (1)(3) = -11$. معيار القوة: $|\\vec{F}| = \\sqrt{9 + 16} = 5$. إذن طول العمود $L = \\frac{|-11|}{5} = 2.2$.',
        hints: [
          'احسب العزم القياسي $M_O = x F_y - y F_x$.',
          'احسب مقدار القوة $|\\vec{F}| = \\sqrt{F_x^2 + F_y^2}$.',
          'اقسم القيمة المطلقة للعزم على مقدار القوة.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب طول العمود الساقط باستخدام العزوم',
        examSource: 'ثانوية عامة 2023'
      }
    ]
  },
  {
    id: 'unit_stat_03',
    unitNumber: 3,
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    title: 'الوحدة الثالثة: الازدواج واتزان الازدواجات',
    description:
      'مفهوم الازدواج وقياس عزم الازدواج، شروط تكافؤ ازدواجين، اتزان مجموعة ازدواجات، وحالة القوى الممثَّلة تمثيلاً تاماً بأضلاع مضلع مغلق في ترتيب دوري واحد.',
    learningOutcomes: [
      'إثبات أن مجموعة من القوى تكوّن ازدواجاً بحساب المحصلة والعزم',
      'تطبيق قاعدة المضلع المغلق: $M = \\pm 2 \\times A_{\\text{polygon}} \\times k$',
      'إيجاد قوى الازدواج المكافئ أو المتزن مع ازدواج معلوم'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'يتكافأ الازدواجان إذا تساوى متجها عزمهما، ويتزنان إذا كان مجموع عزومهما صفراً.',
      'عزم القوى الممثلة بأضلاع مضلع مغلق في ترتيب دوري واحد $= \\pm 2 \\times (\\text{area}) \\times k$ حيث $k$ النسبة الثابتة بين مقدار القوة وطول الضلع.'
    ],
    localResourcesCount: 3,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الاستاتيكا',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_stat_3_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الاستاتيكا - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'ازدواج قوتاه متساويتان كل منهما $20\\text{ N}$ والبعد العمودي بين خطي عملهما $0.5\\text{ m}$، فإن معيار عزم الازدواج يساوي:',
        options: [
          { key: 'A', text: '$5\\text{ N}\\cdot\\text{m}$' },
          { key: 'B', text: '$10\\text{ N}\\cdot\\text{m}$' },
          { key: 'C', text: '$20\\text{ N}\\cdot\\text{m}$' },
          { key: 'D', text: '$40\\text{ N}\\cdot\\text{m}$' }
        ],
        correctKey: 'B',
        explanation: 'معيار عزم الازدواج يساوي حاصل ضرب إحدى القوتين في البعد العمودي بينهما: $20 \\times 0.5 = 10\\text{ N}\\cdot\\text{m}$.',
        hints: [
          'استخدم إحدى القوتين فقط لا مجموعهما.',
          'القانون: $|M| = F \\times d$.',
          'اضرب $20$ في $0.5$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب معيار عزم الازدواج',
        examSource: 'تدريب وزاري 2024'
      }
    ]
  },
  {
    id: 'unit_stat_05',
    unitNumber: 5,
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    title: 'الوحدة الخامسة: مركز الثقل وطريقة الكتل السالبة',
    description:
      'مركز ثقل منظومة جسيمات مادية، الصفائح المنتظمة المثلثة والمستطيلة والدائرية، طريقة الكتل السالبة للأجزاء المقطوعة، ومسائل التعليق الحر.',
    learningOutcomes: [
      'حساب إحداثيات مركز الثقل $(x_G, y_G)$ بدقة لمنظومة كتل أو صفائح منتظمة',
      'تطبيق طريقة الكتلة السالبة لإيجاد مركز ثقل صفيحة مثقوبة أو مقصوصة',
      'إيجاد زاوية ميل خط رأسي أو ضلع عند تعليق الصفيحة تعليقاً حراً'
    ],
    status: 'not_started',
    studyNotesSummary: [
      '$x_G = \\frac{\\sum m_i x_i}{\\sum m_i}$ و $y_G = \\frac{\\sum m_i y_i}{\\sum m_i}$.',
      'عند تعليق صفيحة من نقطة $A$، يقع مركز الثقل $G$ رأسياً أسفل $A$ مباشرة.'
    ],
    localResourcesCount: 3,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الاستاتيكا',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_stat_5_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الاستاتيكا - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'كتلتان $2\\text{ kg}$ عند $(0, 0)$ و $4\\text{ kg}$ عند $(6, 0)$. فإن الإحداثي $x_G$ لمركز ثقلهما يساوي:',
        options: [
          { key: 'A', text: '$2$' },
          { key: 'B', text: '$3$' },
          { key: 'C', text: '$4$' },
          { key: 'D', text: '$5$' }
        ],
        correctKey: 'C',
        explanation: '$x_G = \\frac{2(0) + 4(6)}{2 + 4} = \\frac{24}{6} = 4$.',
        hints: [
          'استخدم قانون المتوسط المرجّح بالكتل.',
          'اضرب كل كتلة في إحداثيها السيني واقسم على مجموع الكتل.',
          'احسب $\\frac{24}{6}$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب مركز ثقل منظومة كتل نقطية',
        examSource: 'ثانوية عامة 2022'
      }
    ]
  },

  // =========================================================================
  // DYNAMICS UNITS 2, 3, 4 (إكمال الديناميكا)
  // =========================================================================
  {
    id: 'unit_dyn_02',
    unitNumber: 2,
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    title: 'الوحدة الثانية: قوانين نيوتن للحركة والمصاعد والبكرات',
    description:
      'قانون نيوتن الأول (السرعة المنتظمة)، قانون نيوتن الثاني ($F = m a$ و $F = \\frac{d}{dt}(mv)$)، قانون نيوتن الثالث، حركة المصاعد والوزن الظاهري، والبكرات البسيطة.',
    learningOutcomes: [
      'كتابة معادلة الحركة بدقة مع توحيد الوحدات (N / kg / m / s²)',
      'حساب قراءة الميزان (الوزن الظاهري) في حالات الصعود والهبوط والسكون',
      'تحليل حركة كتلتين متصلتين بخيط عبر بكرة ملساء وإيجاد العجلة والشد'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'معادلة نيوتن الثاني (ثابت الكتلة): $\\sum F = m a$.',
      'المصعد: صعود بعجلة لأعلى $R = m(g + a)$، هبوط بعجلة لأسفل $R = m(g - a)$.',
      'بكرة رأسية ملساء ($m_1 > m_2$): $a = \\frac{m_1 - m_2}{m_1 + m_2} g$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الديناميكا',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_dyn_2_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الديناميكا - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'كتلتان $3\\text{ kg}$ و $1\\text{ kg}$ معلقتان بطرفي خيط خفيف يمر على بكرة ملساء. عجلة المجموعة تساوي (حيث $g = 9.8\\text{ m/s}^2$):',
        options: [
          { key: 'A', text: '$2.45\\text{ m/s}^2$' },
          { key: 'B', text: '$4.9\\text{ m/s}^2$' },
          { key: 'C', text: '$9.8\\text{ m/s}^2$' },
          { key: 'D', text: '$3.27\\text{ m/s}^2$' }
        ],
        correctKey: 'B',
        explanation:
          '$a = \\frac{m_1 - m_2}{m_1 + m_2} g = \\frac{3 - 1}{3 + 1}(9.8) = \\frac{2}{4}(9.8) = 4.9\\text{ m/s}^2$.',
        hints: [
          'استخدم معادلة عجلة البكرة البسيطة الرأسية.',
          'البسط فرق الكتلتين والمقام مجموع الكتلتين مضروباً في $g$.',
          'احسب $\\frac{2}{4} \\times 9.8$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب عجلة مجموعة بكرة رأسية ملساء',
        examSource: 'ثانوية عامة 2023 دور أول'
      }
    ]
  },
  {
    id: 'unit_dyn_03',
    unitNumber: 3,
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    title: 'الوحدة الثالثة: الدفع وكمية الحركة والتصادم',
    description:
      'الدفع $I = F t = \\Delta p = m(v - v_0)$، التمثيل البياني للقوة مع الزمن (المساحة تحت المنحنى)، وقانون حفظ كمية الحركة في التصادمات المرنة وغير المرنة.',
    learningOutcomes: [
      'حساب الدفع ومقدار القوة الدفعية مع الانتباه لإشارات الاتجاهات عند الارتداد',
      'إيجاد السرعة المشتركة أو سرعة إحدى الكرتين بعد التصادم',
      'تحديد الدفع من المساحة تحت منحنى ($F - t$)'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'عند ارتداد كرة رأسياً أو أفقياً: $I = m(v_{\\text{after}} + v_{\\text{before}})$ عند عكس الاتجاه.',
      'حفظ كمية الحركة في التصادم: $m_1 v_1 + m_2 v_2 = m_1 v_1\' + m_2 v_2\'$.'
    ],
    localResourcesCount: 3,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الديناميكا',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_dyn_3_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الديناميكا - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'كرة كتلتها $0.5\\text{ kg}$ اصطدمت بحائط بسرعة $10\\text{ m/s}$ وارتدت عمودياً بسرعة $6\\text{ m/s}$. مقدار الدفع يساوي:',
        options: [
          { key: 'A', text: '$2\\text{ N}\\cdot\\text{s}$' },
          { key: 'B', text: '$5\\text{ N}\\cdot\\text{s}$' },
          { key: 'C', text: '$8\\text{ N}\\cdot\\text{s}$' },
          { key: 'D', text: '$16\\text{ N}\\cdot\\text{s}$' }
        ],
        correctKey: 'C',
        explanation: 'بسبب الارتداد في عكس الاتجاه: $I = m(v_2 + v_1) = 0.5(6 + 10) = 0.5 \\times 16 = 8\\text{ N}\\cdot\\text{s}$.',
        hints: [
          'انتبه أن الكرة «ارتدت»، أي تغيّر اتجاه متجه السرعة.',
          'عند عكس الاتجاه نجمع مقداري السرعتين لا نطرحهما.',
          'اضرب $0.5$ في $(6 + 10)$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب الدفع في حالة الارتداد العمودي',
        examSource: 'ثانوية عامة 2024'
      }
    ]
  },
  {
    id: 'unit_dyn_04',
    unitNumber: 4,
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    title: 'الوحدة الرابعة: الشغل والطاقة والقدرة',
    description:
      'شغل قوة ثابتة ومتغيرة ($W = \\int F\\,dx$)، طاقة الحركة ($T = \\frac{1}{2}mv^2$)، مبدأ الشغل والطاقة، طاقة الوضع وحفظ الطاقة الميكانيكية، والقدرة اللحظية والمتوسطة ($P = F v$).',
    learningOutcomes: [
      'تطبيق مبدأ الشغل والطاقة لحساب المقاومة أو المسافة المقطوعة أو السرعة',
      'حساب شغل قوة متغيرة بالتكامل المحدد أو المساحة تحت منحنى ($F - x$)',
      'حساب القدرة بوحدات الواط والكيلوواط والحصان الميكانيكي ($75\\text{ kg.wt}\\cdot\\text{m/s}$)'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'مبدأ الشغل والطاقة: $T - T_0 = \\sum W$.',
      'القدرة اللحظية: $P = F \\cdot v = \\frac{dW}{dt}$؛ وعند أقصى سرعة تكون $F = R$.',
      'التحويل: $1\\text{ hp} = 75\\text{ kg.wt}\\cdot\\text{m/s} = 735\\text{ W}$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الديناميكا',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 30,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_dyn_4_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الديناميكا - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'قوة مقدارها $50\\text{ N}$ تصنع زاوية $60^\\circ$ مع اتجاه إزاحة قدرها $8\\text{ m}$. الشغل المبذول يساوي:',
        options: [
          { key: 'A', text: '$400\\text{ J}$' },
          { key: 'B', text: '$200\\text{ J}$' },
          { key: 'C', text: '$100\\text{ J}$' },
          { key: 'D', text: '$200\\sqrt{3}\\text{ J}$' }
        ],
        correctKey: 'B',
        explanation: '$W = F \\cdot s \\cdot \\cos\\theta = 50 \\times 8 \\times \\cos 60^\\circ = 400 \\times 0.5 = 200\\text{ J}$.',
        hints: [
          'استخدم الضرب القياسي: $W = F s \\cos\\theta$.',
          'تذكّر قيمة $\\cos 60^\\circ = 0.5$.',
          'احسب $50 \\times 8 \\times 0.5$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب الشغل المبذول من قوة مائلة',
        examSource: 'ثانوية عامة 2021 دور ثان'
      }
    ]
  },

  // =========================================================================
  // PHYSICS CHAPTERS 2–8 (إكمال الفيزياء - 60 درجة)
  // =========================================================================
  {
    id: 'unit_phys_02',
    unitNumber: 2,
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'الفصل الثاني: التأثير المغناطيسي للتيار الكهربي وأجهزة القياس',
    description:
      'الفيض المغناطيسي، كثافة الفيض لسلك مستقيم وملف دائري ولولبي، القوة المغناطيسية وعزم الازدواج، والجلفانومتر والأميتر والفولتميتر والأوميتر.',
    learningOutcomes: [
      'حساب محصلة كثافة الفيض ونقطة التعادل للأسلاك والملفات',
      'تحديد اتجاه القوة المغناطيسية بقاعدة فليمنج لليد اليسرى',
      'حساب مجزئ التيار $R_s$ ومضاعف الجهد $R_m$ لتحويل الجلفانومتر'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'سلك مستقيم: $B = \\frac{\\mu I}{2\\pi d}$ | ملف دائري: $B = \\frac{\\mu N I}{2 r}$ | ملف لولبي: $B = \\frac{\\mu N I}{L}$.',
      'مجزئ التيار: $R_s = \\frac{I_g R_g}{I - I_g}$ | مضاعف الجهد: $R_m = \\frac{V - V_g}{I_g}$.',
      'عزم الازدواج المغناطيسي: $\\tau = B I A N \\sin\\theta$ حيث $\\theta$ الزاوية مع العمودي على الملف.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الفيزياء للصف الثالث الثانوي',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_phys_2_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الفيزياء - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'جلفانومتر مقاومته $R_g = 20\\,\\Omega$ وأقصى تيار يتحمله $I_g = 0.01\\text{ A}$. قيمة مجزئ التيار اللازم لتحويله لأميتر يقيس $I = 0.11\\text{ A}$ هي:',
        options: [
          { key: 'A', text: '$1\\,\\Omega$' },
          { key: 'B', text: '$2\\,\\Omega$' },
          { key: 'C', text: '$4\\,\\Omega$' },
          { key: 'D', text: '$5\\,\\Omega$' }
        ],
        correctKey: 'B',
        explanation: '$R_s = \\frac{I_g R_g}{I - I_g} = \\frac{0.01 \\times 20}{0.11 - 0.01} = \\frac{0.2}{0.1} = 2\\,\\Omega$.',
        hints: [
          'مجزئ التيار يُوصّل على التوازي مع ملف الجلفانومتر.',
          'استخدم القانون $R_s = \\frac{I_g R_g}{I - I_g}$.',
          'احسب البسط $0.2$ والمقام $0.1$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'تصميم الأميتر وحساب مجزئ التيار',
        examSource: 'ثانوية عامة 2022 دور أول'
      }
    ]
  },
  {
    id: 'unit_phys_03',
    unitNumber: 3,
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'الفصل الثالث: الحث الكهرومغناطيسي (فاراداي، لينز، الدينامو، المحول)',
    description:
      'قانون فاراداي وقاعدة لينز، القوة الدافعة المستحثة في سلك مستقيم، الحث المتبادل والذاتي، المولد الكهربي (الدينامو)، والمحول والمحرك الكهربي.',
    learningOutcomes: [
      'تحديد اتجاه التيار المستحث باستخدام قاعدتي لينز وفليمنج لليد اليمنى',
      'حساب $emf$ اللحظية والعظمى والفعالة والمتوسطة في الدينامو',
      'تطبيق قوانين كفاءة المحول الكهربي ونقل القدرة الكهربية'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'قانون فاراداي: $emf = -N \\frac{\\Delta\\Phi_m}{\\Delta t}$.',
      'الدينامو: $emf_{\\text{max}} = N B A \\omega$ و $emf_{\\text{eff}} = \\frac{emf_{\\text{max}}}{\\sqrt{2}}$.',
      'كفاءة المحول: $\\eta = \\frac{V_s I_s}{V_p I_p} \\times 100\\%$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الفيزياء للصف الثالث الثانوي',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_phys_3_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الفيزياء - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'محول مثالي عدد لفات ملفه الابتدائي $N_p = 200$ والثانوي $N_s = 1000$. إذا كان جهد الابتدائي $V_p = 120\\text{ V}$، فإن جهد الثانوي $V_s$ يساوي:',
        options: [
          { key: 'A', text: '$24\\text{ V}$' },
          { key: 'B', text: '$240\\text{ V}$' },
          { key: 'C', text: '$600\\text{ V}$' },
          { key: 'D', text: '$1200\\text{ V}$' }
        ],
        correctKey: 'C',
        explanation: 'للمحول المثالي: $\\frac{V_s}{V_p} = \\frac{N_s}{N_p} \\implies V_s = 120 \\times \\frac{1000}{200} = 120 \\times 5 = 600\\text{ V}$.',
        hints: [
          'هذا المحول رافع للجهد لأن $N_s > N_p$.',
          'طبّق التناسب الطردي بين الجهد وعدد اللفات.',
          'اضرب جهد الابتدائي في نسبة اللفات $5$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب الجهد الخارج من محول كهربي مثالي',
        examSource: 'ثانوية عامة 2023'
      }
    ]
  },
  {
    id: 'unit_phys_04',
    unitNumber: 4,
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'الفصل الرابع: دوائر التيار المتردد ودائرة الرنين',
    description:
      'الأميتر الحراري، المفاعلة الحثية $X_L$ والسعوية $X_C$، المعوقة الكلية $Z$ في دائرة $RLC$، زاوية الطور، ودائرة الرنين وتردد الرنين والدائرة المهتزة.',
    learningOutcomes: [
      'حساب المعوقة $Z$ وزاوية الطور $\\theta$ في دوائر $RL$ و $RC$ و $RLC$',
      'إتقان شروط الرنين ($X_L = X_C$) وتردد الرنين $f = \\frac{1}{2\\pi\\sqrt{LC}}$',
      'المقارنة بين توصيل المكثفات على التوالي والتوازي في حساب السعة المكافئة'
    ],
    status: 'not_started',
    studyNotesSummary: [
      '$X_L = 2\\pi f L$ و $X_C = \\frac{1}{2\\pi f C}$.',
      'المعوقة الكلية: $Z = \\sqrt{R^2 + (X_L - X_C)^2}$.',
      'عند الرنين: $X_L = X_C$، ويكون $Z = R$ (أقل قيمة) والتيار أكبر ما يمكن، و$f = \\frac{1}{2\\pi\\sqrt{LC}}$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الفيزياء للصف الثالث الثانوي',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_phys_4_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الفيزياء - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'في دائرة $RLC$ على التوالي، إذا كان $R = 30\\,\\Omega$ و $X_L = 80\\,\\Omega$ و $X_C = 40\\,\\Omega$، فإن المعوقة الكلية $Z$ تساوي:',
        options: [
          { key: 'A', text: '$70\\,\\Omega$' },
          { key: 'B', text: '$50\\,\\Omega$' },
          { key: 'C', text: '$150\\,\\Omega$' },
          { key: 'D', text: '$40\\,\\Omega$' }
        ],
        correctKey: 'B',
        explanation: '$Z = \\sqrt{R^2 + (X_L - X_C)^2} = \\sqrt{30^2 + (80 - 40)^2} = \\sqrt{900 + 1600} = \\sqrt{2500} = 50\\,\\Omega$.',
        hints: [
          'اطرح $X_C$ من $X_L$ أولاً لتحديد المحصلة الرأسية.',
          'طبّق فيثاغورس مع المقاومة الأومية $R$.',
          'مثلث فيثاغورس الشهير: $30 - 40 - 50$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب المعوقة الكلية لدائرة RLC',
        examSource: 'ثانوية عامة 2021 دور ثان'
      }
    ]
  },
  {
    id: 'unit_phys_05',
    unitNumber: 5,
    subjectCode: 'PHYSICS',
    subjectNameAr: 'الفيزياء',
    title: 'الوحدة الثانية (الفصول 5–8): الفيزياء الحديثة (الكم، الأطياف، الليزر، الإلكترونيات)',
    description:
      'إشعاع الجسم الأسود وقانون فين، التأثير الكهروضوئي، ظاهرة كومتون ودي برولي، نموذج بور والأطياف الذرية وأشعة إكس، الليزر والانبعاث المستحث، وأشباه الموصلات والترانزستور والبوابات المنطقية.',
    learningOutcomes: [
      'حل مسائل التأثير الكهروضوئي وطاقة الفوتون ومعادلة دي برولي',
      'حساب أطول وأقصر طول موجي للأشعة السينية (إكس) والتمييز بين الطيف المستمر والخطي',
      'تحليل دوائر البوابات المنطقية وحساب معاملات الترانزستور $\\alpha_e, \\beta_e$'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'طاقة الفوتون: $E = h\\nu = \\frac{hc}{\\lambda}$ | معادلة أينشتاين: $K.E._{\\text{max}} = h\\nu - E_w$.',
      'دي برولي: $\\lambda = \\frac{h}{mv}$ | قانون فين: $\\lambda_m T = \\text{const}$.',
      'خصائص الليزر الأربع: النقاء الطيفي، التوازي، الترابط، الشدة العالية.'
    ],
    localResourcesCount: 5,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الفيزياء الحديثة',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_phys_5_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'لجنة مراجعة الفيزياء - التوجيه الفني',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'في الترانزستور، إذا كان تيار القاعدة $I_B = 1\\text{ mA}$ وتيار الباعث $I_E = 100\\text{ mA}$، فإن نسبة التوزيع $\\alpha_e$ تساوي:',
        options: [
          { key: 'A', text: '$0.99$' },
          { key: 'B', text: '$0.90$' },
          { key: 'C', text: '$0.50$' },
          { key: 'D', text: '$1.01$' }
        ],
        correctKey: 'A',
        explanation:
          '$I_C = I_E - I_B = 100 - 1 = 99\\text{ mA}$. إذن $\\alpha_e = \\frac{I_C}{I_E} = \\frac{99}{100} = 0.99$.',
        hints: [
          'تيار الباعث يساوي مجموع تياري القاعدة والمجمع.',
          'أوجد تيار المجمع $I_C$ أولاً.',
          'اقسم $I_C$ على $I_E$ (ودائماً $\\alpha_e$ أقل من $1$ بقليل).'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب نسبة التوزيع للترانزستور',
        examSource: 'ثانوية عامة 2024'
      }
    ]
  },

  // =========================================================================
  // CHEMISTRY (الكيمياء - 60 درجة - الأبواب الخمسة كاملة 2026/2027)
  // =========================================================================
  {
    id: 'unit_chem_01',
    unitNumber: 1,
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    title: 'الباب الأول: العناصر الانتقالية والحديد وسبائكه وأكاسيده',
    description:
      'التركيب الإلكتروني وحالات التأكسد لعناصر السلسلة الانتقالية الأولى، الخواص العامة (الكتلة، نصف القطر، المغناطيسية، النشاط الحفزي، الألوان)، خامات الحديد واستخلاصه، السبائك، وأكاسيد الحديد الثلاثة ($FeO, Fe_2O_3, Fe_3O_4$).',
    learningOutcomes: [
      'الربط بين عدد الإلكترونات المفردة في المستوى الفرعي $3d$ والعزم المغناطيسي واللون',
      'التمييز بين أنواع السبائك الثلاثة (البينية، الاستبدالية، البينفلزية)',
      'تتبع مخططات تحضير وتفاعل أكاسيد الحديد ($FeO, Fe_3O_4, Fe_2O_3$)'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'يشذ التوزيع الإلكتروني في الكروم ($[Ar]\\,4s^1 3d^5$) والنحاس ($[Ar]\\,4s^1 3d^{10}$).',
      'الخاصية البارامغناطيسية تزداد بزيادة عدد الإلكترونات المفردة؛ الدايامغناطيسية عند عدم وجود إلكترونات مفردة (مثل $Sc^{3+}, Zn^{2+}, Ti^{4+}$).',
      'السبائك: بينية (الحديد الصلب مع الكربون)، استبدالية (الفولاذ الذي لا يصدأ $Fe + Cr$)، بينفلزية (السيمنتيت $Fe_3C$ والديورألومين).'
    ],
    localResourcesCount: 5,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الكيمياء للثانوية العامة',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_chem_1_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي الكيمياء - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'أي الأيونات الآتية يُعد دايامغناطيسياً وعديم اللون في محاليله المائية؟',
        options: [
          { key: 'A', text: '$Fe^{3+}$' },
          { key: 'B', text: '$Cu^{2+}$' },
          { key: 'C', text: '$Ti^{4+}$' },
          { key: 'D', text: '$Cr^{3+}$' }
        ],
        correctKey: 'C',
        explanation:
          'التوزيع الإلكتروني للتيتانيوم $Ti_{22}$ هو $[Ar]\\,4s^2 3d^2$، وعند فقد 4 إلكترونات يكون $Ti^{4+}: [Ar]\\,3d^0$ خالياً من الإلكترونات المفردة، لذا فهو دايامغناطيسي وعديم اللون.',
        hints: [
          'اكتب التوزيع الإلكتروني لكل عنصر ثم افقد الإلكترونات من $4s$ أولاً ثم $3d$.',
          'الدايامغناطيسي لا يحتوي على أي إلكترون مفرد في $3d$.',
          'أي أيون يصبح فيه $3d^0$ أو $3d^{10}$؟'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'الربط بين التوزيع الإلكتروني والمغناطيسية والألوان',
        examSource: 'ثانوية عامة 2023 دور أول'
      }
    ]
  },
  {
    id: 'unit_chem_02',
    unitNumber: 2,
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    title: 'الباب الثاني: التحليل الكيميائي الكيفي والكمي',
    description:
      'الكشف عن الأنيونات (مجموعات $HCl$ و $H_2SO_4$ و $BaCl_2$) والكاتيونات (المجموعات التحليلية)، والأدلة، والتحليل الكمي الحجمي (المعايرة) والكتلي (التطاير والترسيب).',
    learningOutcomes: [
      'التمييز العملي بين أملاح الكربونات والبيكربونات والكبريتيد والكبريتيت والهاليدات',
      'حل مسائل المعايرة ($\\frac{M_a V_a}{n_a} = \\frac{M_b V_b}{n_b}$) وحساب النسبة المئوية للشوائب',
      'حساب ماء التبلر في مسائل التطاير والكتلة المترسبة في مسائل الترسيب'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'قانون المعايرة: $\\frac{M_a V_a}{n_a} = \\frac{M_b V_b}{n_b}$ مع ضرورة وزن المعادلة الكيميائية أولاً.',
      'عدد المولات: $n = \\frac{m}{M} = M \\cdot V_{(L)}$.'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الكيمياء للثانوية العامة',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_chem_2_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي الكيمياء - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'للتعادل التام مع $20\\text{ mL}$ من $H_2SO_4$ تركيزه $0.1\\text{ M}$، حجم محلول $NaOH$ تركيزه $0.2\\text{ M}$ اللازم يساوي:',
        options: [
          { key: 'A', text: '$10\\text{ mL}$' },
          { key: 'B', text: '$20\\text{ mL}$' },
          { key: 'C', text: '$30\\text{ mL}$' },
          { key: 'D', text: '$40\\text{ mL}$' }
        ],
        correctKey: 'B',
        explanation:
          'المعادلة: $H_2SO_4 + 2NaOH \\to Na_2SO_4 + 2H_2O$، إذن $n_a = 1, n_b = 2$. ومن قانون المعايرة: $\\frac{0.1 \\times 20}{1} = \\frac{0.2 \\times V_b}{2} \\implies 2 = 0.1 V_b \\implies V_b = 20\\text{ mL}$.',
        hints: [
          'اكتب معادلة التعادل الموزونة أولاً لتحديد $n_a$ و $n_b$.',
          'حمض الكبريتيك ثنائي البروتون لذلك يتفاعل مع مولين من $NaOH$.',
          'عوّض في $\\frac{M_a V_a}{n_a} = \\frac{M_b V_b}{n_b}$.'
        ],
        difficulty: 'B',
        targetedLearningOutcome: 'حل مسائل المعايرة وحساب حجم القلوي أو الحمض',
        examSource: 'ثانوية عامة 2022 دور أول'
      }
    ]
  },
  {
    id: 'unit_chem_03',
    unitNumber: 3,
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    title: 'الباب الثالث: الاتزان الكيميائي والاتزان الأيوني',
    description:
      'التفاعلات التامة والانعكاسية، سرعة التفاعل، قاعدة لوشاتيليه، ثابت الاتزان $K_c$ و $K_p$، قانون أستفالد للتخفيف، الرقم الهيدروجيني $pH$، التميؤ، وحاصل الإذابة $K_{sp}$.',
    learningOutcomes: [
      'توقع أثر التغير في التركيز والضغط ودرجة الحرارة على اتجاه الاتزان (لوشاتيليه)',
      'حساب $K_c$ و $K_p$ وإهمال المواد الصلبة والسائلة النقية من التعبير الرياضي',
      'حساب $pH, pOH$ ودرجة الإذابة وحاصل الإذابة $K_{sp}$'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'لا تتغير قيمة ثابت الاتزان ($K_c, K_p$) إلا بتغير درجة الحرارة فقط.',
      'عند $25^\\circ C$: $pH + pOH = 14$ و $K_w = [H^+][OH^-] = 10^{-14}$.',
      'الملح القاعدي ينتج من حمض ضعيف وقاعدة قوية ($pH > 7$)، والملح الحمضي من حمض قوي وقاعدة ضعيفة ($pH < 7$).'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الكيمياء للثانوية العامة',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_chem_3_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي الكيمياء - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'إذا كانت قيمة $pOH$ لمحلول مائي تساوي $5$ عند $25^\\circ C$، فإن قيمة $pH$ ونوع المحلول هما:',
        options: [
          { key: 'A', text: '$pH = 5$ (حمضي)' },
          { key: 'B', text: '$pH = 9$ (قاعدي)' },
          { key: 'C', text: '$pH = 7$ (متعادل)' },
          { key: 'D', text: '$pH = 9$ (حمضي)' }
        ],
        correctKey: 'B',
        explanation: '$pH = 14 - pOH = 14 - 5 = 9$. وبما أن $pH > 7$ فإن المحلول قاعدي.',
        hints: [
          'تذكّر العلاقة $pH + pOH = 14$ عند درجة $25^\\circ C$.',
          'حدد نوع المحلول من قيمة $pH$ لا $pOH$.',
          'إذا كان $pH > 7$ يكون المحلول قاعدياً.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'حساب الرقم الهيدروجيني وتحديد نوع المحلول',
        examSource: 'ثانوية عامة 2024'
      }
    ]
  },
  {
    id: 'unit_chem_04',
    unitNumber: 4,
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    title: 'الباب الرابع: الكيمياء الكهربية وقانونا فاراداي',
    description:
      'الخلايا الجلفانية (دانيال، الزئبق، الوقود، الرصاص، أيون الليثيوم)، سلسلة الجهود الكهربية، حساب القوة الدافعة $emf$، تآكل المعادن وطرق حمايته، والخلايا التحليلية وقانونا فاراداي للتحليل الكهربي.',
    learningOutcomes: [
      'تحديد الأنود (الأكسدة) والكاثود (الاختزال) وحساب $emf$ باستخدام جهود الأكسدة والاختزال',
      'المقارنة بين الخلايا الأولية والثانوية وتفاعلات الشحن والتفريغ',
      'حل مسائل فاراداي باستخدام الكتلة المكافئة الجرامية والفاراداي ($96500\\text{ C}$)'
    ],
    status: 'not_started',
    studyNotesSummary: [
      '$emf = E_{\\text{ox}}(\\text{anode}) - E_{\\text{ox}}(\\text{cathode}) = E_{\\text{red}}(\\text{cathode}) - E_{\\text{red}}(\\text{anode})$.',
      'قانون فاراداي: كمية الكهرباء اللازمة لترسيب كتلة مكافئة جرامية واحدة تساوي $1\\text{ F} = 96500\\text{ C}$.',
      'الأكثر نشاطاً (الأعلى في جهد الأكسدة) يعمل أنوداً (قطب مضحّي).'
    ],
    localResourcesCount: 4,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الكيمياء للثانوية العامة',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_chem_4_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي الكيمياء - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        verifiedBySympy: true,
        questionNumber: 1,
        questionText: 'عدد الفاراداي اللازم لترسيب مول واحد من الألومنيوم $Al^{3+}$ بالتحليل الكهربي لمصهور $Al_2O_3$ يساوي:',
        options: [
          { key: 'A', text: '$1\\text{ F}$' },
          { key: 'B', text: '$2\\text{ F}$' },
          { key: 'C', text: '$3\\text{ F}$' },
          { key: 'D', text: '$6\\text{ F}$' }
        ],
        correctKey: 'C',
        explanation: 'تفاعل الاختزال عند الكاثود: $Al^{3+} + 3e^- \\to Al$. لترسيب مول واحد من ذرات الفلز يلزم عدد من الفاراداي يساوي تكافؤ الأيون، أي $3\\text{ F}$.',
        hints: [
          'اكتب نصف تفاعل اختزال أيون الألومنيوم $Al^{3+}$.',
          'كم مول إلكترونات يلزم لاختزال مول واحد من $Al^{3+}$؟',
          'كل $1\\text{ mol } e^-$ يعادل $1\\text{ F}$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'تطبيق قوانين فاراداي على عدد مولات الفلز المترسب',
        examSource: 'ثانوية عامة 2023'
      }
    ]
  },
  {
    id: 'unit_chem_05',
    unitNumber: 5,
    subjectCode: 'CHEMISTRY',
    subjectNameAr: 'الكيمياء',
    title: 'الباب الخامس: الكيمياء العضوية (الهيدروكربونات ومشتقاتها)',
    description:
      'الألكانات والألكينات والألكاينات وقاعدة ماركونيكوف، الهيدروكربونات الحلقية والأروماتية (البنزين)، ثم مشتقات الهيدروكربونات: الكحولات، الفينولات، الأحماض الكربوكسيلية، والإسترات.',
    learningOutcomes: [
      'إتقان تسمية المركبات العضوية وفق نظام الأيوباك (IUPAC) وحساب عدد الأيزوميرات',
      'تطبيق قاعدة ماركونيكوف وتفاعلات الاستبدال والإضافة والأكسدة والاختزال',
      'تتبع التحويلات بين الكحول والأحماض والإسترات (تفاعل الأسترة والتحلل المائي والنشادري)'
    ],
    status: 'not_started',
    studyNotesSummary: [
      'الصيغ العامة: الألكان $C_nH_{2n+2}$ | الألكين والألكان الحلقي $C_nH_{2n}$ | الألكاين $C_nH_{2n-2}$.',
      'قاعدة ماركونيكوف: عند إضافة متفاعل غير متماثل لألكين غير متماثل، يُضاف الهيدروجين للذرة الأغنى بالهيدروجين.',
      'تفاعل الأسترة: حمض عضوي + كحول $\\rightleftharpoons$ إستر + ماء (في وجود عامل نازع للماء).'
    ],
    localResourcesCount: 5,
    lastUpdatedDate: REVIEW_DATE,
    officialSourceLabel: 'كتاب الوزارة - الكيمياء العضوية',
    officialSourceUrl: MOE_BOOKS_URL,
    curriculumUpdateYear: UPDATE_YEAR,
    examWeightMarks: 60,
    languageDirection: 'rtl',
    practiceQuestions: [
      {
        id: 'pq_chem_5_1',
        questionVersion: 1,
        reviewStatus: 'reviewed',
        reviewedBy: 'نخبة معلمي الكيمياء - مراجعة معتمدة',
        reviewedAt: REVIEW_DATE,
        questionNumber: 1,
        questionText: 'الصيغة الجزيئية العامة للألكينات ذات السلسلة المفتوحة والرابطة المزدوجة الواحدة هي:',
        options: [
          { key: 'A', text: '$C_nH_{2n+2}$' },
          { key: 'B', text: '$C_nH_{2n}$' },
          { key: 'C', text: '$C_nH_{2n-2}$' },
          { key: 'D', text: '$C_nH_{n}$' }
        ],
        correctKey: 'B',
        explanation: 'وجود رابطة مزدوجة واحدة ينقص ذرتي هيدروجين عن الألكان ($C_nH_{2n+2}$)، فتصبح الصيغة العامة للألكينات $C_nH_{2n}$.',
        hints: [
          'ابدأ بصيغة الألكان المشبّع $C_nH_{2n+2}$.',
          'كل رابطة $\\pi$ إضافية تقلّل عدد ذرات الهيدروجين بمقدار $2$.',
          'اختبر الصيغة على الإيثين $C_2H_4$.'
        ],
        difficulty: 'C',
        targetedLearningOutcome: 'التمييز بين الصيغ العامة للهيدروكربونات',
        examSource: 'تدريب وزاري معتمد 2025'
      }
    ]
  }
];
