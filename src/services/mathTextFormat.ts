export type MixedMathTokenKind = 'display_latex' | 'inline_latex' | 'ltr_fragment' | 'text';

export interface MixedMathToken {
  kind: MixedMathTokenKind;
  value: string;
}

const BIDI_CONTROL_REGEX = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Strips outer LaTeX delimiters ($...$, $$...$$, \(...\), \[...\]), bidirectional
 * control marks, and extraneous whitespace so copied formulas paste cleanly.
 */
export function cleanLatexForCopy(raw: string): string {
  const withoutBidi = String(raw ?? '').replace(BIDI_CONTROL_REGEX, '').trim();
  if (withoutBidi.startsWith('$$') && withoutBidi.endsWith('$$') && withoutBidi.length >= 4) {
    return withoutBidi.slice(2, -2).trim();
  }
  if (withoutBidi.startsWith('\\[') && withoutBidi.endsWith('\\]') && withoutBidi.length >= 4) {
    return withoutBidi.slice(2, -2).trim();
  }
  if (withoutBidi.startsWith('\\(') && withoutBidi.endsWith('\\)') && withoutBidi.length >= 4) {
    return withoutBidi.slice(2, -2).trim();
  }
  if (withoutBidi.startsWith('$') && withoutBidi.endsWith('$') && withoutBidi.length >= 2) {
    return withoutBidi.slice(1, -1).trim();
  }
  return withoutBidi;
}

/**
 * Normalizes typographic Unicode symbols, primes, dashes, and accidental double
 * escapes into canonical KaTeX-safe LaTeX before rendering.
 */
export function normalizeLatexForRender(raw: string, displayMode: boolean = false): string {
  let out = cleanLatexForCopy(raw);
  if (!out) return '';

  out = out
    .replace(/\u2212/g, '-') // Unicode minus sign
    .replace(/\u2013/g, '-') // En dash used as minus
    .replace(/\u2032/g, "'") // Prime ′
    .replace(/\u2033/g, "''") // Double prime ″
    .replace(/\u2019/g, "'") // Right single curly quote used as prime
    .replace(/\u00D7/g, ' \\times ') // ×
    .replace(/\u00F7/g, ' \\div ') // ÷
    .replace(/\u22C5/g, ' \\cdot ') // ⋅
    .replace(/\u00B1/g, ' \\pm ') // ±
    .replace(/\u2260/g, ' \\neq ') // ≠
    .replace(/\u2264/g, ' \\leq ') // ≤
    .replace(/\u2265/g, ' \\geq ') // ≥
    .replace(/\u221E/g, ' \\infty ') // ∞
    .replace(/\u2208/g, ' \\in ') // ∈
    .replace(/\u2209/g, ' \\notin ') // ∉
    .replace(/\u221A(?=[A-Za-z0-9(])/g, '\\sqrt') // √x -> \sqrtx (handled cleanly below)
    .replace(/\\sqrt([A-Za-z0-9])/g, '\\sqrt{$1}')
    .replace(/\u00B2/g, '^2') // ²
    .replace(/\u00B3/g, '^3') // ³
    .replace(/\u03C0/g, '\\pi ') // π
    .replace(/\u03B8/g, '\\theta ') // θ
    .replace(/\u03BB/g, '\\lambda ') // λ
    .replace(/\u03BC/g, '\\mu ') // μ
    .replace(/\u03C9/g, '\\omega ') // ω
    .replace(/\u0394/g, '\\Delta ') // Δ
    .replace(/\u03A3/g, '\\Sigma ') // Σ
    .replace(/\u00B0/g, '^\\circ ') // °
    .replace(/\\([a-zA-Z]+)\\([a-zA-Z]+)/g, '\\$1 \\$2')
    .replace(/\s+([_^])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (displayMode) {
    out = out.replace(/\\frac(?=\{)/g, '\\dfrac');
  }

  return out;
}

/**
 * Matches standalone un-delimited LaTeX commands (e.g. \frac{1}{2}, \sqrt{x},
 * \int_{0}^{1} x dx) or complete bare Latin/physics equations, intervals,
 * coordinates, norms, Greek angles, and units inside Arabic prose.
 *
 * Notice how Arabic words and Arabic parentheticals like (جتا، ظتا) remain strictly
 * outside every match so RTL prose stays natural and unbroken.
 */
const BARE_LATEX_COMMAND_REGEX =
  /\\(?:frac|dfrac|tfrac|sqrt|int|iint|sum|prod|lim|sin|cos|tan|cot|sec|csc|ln|log|exp|vec|hat|bar|overline|binom|choose|left|right|theta|pi|lambda|mu|omega|alpha|beta|gamma|Delta|Sigma|infty|pm|neq|leq|geq|times|cdot|implies|Rightarrow|approx|in)(?:\s*(?:_|\^)\s*(?:\{[^{}]*\}|[A-Za-z0-9]+))*(?:\s*\{(?:[^{}]|\{[^{}]*\})*\})*(?:\s*\([^)\u0600-\u06FF]*\))?/g;

const INLINE_LTR_MATH_REGEX =
  /(\[[^\]\u0600-\u06FF]*[A-Za-z0-9][^\]\u0600-\u06FF]*\]|\([^)\u0600-\u06FF]*[A-Za-z0-9\\+\-*/=<>^_][^)\u0600-\u06FF]*\)|\|[A-Za-z0-9_'\s+\-]+\|\s*(?:=\s*-?\d+(?:\.\d+)?)?|[A-Za-zθπλμωΔΣ][A-Za-z0-9_'^{}()θπλμωΔΣ]*(?:\s*(?:\/|\^|=|≠|≤|≥|∈|∉|≈|<|>|\+|-|×|·|−)\s*(?:\[[^\]\u0600-\u06FF]+\]|\([^)\u0600-\u06FF]+\)|-?[A-Za-z0-9_'^{}()[\]θπλμωΔΣ°]+))+(?:\s+(?:m\/s\^?2|m\/s²|m\/s|km\/h|rad\/s²?|N·m|N\/m|J|W|Hz|kg|cm²|m²|[A-Za-z]{1,2}\b))?(?:\s*(?:\+|-|−)\s*-?[A-Za-z0-9_'^{}()[\]]+)*|\b\d+(?:\.\d+)?\s*(?:m\/s\^?2|m\/s²|m\/s|km\/h|rad\/s²?|N·m|cm²|m²|kg|Hz|°)|\b[A-Za-zθπλμωΔΣ]+(?:_[A-Za-z0-9{}]+|'+[A-Za-z0-9]*(?:\([^)\u0600-\u06FF]+\))?|\([A-Za-z0-9,\s.+\-*/]+\)))/g;

const SPLIT_MATH_DELIMITERS_REGEX =
  /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$)/g;

