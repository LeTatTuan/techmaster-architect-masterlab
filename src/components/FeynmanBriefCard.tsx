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
  const isTactile = guide.topicId === 'outbox-v2';

  const tactileLinkClass =
    'group text-[11.5px] font-semibold text-[var(--ink)] inline-flex items-center gap-1 self-start cursor-pointer rounded-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]';
  const tactileLinkLabelClass =
    'underline decoration-transparent group-hover:decoration-[var(--a-brand-underline-hover)] decoration-[4px] -underline-offset-2 [text-decoration-skip-ink:none] transition-colors';

  return (
    <section
      aria-label="Tóm tắt bản chất theo Phương pháp Feynman"
      className={
        isTactile
          ? 'tactile-sheet rounded-[14px] transition-colors'
          : 'rounded-xl bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800/90 transition-colors'
      }
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono uppercase tracking-wider">
            <span
              className={
                isTactile
                  ? 'font-bold text-[var(--green-ink)]'
                  : 'font-semibold text-cyan-700 dark:text-cyan-400'
              }
            >
              Phương Pháp Feynman
            </span>
            <span className={isTactile ? 'text-[var(--muted-2)]' : 'text-slate-300 dark:text-slate-700'}>
              ·
            </span>
            <span className={isTactile ? 'text-[var(--muted)]' : 'text-slate-500 dark:text-slate-400'}>
              Hiểu Tận Gốc Trong 4 Bước
            </span>
          </div>
          <p
            className={
              isTactile
                ? 'text-xs sm:text-[13.5px] text-[var(--ink-2)] mt-1.5 leading-[1.65] max-w-4xl'
                : 'text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 leading-relaxed max-w-4xl'
            }
          >
            {guide.oneSentenceEssence}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenSlideAt(0)}
            className={
              isTactile
                ? 'tactile-pop px-3.5 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                : 'px-3 py-1.5 text-xs font-medium rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/20 transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
            }
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{isTenMinuteDeck ? 'Mở Slide Keynote (10:00)' : 'Mở bài giảng Slide'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className={
              isTactile
                ? 'tactile-ghost px-2.5 py-1.5 text-xs flex items-center gap-1 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                : 'px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors flex items-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
            }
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
        <div
          className={
            isTactile
              ? 'px-4 sm:px-5 pb-4 pt-1 border-t border-[var(--line)]'
              : 'px-4 sm:px-5 pb-4 pt-1 border-t border-slate-200/80 dark:border-slate-800/80'
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 pt-3">
            {/* Step 1: ELI5 Analogy */}
            <div
              className={
                isTactile
                  ? 'tactile-card bg-[var(--paper-2)] p-3.5 flex flex-col justify-between gap-2.5'
                  : 'rounded-lg p-3.5 bg-slate-50/90 dark:bg-[#0F1627] border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-2.5'
              }
            >
              <div>
                <div className={`flex items-center justify-between gap-2 ${isTactile ? 'mb-2' : 'mb-1.5'}`}>
                  <span
                    className={
                      isTactile
                        ? 'tactile-tag tactile-tag--sand font-mono text-[10.5px] uppercase tracking-wider'
                        : 'text-[11px] font-mono uppercase tracking-wider font-semibold text-cyan-700 dark:text-cyan-400'
                    }
                  >
                    01 · Ẩn dụ ELI5
                  </span>
                  <Lightbulb
                    className={
                      isTactile
                        ? 'w-3.5 h-3.5 text-[var(--amber-ink)] shrink-0'
                        : 'w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0'
                    }
                  />
                </div>
                <h3
                  className={
                    isTactile
                      ? 'text-xs font-bold text-[var(--ink)] leading-snug mb-1.5'
                      : 'text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug mb-1.5'
                  }
                >
                  {guide.everydayAnalogy.title}
                </h3>
                <p
                  className={
                    isTactile
                      ? 'text-xs text-[var(--ink-2)] leading-[1.62] line-clamp-4'
                      : 'text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-4'
                  }
                >
                  {guide.everydayAnalogy.story}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(eli5SlideIndex)}
                className={
                  isTactile
                    ? tactileLinkClass
                    : 'text-[11px] font-medium text-cyan-700 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded'
                }
              >
                <span className={isTactile ? tactileLinkLabelClass : undefined}>
                  Xem bảng ánh xạ chi tiết
                </span>
                <ArrowUpRight
                  className={
                    isTactile
                      ? 'w-3 h-3 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                      : 'w-3 h-3'
                  }
                />
              </button>
            </div>

            {/* Step 2: Common Misconception */}
            <div
              className={
                isTactile
                  ? 'tactile-card bg-[var(--paper-2)] p-3.5 flex flex-col justify-between gap-2.5'
                  : 'rounded-lg p-3.5 bg-slate-50/90 dark:bg-[#0F1627] border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-2.5'
              }
            >
              <div>
                <div className={`flex items-center justify-between gap-2 ${isTactile ? 'mb-2' : 'mb-1.5'}`}>
                  <span
                    className={
                      isTactile
                        ? 'tactile-tag tactile-tag--red font-mono text-[10.5px] uppercase tracking-wider'
                        : 'text-[11px] font-mono uppercase tracking-wider font-semibold text-amber-700 dark:text-amber-400'
                    }
                  >
                    02 · Bẫy ngộ nhận
                  </span>
                  <AlertTriangle
                    className={
                      isTactile
                        ? 'w-3.5 h-3.5 text-[var(--red-ink)] shrink-0'
                        : 'w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0'
                    }
                  />
                </div>
                <p
                  className={
                    isTactile
                      ? 'text-xs font-bold text-[var(--ink)] leading-snug mb-1.5'
                      : 'text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug mb-1.5'
                  }
                >
                  {primaryMyth.myth}
                </p>
                <p
                  className={
                    isTactile
                      ? 'text-xs text-[var(--ink-2)] leading-[1.62] line-clamp-3'
                      : 'text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3'
                  }
                >
                  {primaryMyth.productionReality}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(mythsSlideIndex)}
                className={
                  isTactile
                    ? tactileLinkClass
                    : 'text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-1 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded'
                }
              >
                <span className={isTactile ? tactileLinkLabelClass : undefined}>
                  Xem cả {guide.misconceptions.length} ngộ nhận
                </span>
                <ArrowUpRight
                  className={
                    isTactile
                      ? 'w-3 h-3 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                      : 'w-3 h-3'
                  }
                />
              </button>
            </div>

            {/* Step 3: Technical First Principles */}
            <div
              className={
                isTactile
                  ? 'tactile-card bg-[var(--paper-2)] p-3.5 flex flex-col justify-between gap-2.5'
                  : 'rounded-lg p-3.5 bg-slate-50/90 dark:bg-[#0F1627] border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-2.5'
              }
            >
              <div>
                <div className={`flex items-center justify-between gap-2 ${isTactile ? 'mb-2' : 'mb-1.5'}`}>
                  <span
                    className={
                      isTactile
                        ? 'tactile-tag tactile-tag--mint font-mono text-[10.5px] uppercase tracking-wider'
                        : 'text-[11px] font-mono uppercase tracking-wider font-semibold text-violet-700 dark:text-violet-400'
                    }
                  >
                    03 · Bản chất gốc
                  </span>
                  <Layers
                    className={
                      isTactile
                        ? 'w-3.5 h-3.5 text-[var(--green-ink)] shrink-0'
                        : 'w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0'
                    }
                  />
                </div>
                <ul className="space-y-1.5">
                  {guide.firstPrinciples.map((p) => (
                    <li
                      key={p.number}
                      className={
                        isTactile
                          ? 'text-xs text-[var(--ink-2)] leading-snug flex gap-1.5'
                          : 'text-xs text-slate-700 dark:text-slate-300 leading-snug flex gap-1.5'
                      }
                    >
                      <span
                        className={
                          isTactile
                            ? 'font-mono text-[11px] font-semibold text-[var(--muted)] shrink-0 tabular-nums'
                            : 'font-mono text-[11px] text-slate-400 dark:text-slate-500 shrink-0'
                        }
                      >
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
                className={
                  isTactile
                    ? tactileLinkClass
                    : 'text-[11px] font-medium text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded'
                }
              >
                <span className={isTactile ? tactileLinkLabelClass : undefined}>
                  Mở sơ đồ sống (Slide {archSlideIndex + 1})
                </span>
                <ArrowUpRight
                  className={
                    isTactile
                      ? 'w-3 h-3 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                      : 'w-3 h-3'
                  }
                />
              </button>
            </div>

            {/* Step 4: Teach-Back Check */}
            <div
              className={
                isTactile
                  ? 'tactile-card bg-[var(--paper-2)] p-3.5 flex flex-col justify-between gap-2.5'
                  : 'rounded-lg p-3.5 bg-slate-50/90 dark:bg-[#0F1627] border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-2.5'
              }
            >
              <div>
                <div className={`flex items-center justify-between gap-2 ${isTactile ? 'mb-2' : 'mb-1.5'}`}>
                  <span
                    className={
                      isTactile
                        ? 'tactile-tag tactile-tag--violet font-mono text-[10.5px] uppercase tracking-wider'
                        : 'text-[11px] font-mono uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-400'
                    }
                  >
                    04 · Tự giảng lại
                  </span>
                  <CheckCircle2
                    className={
                      isTactile
                        ? 'w-3.5 h-3.5 text-[var(--ink-2)] shrink-0'
                        : 'w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0'
                    }
                  />
                </div>
                <p
                  className={
                    isTactile
                      ? 'text-xs text-[var(--ink-2)] leading-[1.62] line-clamp-4'
                      : 'text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-4'
                  }
                >
                  {guide.teachBack.prompt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSlideAt(teachBackSlideIndex)}
                className={
                  isTactile
                    ? tactileLinkClass
                    : 'text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded'
                }
              >
                <span className={isTactile ? tactileLinkLabelClass : undefined}>
                  Thử tự giảng & chấm 3 ý cốt lõi
                </span>
                <ArrowUpRight
                  className={
                    isTactile
                      ? 'w-3 h-3 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                      : 'w-3 h-3'
                  }
                />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
