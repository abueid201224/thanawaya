export interface ConceptEntry {
  id: string;
  subjectCode: 'CALCULUS' | 'ALGEBRA' | 'SOLID_GEO' | 'STATICS' | 'DYNAMICS';
  subjectNameAr: string;
  chapter: string;
  title: string;
  latexFormula: string;
  explanation: string;
  examFrequency: string;
  examTip: string;
  isComplexFormula?: boolean;
}

export const CONCEPTS_BANK: ConceptEntry[] = [
  // CALCULUS
  {
    id: 'conc_calc_1',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    chapter: 'اشتقاق الدوال المثلثية والمشتقات العليا',
    title: 'مشتقات الدوال المثلثية والقواطع',
    latexFormula:
      '\\begin{gathered} \\frac{d}{dx}(\\tan u) = \\sec^2 u \\cdot \\frac{du}{dx} \\\\[6pt] \\frac{d}{dx}(\\sec u) = \\sec u \\tan u \\cdot \\frac{du}{dx} \\end{gathered}',
    explanation:
      'تذكر دائماً ضرب الناتج في مشتقة الزاوية du/dx. وإذا كانت الدالة تبدأ بحرف التاء (جتا، ظتا، قتا) فإن مشتقتها سالبة.',
    examFrequency: 'أساسي في السؤال 1 أو 2 بكل الامتحانات',
    examTip:
      'في حالة المشتقات العليا للظا أو القا، استخدم المتطابقة: $\\sec^2 u = 1 + \\tan^2 u$ لتبسيط الناتج.',
    isComplexFormula: true
  },
  {
    id: 'conc_calc_2',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    chapter: 'تطبيقات القيم العظمى والصغرى',
    title: 'تحديد فترات التزايد والتناقص والنقاط الحرجة',
    latexFormula:
      "\\begin{gathered} f'(x) = 0 \\quad \\text{or} \\quad f'(x) \\text{ undefined} \\\\[4pt] x \\in D_f \\end{gathered}",
    explanation:
      'تكون النقطة حرجة عندما $f\'(x) = 0$ أو غير معرفة بشرط أن تنتمي $x$ إلى مجال الدالة الأصلي $D_f$. فحص الإشارة على خط أعداد المشتقة الأولى يحدد العظمى والصغرى.',
    examFrequency: 'مسألة مقالية مؤكدة (3 درجات)',
    examTip:
      'فخ امتحاني: لا تنسَ فحص أطراف الفترة المغلقة $[a, b]$ عند طلب القيم القصوى المطلقة.'
  },
  {
    id: 'conc_calc_3',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل والتكامل',
    chapter: 'التكامل المحدد والمساحات والحجوم',
    title: 'حجم الجسم الدوراني حول محور السينات والصادات',
    latexFormula:
      '\\begin{gathered} V_x = \\pi \\int_{a}^{b} \\left[y_1^2 - y_2^2\\right] dx \\\\[6pt] V_y = \\pi \\int_{c}^{d} \\left[x_1^2 - x_2^2\\right] dy \\end{gathered}',
    explanation:
      'الحجم الدوراني يتطلب ضرب التكامل في الثابت $\\pi$. تأكد من تربيع كل دالة على حدة وليس تربيع الفرق بينهما.',
    examFrequency: 'امتحانات 2021، 2022، 2024 دور أول',
    examTip:
      'خطأ شائع: نسيان معامل $\\pi$ في بداية القانون يضيع درجة السؤال في نموذج الإجابة.',
    isComplexFormula: true
  },
  // STATICS
  {
    id: 'conc_stat_1',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    chapter: 'الاحتكاك والاتزان على مستوى مائل',
    title: 'قوة الاحتكاك النهائي وشروط وشك الانزلاق',
    latexFormula:
      '\\begin{gathered} F_s = \\mu_s R \\\\[6pt] \\mu_s = \\tan \\lambda, \\quad R\' = R\\sqrt{1 + \\mu_s^2} \\end{gathered}',
    explanation:
      'حيث $\\lambda$ هي زاوية الاحتكاك السكوني. إذا كان الجسم متزناً على وشك الانزلاق تحت تأثير وزنه فقط على مستوى مائل فإن زاوية ميل المستوى $\\theta = \\lambda$.',
    examFrequency: 'تكرر في جميع امتحانات الثانوية العامة دون استثناء',
    examTip:
      'قوة الاحتكاك $F$ تكون دائماً في عكس اتجاه الحركة المحتملة أو وشك الحركة.'
  },
  {
    id: 'conc_stat_2',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    chapter: 'العزوم في المستوى والفراغ',
    title: 'عزم قوة حول نقطة باستخدام الضرب الاتجاهي',
    latexFormula:
      '\\vec{M}_O = \\vec{r} \\times \\vec{F} = \\begin{vmatrix} \\hat{i} & \\hat{j} & \\hat{k} \\\\ x & y & z \\\\ F_x & F_y & F_z \\end{vmatrix}',
    explanation:
      'متجه الموضع $\\vec{r}$ يبدأ من النقطة المراد أخذ العزم حولها إلى أي نقطة تقع على خط عمل القوة (نقطة التأثير - نقطة العزم).',
    examFrequency: 'امتحانات 2022، 2023، 2025 تجريبي',
    examTip:
      'طول العمود الساقط من النقطة على خط عمل القوة = $|\\vec{M}_O| / |\\vec{F}|$.',
    isComplexFormula: true
  },
  {
    id: 'conc_stat_3',
    subjectCode: 'STATICS',
    subjectNameAr: 'الاستاتيكا',
    chapter: 'مركز الثقل وطريقة الكتل السالبة',
    title: 'إحداثيات مركز الثقل لمجموعة كتل نقطية وصفائح',
    latexFormula:
      '\\begin{gathered} X_{G} = \\frac{\\sum m_i x_i}{\\sum m_i} \\\\[6pt] Y_{G} = \\frac{\\sum m_i y_i}{\\sum m_i} \\end{gathered}',
    explanation:
      'عند اقتطاع جزء من صفيحة منتظمة (مثل قرص أو مربع)، تعامل مساحة الجزء المقتطع ككتلة سالبة في المعادلة.',
    examFrequency: 'مسألة ثابتة في نهاية ورقة الاستاتيكا',
    examTip:
      'اختر نقطة الأصل (0, 0) عند أحد رؤوس الصفيحة لتسهيل حساب الإحداثيات الموجبة.',
    isComplexFormula: true
  },
  // DYNAMICS
  {
    id: 'conc_dyn_1',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    chapter: 'تفاضل وتكامل الدوال المتجهة',
    title: 'العجلة كدالة في الموضع أو الزمن',
    latexFormula:
      '\\begin{gathered} a = \\frac{dv}{dt} = \\frac{d^2 x}{dt^2} \\\\[6pt] a = v \\frac{dv}{dx} \\end{gathered}',
    explanation:
      'عندما تعطى السرعة $v$ كدالة في المسافة $x$، يجب استخدام الصورة $a = v \\frac{dv}{dx}$ وليس التفاضل بالنسبة للزمن مباشرة.',
    examFrequency: 'امتحانات 2021 دور أول، 2023 دور ثان، 2024 دور أول',
    examTip:
      'التكامل المماثل: $\\int_{x_0}^{x} a \\, dx = \\int_{v_0}^{v} v \\, dv = \\frac{1}{2}(v^2 - v_0^2)$.',
    isComplexFormula: true
  },
  {
    id: 'conc_dyn_2',
    subjectCode: 'DYNAMICS',
    subjectNameAr: 'الديناميكا',
    chapter: 'قوانين نيوتن وحركة المصاعد والبكرات',
    title: 'الوزن الظاهري وضغط الجسم على أرضية المصعد',
    latexFormula:
      '\\begin{gathered} N = m(g + a) \\quad (\\text{Upward}) \\\\[4pt] N = m(g - a) \\quad (\\text{Downward}) \\end{gathered}',
    explanation:
      'عند الصعود بعجلة نستخدم $N = m(g + a)$، وعند الهبوط بعجلة نستخدم $N = m(g - a)$. إذا كان $N > mg$ فالحركة صاعدة بتسارع أو هابطة بتقصير. انتبه لضبط وحدات الكتلة (كجم) والعجلة ($m/s^2$).',
    examFrequency: 'تكرر بنسبة 100% في جميع دورات الامتحانات',
    examTip:
      'إذا كان المطلوب قراءة الميزان بالثقل كيلوجرام (ث.كجم): اقسم الناتج بالنيوتن على 9.8.'
  },
  // ALGEBRA & SOLID GEOMETRY
  {
    id: 'conc_alg_1',
    subjectCode: 'ALGEBRA',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    chapter: 'الأعداد المركبة والجذور التكعيبية للواحد',
    title: 'خواص الجذور التكعيبية للواحد الصحيح (أوميجا)',
    latexFormula:
      '\\begin{gathered} 1 + \\omega + \\omega^2 = 0, \\quad \\omega^3 = 1 \\\\[6pt] \\omega - \\omega^2 = \\pm \\sqrt{3}\\,i \\end{gathered}',
    explanation:
      'أي مجموع لحدين يساوي سالب الحد الثالث: $1 + \\omega = -\\omega^2$. واستخدم $\\omega^4 = \\omega$ و $\\omega^5 = \\omega^2$.',
    examFrequency: 'امتحانات 2021، 2023، 2024 دور أول',
    examTip:
      'في الكسور المتماثلة، اضرب الحد المطلق في البسط في $\\omega^3$ لأخذ عامل مشترك والاختصار السريع.'
  },
  {
    id: 'conc_geo_1',
    subjectCode: 'SOLID_GEO',
    subjectNameAr: 'الجبر والهندسة الفراغية',
    chapter: 'معادلة الخط المستقيم والمستوى في الفراغ',
    title: 'معادلة المستوى والبعد العمودي لنقطة عن مستوى',
    latexFormula:
      '\\begin{gathered} \\vec{n} \\cdot \\vec{r} = \\vec{n} \\cdot \\vec{A} = d \\\\[6pt] D = \\frac{|a x_1 + b y_1 + c z_1 + d|}{\\sqrt{a^2 + b^2 + c^2}} \\end{gathered}',
    explanation:
      '$\\vec{n} = (a, b, c)$ هو متجه الاتجاه العمودي على المستوى. البعد $D$ يعطي دائماً قيمة موجبة بفضل القيمة المطلقة.',
    examFrequency: 'مسألة مقالية أو بابل شيت مؤكدة في كل نموذج',
    examTip:
      'لإيجاد قياس الزاوية بين مستقيم ومستوى: استخدم قانون الجيب $\\sin\\theta = \\frac{|\\vec{d} \\cdot \\vec{n}|}{|\\vec{d}| |\\vec{n}|}$.',
    isComplexFormula: true
  }
];

