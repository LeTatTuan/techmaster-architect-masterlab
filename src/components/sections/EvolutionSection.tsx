/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { EvolutionData, ApprovedDecisionItem } from '../../types/architecture';
import {
  AlertCircle,
  History,
  Sparkles,
  Check,
  ClipboardCheck,
  ShieldAlert,
  BookOpen,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
} from 'lucide-react';
import { EvolutionInteractiveLadder } from './EvolutionInteractiveLadder';
import type { RightGuideRailProps } from '../RightGuideRail';
import type { StageKeyboardCommand } from '../../App';

interface EvolutionSectionProps {
  data: EvolutionData;
  onRightRailChange?: (config: RightGuideRailProps | null) => void;
  stageCommand?: StageKeyboardCommand | null;
}

type DecisionFilter = 'all' | ApprovedDecisionItem['group'];

const DECISION_FILTER_LABELS: { id: DecisionFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'architecture', label: '01–05 · Nền tảng & DB' },
  { id: 'outbox_publisher', label: '06–10 · Outbox & Ordering' },
  { id: 'schema_nats', label: '11–13 · Schema & NATS' },
  { id: 'consumer_lifecycle', label: '14–19 · Consumer & Cleanup' },
];

export const EvolutionSection: React.FC<EvolutionSectionProps> = ({
  data,
  onRightRailChange,
  stageCommand,
}) => {
  const [decisionFilter, setDecisionFilter] = useState<DecisionFilter>('all');

  useEffect(() => {
    if (!data.evolutionStages || data.evolutionStages.length === 0) {
      onRightRailChange?.(null);
    }
  }, [data.evolutionStages, onRightRailChange]);

  const filteredDecisions = data.approvedDecisions
    ? decisionFilter === 'all'
      ? data.approvedDecisions
      : data.approvedDecisions.filter((d) => d.group === decisionFilter)
    : [];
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

      {/* 1.5 Pattern Essence: What / Problem / Why / Meaning + Pros / Cons / Caveats */}
      {data.patternEssence && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
            <BookOpen className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <span>Bản Chất Pattern · Pros / Cons &amp; Lưu Ý Vận Hành</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { tag: '01 · LÀ GÌ?', title: 'Pattern là gì?', body: data.patternEssence.whatIsIt },
              { tag: '02 · BÀI TOÁN', title: 'Giải quyết vấn đề gì?', body: data.patternEssence.whatItSolves },
              { tag: '03 · TẠI SAO CẦN', title: 'Tại sao phải dùng?', body: data.patternEssence.whyNeeded },
              { tag: '04 · Ý NGHĨA', title: 'Ý nghĩa kiến trúc', body: data.patternEssence.significance },
            ].map((card) => (
              <div
                key={card.tag}
                className="bg-white dark:bg-[#0D1220] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col gap-2 transition-colors"
              >
                <span className="text-[10.5px] font-mono font-semibold text-cyan-700 dark:text-cyan-400 tracking-wider">
                  {card.tag}
                </span>
                <h4 className="text-sm font-bold font-display text-slate-900 dark:text-slate-100">
                  {card.title}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {card.body}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0B101D] border border-emerald-200/80 dark:border-emerald-900/50 rounded-xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-400">
                <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
                <span>Ưu điểm (Pros)</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {data.patternEssence.pros.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold shrink-0">+</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white dark:bg-[#0B101D] border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-semibold text-rose-700 dark:text-rose-400">
                <ThumbsDown className="w-3.5 h-3.5 shrink-0" />
                <span>Đánh đổi &amp; Nhược điểm (Cons)</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {data.patternEssence.cons.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-rose-600 dark:text-rose-400 font-mono font-bold shrink-0">−</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white dark:bg-[#0B101D] border border-amber-200/80 dark:border-amber-900/50 rounded-xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-semibold text-amber-700 dark:text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Lưu ý sống còn khi áp dụng</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {data.patternEssence.caveats.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-amber-600 dark:text-amber-400 font-mono font-bold shrink-0">!</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 2. Historical Evolution Timeline / Interactive Causal Ladder */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
          <History className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <span>
            {data.evolutionStages && data.evolutionStages.length > 0
              ? 'Tiến Hóa Kiến Trúc & Mô Phỏng Lỗi Từng Giai Đoạn'
              : 'Historical Evolution & Prior Compromises'}
          </span>
        </div>

        {data.evolutionStages && data.evolutionStages.length > 0 ? (
          <EvolutionInteractiveLadder
            stages={data.evolutionStages}
            onRightRailChange={onRightRailChange}
            stageCommand={stageCommand}
          />
        ) : (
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
        )}
      </div>

      {/* 3. Direct Alternative Comparison Matrix */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Direct Alternative Comparison Matrix</span>
          </div>
          <span className="text-[11px] text-slate-500 font-mono tabular-nums">
            Evaluated across {data.comparisonMatrix.dimensions.length} engineering dimensions
          </span>
        </div>

        {/* Desktop Full-Width Matrix (No Horizontal Scroll) */}
        <div className="hidden lg:block w-full bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-xl transition-colors">
          <table className="w-full table-fixed text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
            <colgroup>
              <col className="w-[16%]" />
              {data.comparisonMatrix.dimensions.map((_, i) => (
                <col
                  key={i}
                  className={
                    data.comparisonMatrix.dimensions.length === 4
                      ? 'w-[15.5%]'
                      : data.comparisonMatrix.dimensions.length === 6
                      ? 'w-[10.5%]'
                      : 'w-[12.5%]'
                  }
                />
              ))}
              <col className="w-[21.5%]" />
            </colgroup>
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase tracking-wide text-slate-600 dark:text-slate-400">
                <th className="py-3.5 px-3 xl:px-4 align-bottom font-semibold text-slate-900 dark:text-slate-200 leading-snug break-words">
                  Solution Approach
                </th>
                {data.comparisonMatrix.dimensions.map((dim, i) => (
                  <th
                    key={i}
                    className="py-3.5 px-3 xl:px-4 align-bottom font-semibold text-slate-800 dark:text-slate-300 leading-snug break-words"
                  >
                    {dim}
                  </th>
                ))}
                <th className="py-3.5 px-3 xl:px-4 align-bottom font-semibold text-slate-900 dark:text-slate-200 leading-snug break-words">
                  Architect Verdict
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 font-sans">
              {data.comparisonMatrix.solutions.map((sol, i) => (
                <tr
                  key={i}
                  className={`transition-colors ${
                    sol.isRecommended
                      ? 'bg-cyan-50/90 dark:bg-cyan-950/25 hover:bg-cyan-100/60 dark:hover:bg-cyan-950/35'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                  }`}
                >
                  <td className="py-4 px-3 xl:px-4 align-top font-display text-slate-900 dark:text-slate-100 break-words">
                    <div className="flex items-start gap-2">
                      {sol.isRecommended && (
                        <span className="p-1 mt-0.5 rounded bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold leading-snug">{sol.name}</div>
                        {sol.isRecommended && (
                          <span className="block text-[10px] font-mono text-cyan-600 dark:text-cyan-400 mt-0.5">
                            Khuyến nghị chuẩn
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  {sol.values.map((val, vIdx) => (
                    <td
                      key={vIdx}
                      className={`py-4 px-3 xl:px-4 align-top font-mono tabular-nums text-[11px] xl:text-xs leading-relaxed break-words ${
                        sol.isRecommended
                          ? 'text-slate-900 dark:text-slate-100 font-medium'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                  <td className="py-4 px-3 xl:px-4 align-top text-xs leading-relaxed break-words">
                    <span
                      className={
                        sol.isRecommended
                          ? 'text-cyan-700 dark:text-cyan-300 font-medium'
                          : 'text-slate-600 dark:text-slate-400'
                      }
                    >
                      {sol.verdict}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Responsive Card Layout for Mobile & Tablet (< lg) */}
        <div className="grid grid-cols-1 gap-4 lg:hidden">
          {data.comparisonMatrix.solutions.map((sol, i) => (
            <div
              key={i}
              className={`rounded-2xl border p-4 sm:p-5 transition-colors shadow-sm ${
                sol.isRecommended
                  ? 'bg-cyan-50/70 dark:bg-cyan-950/20 border-cyan-300/80 dark:border-cyan-800/60'
                  : 'bg-white dark:bg-[#0B0F19] border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
                <div className="flex items-start gap-2.5">
                  {sol.isRecommended && (
                    <span className="p-1 mt-0.5 rounded bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <div>
                    <h4 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-slate-100 leading-snug">
                      {sol.name}
                    </h4>
                    {sol.isRecommended && (
                      <span className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 font-medium">
                        Khuyến nghị chuẩn kiến trúc
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-3.5">
                {data.comparisonMatrix.dimensions.map((dim, dIdx) => (
                  <div
                    key={dIdx}
                    className="rounded-lg bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/70 p-3 flex flex-col gap-1"
                  >
                    <span className="text-[10.5px] font-mono uppercase tracking-wide text-slate-500 dark:text-slate-400 leading-snug">
                      {dim}
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums leading-relaxed break-words ${
                        sol.isRecommended
                          ? 'text-slate-900 dark:text-slate-100 font-medium'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {sol.values[dIdx]}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col gap-1">
                <span className="text-[10.5px] font-mono uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Architect Verdict
                </span>
                <p
                  className={`text-xs leading-relaxed ${
                    sol.isRecommended
                      ? 'text-cyan-700 dark:text-cyan-300 font-medium'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {sol.verdict}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Approved Architecture Decision Ledger (When topic provides numbered decisions) */}
      {data.approvedDecisions && data.approvedDecisions.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
              <ClipboardCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                Sổ Quyết Định Kiến Trúc Đã Chốt ({data.approvedDecisions.length} Approved Decisions)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {DECISION_FILTER_LABELS.map((tab) => {
                const isActive = decisionFilter === tab.id;
                const count =
                  tab.id === 'all'
                    ? data.approvedDecisions!.length
                    : data.approvedDecisions!.filter((d) => d.group === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDecisionFilter(tab.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono transition-colors border tabular-nums ${
                      isActive
                        ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-500/40 font-semibold'
                        : 'bg-white dark:bg-[#0B0F19] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredDecisions.map((dec) => (
              <div
                key={dec.code}
                className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                      {dec.code}
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400 uppercase tracking-wider text-[10px] font-semibold">
                      APPROVED
                    </span>
                  </div>
                  <h4 className="text-sm font-bold font-display text-slate-900 dark:text-slate-100 leading-snug">
                    {dec.title}
                  </h4>
                  <p className="text-xs font-mono text-cyan-700 dark:text-cyan-300 leading-relaxed">
                    {dec.choice}
                  </p>
                  <ul className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
                    {dec.keyRules.map((rule, rIdx) => (
                      <li key={rIdx} className="flex items-start gap-2 leading-relaxed">
                        <span className="text-slate-400 dark:text-slate-500 font-mono shrink-0">·</span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {dec.caveat && (
                  <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80 text-[11px] text-amber-800 dark:text-amber-300/90 leading-relaxed">
                    <span className="font-mono font-semibold uppercase tracking-wide mr-1.5">
                      Lưu ý:
                    </span>
                    {dec.caveat}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Failure Scenarios Matrices (Publisher & Consumer Failure Points) */}
      {data.failureMatrices && data.failureMatrices.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>Ma Trận Kịch Bản Lỗi Cốt Lõi (Failure Scenarios)</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.failureMatrices.map((group, gIdx) => (
              <div
                key={gIdx}
                className="bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-colors"
              >
                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold font-display text-slate-900 dark:text-slate-100">
                    {group.title}
                  </h4>
                  <span className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">
                    {group.subtitle}
                  </span>
                </div>
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800/70">
                  {group.rows.map((row, rIdx) => (
                    <div
                      key={rIdx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 px-4 py-2.5 text-xs"
                    >
                      <div className="sm:col-span-5 font-mono font-medium text-slate-800 dark:text-slate-200 leading-snug">
                        {row.failurePoint}
                      </div>
                      <div className="sm:col-span-7 text-slate-600 dark:text-slate-400 leading-snug">
                        {row.expectedResult}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
