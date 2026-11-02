/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { EvolutionData } from '../../types/architecture';
import { AlertCircle, History, Sparkles, Check } from 'lucide-react';

interface EvolutionSectionProps {
  data: EvolutionData;
}

export const EvolutionSection: React.FC<EvolutionSectionProps> = ({ data }) => {
  return (
    <div className="flex flex-col gap-8">
      {/* 1. Core Problem Statement Banner */}
      <div className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-cyan-900/40 rounded-2xl p-6 relative overflow-hidden shadow-sm dark:shadow-xl transition-colors">
        <div className="flex items-center gap-2 mb-2 text-cyan-600 dark:text-cyan-400 font-mono text-xs uppercase tracking-wider font-semibold">
          <AlertCircle className="w-4 h-4" />
          <span>The Core Architectural Dilemma</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-slate-100 leading-snug mb-3">
          &ldquo;{data.coreProblemStatement}&rdquo;
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed max-w-4xl">
          {data.whyItMattersNow}
        </p>
      </div>

      {/* 2. Historical Evolution Timeline */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
          <History className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <span>Historical Evolution & Prior Compromises</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.historicalPainPoints.map((item, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#0D1220] border border-slate-200 dark:border-slate-800/90 rounded-xl p-4 flex flex-col justify-between shadow-sm dark:shadow-md relative group hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-cyan-600 dark:text-cyan-400 font-semibold mb-1">
                  <span>{item.era}</span>
                  <span className="text-slate-400 dark:text-slate-600">0{idx + 1}</span>
                </div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display mb-2">
                  {item.technology}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.criticalLimitation}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Direct Alternative Comparison Matrix */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Direct Alternative Comparison Matrix</span>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            Evaluated across 5 engineering dimensions
          </span>
        </div>

        <div className="bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-xl transition-colors">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  <th className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-200">Solution Approach</th>
                  {data.comparisonMatrix.dimensions.map((dim, i) => (
                    <th key={i} className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-300 whitespace-nowrap">
                      {dim}
                    </th>
                  ))}
                  <th className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-200">Architect Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 font-sans">
                {data.comparisonMatrix.solutions.map((sol, i) => {
                  return (
                    <tr
                      key={i}
                      className={`transition-colors ${
                        sol.isRecommended
                          ? 'bg-cyan-50 dark:bg-cyan-950/20 hover:bg-cyan-100/60 dark:hover:bg-cyan-950/30 font-medium'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap font-display text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2">
                          {sol.isRecommended && (
                            <span className="p-1 rounded bg-cyan-500/20 text-cyan-600 dark:text-cyan-400">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                          <span>{sol.name}</span>
                        </div>
                      </td>
                      {sol.values.map((val, vIdx) => (
                        <td key={vIdx} className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                          {val}
                        </td>
                      ))}
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs leading-relaxed">
                        <span
                          className={
                            sol.isRecommended ? 'text-cyan-700 dark:text-cyan-300 font-medium' : 'text-slate-600 dark:text-slate-400'
                          }
                        >
                          {sol.verdict}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
