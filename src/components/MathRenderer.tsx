import React, { useState } from 'react';
import katex from 'katex';
import { Copy, Check } from 'lucide-react';
import {
  cleanLatexForCopy,
  normalizeLatexForRender,
  splitMixedMathSegments
} from '../services/mathTextFormat';

export { cleanLatexForCopy, normalizeLatexForRender, splitMixedMathSegments };

interface MathRendererProps {
  latex: string;
  block?: boolean;
  className?: string;
}

function safeKatexRenderToString(latex: string, options: katex.KatexOptions): string {
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('No character metrics') || args[0].includes('LaTeX-incompatible input'))
    ) {
      return;
    }
    origWarn(...args);
  };
  try {
    return katex.renderToString(latex, { ...options, strict: 'ignore' });
  } finally {
    console.warn = origWarn;
  }
}

export const MathRenderer: React.FC<MathRendererProps> = ({
  latex,
  block = false,
  className = ''
}) => {
  const [copied, setCopied] = useState(false);

  const normalizedForCopy = React.useMemo(() => cleanLatexForCopy(latex), [latex]);
  const normalizedLatex = React.useMemo(
    () => normalizeLatexForRender(latex, block),
    [latex, block]
  );

  // Attempt strict rendering first to catch syntax errors
  const renderResult = React.useMemo<{ html: string | null; error: boolean }>(() => {
    if (!normalizedLatex) {
      return { html: null, error: true };
    }
    try {
      const rendered = safeKatexRenderToString(normalizedLatex, {
        displayMode: block,
        throwOnError: true,
        strict: 'ignore'
      });
      return { html: rendered, error: false };
    } catch {
      // Fallback attempt with non-throwing mode
      try {
        const softRendered = safeKatexRenderToString(normalizedLatex, {
          displayMode: block,
          throwOnError: false,
          strict: 'ignore'
        });
        if (softRendered.includes('katex-error')) {
          return { html: null, error: true };
        }
        return { html: softRendered, error: false };
      } catch {
        return { html: null, error: true };
      }
    }
  }, [normalizedLatex, block]);

  const handleCopyLatex = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(normalizedForCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Graceful Fallback if KaTeX rendering fails: theme-adaptive high-contrast LTR formula + Copy LaTeX button
  if (renderResult.error || !renderResult.html) {
    return (
      <span
        className={`math-bidi-isolate items-center gap-2.5 p-2 px-3 rounded-lg bg-amber-50 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-500/60 text-amber-950 dark:text-amber-100 text-xs font-mono my-1 ${
          block ? 'w-full flex justify-between overflow-x-auto' : 'inline-flex'
        } ${className}`}
        dir="ltr"
        title="تعذر تصيير المعادلة برمجياً - يتم عرض النص القياسي مع إمكانية النسخ"
      >
        <span className="truncate max-w-xs sm:max-w-md select-all text-left">
          {normalizedForCopy}
        </span>
        <button
          onClick={handleCopyLatex}
          type="button"
          className="px-2.5 py-1 rounded-md bg-amber-200/80 hover:bg-amber-300/90 dark:bg-amber-500/25 dark:hover:bg-amber-500/40 text-amber-950 dark:text-amber-100 border border-amber-400/70 dark:border-amber-400/50 text-[11px] font-sans font-bold flex items-center gap-1 transition-colors shrink-0 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 dark:focus-visible:ring-amber-300"
          title="نسخ كود LaTeX إلى الحافظة"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
              <span>تم النسخ</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ LaTeX</span>
            </>
          )}
        </button>
      </span>
    );
  }

  return (
    <span
      dir="ltr"
      role="math"
      aria-label={normalizedForCopy}
      className={`math-rendered math-bidi-isolate ${
        block ? 'math-block-scroll my-2.5 block text-center' : 'inline-block align-middle mx-0.5'
      } ${className}`}
      dangerouslySetInnerHTML={{ __html: renderResult.html }}
    />
  );
};

interface MixedTextRendererProps {
  text: string;
  className?: string;
  inline?: boolean;
}

/**
 * Renders Arabic RTL text containing $...$, $$...$$, \(...\), \[...\], bare LaTeX commands,
 * or inline Latin mathematical expressions while strictly isolating LTR math segments so
 * brackets, signs, exponents, and units never flip.
 */
export const MixedTextRenderer: React.FC<MixedTextRendererProps> = ({
  text,
  className = '',
  inline = false
}) => {
  const parts = React.useMemo(() => {
    const tokens = splitMixedMathSegments(text);
    return tokens.map((token, i) => {
      if (token.kind === 'display_latex') {
        return <MathRenderer key={i} latex={token.value} block={true} />;
      }
      if (token.kind === 'inline_latex') {
        return <MathRenderer key={i} latex={token.value} block={false} />;
      }
      if (token.kind === 'ltr_fragment') {
        return (
          <span key={i} dir="ltr" className="math-ltr-inline">
            {token.value}
          </span>
        );
      }
      return <span key={i}>{token.value}</span>;
    });
  }, [text]);

  const useInlineTag = inline || className.split(/\s+/).includes('inline');
  const hasMath = /\\|\$|∫|√|\^|\/|[A-Za-zθπλμω]=/.test(text);
  const leadingClass = hasMath ? 'leading-[2.1]' : 'leading-[1.8]';
  if (useInlineTag) {
    return <span className={`${leadingClass} ${className}`}>{parts}</span>;
  }

  return <div className={`${leadingClass} ${className}`}>{parts}</div>;
};

/**
 * Semantic alias for MixedTextRenderer enforcing RTL/LTR bidirectional isolation.
 */
export const MathText: React.FC<MixedTextRendererProps> = (props) => (
  <MixedTextRenderer {...props} />
);

export default MathRenderer;
