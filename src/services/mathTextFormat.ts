export type MixedMathTokenKind = 'display_latex' | 'inline_latex' | 'ltr_fragment' | 'text';

export interface MixedMathToken {
  kind: MixedMathTokenKind;
  value: string;
}

const BIDI_CONTROL_REGEX = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Strips outer $ / $$ delimiters, bidirectional control marks, and extraneous edges
 * so copied LaTeX formulas paste cleanly into external editors without broken parens.
 */
export function cleanLatexForCopy(raw: string): string {
  const withoutBidi = String(raw ?? '').replace(BIDI_CONTROL_REGEX, '').trim();
  if (withoutBidi.startsWith('$$') && withoutBidi.endsWith('$$') && withoutBidi.length >= 4) {
    return withoutBidi.slice(2, -2).trim();
  }
  if (withoutBidi.startsWith('$') && withoutBidi.endsWith('$') && withoutBidi.length >= 2) {
    return withoutBidi.slice(1, -1).trim();
  }
  return withoutBidi;
}

/**
 * Matches standalone Latin math/unit/interval/equation fragments inside Arabic prose
 * when authors omit $...$ delimiters (e.g. du/dx, f'(x) = 0, [a, b], (0, 0), 9.8 m/s^2).
 */
const INLINE_LTR_MATH_REGEX =
  /(\[[^\]\u0600-\u06FF]*[A-Za-z0-9][^\]\u0600-\u06FF]*\]|\([^)\u0600-\u06FF]*[A-Za-z0-9\\+\-*/=<>^_][^)\u0600-\u06FF]*\)|[A-Za-z][A-Za-z0-9_'^{}]*(?:\s*(?:\/|\^|=|<|>|\+|-|×|·)\s*[A-Za-z0-9_'^{}()[\]]+)+|\b[A-Za-z]+(?:_[A-Za-z0-9{}]+|'[A-Za-z0-9]*(?:\([^)\u0600-\u06FF]+\))?|\([A-Za-z0-9,\s.+\-*/]+\))|\b\d+(?:\.\d+)?\s*(?:m\/s\^?2|m\/s²|km\/h|rad\/s|N·m|cm²|m²|kg|Hz)\b)/g;

const SPLIT_DOLLAR_LATEX_REGEX = /(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g;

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

/**
 * Tokenizes mixed Arabic/math strings into:
 * - display_latex ($$...$$)
 * - inline_latex ($...$)
 * - ltr_fragment (isolated un-delimited Latin formulas, coordinates, intervals, units)
 * - text (regular RTL Arabic prose)
 */
export function splitMixedMathSegments(input: string): MixedMathToken[] {
  const source = String(input ?? '');
  if (!source) return [];

  const tokens: MixedMathToken[] = [];
  const rawParts = source.split(SPLIT_DOLLAR_LATEX_REGEX);

  for (const part of rawParts) {
    if (!part) continue;
    if (part.startsWith('$$') && part.endsWith('$$') && part.length >= 4) {
      tokens.push({ kind: 'display_latex', value: part.slice(2, -2).trim() });
    } else if (part.startsWith('$') && part.endsWith('$') && part.length >= 2) {
      tokens.push({ kind: 'inline_latex', value: part.slice(1, -1).trim() });
    } else {
      tokens.push(...splitPlainSegmentIntoLtrFragments(part));
    }
  }

  return tokens;
}
