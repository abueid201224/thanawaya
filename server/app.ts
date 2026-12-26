import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import net from 'net';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { isAllowedHostHeader, isAllowedOrigin } from './hostGuard.ts';
import {
  SqliteStudyStore,
  isValidSpacedIntervalTuple
} from './sqliteStore.ts';
import {
  MAX_QUERY_MEDIA_BYTES,
  analyzeDocumentWithGemini,
  classifyGeminiRouteError,
  createGeminiAssistantClient,
  discoverOfficialSourcesWithGemini,
  estimateBase64ByteLength,
  generateStudyPackWithGemini,
  getTrustedSourcesDirectory,
  isSafeTrustedEducationalUrl,
  resolveAllowedDocumentMime,
  resolveAllowedMultimodalMime,
  semanticSearchWithGemini,
  stripDataUrlPrefix,
  type SearchableCorpusItem
} from './geminiAssistantService.ts';

export interface AppServerOptions {
  staticDir?: string;
  initialApiKey?: string;
  preferredPort?: number;
  host?: string;
  loopbackOnly?: boolean;
  sessionToken?: string;
  adminToken?: string;
  sqlitePath?: string;
  sqliteStore?: SqliteStudyStore;
}

export interface RunningEmbeddedServer {
  app: express.Express;
  server: any;
  port: number;
  host: string;
  url: string;
  setApiKey: (key: string) => void;
  getApiKeyStatus: () => { isConfigured: boolean };
  getModel: (overrideModel?: string) => string;
  setModel: (model: string) => void;
  close: () => Promise<void>;
}

/**
 * Finds an available TCP port on local loopback (127.0.0.1)
 * Starts from startPort and probes sequentially to avoid collisions.
 */
export async function findAvailablePort(startPort: number = 47321, host: string = '127.0.0.1'): Promise<number> {
  const maxAttempts = 100;
  for (let offset = 0; offset < maxAttempts; offset++) {
    const candidatePort = startPort + offset;
    const isFree = await new Promise<boolean>((resolve) => {
      const tester = net.createServer();
      tester.unref();
      tester.on('error', () => {
        resolve(false);
      });
      tester.listen(candidatePort, host, () => {
        tester.close(() => {
          resolve(true);
        });
      });
    });

    if (isFree) {
      return candidatePort;
    }
  }
  throw new Error(`No available port found in range ${startPort}-${startPort + maxAttempts} on ${host}`);
}

/**
 * Creates and configures the Express application with security middleware,
 * honest AI endpoints, and SPA static file serving.
 */
