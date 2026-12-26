import React from 'react';
import { MathRenderer } from './MathRenderer';

interface MathLatexToolbarProps {
  onInsertLatex: (latex: string) => void;
  className?: string;
}

export const MathLatexToolbar: React.FC<MathLatexToolbarProps> = ({
  onInsertLatex,
  className = ''
}) => {
  const symbolCategories = [
    {
      category: 'تفاضل وتكامل',
      items: [
        { label: '\\frac{dy}{dx}', latex: '\\frac{dy}{dx}', preview: '\\frac{dy}{dx}' },
        { label: '\\frac{d^2y}{dx^2}', latex: '\\frac{d^2y}{dx^2}', preview: '\\frac{d^2y}{dx^2}' },
        { label: '\\int f(x) dx', latex: '\\int f(x) \\, dx', preview: '\\int' },
        { label: '\\int_a^b', latex: '\\int_{a}^{b} f(x) \\, dx', preview: '\\int_a^b' },
        { label: '\\lim_{x \\to 0}', latex: '\\lim_{x \\to 0}', preview: '\\lim' },
        { label: 'e^x', latex: 'e^{x}', preview: 'e^x' },
        { label: '\\ln(x)', latex: '\\ln(x)', preview: '\\ln' }
      ]
    },
    {
      category: 'مثلثات وزوايا',
      items: [
        { label: '\\sin(\\theta)', latex: '\\sin(\\theta)', preview: '\\sin\\theta' },
        { label: '\\cos(\\theta)', latex: '\\cos(\\theta)', preview: '\\cos\\theta' },
        { label: '\\tan(\\theta)', latex: '\\tan(\\theta)', preview: '\\tan\\theta' },
        { label: '\\sec^2(x)', latex: '\\sec^2(x)', preview: '\\sec^2' },
        { label: '\\theta', latex: '\\theta', preview: '\\theta' },
        { label: '\\pi', latex: '\\pi', preview: '\\pi' },
        { label: '\\omega', latex: '\\omega', preview: '\\omega' }
      ]
    },
    {
      category: 'جبر ومتجهات',
      items: [
        { label: '\\vec{A} \\cdot \\vec{B}', latex: '\\vec{A} \\cdot \\vec{B}', preview: '\\vec{A}\\cdot\\vec{B}' },
        { label: '\\vec{A} \\times \\vec{B}', latex: '\\vec{A} \\times \\vec{B}', preview: '\\vec{A}\\times\\vec{B}' },
        { label: '\\binom{n}{r}', latex: '\\binom{n}{r}', preview: '\\binom{n}{r}' },
        { label: '\\sqrt{x}', latex: '\\sqrt{x}', preview: '\\sqrt{x}' },
        { label: 'x^2', latex: 'x^{2}', preview: 'x^2' },
        { label: '\\pm', latex: '\\pm', preview: '\\pm' },
        { label: '\\infty', latex: '\\infty', preview: '\\infty' },
        { label: '\\Sigma', latex: '\\sum_{i=1}^{n}', preview: '\\sum' }
      ]
    }
  ];

  const [activeCategoryIndex, setActiveCategoryIndex] = React.useState(0);

  return (
    <div className={`p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs space-y-2 shadow-xs ${className}`}>
      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700 pb-2 overflow-x-auto">
        <span className="text-xs text-slate-700 dark:text-slate-200 font-bold shrink-0 ml-1">لوحة الرموز:</span>
        {symbolCategories.map((cat, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveCategoryIndex(idx)}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeCategoryIndex === idx
                ? 'bg-blue-700 text-white font-bold'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
            }`}
          >
            {cat.category}
          </button>
        ))}
      </div>

      {/* Symbol Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
        {symbolCategories[activeCategoryIndex].items.map((item, sIdx) => (
          <button
            key={sIdx}
            type="button"
            onClick={() => onInsertLatex(`$${item.latex}$`)}
            title={`إدراج ${item.label}`}
            aria-label={`إدراج ${item.label}`}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-600 hover:border-blue-500 transition-colors flex items-center justify-center shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <MathRenderer latex={item.preview} className="text-sm" />
          </button>
        ))}
      </div>
    </div>
  );
};
