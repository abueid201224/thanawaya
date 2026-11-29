import React, { useState } from 'react';
import { Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';
import type { MistakeEntry } from '../types';
import { MixedTextRenderer } from './MathRenderer';
import { getRemediationPlan } from '../shared/mistakeTaxonomy';

interface RemediationPanelProps {
  entry: MistakeEntry;
  /** True once the student opened the explanation for this mistake in the current session. */
  explained: boolean;
  onExplained: () => void;
}

/**
 * Shows the remediation plan that matches the mistake's root cause.
 * For conceptual errors the explanation is a mandatory first step before retrying.
 */
export function RemediationPanel({ entry, explained, onExplained }: RemediationPanelProps) {
  const plan = getRemediationPlan(entry.errorType);
  const [open, setOpen] = useState(false);

  const toggleExplanation = () => {
    const next = !open;
    setOpen(next);
    if (next) onExplained();
  };

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2 text-xs" dir="rtl">
      <div className="flex items-center gap-1.5 font-bold text-amber-900">
        <Lightbulb className="w-4 h-4" aria-hidden="true" />
        <span>{plan.titleAr}</span>
      </div>
      <ol className="list-decimal pr-5 space-y-1 text-slate-800 leading-relaxed">
        {plan.stepsAr.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <button
        type="button"
        onClick={toggleExplanation}
        aria-expanded={open}
        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold inline-flex items-center gap-1.5 cursor-pointer"
      >
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        <span>{open ? 'إخفاء الشرح' : 'عرض الشرح التفاعلي'}</span>
        {plan.requiresExplanationFirst && !explained && (
          <span className="text-[11px] font-bold text-rose-700">(مطلوب قبل إعادة الحل)</span>
        )}
      </button>

      {open && (
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 text-slate-900">
          <MixedTextRenderer text={entry.explanation} />
          {entry.solutionSteps && entry.solutionSteps.length > 0 && (
            <ol className="list-decimal pr-5 space-y-1">
              {entry.solutionSteps.map((step, i) => (
                <li key={i}>
                  <MixedTextRenderer text={step} className="inline" />
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
