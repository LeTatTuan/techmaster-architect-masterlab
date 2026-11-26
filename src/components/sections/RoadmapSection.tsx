/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RoadmapLevel, ImplementationPhaseItem } from '../../types/architecture';
import {
  Milestone,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Rocket,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

interface RoadmapSectionProps {
  levels: RoadmapLevel[];
  implementationPlan?: ImplementationPhaseItem[];
}

export const RoadmapSection: React.FC<RoadmapSectionProps> = ({
  levels,
  implementationPlan,
}) => {
  const [activeTab, setActiveTab] = useState<'learning' | 'plan'>('learning');
  const [expandedInterviewIdx, setExpandedInterviewIdx] = useState<number | null>(0);

  const hasPlan = Boolean(implementationPlan && implementationPlan.length > 0);

  const toggleInterview = (idx: number) => {
    setExpandedInterviewIdx((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Milestone className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <span>
              {hasPlan
                ? 'Lộ Trình Kiến Trúc & Kế Hoạch Triển Khai Thực Chiến'
                : 'Architectural Mastery Roadmap & Career Progression'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {hasPlan
              ? 'Chuyển đổi giữa khung học 3 chặng (kèm Topics 20–32) và Plan triển khai 4 Phase ánh xạ trọn 19 quyết định.'
              : 'Step-by-step career milestones from junior foundation to principal systems designer.'}
          </p>
        </div>

        {hasPlan && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('learning')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'learning'
                  ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Milestone className="w-3.5 h-3.5" />
              <span>Lộ trình học (3 Stage + Mở rộng)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('plan')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'plan'
                  ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>Plan Triển Khai (4 Phase · D01–D19)</span>
            </button>
          </div>
        )}
      </div>

      {activeTab === 'plan' && hasPlan && implementationPlan ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {implementationPlan.map((phase) => (
            <div
              key={phase.phaseNumber}
              className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
            >
              <div className="flex flex-col gap-3.5">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/35 text-amber-700 dark:text-amber-300 font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                      P{phase.phaseNumber}
                    </span>
                    <div>
                      <h4 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-slate-100 leading-snug">
                        {phase.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                        <span>{phase.duration}</span>
                        <span>·</span>
                        <span className="text-cyan-700 dark:text-cyan-400 font-semibold">
                          {phase.decisionsCovered.join(' · ')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-700 dark:text-slate-300 block mb-2">
                    Hạng mục triển khai (Deliverables)
                  </span>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {phase.deliverables.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl p-3 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/50">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-emerald-800 dark:text-emerald-300 mb-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Tiêu chí nghiệm thu (Exit Criteria)</span>
                  </div>
                  <ul className="space-y-1 text-xs text-emerald-950 dark:text-emerald-200/90">
                    {phase.exitCriteria.map((ec, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="font-mono shrink-0">✓</span>
                        <span>{ec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="font-mono uppercase text-[11px] mr-1">Rủi ro cần tránh:</strong>
                  {phase.keyRisk}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {levels.map((lvl, idx) => {
            const isExpanded = expandedInterviewIdx === idx;

            return (
              <div
                key={lvl.levelNumber}
                className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm dark:shadow-xl flex flex-col gap-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300 font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                      0{lvl.levelNumber}
                    </span>
                    <div>
                      <h4 className="text-base font-bold font-display text-slate-900 dark:text-slate-100">
                        {lvl.levelName}
                      </h4>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-sans">
                        Target Role: <strong className="text-slate-800 dark:text-slate-200">{lvl.targetRole}</strong>
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-mono px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-cyan-700 dark:text-cyan-300 self-start sm:self-auto font-medium">
                    {lvl.badge}
                  </span>
                </div>

                {/* Objectives List */}
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-300 uppercase tracking-wider font-mono mb-2.5 block">
                    Core Architectural Milestones:
                  </span>
                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    {lvl.objectives.map((obj, oIdx) => (
                      <li key={oIdx} className="flex items-start gap-2.5 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Interview Challenge Accordion */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => toggleInterview(idx)}
                    className="w-full flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950/80 hover:bg-slate-100 dark:hover:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        System Design Interview Question: <em className="text-slate-500 dark:text-slate-400 font-normal">{lvl.interviewChallenge.question}</em>
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-2.5 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <strong className="text-emerald-700 dark:text-emerald-400 font-mono block mb-1">
                        Senior Architect Answer Key:
                      </strong>
                      <p>{lvl.interviewChallenge.seniorAnswerKey}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
