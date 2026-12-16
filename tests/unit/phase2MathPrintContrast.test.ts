import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  cleanLatexForCopy,
  splitMixedMathSegments
} from '../../src/services/mathTextFormat.ts';

test('cleanLatexForCopy strips outer $ / $$ and bidi control marks while keeping math intact', () => {
  assert.equal(
    cleanLatexForCopy('  $$\\frac{dy}{dx} = \\sec^2(x)$$  '),
    '\\frac{dy}{dx} = \\sec^2(x)'
  );
  assert.equal(cleanLatexForCopy('$\\pi r^2$'), '\\pi r^2');
  assert.equal(
    cleanLatexForCopy('\u200E\\int_{0}^{1} (x^2 + 1)\\,dx\u200F\u2066'),
    '\\int_{0}^{1} (x^2 + 1)\\,dx'
  );
});

test('splitMixedMathSegments isolates display/inline LaTeX and bare Latin math tokens without splitting Arabic parens', () => {
  const tokens = splitMixedMathSegments(
    'تذكر دائماً ضرب الناتج في مشتقة الزاوية du/dx والدالة (جتا، ظتا) عند النقطة (0, 0) أو $$V_x = \\pi \\int_a^b y^2 dx$$ مع $\\sec^2 u = 1$.'
  );

  const ltrTokens = tokens.filter((t) => t.kind === 'ltr_fragment').map((t) => t.value);
  const inlineLatex = tokens.filter((t) => t.kind === 'inline_latex').map((t) => t.value);
  const displayLatex = tokens.filter((t) => t.kind === 'display_latex').map((t) => t.value);

  assert.ok(ltrTokens.includes('du/dx'), 'Should isolate du/dx as LTR fragment');
  assert.ok(ltrTokens.includes('(0, 0)'), 'Should isolate coordinate (0, 0) as LTR fragment');
  assert.ok(
    !ltrTokens.some((v) => v.includes('جتا')),
    'Should keep Arabic parentheticals in RTL flow'
  );
  assert.deepEqual(displayLatex, ['V_x = \\pi \\int_a^b y^2 dx']);
  assert.deepEqual(inlineLatex, ['\\sec^2 u = 1']);
});

test('splitMixedMathSegments isolates un-delimited intervals, function expressions, and physics units', () => {
  const tokens = splitMixedMathSegments(
    "نبحث في الفترة [a, b] عندما f'(x) = 0 وبعجلة 9.8 m/s^2"
  );
  const ltrTokens = tokens.filter((t) => t.kind === 'ltr_fragment').map((t) => t.value);
  assert.ok(ltrTokens.includes('[a, b]'));
  assert.ok(ltrTokens.some((t) => t.includes("f'(x)")));
  assert.ok(ltrTokens.some((t) => t.includes('m/s^2')));
});

test('CSS stylesheet enforces adaptive KaTeX colors, bidi isolation, and ink-saving A4 @media print rules', () => {
  const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');

  assert.match(css, /\.katex\s*\{[^}]*color:\s*inherit;/s);
  assert.match(css, /\.math-bidi-isolate\s*\{[^}]*direction:\s*ltr;[^}]*unicode-bidi:\s*isolate;/s);
  assert.match(css, /@media print\s*\{/);
  assert.match(css, /\[role="dialog"\].*display:\s*none\s*!important/s);
  assert.match(css, /background:\s*#ffffff\s*!important;\s*color:\s*#0f172a\s*!important;/);
  assert.match(css, /\.print-card-item[\s\S]*break-inside:\s*avoid\s*!important;/);
});

test('DailyPlannerView fixes light-canvas heading contrast and BookletStandardPrintDocument avoids any', () => {
  const plannerSrc = fs.readFileSync(path.resolve('src/components/DailyPlannerView.tsx'), 'utf8');
  const printDocSrc = fs.readFileSync(
    path.resolve('src/components/BookletStandardPrintDocument.tsx'),
    'utf8'
  );

  assert.match(
    plannerSrc,
    /<h3 className="text-lg font-bold text-slate-900">جدول مهام اليوم الدراسي التفاعلي<\/h3>/
  );
  assert.ok(!/:\s*any\b/.test(plannerSrc), 'DailyPlannerView should not use any');
  assert.ok(!/:\s*any\b/.test(printDocSrc), 'BookletStandardPrintDocument should not use any');
});
