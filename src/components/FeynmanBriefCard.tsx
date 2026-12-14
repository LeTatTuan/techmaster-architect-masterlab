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
  // Collapsed by default so the Interactive Stage sits immediately above-the-fold
  const [isExpanded, setIsExpanded] = useState(false);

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

  const tactileLinkClass =
    'group text-[11.5px] font-semibold text-[var(--ink)] inline-flex items-center gap-1 self-start cursor-pointer rounded-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]';
  const tactileLinkLabelClass =
    'underline decoration-transparent group-hover:decoration-[var(--a-brand-underline-hover)] decoration-[4px] -underline-offset-2 [text-decoration-skip-ink:none] transition-colors';

  return (
    <section
      aria-label="Tóm tắt bản chất theo Phương pháp Feynman"
      className="tactile-card bg-[var(--paper-2)] rounded-[12px] transition-colors"
    >
      {/* Compact 1-Row Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="tactile-tag tactile-tag--mint font-mono text-[10.5px] uppercase tracking-wider shrink-0">
            Feynman 4 Bước
          </span>
          <p className="text-xs text-[var(--ink-2)] truncate leading-snug">
            {guide.oneSentenceEssence}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenSlideAt(0)}
            className="tactile-pop px-3 py-1 text-[11.5px] flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{isTenMinuteDeck ? 'Keynote 10:00' : 'Mở Slide'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className="tactile-ghost px-2.5 py-1 text-[11.5px] flex items-center gap-1 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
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
        <div className="px-3.5 pb-3.5 pt-1 border-t border-[var(--line)]">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 pt-2.5">
            {/* Step 1: ELI5 Analogy */}
            <div className="tactile-card bg-[var(--card)] p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="tactile-tag tactile-tag--sand font-mono text-[10.5px] uppercase tracking-wider">
                    01 · Ẩn dụ ELI5
                  </span>
                  <Lightbulb className="w-3.5 h-3.5 text-[var(--amber-ink)] shrink-0" />
                </div>
                <h3 className="text-xs font-bold text-[var(--ink)] leading-snug mb-1.5">
                  {guide.everydayAnalogy.title}
                </h3>
                <p className="text-xs text-[var(--ink-2)] leading-[1.62] line-clamp-4">
                  {guide.everydayAnalogy.story}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(eli5SlideIndex)}
                className={tactileLinkClass}
              >
                <span className={tactileLinkLabelClass}>Xem bảng ánh xạ chi tiết</span>
                <ArrowUpRight className="w-3 h-3 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>

            {/* Step 2: Common Misconception */}
            <div className="tactile-card bg-[var(--card)] p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="tactile-tag tactile-tag--red font-mono text-[10.5px] uppercase tracking-wider">
                    02 · Bẫy ngộ nhận
                  </span>
                  <AlertTriangle className="w-3.5 h-3.5 text-[var(--red-ink)] shrink-0" />
                </div>
                <p className="text-xs font-bold text-[var(--ink)] leading-snug mb-1.5">
                  {primaryMyth.myth}
                </p>
                <p className="text-xs text-[var(--ink-2)] leading-[1.62] line-clamp-3">
                  {primaryMyth.productionReality}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(mythsSlideIndex)}
                className={tactileLinkClass}
              >
                <span className={tactileLinkLabelClass}>
                  Xem cả {guide.misconceptions.length} ngộ nhận
                </span>
                <ArrowUpRight className="w-3 h-3 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>

            {/* Step 3: Technical First Principles */}
            <div className="tactile-card bg-[var(--card)] p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="tactile-tag tactile-tag--mint font-mono text-[10.5px] uppercase tracking-wider">
                    03 · Bản chất gốc
                  </span>
                  <Layers className="w-3.5 h-3.5 text-[var(--green-ink)] shrink-0" />
                </div>
                <ul className="space-y-1.5">
                  {guide.firstPrinciples.map((p) => (
                    <li
                      key={p.number}
                      className="text-xs text-[var(--ink-2)] leading-snug flex gap-1.5"
                    >
                      <span className="font-mono text-[11px] font-semibold text-[var(--muted)] shrink-0 tabular-nums">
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
                className={tactileLinkClass}
              >
                <span className={tactileLinkLabelClass}>
                  Mở sơ đồ sống (Slide {archSlideIndex + 1})
                </span>
                <ArrowUpRight className="w-3 h-3 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>

            {/* Step 4: Teach-Back Check */}
            <div className="tactile-card bg-[var(--card)] p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="tactile-tag tactile-tag--violet font-mono text-[10.5px] uppercase tracking-wider">
                    04 · Tự giảng lại
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--ink-2)] shrink-0" />
                </div>
                <p className="text-xs text-[var(--ink-2)] leading-[1.62] line-clamp-4">
                  {guide.teachBack.prompt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(teachBackSlideIndex)}
                className={tactileLinkClass}
              >
                <span className={tactileLinkLabelClass}>Thử tự giảng & chấm 3 ý cốt lõi</span>
                <ArrowUpRight className="w-3 h-3 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
