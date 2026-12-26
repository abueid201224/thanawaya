# قائمة تحقق تغليف وإصدار تطبيق Windows (Stage 3)

**المشروع:** منظومة المخطط الذكي للثانوية العامة — علمي رياضة 2026/2027 (`thanaweya-amma-math-copilot`)  
**الإصدار المستهدف:** `package.json` (`1.0.0`)  
**المخرجات الرسمية (`electron-builder.yml`):**
- `release/ThanaweyaAmmaMathCopilot-Setup-${version}.exe` (مُثبّت **NSIS x64**، لغة عربية `1025`، لا يحذف بيانات الطالب عند إلغاء التثبيت `deleteAppDataOnUninstall: false`)
- `release/ThanaweyaAmmaMathCopilot-Portable-${version}.exe` (نسخة محمولة **Portable x64**، التحديث التلقائي معطّل عليها عمداً)
- `release/*.blockmap`
- `release/latest.yml`
- `release/checksums-sha256.txt`

---

## 1. أسرار GitHub المطلوبة والاختيارية

### إلزامية لإصدار Windows الإنتاجي (`build-windows.yml`)
- `VITE_SUPABASE_URL` — يجب أن يبدأ بـ `https://`
- `VITE_SUPABASE_ANON_KEY` — المفتاح العام فقط (ممنوع وضع `service_role` إطلاقاً)

### اختيارية للتوقيع الرقمي (Code Signing)
- `CSC_LINK` — شهادة التوقيع (`.pfx` بترميز Base64 أو رابط آمن)
- `CSC_KEY_PASSWORD` — كلمة مرور الشهادة

> **سلوك SmartScreen عند غياب الشهادة:**  
> يستمر البناء بنجاح دون توقف (`forceCodeSigning=false`) مع إظهار تحذير في CI وفي ملاحظات الإصدار بأن Windows SmartScreen قد يعرض **"Unknown Publisher"** عند التثبيت أو التشغيل.

> **أمان مفتاح Gemini:**  
> **لا** يُضمَّن `GEMINI_API_KEY` في ملفات البناء أو الواجهة أو المتصفح. على سطح مكتب Windows يُخزَّن المفتاح مشفراً عبر **Windows DPAPI (`safeStorage`)** فقط من داخل التطبيق.

---

## 2. بوابات البناء والتحقق الآلي (قبل أي وسم إصدار `v*`)

1. `npm ci --no-audit --no-fund`
2. `npm run lint` (يتحقق من `tsconfig.json` + `tsconfig.electron.json` + `tsconfig.tests.json`)
3. `npm run test:unit` (يتحقق من `.test.mjs` و`.test.ts` بما فيها اختبارات SQLite وIPC وSandbox)
4. `npm run build:all` (يبني الواجهة في `dist/` وعمليات Electron في `dist-electron/`)
5. `npm run verify-build` (يتحقق من العمل offline-first، CSP، single-instance lock، DPAPI، RLS، ومنع تسريب المفاتيح)
6. `npm run test:e2e` (يثبّت Chromium تلقائياً في CI ويشغّل `server.ts` على قاعدة بيانات `:memory:` عبر `tests/e2e/appServerHelper.ts`)
7. على بيئة Windows (محلياً أو عبر `windows-latest` في GitHub Actions):
   ```powershell
   npm run package:win
   node scripts/verify-staged-release.mjs verify-artifacts --dir release --version <VERSION>
   ```

---

## 3. قائمة الفحص اليدوي الإلزامي على جهاز Windows 10/11 حقيقي

- [ ] التحقق من تطابق SHA-256 بين الملف المُنزَّل و`checksums-sha256.txt`
- [ ] التثبيت النظيف لنسخة **NSIS** واختبار اختصار سطح المكتب وقائمة ابدأ
- [ ] التحقق من رسالة **Windows SmartScreen** (اختفاءها عند التوقيع الرقمي أو توثيقها عند عدم التوقيع)
- [ ] تشغيل **نسخة Portable** والتأكد من تعطيل التحديث التلقائي عليها برسالة واضحة
- [ ] التشغيل **بدون إنترنت (Offline)** والتحقق من ظهور الواجهة العربية RTL وخطوط `IBM Plex Sans Arabic` و`KaTeX` بالكامل
- [ ] اختبار **قفل النسخة الواحدة (`Single-Instance Lock`)**: فتح التطبيق مرتين يركّز على النافذة الأولى فقط
- [ ] اختبار **معالج الإعداد الأولي (Onboarding)** ثم ظهور زر «تعديل بيانات يومي / إعادة التوليد» مباشرةً
- [ ] اختبار حفظ/حذف مفتاح Gemini عبر **DPAPI** (`safeStorage`) وإعادة فتح التطبيق للتأكد من بقائه مشفراً
- [ ] اختبار **إتاحة الوصول بلوحة المفاتيح** (`Tab` / `Shift+Tab` / `Escape`) ومع قارئ شاشة Windows (**Narrator** أو **NVDA**)
- [ ] اختبار تصدير PDF/طباعة A4
- [ ] اختبار **ترقية الإصدار التلقائية** على NSIS باستخدام سير العمل اليدوي `.github/workflows/staged-update-test.yml` (`1.0.0 -> 1.0.1`)
- [ ] اختبار **إلغاء التثبيت (Uninstall)** والتأكد من بقاء بيانات الطالب محفوظة (`deleteAppDataOnUninstall: false`)

---

## 4. ملاحظة صريحة حول بيئة البناء الحالية
بيئة التطوير السحابية الحالية تعمل على **Linux** ولا يمكنها توليد أو توقيع أو تشغيل ملفات `.exe` الخاصة بـ Windows فعلياً. يتم التغليف الفعلي وتوليد `latest.yml` و`blockmap` و`checksums-sha256.txt` حصراً على مُشغّل **`windows-latest`** في GitHub Actions عبر:
- `.github/workflows/build-windows.yml`
- `.github/workflows/deploy-windows.yml`
- `.github/workflows/staged-update-test.yml`
