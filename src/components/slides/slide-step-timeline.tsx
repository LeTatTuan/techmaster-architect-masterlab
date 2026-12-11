/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Signature Horizontal Step Timeline (1 -> N) for Outbox v2 Tactile Keynote Mode.
 */

import React from 'react';

export interface SlideStepTimelineProps {
  labels: string[];
  currentIndex: number;
  onSelect: (index: number) => void;
}

function stripNumericPrefix(label: string): string {
  const cleaned = label.replace(/^\d+\s*/, '').trim();
  return cleaned.length > 0 ? cleaned : label;
}

export const SlideStepTimeline: React.FC<SlideStepTimelineProps> = ({
  labels,
  currentIndex,
  onSelect,
}) => {
  const total = labels.length;
  if (total === 0) return null;

  const clampedCurrent = Math.max(0, Math.min(total - 1, currentIndex));
  const progressPct = total <= 1 ? 0 : (clampedCurrent / (total - 1)) * 100;
  const railInset = `calc(100% / ${total} / 2)`;

  return (
    <nav
      aria-label="Tiến độ các trang slide"
      className="relative flex-1 min-w-0 pb-[18px] md:pb-0 select-none"
    >
      {/* Horizontal progress rail spanning from center of step 1 to center of step N */}
      <div
        aria-hidden="true"
        className="absolute top-[11px] sm:top-[12px] md:top-[13px] -translate-y-1/2 h-[1.5px] rounded-full bg-[var(--line-rail)] pointer-events-none"
        style={{ left: railInset, right: railInset }}
      >
        <span
          className="block h-full rounded-full bg-[var(--ink)] dark:bg-[var(--green-3)]"
          style={{
            width: `${progressPct}%`,
            transition: 'width 0.6s cubic-bezier(0.65, 0, 0.35, 1)',
          }}
        />
      </div>

      {/* N-column CSS grid of numbered step dots + short labels */}
      <div
        className="relative grid items-start"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {labels.map((rawLabel, idx) => {
          const shortLabel = stripNumericPrefix(rawLabel);
          const isCurrent = idx === clampedCurrent;
          const isCompleted = idx < clampedCurrent;

          const dotStateClass = isCurrent
            ? 'bg-[var(--green)] border-[1.5px] border-[var(--stroke-on)] text-[var(--ink)] dark:text-[var(--green-3)] shadow-[1px_1.5px_0_var(--drop)] dark:shadow-none scale-110'
            : isCompleted
            ? 'bg-[var(--green-done-bg)] border-[1.3px] border-[var(--stroke-2)] dark:border-[var(--tone-green)] text-[var(--ink)] dark:text-[var(--tone-green-ink)] group-hover:border-[var(--stroke)]'
            : 'bg-[var(--card)] border-[1.3px] border-[var(--stroke-2)] text-[var(--muted)] group-hover:border-[var(--stroke)] group-hover:text-[var(--ink)]';

          // On mobile (< md), anchor the single active label so first/last steps never clip outside viewport.
          const mobileAnchorClass =
            idx <= 1
              ? 'left-0 text-left'
              : idx >= total - 2
              ? 'right-0 text-right'
              : 'left-1/2 -translate-x-1/2 text-center';

          const labelClass = isCurrent
            ? `block absolute top-[25px] sm:top-[27px] ${mobileAnchorClass} max-w-[130px] whitespace-nowrap truncate md:static md:translate-x-0 md:max-w-none md:w-full md:text-center font-bold text-[var(--ink)] dark:text-[var(--green-3)]`
            : `hidden md:block md:w-full md:truncate md:text-center font-medium ${
                isCompleted
                  ? 'text-[var(--ink-2)] group-hover:text-[var(--ink)]'
                  : 'text-[var(--muted)] group-hover:text-[var(--ink)]'
              }`;

          return (
            <button
              key={rawLabel}
              type="button"
              onClick={() => onSelect(idx)}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Trang ${idx + 1}: ${shortLabel}`}
              title={`${idx + 1}. ${shortLabel}`}
              className="group relative flex flex-col items-center gap-1 px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] rounded-md cursor-pointer"
            >
              <span
                className={`relative z-10 w-[22px] h-[22px] sm:w-6 sm:h-6 md:w-[26px] md:h-[26px] rounded-full flex items-center justify-center font-mono tabular-nums text-[10.5px] md:text-[11px] font-bold transition-all duration-200 ${dotStateClass}`}
              >
                {idx + 1}
              </span>
              <span className={`text-[10.5px] leading-[1.25] tracking-[-0.005em] ${labelClass}`}>
                {shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
