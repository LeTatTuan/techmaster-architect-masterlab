/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Play, Pause, ChevronLeft, ChevronRight, Gauge } from 'lucide-react';

interface TimelineControllerProps {
  currentStepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onSelectStep: (stepIndex: number) => void;
  onChangeSpeed: (speed: number) => void;
  stepTitle: string;
  stepDescription: string;
}

export const TimelineController: React.FC<TimelineControllerProps> = ({
  currentStepIndex,
  totalSteps,
  isPlaying,
  speed,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onSelectStep,
  onChangeSpeed,
  stepTitle,
  stepDescription,
}) => {
  const speeds = [0.5, 1, 2];
  const progressPct = totalSteps > 1 ? (currentStepIndex / (totalSteps - 1)) * 100 : 100;

  return (
    <div className="tactile-card bg-[var(--paper-2)] px-4 py-3 flex flex-col gap-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.05em] text-[var(--ink)] shrink-0">
            TRONG KỊCH BẢN NÀY
          </span>
          <span className="text-[var(--muted-2)]">·</span>
          <span className="font-mono text-[11.5px] tabular-nums text-[var(--muted)] shrink-0">
            Bước {currentStepIndex + 1} / {totalSteps}
          </span>
          <span className="hidden sm:inline text-xs font-bold text-[var(--ink-2)] truncate">
            — {stepTitle}
          </span>
        </div>

        {/* Speed & Quick Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-[7px] border border-[var(--line-strong)] bg-[var(--surface-elevated)]">
            <Gauge className="w-3 h-3 text-[var(--muted)] ml-1" />
            {speeds.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChangeSpeed(s)}
                className={`px-1.5 py-0.5 text-[11px] font-mono rounded-[5px] transition-colors cursor-pointer ${
                  speed === s
                    ? 'bg-[var(--green)] text-[var(--ink)] dark:text-[var(--green-3)] font-bold'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onPrevStep}
            disabled={currentStepIndex === 0}
            aria-label="Bước trước"
            className="tactile-ghost w-7 h-7 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className={`h-7 px-2.5 text-[11.5px] flex items-center gap-1 cursor-pointer ${
              isPlaying ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Dừng' : 'Chạy'}</span>
          </button>

          <button
            type="button"
            onClick={onNextStep}
            disabled={currentStepIndex >= totalSteps - 1}
            aria-label="Bước tiếp theo"
            className="tactile-ghost w-7 h-7 flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Step Rail + Numbered Dots (COMPONENTS.md §3.3) */}
      <div className="relative pt-0.5">
        <div
          className="absolute top-[13px] h-[1.5px] bg-[var(--line-rail)]"
          style={{
            left: `calc(100% / ${Math.max(1, totalSteps)} / 2)`,
            right: `calc(100% / ${Math.max(1, totalSteps)} / 2)`,
          }}
        >
          <div
            className="h-full bg-[var(--ink)] dark:bg-[var(--green-3)] dts-timeline-rail-fill"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div
          className="grid relative z-10"
          style={{ gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: totalSteps }).map((_, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isDone = idx < currentStepIndex;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectStep(idx)}
                title={`Chuyển tới bước ${idx + 1}`}
                className="flex flex-col items-center gap-1 cursor-pointer group"
              >
                <span
                  className={`w-[26px] h-[26px] rounded-full font-mono text-[11px] font-bold flex items-center justify-center border-[1.4px] transition-transform ${
                    isCurrent
                      ? 'bg-[var(--green)] border-[var(--stroke-on)] text-[var(--ink)] dark:text-[var(--green-3)] scale-[1.08] shadow-[1px_1.5px_0_var(--drop)]'
                      : isDone
                        ? 'bg-[var(--green-done-bg)] border-[var(--stroke-2)] text-[var(--ink)]'
                        : 'bg-[var(--card)] border-[var(--line-input-hover)] text-[var(--muted)] group-hover:border-[var(--stroke)]'
                  }`}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Concise Step Description */}
      <p className="text-xs text-[var(--ink-2)] leading-[1.58] line-clamp-2">{stepDescription}</p>
    </div>
  );
};
