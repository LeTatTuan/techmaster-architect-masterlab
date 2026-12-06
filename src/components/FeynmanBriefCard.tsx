/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FeynmanGuide, SlideKind } from '../types/architecture';
import {
  Lightbulb,
  AlertTriangle,
  Layers,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Presentation,
  ArrowUpRight,
} from 'lucide-react';

interface FeynmanBriefCardProps {
  guide: FeynmanGuide;
  onOpenSlideAt: (slideIndex: number) => void;
}

export const FeynmanBriefCard: React.FC<FeynmanBriefCardProps> = ({
  guide,
  onOpenSlideAt,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const primaryMyth = guide.misconceptions[0];
  const isTenMinuteDeck = Boolean(guide.tenMinuteDeck);
  const declaredKinds = guide.tenMinuteDeck?.slideSpecs.map((spec) => spec.kind) ?? [];
  const hasDeclaredKinds = declaredKinds.length > 0 && declaredKinds.every(Boolean);
  const slideIndexOf = (fallback: number, kinds: SlideKind[]) => {
    if (!hasDeclaredKinds) return fallback;
    const idx = declaredKinds.findIndex((kind) => kind !== undefined && kinds.includes(kind));
    return idx >= 0 ? idx : fallback;
  };
  const eli5SlideIndex = slideIndexOf(isTenMinuteDeck ? 1 : 0, ['eli5', 'dual_write']);
  const mythsSlideIndex = slideIndexOf(isTenMinuteDeck ? 6 : 2, ['myths', 'edge_cases']);
  const archSlideIndex = slideIndexOf(3, ['architecture', 'outbox_flow']);
  const teachBackSlideIndex = slideIndexOf(isTenMinuteDeck ? 9 : 7, ['teachback', 'talk_summary']);

  return (
    <section
      aria-label="Tóm tắt bản chất theo Phương pháp Feynman"
      className="rounded-xl bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800/90 transition-colors"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono uppercase tracking-wider">
            <span className="font-semibold text-cyan-700 dark:text-cyan-400">
              Phương Pháp Feynman
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              Hiểu Tận Gốc Trong 4 Bước
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 leading-relaxed max-w-4xl">
            {guide.oneSentenceEssence}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenSlideAt(0)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/20 transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{isTenMinuteDeck ? 'Mở Slide Keynote (10:00)' : 'Mở bài giảng Slide'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors flex items-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <span>{isExpanded ? 'Thu gọn' : 'Xem 4 bước'}</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible 4-Step Grid */}
      {isExpanded && (
        <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-slate-200/80 dark:border-slate-800/80">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 pt-3">
            {/* Step 1: ELI5 Analogy */}
            <div className="rounded-lg p-3.5 bg-slate-50/90 dark:bg-[#0F1627] border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-cyan-700 dark:text-cyan-400">
                    01 · Ẩn dụ ELI5
                  </span>
                  <Lightbulb className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                </div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug mb-1.5">
                  {guide.everydayAnalogy.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-4">
                  {guide.everydayAnalogy.story}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(eli5SlideIndex)}
                className="text-[11px] font-medium text-cyan-700 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded"
              >
                <span>Xem bảng ánh xạ chi tiết</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            {/* Step 2: Common Misconception */}
            <div className="rounded-lg p-3.5 bg-slate-50/90 dark:bg-[#0F1627] border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-amber-700 dark:text-amber-400">
                    02 · Bẫy ngộ nhận
                  </span>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                </div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug mb-1.5">
                  {primaryMyth.myth}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {primaryMyth.productionReality}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(mythsSlideIndex)}
                className="text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-1 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
              >
                <span>Xem cả {guide.misconceptions.length} ngộ nhận</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            {/* Step 3: Technical First Principles */}
            <div className="rounded-lg p-3.5 bg-slate-50/90 dark:bg-[#0F1627] border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-violet-700 dark:text-violet-400">
                    03 · Bản chất gốc
                  </span>
                  <Layers className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                </div>
                <ul className="space-y-1.5">
                  {guide.firstPrinciples.map((p) => (
                    <li key={p.number} className="text-xs text-slate-700 dark:text-slate-300 leading-snug flex gap-1.5">
                      <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                        {p.number}.
                      </span>
                      <span className="line-clamp-2">{p.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(archSlideIndex)}
                className="text-[11px] font-medium text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
              >
                <span>Mở sơ đồ sống (Slide {archSlideIndex + 1})</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            {/* Step 4: Teach-Back Check */}
            <div className="rounded-lg p-3.5 bg-slate-50/90 dark:bg-[#0F1627] border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-400">
                    04 · Tự giảng lại
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-4">
                  {guide.teachBack.prompt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(teachBackSlideIndex)}
                className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
              >
                <span>Thử tự giảng & chấm 3 ý cốt lõi</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