export function findConceptCardById(conceptId?: string | null): ConceptEntry | undefined {
  if (!conceptId) return undefined;
  return CONCEPTS_BANK.find((c) => c.id === conceptId);
}

const CONCEPT_KEYWORD_RULES: Array<{ conceptId: string; keywords: RegExp }> = [
  { conceptId: 'conc_calc_1', keywords: /ظا|قا|قتا|ظتا|مثلثي|مشتقة الزاوية|tan|sec|csc|cot/gi },
  { conceptId: 'conc_calc_2', keywords: /عظمى|صغرى|حرجة|تزايد|تناقص|مشتقة أولى|تحدب|انقلاب/gi },
  { conceptId: 'conc_calc_3', keywords: /حجم|دوران|تكامل|مساحة محصورة|integral|dx|dy/gi },
  { conceptId: 'conc_stat_1', keywords: /احتكاك|انزلاق|مائل|زاوية الاحتكاك|\\mu|رد الفعل/gi },
  { conceptId: 'conc_stat_2', keywords: /عزم|ضرب اتجاهي|خط عمل القوة|طول العمود/gi },
  { conceptId: 'conc_stat_3', keywords: /مركز الثقل|صفيحة|كتلة سالبة|اقتطاع/gi },
  { conceptId: 'conc_dyn_2', keywords: /مصعد|بكرة|بكرات|وزن ظاهري|وزن|ميزان|نيوتن|ث\.كجم|ضغط/gi },
  { conceptId: 'conc_dyn_1', keywords: /عجلة|سرعة|موضع|dv\/dx|تفاضل المتجهات/gi },
  { conceptId: 'conc_alg_1', keywords: /أوميجا|omega|جذر\s*تكعيب|أعداد مركبة/gi },
  { conceptId: 'conc_geo_1', keywords: /مستوى|فراغ|بعد عمودي|متجه اتجاه|زاوية بين مستقيم/gi }
];