export function createExpressApp(options: {
  staticDir?: string;
  initialApiKey?: string;
  loopbackOnly?: boolean;
  sessionToken?: string;
  adminToken?: string;
  sqlitePath?: string;
  sqliteStore?: SqliteStudyStore;
}) {
  const app = express();
  const expectedSessionToken = (options.sessionToken || '').trim();
  const configuredAdminToken = (options.adminToken || process.env.ADMIN_API_TOKEN || '').trim();

  function safeTokenEquals(provided: string, expected: string): boolean {
    if (!provided || !expected) return false;
    const a = Buffer.from(provided, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  function requireAdminIfRemote(req: Request, res: Response, next: NextFunction): void {
    if (options.loopbackOnly !== false) {
      next();
      return;
    }
    const headerToken = String(
      req.headers['x-admin-token'] ||
      (typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : '')
    ).trim();
    if (!configuredAdminToken || !safeTokenEquals(headerToken, configuredAdminToken)) {
      res.status(403).json({ error: 'Access denied: admin token required' });
      return;
    }
    next();
  }
  let currentApiKey = options.initialApiKey ?? process.env.GEMINI_API_KEY ?? '';
  let aiClient: GoogleGenAI | null = currentApiKey ? createAiInstance(currentApiKey) : null;
  let assistantAiClient: GoogleGenAI | null = currentApiKey
    ? createGeminiAssistantClient(currentApiKey)
    : null;
  let studyStore: SqliteStudyStore | null = options.sqliteStore ?? null;
  let ownsStore = false;
  if (!studyStore) {
    try {
      studyStore = new SqliteStudyStore(options.sqlitePath || ':memory:');
      ownsStore = true;
    } catch (err) {
      console.warn('[SQLite] node:sqlite unavailable; study persistence API disabled:', err);
      studyStore = null;
    }
  }

  function createAiInstance(key: string): GoogleGenAI | null {
    if (!key) return null;
    return new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'thanaweya-windows-copilot',
        },
      },
    });
  }

  const MODEL_REGEX = /^[A-Za-z0-9._-]{3,80}$/;
  let userConfiguredModel: string = '';

  function getModel(overrideModel?: string): string {
    if (overrideModel && MODEL_REGEX.test(overrideModel.trim())) {
      return overrideModel.trim();
    }
    if (userConfiguredModel && MODEL_REGEX.test(userConfiguredModel.trim())) {
      return userConfiguredModel.trim();
    }
    const envModel = (process.env.GEMINI_MODEL || '').trim();
    if (envModel && MODEL_REGEX.test(envModel)) {
      return envModel;
    }
    return 'gemini-flash-latest';
  }

  function setModel(modelName: string) {
    const trimmed = (modelName || '').trim();
    if (!trimmed || MODEL_REGEX.test(trimmed)) {
      userConfiguredModel = trimmed;
    }
  }

  function setApiKey(newKey: string) {
    currentApiKey = (newKey || '').trim();
    aiClient = currentApiKey ? createAiInstance(currentApiKey) : null;
    assistantAiClient = currentApiKey ? createGeminiAssistantClient(currentApiKey) : null;
  }

  function getApiKeyStatus() {
    return {
      isConfigured: Boolean(currentApiKey && currentApiKey.length > 5)
    };
  }

  // Security Headers: enforce loopback restriction when embedded on desktop
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (options.loopbackOnly) {
      // Only accept connections from loopback 127.0.0.1 or localhost
      const remote = req.socket.remoteAddress || '';
      if (remote !== '127.0.0.1' && remote !== '::1' && remote !== '::ffff:127.0.0.1') {
        res.status(403).json({ error: 'Access denied: loopback interface only' });
        return;
      }
      // Defend against DNS rebinding: a browser page on another site can resolve to 127.0.0.1
      if (!isAllowedHostHeader(req.headers.host)) {
        res.status(403).json({ error: 'Access denied: unexpected Host header' });
        return;
      }
      if (!isAllowedOrigin(req.headers.origin)) {
        res.status(403).json({ error: 'Access denied: cross-origin request' });
        return;
      }
      if (expectedSessionToken && req.path.startsWith('/api/') && !(req.path === '/api/health' && req.method === 'GET')) {
        const rawHeader = req.headers['x-thanaweya-session'];
        const providedToken = Array.isArray(rawHeader) ? rawHeader[0] : (rawHeader || '');
        if (!safeTokenEquals(String(providedToken).trim(), expectedSessionToken)) {
          res.status(403).json({ error: 'Access denied: invalid or missing session token' });
          return;
        }
      }
      res.setHeader('X-Frame-Options', 'DENY');
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Strict 1MB default body parser; heavy upload endpoints use explicit larger limits
  const defaultJsonParser = express.json({ limit: '1mb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (
      req.path === '/api/ocr-math' ||
      req.path === '/api/assistant/analyze-document' ||
      req.path === '/api/assistant/semantic-search'
    ) {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // 1. Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      hasGeminiKey: Boolean(currentApiKey),
      timestamp: new Date().toISOString(),
      server: 'Thanaweya Embedded Local Server (127.0.0.1)'
    });
  });

  // 2. Key Status endpoint (honest, no plaintext exposure: never returns raw key or prefix)
  app.get('/api/key-status', (_req: Request, res: Response) => {
    res.json({
      isConfigured: Boolean(currentApiKey && currentApiKey.length > 5)
    });
  });

  // 3. Math OCR & Scaffolding extraction endpoint (Strict Honest Error Handling & >=30s Timeout)
  app.post('/api/ocr-math', express.json({ limit: '35mb' }), async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType = 'image/jpeg' } = req.body;
      if (!imageBase64) {
        return res.status(400).json({
          error: 'صورة المسألة مفقودة. يرجى التقاط أو رفع صورة واضحة للمسألة.',
          code: 'IMAGE_DATA_REQUIRED'
        });
      }

      if (!aiClient || !currentApiKey) {
        return res.status(503).json({
          error: 'مفتاح Gemini API غير مضبوط أو غير مفعل. يرجى إدخال مفتاح الذكاء الاصطناعي في إعدادات التطبيق الآمنة (Ctrl+,).',
          code: 'MISSING_API_KEY'
        });
      }

      const cleanData = imageBase64.replace(/^data:image\/[a-z0-9.+]+;base64,/, '');
      const imagePart = {
        inlineData: {
          mimeType,
          data: cleanData,
        },
      };

      const systemInstruction = `أنت خبير فائق في التعرف الضوئي على الرموز والمعادلات الرياضية (Math OCR & KaTeX) ومنهج الثانوية العامة المصرية علمي رياضة (التفاضل والتكامل، الجبر والهندسة الفراغية، الاستاتيكا، الديناميكا).
المهمة:
حلل صورة المسألة المرفقة واستخرج الصيغة الرياضية بدقة رياضية متناهية.
يجب أن ترجع الناتج بتنسيق JSON نظيف وصالح تماماً فقط:
{
  "latex": "صيغة المعادلة بصيغة KaTeX قياسية ونظيفة بدون علامات $ أو $$",
  "plainText": "صياغة المسألة بلغة عربية رياضية واضحة ومفهومة لطالب الثانوية العامة",
  "topic": "الفرع والموضوع الدراسي الدقيق",
  "confidence": 98.5,
  "scaffoldingSteps": [
    {
      "stepNumber": 1,
      "title": "عنوان الخطوة الأولى للحل",
      "guidingQuestion": "سؤال سقالي توجيهي للطالب لاكتشاف الخطوة الأولى بنفسه دون إعطاء الحل المباشر",
      "hintFormulaLatex": "صيغة مساعدة بصيغة LaTeX",
      "officialMinistryRule": "القاعدة الذهبية أو الملاحظة الامتحانية من كتيب المفاهيم الوزاري"
    }
  ],
  "finalAnswerVerification": "الناتج النهائي للتحقق فقط بصيغة LaTeX"
}`;

      const targetModel = getModel(req.body.model);

      // Enforce at least 30-second timeout (32 seconds)
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          const timeoutErr = new Error('TIMEOUT');
          timeoutErr.name = 'TimeoutError';
          reject(timeoutErr);
        }, 32000);
      });

      const ocrPromise = aiClient.models.generateContent({
        model: targetModel,
        contents: {
          parts: [
            imagePart,
            { text: 'قم باستخراج المعادلة الرياضية بدقة من صورة المسألة المرفقة وتقديم الخطوات السقالية.' }
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });

      const response: any = await Promise.race([ocrPromise, timeoutPromise]);
      const responseText = response.text?.trim() || '';

      if (!responseText) {
        return res.status(500).json({
          error: 'لم يقدم النموذج استجابة صالحة لتحليل الصورة (Empty OCR Response). يرجى المحاولة بصورة ذات إضاءة ووضوح أعلى.',
          code: 'EMPTY_OCR_RESPONSE'
        });
      }

      const parsed = JSON.parse(responseText);
      return res.json(parsed);
    } catch (err: any) {
      console.error('[OCR Error Log]:', err?.message || err);

      if (err?.name === 'TimeoutError' || String(err?.message || '').includes('TIMEOUT')) {
        return res.status(504).json({
          error: 'استغرقت معالجة الصورة الرياضية أكثر من 30 ثانية. يرجى التأكد من اتصال الإنترنت وتجربة صورة بحجم أصغر.',
          code: 'TIMEOUT'
        });
      }

      const errMsg = String(err?.message || '').toLowerCase();
      if (err?.status === 429 || errMsg.includes('429') || errMsg.includes('rate limit') || errMsg.includes('resource_exhausted')) {
        return res.status(429).json({
          error: 'تم تجاوز معدل الطلبات المسموح به لخدمة الذكاء الاصطناعي (Rate Limited). يرجى الانتظار دقيقة والمحاولة مجدداً.',
          code: 'RATE_LIMITED'
        });
      }

      return res.status(500).json({
        error: 'تعذر التعرف على المسألة الرياضية من الصورة حالياً. يرجى التأكد من وضوح المعادلة والإضاءة ومراجعة اتصال الخدمة.',
        code: 'OCR_PROCESSING_FAILED'
      });
    }
  });

  // 4. AI Coding Coach Endpoint (with offlineSample fallback when key is unconfigured)
  app.post('/api/coding-buddy', async (req: Request, res: Response) => {
    try {
      const { userPrompt, language = 'python', model } = req.body;
      if (!userPrompt) {
        return res.status(400).json({ error: 'userPrompt is required', code: 'PROMPT_REQUIRED' });
      }

      // Offline Curated Samples when API key is missing
      if (!aiClient || !currentApiKey) {
        const query = userPrompt.toLowerCase();
        let sampleTitle = 'شرح الدوال البرمجية (Functions) بطريقة ممتعة';
        let sampleExplanation = 'الدالة في البرمجة تشبه آلة المصنع أو محل الأكل: تعطيها مدخلات محددة (Ingredients)، وتنفذ خطوات ثابتة، ثم ترجع لك ناتجاً جاهزاً (Output).';
        let sampleAnalogy = 'الدالة زي ماكينة الصراف الآلي: بتدخل البطاقة والرقم السري (Inputs) فتديلك الفلوس والوصل (Outputs).';
        let sampleCode = `# تعريف دالة حساب مساحة المثلث في بايثون\ndef calculate_triangle_area(base, height):\n    area = 0.5 * base * height\n    return area\n\n# تجربة الدالة\nresult = calculate_triangle_area(10, 6)\nprint(f"مساحة المثلث = {result} سم مربع")`;
        let sampleOutput = 'مساحة المثلث = 30.0 سم مربع';
        let sampleTrick = 'احذر من نسيان كلمة return؛ فبدونها ترجع الدالة القيمة None افتراضياً!';
        let sampleMath = 'الدالة البرمجية f(x) تطابق تماماً الدالة الرياضية ص = د(س) في الجبر وحساب المثلثات.';

        if (query.includes('شاورما') || query.includes('دوال') || query.includes('function')) {
          sampleTitle = 'الدوال Functions كأنها محل شاورما 🥙';
          sampleExplanation = 'الدالة هي "سيخ الشاورما والشف": تطلب ساندوتش حجم عائلي بالتومية (Arguments)، يقطّع ويلف ويسخن (Logic)، ويسلمك الساندوتش جاهز (Return)!';
          sampleAnalogy = 'الزبون يطلب الطلب (Input)، والمعلم يلف وينفذ (Process)، والساندوتش يخرج ساخن (Output).';
          sampleCode = `def make_shawarma(size="large", garlic_sauce=True):\n    price = 85 if size == "large" else 60\n    sauce = "مع تومية زيادة" if garlic_sauce else "بدون تومية"\n    return f"طلب شاورما {size} {sauce} - الحساب: {price} جنيه"\n\nprint(make_shawarma("large", True))`;
          sampleOutput = 'طلب شاورما large مع تومية زيادة - الحساب: 85 جنيه';
        } else if (query.includes('ميل') || query.includes('تفاضل') || query.includes('اشتقاق')) {
          sampleTitle = 'حساب ميل المماس والتفاضل العددي بكود بايثون 📐';
          sampleExplanation = 'التفاضل برمجياً هو حساب التغير الصغير جداً في ص مقسوماً على التغير في س عند اقتراب هـ من الصفر.';
          sampleAnalogy = 'التفاضل مثل عداد السرعة اللحظي للسيارة: يحسب المسافة المقطوعة في جزء من الثانية.';
          sampleCode = `def derivative(f, x, h=1e-5):\n    return (f(x + h) - f(x)) / h\n\n# دالة س تربيع f(x) = x^2\nf = lambda x: x**2\n\n# مشتقة س تربيع عند س = 3 هي 2*3 = 6\nprint(f"ميل المماس التقريبي = {derivative(f, 3):.4f}")`;
          sampleOutput = 'ميل المماس التقريبي = 6.0000';
          sampleMath = 'تطبيق مباشر لقانون تعريف المشتقة الأولى: دَ(س) = نها [د(س+هـ) - د(س)] / هـ';
        } else if (query.includes('لعبة') || query.includes('game') || query.includes('تخمين')) {
          sampleTitle = 'برمجة لعبة تخمين الأرقام الذكية 🕹️';
          sampleExplanation = 'لعبة ممتعة تطبق مفهوم الحلقات التكرارية والشرط المنطقي والمقارنات.';
          sampleAnalogy = 'مثل لعبة فك شفرة الخزينة: كل محاولة تعطيك تلميحاً هل الرقم أعلى أم أقل.';
          sampleCode = `import random\n\nsecret = 7\nguess = int(input("خمن رقم بين 1 و 10: ") or 7)\nif guess == secret:\n    print("🎉 برافو! خمنت الرقم الصحيح!")\nelse:\n    print(f"للأسف الرقم كان {secret}")`;
          sampleOutput = '🎉 برافو! خمنت الرقم الصحيح!';
        }

        return res.json({
          offlineSample: true,
          title: sampleTitle,
          funExplanation: sampleExplanation,
          analogy: sampleAnalogy,
          codeSnippet: sampleCode,
          codeLanguage: language,
          outputSimulation: sampleOutput,
          goldenTrick: sampleTrick,
          mathConnection: sampleMath,
          recommendedResource: {
            title: 'منصة هرمش لتعلم بايثون بالعربية مجاناً',
            url: 'https://harmash.com/tutorials/python',
            type: 'عربي مجاني'
          }
        });
      }

      const systemInstruction = `أنت "كود كوتش (Code Coach) 🚀": المساعد الذكي لتعليم البرمجة لطلاب الثانوية العامة علمي رياضة.
قدم شروحات ممتعة مع كود نظيف وتشبيهات واقعية وربط مع المفاهيم الرياضية بصيغة JSON نظيفة:
{
  "offlineSample": false,
  "title": "عنوان جذاب للتريكة أو الإجابة",
  "funExplanation": "شرح لطيف ومبسط",
  "analogy": "تشبيه واقعي يثبت المفهوم",
  "codeSnippet": "كود برمجي خفيف",
  "codeLanguage": "${language}",
  "outputSimulation": "الناتج المتوقع",
  "goldenTrick": "تريكة سريعة أو فخ شائع",
  "mathConnection": "الربط بالرياضيات المدرسية",
  "recommendedResource": {
    "title": "اسم منصة تعليمية موثوقة",
    "url": "رابط المنصة",
    "type": "عربي مجاني"
  }
}`;

      const targetModel = getModel(model);
      const response: any = await aiClient.models.generateContent({
        model: targetModel,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      });

      const responseText = response.text?.trim() || '';
      const parsed = JSON.parse(responseText);
      parsed.offlineSample = false;
      return res.json(parsed);
    } catch (err: any) {
      console.error('[Coding Coach Error Log]:', err);
      return res.status(500).json({
        error: 'حدث تعثر أثناء إعداد الشرح البرمجي. يرجى التحقق من اتصال الإنترنت ومفتاح الخدمة والمحاولة لاحقاً.',
        code: 'CODING_BUDDY_FAILED'
      });
    }
  });

  // 4b. AI Math Tutor Scaffolding Chat Endpoint
  app.post('/api/tutor-chat', async (req: Request, res: Response) => {
    try {
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const subjectNameAr = typeof req.body?.subjectNameAr === 'string' ? req.body.subjectNameAr.trim() : 'الرياضيات';
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

      if (!message) {
        return res.status(400).json({ error: 'رسالة الطالب مطلوبة.', code: 'MESSAGE_REQUIRED' });
      }

      if (!aiClient || !currentApiKey) {
        return res.status(503).json({
          error: 'مفتاح Gemini API غير مضبوط. يرجى إدخال المفتاح في الإعدادات (Ctrl+,) لتفعيل المعلم الذكي، أو استخدام بطاقات المفاهيم المحلية.',
          code: 'MISSING_API_KEY'
        });
      }

      const systemInstruction = `أنت معلم رياضيات خبير للمرحلة الثانوية العامة المصرية (علمي رياضة - ${subjectNameAr}).
الموضوع الحالي: ${topic || subjectNameAr}.
استخدم التوجيه السقالي (Scaffolding): ساعد الطالب بخطوة واضحة وصيغ KaTeX ($...$) بدون اختلاق درجات أو روابط غير موثوقة، ولا تعطِ الإجابة النهائية جاهزة مباشرة ما لم يطلب التحقق من خطواته.`;

      const formattedHistory = history
        .filter((m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
        .map((m: any) => `${m.role === 'user' ? 'الطالب' : 'المعلم'}: ${m.text}`)
        .join('\n');

      const promptText = formattedHistory ? `${formattedHistory}\nالطالب: ${message}` : message;
      const response: any = await aiClient.models.generateContent({
        model: getModel(req.body?.model),
        contents: promptText,
        config: {
          systemInstruction,
          temperature: 0.3,
        },
      });

      const reply = response.text?.trim() || '';
      if (!reply) {
        return res.status(502).json({
          error: 'لم يرجع النموذج إجابة نصية صالحة.',
          code: 'EMPTY_TUTOR_RESPONSE'
        });
      }

      return res.json({ ok: true, reply });
    } catch (err: any) {
      const errMsg = String(err?.message || '').toLowerCase();
      if (err?.status === 429 || errMsg.includes('429') || errMsg.includes('rate limit') || errMsg.includes('resource_exhausted')) {
        return res.status(429).json({
          error: 'تم تجاوز حد الطلبات المؤقت لخدمة الذكاء الاصطناعي. يرجى المحاولة بعد دقيقة.',
          code: 'RATE_LIMITED'
        });
      }
      return res.status(500).json({
        error: 'تعذر الحصول على رد من المعلم الذكي حالياً.',
        code: 'TUTOR_CHAT_FAILED'
      });
    }
  });

  // 4b. Smart Educational Research Assistant, Document Analyzer, Semantic Search & Notebook Flashcards
  app.get('/api/assistant/trusted-sources', (req: Request, res: Response) => {
    const subjectCode = typeof req.query.subjectCode === 'string' ? req.query.subjectCode : undefined;
    const directory = getTrustedSourcesDirectory(subjectCode);
    return res.json({
      ok: true,
      subjects: directory
    });
  });

  app.post('/api/assistant/discover-sources', async (req: Request, res: Response) => {
    try {
      if (!assistantAiClient || !currentApiKey) {
        return res.status(503).json({
          ok: false,
          code: 'MISSING_API_KEY',
          error: 'مفتاح Gemini API غير مضبوط. يرجى تفعيل المفتاح لإجراء البحث الحي في المصادر الرسمية، أو تصفح الروابط الرسمية أدناه مباشرة.'
        });
      }

      const subjectCode = String(req.body?.subjectCode || 'ALL').trim().toUpperCase().slice(0, 40);
      const subjectNameAr = String(req.body?.subjectNameAr || 'جميع المواد').trim().slice(0, 80);
      const topicQuery = String(req.body?.topicQuery || '').trim().slice(0, 400);
      if (topicQuery.length < 2) {
        return res.status(400).json({
          ok: false,
          code: 'TOPIC_QUERY_REQUIRED',
          error: 'يرجى كتابة اسم الدرس أو الموضوع المطلوب البحث عنه في المصادر الرسمية.'
        });
      }

      const rawUrls = Array.isArray(req.body?.trustedUrls) ? req.body.trustedUrls : [];
      const trustedUrlsToInspect = rawUrls
        .filter((u: unknown): u is string => typeof u === 'string' && isSafeTrustedEducationalUrl(u))
        .slice(0, 3);

      const result = await discoverOfficialSourcesWithGemini(assistantAiClient, {
        subjectCode,
        subjectNameAr,
        topicQuery,
        trustedUrlsToInspect
      });

      return res.json({ ok: true, result });
    } catch (err: any) {
      const mapped = classifyGeminiRouteError(err);
      return res.status(mapped.status).json({
        ok: false,
        code: mapped.code,
        error: mapped.error
      });
    }
  });

  app.post(
    '/api/assistant/analyze-document',
    express.json({ limit: '45mb' }),
    async (req: Request, res: Response) => {
      try {
        if (!assistantAiClient || !currentApiKey) {
          return res.status(503).json({
            ok: false,
            code: 'MISSING_API_KEY',
            error: 'مفتاح Gemini API غير مضبوط. يرجى ضبط المفتاح لتفعيل تحليل ملفات PDF وWord وExcel وPowerPoint.'
          });
        }

        const fileName = String(req.body?.fileName || '').trim();
        const rawMimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
        const allowedMime = resolveAllowedDocumentMime(rawMimeType, fileName);
        if (!allowedMime) {
          return res.status(400).json({
            ok: false,
            code: 'UNSUPPORTED_DOCUMENT_TYPE',
            error: 'صيغة الملف غير مدعومة. الصيغ المعتمدة هي: PDF (.pdf) و Word (.docx) و Excel (.xlsx) و PowerPoint (.pptx) فقط.'
          });
        }

        const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data : '';
        if (!base64Data.trim()) {
          return res.status(400).json({
            ok: false,
            code: 'EMPTY_DOCUMENT_DATA',
            error: 'محتوى الملف مفقود. يرجى اختيار ملف صالح وإعادة المحاولة.'
          });
        }

        const subjectCode = String(req.body?.subjectCode || 'CALCULUS').trim().toUpperCase().slice(0, 40);
        const subjectNameAr = String(req.body?.subjectNameAr || 'التفاضل والتكامل').trim().slice(0, 80);
        const question = typeof req.body?.question === 'string' ? req.body.question.slice(0, 600) : undefined;
        const analysisModeRaw = String(req.body?.analysisMode || 'full');
        const analysisMode =
          analysisModeRaw === 'summary' || analysisModeRaw === 'structured' || analysisModeRaw === 'qa'
            ? analysisModeRaw
            : 'full';

        const analysis = await analyzeDocumentWithGemini(assistantAiClient, {
          fileName: fileName || 'document',
          mimeType: allowedMime,
          base64Data,
          subjectCode,
          subjectNameAr,
          question,
          analysisMode
        });

        return res.json({ ok: true, analysis });
      } catch (err: any) {
        const mapped = classifyGeminiRouteError(err);
        return res.status(mapped.status).json({
          ok: false,
          code: mapped.code,
          error: mapped.error
        });
      }
    }
  );

  app.post(
    '/api/assistant/semantic-search',
    express.json({ limit: '45mb' }),
    async (req: Request, res: Response) => {
      try {
        if (!assistantAiClient || !currentApiKey) {
          return res.status(503).json({
            ok: false,
            code: 'MISSING_API_KEY',
            error: 'مفتاح Gemini API غير مضبوط لتشغيل البحث الدلالي والتضمين المتجهي (gemini-embedding-2).'
          });
        }

        const queryText = typeof req.body?.queryText === 'string' ? req.body.queryText.slice(0, 1000) : '';
        const queryMediaBase64 =
          typeof req.body?.queryMediaBase64 === 'string' ? req.body.queryMediaBase64 : '';
        const rawMediaMime =
          typeof req.body?.queryMediaMimeType === 'string' ? req.body.queryMediaMimeType : '';
        const queryMediaName =
          typeof req.body?.queryMediaFileName === 'string' ? req.body.queryMediaFileName : '';

        let validatedMediaMime: ReturnType<typeof resolveAllowedMultimodalMime> = null;
        if (queryMediaBase64.trim()) {
          validatedMediaMime = resolveAllowedMultimodalMime(rawMediaMime, queryMediaName);
          if (!validatedMediaMime) {
            return res.status(400).json({
              ok: false,
              code: 'UNSUPPORTED_MEDIA_TYPE',
              error: 'صيغة الصورة أو الملف الصوتي غير مدعومة للبحث متعدد الوسائط.'
            });
          }
          const mediaBytes = estimateBase64ByteLength(stripDataUrlPrefix(queryMediaBase64));
          if (mediaBytes === 0 || mediaBytes > MAX_QUERY_MEDIA_BYTES) {
            return res.status(400).json({
              ok: false,
              code: 'INVALID_MEDIA_SIZE',
              error: 'حجم الصورة أو المقطع الصوتي يجب ألا يتجاوز 10 ميجابايت.'
            });
          }
        }

        if (!queryText.trim() && !validatedMediaMime) {
          return res.status(400).json({
            ok: false,
            code: 'QUERY_REQUIRED',
            error: 'يرجى إدخال عبارة بحث أو إرفاق صورة/مقطع صوتي.'
          });
        }

        const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
        const items: SearchableCorpusItem[] = rawItems
          .filter(
            (item: any): item is SearchableCorpusItem =>
              Boolean(
                item &&
                  typeof item.id === 'string' &&
                  typeof item.title === 'string' &&
                  typeof item.text === 'string'
              )
          )
          .slice(0, 60)
          .map((item: SearchableCorpusItem) => ({
            id: item.id.slice(0, 100),
            title: item.title.slice(0, 200),
            subjectCode: String(item.subjectCode || 'ALL').slice(0, 40),
            sourceType: item.sourceType || 'curriculum',
            text: item.text.slice(0, 2000),
            metadata: item.metadata
          }));

        const topK = Number.isFinite(Number(req.body?.topK)) ? Number(req.body.topK) : 8;

        const searchResult = await semanticSearchWithGemini(assistantAiClient, {
          queryText,
          queryMediaBase64: validatedMediaMime ? queryMediaBase64 : undefined,
          queryMediaMimeType: validatedMediaMime || undefined,
          items,
          topK
        });

        return res.json({ ok: true, ...searchResult });
      } catch (err: any) {
        const mapped = classifyGeminiRouteError(err);
        return res.status(mapped.status).json({
          ok: false,
          code: mapped.code,
          error: mapped.error
        });
      }
    }
  );

  app.post('/api/assistant/generate-study-pack', async (req: Request, res: Response) => {
    try {
      if (!assistantAiClient || !currentApiKey) {
        return res.status(503).json({
          ok: false,
          code: 'MISSING_API_KEY',
          error: 'مفتاح Gemini API غير مضبوط لتوليد الملخصات والتدريبات وفلاش كارد جيمناي نوتبوك.'
        });
      }

      const subjectCode = String(req.body?.subjectCode || 'CALCULUS').trim().toUpperCase().slice(0, 40);
      const subjectNameAr = String(req.body?.subjectNameAr || 'التفاضل والتكامل').trim().slice(0, 80);
      const topic = String(req.body?.topic || '').trim().slice(0, 300);
      const sourceContext = String(req.body?.sourceContext || '').trim();

      if (topic.length < 2 || sourceContext.length < 10) {
        return res.status(400).json({
          ok: false,
          code: 'STUDY_CONTEXT_REQUIRED',
          error: 'يرجى تحديد عنوان الدرس وتوفير نص أو ملخص مستند ليتم بناء الحقيبة التعليمية والفلاش كارد منه.'
        });
      }

      const studyPack = await generateStudyPackWithGemini(assistantAiClient, {
        subjectCode,
        subjectNameAr,
        topic,
        sourceContext,
        flashcardsCount: Number(req.body?.flashcardsCount) || 6,
        quizCount: Number(req.body?.quizCount) || 4,
        exercisesCount: Number(req.body?.exercisesCount) || 3
      });

      return res.json({ ok: true, studyPack });
    } catch (err: any) {
      const mapped = classifyGeminiRouteError(err);
      return res.status(mapped.status).json({
        ok: false,
        code: mapped.code,
        error: mapped.error
      });
    }
  });

  // 5. Model Configuration Endpoint
  app.get('/api/model-config', (_req: Request, res: Response) => {
    res.json({
      currentModel: getModel(),
      defaultModel: 'gemini-flash-latest',
      userConfiguredModel: userConfiguredModel || null,
      envModel: process.env.GEMINI_MODEL || null
    });
  });

  app.post('/api/model-config', requireAdminIfRemote, (req: Request, res: Response) => {
    const { model } = req.body;
    if (typeof model !== 'string') {
      return res.status(400).json({
        error: 'طلب غير صالح. يجب توفير حقل model كقيمة نصية.',
        currentModel: getModel()
      });
    }

    const clean = model.trim();
    if (!clean) {
      setModel('');
      return res.json({
        success: true,
        currentModel: getModel()
      });
    }

    if (!MODEL_REGEX.test(clean)) {
      return res.status(400).json({
        error: 'اسم النموذج غير صالح. يجب أن يتكون من 3 إلى 80 حرفاً ويحتوي فقط على أحرف وأرقام ونقاط وشرطات (^[A-Za-z0-9._-]{3,80}$).',
        currentModel: getModel()
      });
    }

    setModel(clean);
    return res.json({
      success: true,
      currentModel: getModel()
    });
  });

  // 6. Local SQLite Study Persistence & MOE Content Schema Endpoints
  function requireStudyStore(res: Response): SqliteStudyStore | null {
    if (!studyStore) {
      res.status(503).json({
        error: 'وحدة التخزين المحلية SQLite غير متاحة حالياً.',
        code: 'SQLITE_UNAVAILABLE'
      });
      return null;
    }
    return studyStore;
  }

  app.get('/api/study/sources', (_req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    res.json({ ok: true, sources: store.listOfficialSources() });
  });

  app.post('/api/study/sources', requireAdminIfRemote, (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    try {
      const saved = store.upsertOfficialSource(req.body);
      return res.status(201).json({ source: saved });
    } catch (err: any) {
      return res.status(400).json({ error: err?.message || 'Invalid source payload' });
    }
  });

  app.get('/api/study/curriculum', (_req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    res.json({ ok: true, units: store.getStudentApprovedCurriculum() });
  });

  app.post('/api/study/curriculum/unit', requireAdminIfRemote, (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    try {
      const unit = store.upsertCurriculumUnit(req.body);
      return res.status(201).json({ unit });
    } catch (err: any) {
      return res.status(400).json({ error: err?.message || 'Invalid unit payload' });
    }
  });

  app.post('/api/study/curriculum/question', requireAdminIfRemote, (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    try {
      const question = store.upsertContentQuestion(req.body);
      return res.status(201).json({ question });
    } catch (err: any) {
      return res.status(400).json({ error: err?.message || 'Invalid question payload' });
    }
  });

  app.get('/api/study/attempts', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    const rawLimit = Number(req.query.limit ?? 200);
    const limit = Number.isFinite(rawLimit) ? rawLimit : 200;
    res.json({ ok: true, attempts: store.getAttempts(limit) });
  });

  app.post('/api/study/attempts', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    try {
      const body = req.body || {};
      if (
        typeof body.questionId !== 'string' ||
        typeof body.unitId !== 'string' ||
        typeof body.subjectCode !== 'string' ||
        typeof body.selectedKey !== 'string' ||
        typeof body.isCorrect !== 'boolean'
      ) {
        return res.status(400).json({ error: 'Missing required study attempt fields' });
      }
      const attempt = store.recordAttempt({
        id: typeof body.id === 'string' ? body.id : undefined,
        questionId: body.questionId,
        questionVersion: Number(body.questionVersion ?? 1),
        unitId: body.unitId,
        subjectCode: body.subjectCode,
        mode: body.mode,
        selectedKey: body.selectedKey,
        isCorrect: body.isCorrect,
        hintTierUsed: body.hintTierUsed
      });
      return res.status(201).json({ ok: true, attempt });
    } catch (err: any) {
      return res.status(400).json({ ok: false, error: err?.message || 'Invalid study attempt' });
    }
  });

  app.get('/api/study/mistakes', (_req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    res.json({ ok: true, mistakes: store.getMistakes() });
  });

  app.get('/api/study/mistakes/due', (_req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    res.json({ ok: true, dueReviews: store.getDueReviews() });
  });

  app.post('/api/study/mistakes', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    try {
      const body = req.body || {};
      if (
        typeof body.questionId !== 'string' ||
        typeof body.unitId !== 'string' ||
        typeof body.subjectCode !== 'string' ||
        typeof body.subjectNameAr !== 'string' ||
        typeof body.questionText !== 'string' ||
        typeof body.selectedKey !== 'string' ||
        typeof body.correctKey !== 'string' ||
        typeof body.explanation !== 'string'
      ) {
        return res.status(400).json({ error: 'Missing required mistake notebook fields' });
      }
      const mistake = store.captureMistake({
        id: typeof body.id === 'string' ? body.id : undefined,
        questionId: body.questionId,
        questionVersion: Number(body.questionVersion ?? 1),
        unitId: body.unitId,
        subjectCode: body.subjectCode,
        subjectNameAr: body.subjectNameAr,
        questionText: body.questionText,
        selectedKey: body.selectedKey,
        correctKey: body.correctKey,
        explanation: body.explanation,
        solutionSteps: Array.isArray(body.solutionSteps) ? body.solutionSteps : undefined,
        errorType: body.errorType,
        conceptualHint: typeof body.conceptualHint === 'string' ? body.conceptualHint : undefined,
        studentNote: typeof body.studentNote === 'string' ? body.studentNote : ''
      });
      return res.status(201).json({ ok: true, mistake });
    } catch (err: any) {
      return res.status(400).json({ ok: false, error: err?.message || 'Invalid mistake payload' });
    }
  });

  app.patch('/api/study/mistakes/:id', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    const mistakeId = String(req.params.id || '').trim();
    if (!mistakeId) {
      return res.status(400).json({ error: 'Missing mistake id' });
    }
    try {
      const mistake = store.updateMistakeClassification(
        mistakeId,
        req.body?.errorType,
        typeof req.body?.studentNote === 'string' ? req.body.studentNote : undefined
      );
      return res.json({ ok: true, mistake });
    } catch (err: any) {
      const message = err?.message || 'Failed to update mistake';
      const status = message === 'Mistake entry not found' ? 404 : 400;
      return res.status(status).json({ ok: false, error: message });
    }
  });

  app.post('/api/study/mistakes/:id/review', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    const mistakeId = String(req.params.id || '').trim();
    if (!mistakeId) {
      return res.status(400).json({ error: 'Missing mistake id' });
    }
    if (typeof req.body?.wasCorrect !== 'boolean') {
      return res.status(400).json({ error: 'wasCorrect boolean is required' });
    }
    try {
      const mistake = store.recordSpacedReviewOutcome(mistakeId, req.body.wasCorrect);
      return res.json({ ok: true, mistake });
    } catch (err: any) {
      return res.status(404).json({ ok: false, error: err?.message || 'Mistake entry not found' });
    }
  });

  app.get('/api/study/spaced-intervals', (_req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    res.json({ ok: true, intervals: store.getSpacedIntervals() });
  });

  app.post('/api/study/spaced-intervals', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    const intervals = req.body?.intervals;
    if (!isValidSpacedIntervalTuple(intervals)) {
      return res.status(400).json({
        error: 'intervals must be a 4-element array of values from [1, 3, 7, 14]'
      });
    }
    const saved = store.saveSpacedIntervals(intervals);
    return res.json({ ok: true, intervals: saved });
  });

  app.get('/api/study/sync-outbox', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    const rawLimit = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(rawLimit) ? rawLimit : 50;
    return res.json({
      ok: true,
      entries: store.getPendingOutboxEntries(new Date(), limit),
      stats: store.getOutboxStats()
    });
  });

  app.post('/api/study/sync-outbox/:id/ack', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    const outboxId = String(req.params.id || '').trim();
    if (!outboxId) {
      return res.status(400).json({ ok: false, error: 'Missing outbox id' });
    }
    store.markOutboxSynced(outboxId);
    return res.json({ ok: true, stats: store.getOutboxStats() });
  });

  app.post('/api/study/sync-outbox/:id/fail', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    const outboxId = String(req.params.id || '').trim();
    if (!outboxId) {
      return res.status(400).json({ ok: false, error: 'Missing outbox id' });
    }
    try {
      const errorMsg = typeof req.body?.error === 'string' ? req.body.error : 'Sync failed';
      const result = store.markOutboxFailed(outboxId, errorMsg);
      return res.json({ ok: true, ...result, stats: store.getOutboxStats() });
    } catch (err: any) {
      return res.status(404).json({ ok: false, error: err?.message || 'Outbox entry not found' });
    }
  });

  app.get('/api/study/schedule', (_req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    return res.json({ ok: true, ...store.getStudentSchedule() });
  });

  app.post('/api/study/schedule', (req: Request, res: Response) => {
    const store = requireStudyStore(res);
    if (!store) return;
    if (!Array.isArray(req.body?.slots)) {
      return res.status(400).json({ ok: false, error: 'slots array is required' });
    }
    const saved = store.saveStudentSchedule(req.body.slots);
    return res.json({ ok: true, ...saved });
  });

  // 6b. Safe Windows Installer Download Route (for non-loopback dev/preview server only)
  if (!options.loopbackOnly) {
    const SAFE_RELEASE_NAME = /^ThanaweyaAmmaMathCopilot-(?:Setup|Portable|Windows-x64)-[A-Za-z0-9._-]+\.(?:exe|zip)$/;
    const getReleaseDir = () => path.resolve(process.cwd(), 'release');

    app.get('/downloads', (_req: Request, res: Response) => {
      const releaseDir = getReleaseDir();
      if (!fs.existsSync(releaseDir)) {
        return res.json({ ok: true, files: [] });
      }
      const files = fs
        .readdirSync(releaseDir)
        .filter((f) => SAFE_RELEASE_NAME.test(f))
        .map((f) => {
          const full = path.join(releaseDir, f);
          const stat = fs.statSync(full);
          return {
            name: f,
            sizeBytes: stat.size,
            url: `/downloads/${encodeURIComponent(f)}`
          };
        });
      return res.json({ ok: true, files });
    });

    app.get('/downloads/:filename', (req: Request, res: Response) => {
      const filename = String(req.params.filename || '');
      if (!SAFE_RELEASE_NAME.test(filename)) {
        return res.status(404).json({ ok: false, error: 'Installer not found' });
      }
      const releaseDir = getReleaseDir();
      const targetPath = path.resolve(releaseDir, filename);
      if (!targetPath.startsWith(releaseDir + path.sep)) {
        return res.status(403).json({ ok: false, error: 'Invalid path' });
      }
      if (!fs.existsSync(targetPath) || !fs.lstatSync(targetPath).isFile()) {
        return res.status(404).json({ ok: false, error: 'Installer not found' });
      }
      return res.download(targetPath, filename);
    });
  }

  // 7. Static file serving (Production dist directory)
  if (options.staticDir && fs.existsSync(options.staticDir)) {
    app.use(express.static(options.staticDir));

    // SPA Fallback: Serve index.html for all client-side routes
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(options.staticDir!, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Application bundle index.html not found');
      }
    });
  }

  return {
    app,
    setApiKey,
    getApiKeyStatus,
    getModel,
    setModel,
    studyStore,
    closeStore: () => {
      if (ownsStore && studyStore) {
        try {
          studyStore.close();
        } catch {
          // ignore close errors
        }
      }
    }
  };
}

