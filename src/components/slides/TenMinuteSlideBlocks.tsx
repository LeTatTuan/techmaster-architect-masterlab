/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ApprovedDecisionItem,
  DecisionPillarItem,
  ImplementationPhaseItem,
  KeywordItem,
  SlideImpactMetric,
  TenMinuteSlideConfig,
} from '../../types/architecture';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

/**
 * SLIDE 01 (00:45): Hook — Dual-Write Problem, Pattern Definition, Meaning & 3 Anchors
 */
export const HookEssenceVisual: React.FC<{
  hook: TenMinuteSlideConfig['hookHighlight'];
}> = ({ hook }) => {
  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-4">
      {/* Main Hook Banner */}
      <div className="rounded-2xl p-5 bg-rose-50/80 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 space-y-2">
        <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider font-semibold text-rose-700 dark:text-rose-400">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Vấn đề gốc: The Dual-Write Trap</span>
        </div>
        <p className="text-base sm:text-lg lg:text-xl font-bold font-display text-slate-900 dark:text-white leading-snug text-balance">
          {hook.problemTitle}
        </p>
      </div>

      {/* Definition & Meaning (2-Col Compact) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 space-y-1.5">
          <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-cyan-700 dark:text-cyan-400 block">
            Pattern này là gì?
          </span>
          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {hook.patternDefinition}
          </p>
        </div>

        <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 space-y-1.5">
          <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-400 block">
            Ý nghĩa kiến trúc
          </span>
          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {hook.meaningLine}
          </p>
        </div>
      </div>

      {/* 3 Quantitative / Structural Anchors */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {hook.threeAnchors.map((anchor, idx) => (
          <div
            key={idx}
            className="rounded-xl p-4 bg-white dark:bg-[#080C16] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-1.5"
          >
            <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              0{idx + 1} · {anchor.label}
            </span>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
              {anchor.value}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              {anchor.detail}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * SLIDE 08 (00:45): 19 Approved Decisions (4 Interactive Pillars) + Quick Glossary Chips
 */
export const DecisionsAndGlossaryVisual: React.FC<{
  pillars: DecisionPillarItem[];
  approvedDecisions: ApprovedDecisionItem[];
  quickGlossaryTerms: KeywordItem[];
  onOpenGlossaryTerm: (termId: string) => void;
}> = ({ pillars, approvedDecisions, quickGlossaryTerms, onOpenGlossaryTerm }) => {
  const [selectedCode, setSelectedCode] = useState<string>(
    approvedDecisions[0]?.code || 'Decision 01'
  );

  const selectedDecision =
    approvedDecisions.find((d) => d.code === selectedCode) || approvedDecisions[0] || null;

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-3.5">
      {/* Top 4 Pillars Grid with Clickable D01..D19 Chips */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {pillars.map((pillar) => (
          <div
            key={pillar.id}
            className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2.5"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1 text-[10.5px] font-mono">
                <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  {pillar.rangeLabel}
                </span>
                <span className="text-slate-400 tabular-nums">
                  {pillar.decisionCodes.length} mục
                </span>
              </div>
              <h4 className="text-xs sm:text-sm font-bold font-display text-slate-900 dark:text-white leading-snug">
                {pillar.title}
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                {pillar.summary}
              </p>
            </div>

            <div className="flex flex-wrap gap-1 pt-1">
              {pillar.decisionCodes.map((code) => {
                const shortNum = code.replace('Decision ', 'D');
                const isSelected = selectedCode === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setSelectedCode(code)}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono tabular-nums transition-colors border ${
                      isSelected
                        ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-amber-500 font-bold'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-500/60'
                    }`}
                  >
                    {shortNum}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Selected Decision Inspector Strip (Q&A Ready) */}
      {selectedDecision && (
        <div className="rounded-xl p-3.5 bg-slate-950 border border-slate-800 text-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <ClipboardCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-bold text-amber-400">{selectedDecision.code}</span>
              <span className="text-slate-500">·</span>
              <span className="font-semibold text-white">{selectedDecision.title}</span>
            </div>
            <p className="text-xs font-mono text-cyan-300 leading-snug">
              {selectedDecision.choice}
            </p>
            <p className="text-[11.5px] text-slate-300 leading-snug">
              {selectedDecision.keyRules[0]}
              {selectedDecision.caveat ? ` · Lưu ý: ${selectedDecision.caveat}` : ''}
            </p>
          </div>
        </div>
      )}

      {/* Bottom 1-Click Quick Glossary Chips Bar (WAL, Replay, Quarantine, ...) */}
      <div className="shrink-0 rounded-xl px-3.5 py-2.5 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold shrink-0">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Tra nhanh thuật ngữ (Q&amp;A):</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {quickGlossaryTerms.map((term) => {
            const chipLabel = term.term.split(' (')[0].split(' vs ')[0];
            return (
              <button
                key={term.id}
                type="button"
                onClick={() => onOpenGlossaryTerm(term.id)}
                className="px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500/60 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
              >
                {chipLabel}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 09 (01:00): 4-Phase Implementation Plan + Before/After Quantitative Impact
 */
export const ImplementationPlanSlideVisual: React.FC<{
  phases: ImplementationPhaseItem[];
  impactMetrics: SlideImpactMetric[];
}> = ({ phases, impactMetrics }) => {
  const [activePhaseIdx, setActivePhaseIdx] = useState(0);
  const currentPhase = phases[activePhaseIdx] || phases[0];

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-3.5">
      {/* 4 Phase Selector Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {phases.map((phase, idx) => {
          const isActive = idx === activePhaseIdx;
          return (
            <button
              key={phase.phaseNumber}
              type="button"
              onClick={() => setActivePhaseIdx(idx)}
              className={`text-left rounded-xl p-3 border transition-colors flex flex-col gap-1 ${
                isActive
                  ? 'bg-amber-500/12 dark:bg-amber-500/18 border-amber-500/60 text-slate-900 dark:text-white'
                  : 'bg-slate-50 dark:bg-[#0F1627] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-[10.5px] font-mono">
                <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  {phase.duration}
                </span>
                <Rocket className="w-3.5 h-3.5 opacity-70" />
              </div>
              <div className="text-xs font-bold font-display leading-snug line-clamp-2">
                {phase.title}
              </div>
              <div className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 truncate">
                {phase.decisionsCovered.join(' · ')}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Phase Focus Panel */}
      {currentPhase && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
          <div className="lg:col-span-7 rounded-xl p-4 bg-white dark:bg-[#080C16] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2">
            <div>
              <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-cyan-700 dark:text-cyan-400 block mb-2">
                Hạng mục triển khai · Phase {currentPhase.phaseNumber}
              </span>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {currentPhase.deliverables.map((d, i) => (
                  <li key={i} className="flex items-start gap-2 leading-snug">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-amber-800 dark:text-amber-300 leading-snug">
              <strong className="font-mono uppercase mr-1">Rủi ro tránh:</strong>
              {currentPhase.keyRisk}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl p-4 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-wider font-semibold text-emerald-800 dark:text-emerald-300 mb-2">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Tiêu chí nghiệm thu (Exit Criteria)</span>
              </div>
              <ul className="space-y-1.5 text-xs text-emerald-950 dark:text-emerald-200 leading-snug">
                {currentPhase.exitCriteria.map((ec, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono font-bold shrink-0">✓</span>
                    <span>{ec}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="text-[10.5px] font-mono text-emerald-800 dark:text-emerald-300 pt-2 border-t border-emerald-200/80 dark:border-emerald-900/40">
              Mapping: {currentPhase.decisionsCovered.join(', ')}
            </div>
          </div>
        </div>
      )}

      {/* Quantitative Impact Strip (Before -> After) */}
      <div className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {impactMetrics.map((m, idx) => (
          <div
            key={idx}
            className="rounded-xl px-3.5 py-2.5 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase text-slate-500 truncate">
                {m.label}
              </div>
              <div className="text-xs font-mono tabular-nums mt-0.5">
                <span className="text-rose-600 dark:text-rose-400 line-through mr-1.5">
                  {m.beforeLabel}
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  → {m.afterLabel}
                </span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-400 shrink-0 flex items-center gap-0.5">
              <Sparkles className="w-3 h-3" />
              {m.deltaTag}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