function countKeywordMatches(regex: RegExp, text: string): number {
  const fresh = new RegExp(regex.source, regex.flags);
  const matches = text.match(fresh);
  return matches ? new Set(matches.map((m) => m.toLowerCase())).size : 0;
}

export function matchConceptCardForMistake(input: {
  subjectCode: string;
  questionText?: string;
  targetedLearningOutcome?: string;
  explanation?: string;
}): ConceptEntry | undefined {
  const combined = `${input.questionText || ''} ${input.targetedLearningOutcome || ''} ${input.explanation || ''}`;

  let bestConcept: ConceptEntry | undefined;
  let bestScore = 0;

  for (const rule of CONCEPT_KEYWORD_RULES) {
    const hits = countKeywordMatches(rule.keywords, combined);
    if (hits === 0) continue;
    const candidate = findConceptCardById(rule.conceptId);
    if (!candidate) continue;
    const subjectBonus = candidate.subjectCode === input.subjectCode ? 10 : 0;
    const score = subjectBonus + hits;
    if (score > bestScore) {
      bestScore = score;
      bestConcept = candidate;
    }
  }

  if (bestConcept) return bestConcept;

  // Fallback to first official concept card for that subject
  const normalizedSubject =
    input.subjectCode === 'ALGEBRA_SOLID_GEO' ? 'ALGEBRA' : input.subjectCode;
  return CONCEPTS_BANK.find((c) => c.subjectCode === normalizedSubject);
}