/**
 * Starts an embedded Express instance listening strictly on 127.0.0.1
 * with automatic fallback port resolution.
 */
export async function startEmbeddedServer(options: AppServerOptions = {}): Promise<RunningEmbeddedServer> {
  const host = options.host || '127.0.0.1';
  const loopbackOnly = options.loopbackOnly ?? true;
  const isLoopbackHost = host === '127.0.0.1' || host === '::1' || host === 'localhost';
  if (loopbackOnly && !isLoopbackHost) {
    throw new Error(`Security violation: loopbackOnly mode requires a loopback bind host (received "${host}")`);
  }

  const preferredPort = options.preferredPort || 47321;
  const boundPort = await findAvailablePort(preferredPort, host);

  const { app, setApiKey, getApiKeyStatus, getModel, setModel, closeStore } = createExpressApp({
    staticDir: options.staticDir,
    initialApiKey: options.initialApiKey,
    loopbackOnly,
    sessionToken: options.sessionToken,
    adminToken: options.adminToken,
    sqlitePath: options.sqlitePath,
    sqliteStore: options.sqliteStore
  });

  const server = await new Promise<any>((resolve, reject) => {
    const s = app.listen(boundPort, host, () => {
      resolve(s);
    });
    s.on('error', (err) => {
      reject(err);
    });
  });

  const url = `http://${host}:${boundPort}`;

  return {
    app,
    server,
    port: boundPort,
    host,
    url,
    setApiKey,
    getApiKeyStatus,
    getModel,
    setModel,
    close: async () => {
      closeStore();
      return new Promise<void>((resolve, reject) => {
        server.close((err: any) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }
  };
}

export default createExpressApp;
