/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CaseStudyItem } from '../../types/architecture';
import { Building2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { CaseStudyInteractiveLab } from '../case-studies/OutboxCaseStudyVisuals';

interface CaseStudiesSectionProps {
  caseStudies: CaseStudyItem[];
}

export const CaseStudiesSection: React.FC<CaseStudiesSectionProps> = ({ caseStudies }) => {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100">
            Production System Design Case Studies
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Real-world post-mortems and architecture transformations from high-scale distributed systems.
          </p>
        </div>
        <span className="text-xs font-mono text-cyan-700 dark:text-cyan-400 font-semibold tabular-nums">
          {caseStudies.length} Production Post-Mortems
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {caseStudies.map((cs) => (
          <div
            key={cs.id}
            className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm dark:shadow-xl flex flex-col gap-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800/80">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-cyan-600 dark:text-cyan-400">
                    <Building2 className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-medium">
                    {cs.companyOrDomain}
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-slate-100">
                  {cs.title}
                </h4>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 self-start text-right">
                <span className="text-[10px] font-mono uppercase text-slate-500 block">Throughput Scale</span>
                <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-300 tabular-nums">
                  {cs.scaleMetric}
                </span>
              </div>
            </div>

            {/* Interactive Whiteboard Simulator (when configured via visualKey) */}
            {cs.visualKey && (
              <CaseStudyInteractiveLab
                visualKey={cs.visualKey}
                decisionRefs={cs.decisionRefs}
              />
            )}

            {/* Problem & Solution Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Problem */}
              <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 rounded-xl p-4">
                <h5 className="font-semibold text-rose-700 dark:text-rose-300 mb-2 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>The Production Outage / Bottleneck</span>
                </h5>
                <p className="text-slate-700 dark:text-slate-300/90 leading-relaxed">
                  {cs.problem}
                </p>
              </div>

              {/* Solution */}
              <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30 rounded-xl p-4">
                <h5 className="font-semibold text-emerald-700 dark:text-emerald-300 mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Architectural Solution</span>
                </h5>
                <p className="text-slate-700 dark:text-slate-300/90 leading-relaxed">
                  {cs.architecturalSolution}
                </p>
              </div>
            </div>

            {/* Before vs After Metric Strips */}
            <div className="bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-slate-200 dark:border-slate-800/80 p-4">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-3 block">
                Measurable System Impact (Before vs. After)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {cs.beforeAfterMetrics.map((m, idx) => (
                  <div key={idx} className="bg-white dark:bg-slate-900/60 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1 truncate">{m.metric}</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs text-rose-500 dark:text-rose-400 font-mono line-through">{m.before}</span>
                      <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">→</span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-300 font-mono tabular-nums">
                        {m.after}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Lessons Learned */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800/60">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-300 mb-2 block">
                Senior Architect Takeaways & Guardrails:
              </span>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                {cs.keyLessonsLearned.map((lesson, i) => (
                  <li key={i} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-cyan-600 dark:text-cyan-400 font-bold">·</span>
                    <span>{lesson}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