function splitPlainSegmentIntoLtrFragments(segment: string): MixedMathToken[] {
  if (!segment) return [];
  const result: MixedMathToken[] = [];
  let lastIndex = 0;

  INLINE_LTR_MATH_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null = INLINE_LTR_MATH_REGEX.exec(segment);

  while (match !== null) {
    const matchedText = match[0];
    const startIdx = match.index;

    if (startIdx > lastIndex) {
      result.push({ kind: 'text', value: segment.slice(lastIndex, startIdx) });
    }

    result.push({ kind: 'ltr_fragment', value: matchedText });
    lastIndex = startIdx + matchedText.length;
    match = INLINE_LTR_MATH_REGEX.exec(segment);
  }

  if (lastIndex < segment.length) {
    result.push({ kind: 'text', value: segment.slice(lastIndex) });
  }

  return result;
}

function splitPlainSegmentWithBareLatex(segment: string): MixedMathToken[] {
  if (!segment) return [];
  if (!segment.includes('\\')) {
    return splitPlainSegmentIntoLtrFragments(segment);
  }

  const result: MixedMathToken[] = [];
  let lastIndex = 0;

  BARE_LATEX_COMMAND_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null = BARE_LATEX_COMMAND_REGEX.exec(segment);

  while (match !== null) {
    const matchedText = match[0].trim();
    const startIdx = match.index;

    if (startIdx > lastIndex) {
      result.push(...splitPlainSegmentIntoLtrFragments(segment.slice(lastIndex, startIdx)));
    }

    result.push({ kind: 'inline_latex', value: matchedText });
    lastIndex = startIdx + match[0].length;
    match = BARE_LATEX_COMMAND_REGEX.exec(segment);
  }

  if (lastIndex < segment.length) {
    result.push(...splitPlainSegmentIntoLtrFragments(segment.slice(lastIndex)));
  }

  return result;
}

/**
 * Tokenizes mixed Arabic/math strings into:
 * - display_latex ($$...$$ or \[...\])
 * - inline_latex ($...$, \(...\), or bare LaTeX commands like \frac{1}{2})
 * - ltr_fragment (isolated unbroken Latin equations, coordinates, intervals, norms, units)
 * - text (regular RTL Arabic prose)
 */
export function splitMixedMathSegments(input: string): MixedMathToken[] {
  const source = String(input ?? '').replace(BIDI_CONTROL_REGEX, '');
  if (!source) return [];

  const tokens: MixedMathToken[] = [];
  const rawParts = source.split(SPLIT_MATH_DELIMITERS_REGEX);

  for (const part of rawParts) {
    if (!part) continue;
    if (part.startsWith('$$') && part.endsWith('$$') && part.length >= 4) {
      tokens.push({ kind: 'display_latex', value: part.slice(2, -2).trim() });
    } else if (part.startsWith('\\[') && part.endsWith('\\]') && part.length >= 4) {
      tokens.push({ kind: 'display_latex', value: part.slice(2, -2).trim() });
    } else if (part.startsWith('\\(') && part.endsWith('\\)') && part.length >= 4) {
      tokens.push({ kind: 'inline_latex', value: part.slice(2, -2).trim() });
    } else if (part.startsWith('$') && part.endsWith('$') && part.length >= 2) {
      tokens.push({ kind: 'inline_latex', value: part.slice(1, -1).trim() });
    } else {
      tokens.push(...splitPlainSegmentWithBareLatex(part));
    }
  }

  return tokens;
}
