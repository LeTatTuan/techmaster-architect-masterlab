/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RoadmapLevel } from '../../types/architecture';
import { Milestone, CheckCircle2, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface RoadmapSectionProps {
  levels: RoadmapLevel[];
}

export const RoadmapSection: React.FC<RoadmapSectionProps> = ({ levels }) => {
  const [expandedInterviewIdx, setExpandedInterviewIdx] = useState<number | null>(0);

  const toggleInterview = (idx: number) => {
    setExpandedInterviewIdx((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Milestone className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          <span>Architectural Mastery Roadmap & Career Progression</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Step-by-step career milestones from junior foundation to principal systems designer.
        </p>
      </div>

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
                  <span className="w-8 h-8 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300 font-mono font-bold text-sm flex items-center justify-center shrink-0">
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
    </div>
  );
};
