/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { CaseStudyItem } from '../../types/architecture';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react';
import { CaseStudyInteractiveLab } from '../case-studies/OutboxCaseStudyVisuals';

interface CaseStudiesSectionProps {
  caseStudies: CaseStudyItem[];
}

export const CaseStudiesSection: React.FC<CaseStudiesSectionProps> = ({ caseStudies }) => {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [caseStudies]);

  if (!caseStudies || caseStudies.length === 0) {
    return null;
  }

  const safeIdx = activeIdx < caseStudies.length ? activeIdx : 0;
  const cs = caseStudies[safeIdx];
  const counterexampleCount = caseStudies.filter((item) => item.isCounterexample).length;
  const positiveCount = caseStudies.length - counterexampleCount;

  const switcherGridCols =
    caseStudies.length >= 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : caseStudies.length === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2';

  const handlePrev = () => {
    setActiveIdx((prev) => (prev > 0 ? prev - 1 : caseStudies.length - 1));
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev < caseStudies.length - 1 ? prev + 1 : 0));
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 text-balance">
            Case Studies Thực Chiến &amp; Bài Toán Business
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
            Chọn từng kịch bản bên dưới để trải nghiệm góc nhìn sản phẩm (Business App UI) đồng bộ với kiến trúc hệ thống và mô phỏng sự cố thực tế.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
          <span className="font-semibold text-cyan-700 dark:text-cyan-400">
            {caseStudies.length} kịch bản
          </span>
          {counterexampleCount > 0 ? (
            <>
              <span aria-hidden="true"> · </span>
              <span>{positiveCount} Production</span>
              <span aria-hidden="true"> · </span>
              <span className="text-amber-700 dark:text-amber-400 font-medium">
                {counterexampleCount} Counterexample
              </span>
            </>
          ) : (
            <>
              <span aria-hidden="true"> · </span>
              <span>Production Post-Mortems</span>
            </>
          )}
        </div>
      </div>

      {/* Master Case Switcher Bar */}
      <div
        role="tablist"
        aria-label="Danh sách kịch bản Case Study"
        className={`grid ${switcherGridCols} gap-2.5`}
      >
        {caseStudies.map((item, idx) => {
          const isActive = idx === safeIdx;
          const isCounter = Boolean(item.isCounterexample);
          const caseNumber = String(idx + 1).padStart(2, '0');

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveIdx(idx)}
              className={`group text-left rounded-xl border p-3.5 transition-all flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isActive
                  ? isCounter
                    ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-500 dark:border-amber-500/80 shadow-sm'
                    : 'bg-cyan-50/70 dark:bg-cyan-950/30 border-cyan-600 dark:border-cyan-500/80 shadow-sm'
                  : 'bg-white dark:bg-[#0B101D] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono">
                  <span
                    className={`font-bold tabular-nums ${
                      isActive
                        ? isCounter
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-cyan-700 dark:text-cyan-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {caseNumber}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`truncate font-medium ${
                      isCounter
                        ? 'text-amber-700 dark:text-amber-400'
                        : isActive
                          ? 'text-cyan-800 dark:text-cyan-300'
                          : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {isCounter ? 'Counterexample' : item.companyOrDomain}
                  </span>
                </div>

                <p
                  className={`text-xs font-semibold leading-snug line-clamp-2 ${
                    isActive
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-800 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white'
                  }`}
                >
                  {item.title}
                </p>
              </div>

              <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                <span className="text-slate-500 dark:text-slate-400 truncate">
                  {item.scaleMetric}
                </span>
                {item.visualKey && (
                  <span
                    className={`shrink-0 font-semibold ${
                      isActive
                        ? isCounter
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-cyan-700 dark:text-cyan-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    Lab
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Case Detail Cockpit */}
      <article
        key={cs.id}
        role="tabpanel"
        aria-label={cs.title}
        className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm dark:shadow-xl flex flex-col gap-5"
      >
        {/* Layer 1: Header Metadata & Scale */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800/80">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-700 dark:text-cyan-400">
                {cs.isCounterexample ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                ) : (
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className={cs.isCounterexample ? 'text-amber-700 dark:text-amber-400' : ''}>
                  Case {String(safeIdx + 1).padStart(2, '0')} / {String(caseStudies.length).padStart(2, '0')}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                {cs.companyOrDomain}
              </span>
              {cs.isCounterexample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400 font-semibold">
                    Khi KHÔNG nên dùng
                  </span>
                </>
              )}
              {cs.decisionRefs && cs.decisionRefs.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {cs.decisionRefs.join(' / ')}
                  </span>
                </>
              )}
            </div>

            <h4 className="text-base sm:text-xl font-bold font-display text-slate-900 dark:text-slate-100 leading-snug text-balance">
              {cs.title}
            </h4>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 self-start md:text-right shrink-0">
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block">
              Quy mô tải &amp; Business Scale
            </span>
            <span className="text-xs sm:text-sm font-mono font-bold text-amber-700 dark:text-amber-300 tabular-nums">
              {cs.scaleMetric}
            </span>
          </div>
        </div>

        {/* Layer 1B: Business Context & Stakes (when authored) */}
        {(cs.businessContext || cs.businessStakes) && (
          <div className="grid grid-cols-1 md:grid-cols-[1.35fr_1fr] gap-4 rounded-xl bg-slate-50/90 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 text-xs">
            {cs.businessContext && (
              <div className="space-y-1.5">
                <h5 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span>Bài toán Business thực tế</span>
                </h5>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {cs.businessContext}
                </p>
              </div>
            )}

            {cs.businessStakes && (
              <div className="space-y-1.5 md:pl-4 md:border-l md:border-slate-200 dark:md:border-slate-800">
                <h5 className="font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                  <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                  <span>Hệ quả Doanh thu &amp; Khách hàng</span>
                </h5>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed tabular-nums">
                  {cs.businessStakes}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Layer 2: Interactive Dual-View Simulator (Business App UI <-> System Whiteboard) */}
        {cs.visualKey && (
          <CaseStudyInteractiveLab
            key={cs.id}
            visualKey={cs.visualKey}
            decisionRefs={cs.decisionRefs}
          />
        )}

        {/* Layer 3: Root Cause vs Architectural Solution */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-rose-50/80 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-xl p-4">
            <h5 className="font-semibold text-rose-700 dark:text-rose-300 mb-2 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>
                {cs.isCounterexample
                  ? 'Rủi ro nếu ép dùng Pattern sai bối cảnh'
                  : 'Điểm nghẽn & Nguyên nhân kỹ thuật'}
              </span>
            </h5>
            <p className="text-slate-700 dark:text-slate-300/90 leading-relaxed">
              {cs.problem}
            </p>
          </div>

          <div className="bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 rounded-xl p-4">
            <h5 className="font-semibold text-emerald-700 dark:text-emerald-300 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {cs.isCounterexample
                  ? 'Quyết định kiến trúc phù hợp hơn'
                  : 'Giải pháp kiến trúc triển khai'}
              </span>
            </h5>
            <p className="text-slate-700 dark:text-slate-300/90 leading-relaxed">
              {cs.architecturalSolution}
            </p>
          </div>
        </div>

        {/* Layer 4: Measurable Business & Engineering Impact */}
        <div className="bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-slate-200 dark:border-slate-800/80 p-4">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-3 block">
            Tác động đo lường được (Trước → Sau khi áp dụng kiến trúc)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {cs.beforeAfterMetrics.map((m, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900/70 p-3 rounded-lg border border-slate-200 dark:border-slate-800"
              >
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1.5 truncate">
                  {m.metric}
                </span>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-xs text-rose-600 dark:text-rose-400 font-mono line-through tabular-nums">
                    {m.before}
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500 font-mono" aria-hidden="true">
                    →
                  </span>
                  <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                    {m.after}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Layer 5: Senior Takeaways & Case Navigation Footer */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800/70 flex flex-col gap-4">
          <div>
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-200 mb-2 block">
              Bài học &amp; Guardrails từ Senior Architect:
            </span>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {cs.keyLessonsLearned.map((lesson, i) => (
                <li key={i} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-cyan-600 dark:text-cyan-400 font-bold" aria-hidden="true">
                    ·
                  </span>
                  <span>{lesson}</span>
                </li>
              ))}
            </ul>
          </div>

          {caseStudies.length > 1 && (
            <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/60 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Case trước</span>
              </button>

              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {safeIdx + 1} / {caseStudies.length}
              </span>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                <span>Case tiếp theo</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </article>
    </div>
  );
};
