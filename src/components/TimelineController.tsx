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

  return (
    <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800/90 rounded-xl p-4 flex flex-col gap-3 shadow-sm dark:shadow-lg transition-colors">
      {/* Upper row: Progress bar and Step Indicator */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 font-mono uppercase tracking-wider">
            Step {currentStepIndex + 1} of {totalSteps}
          </span>
          <span className="text-slate-300 dark:text-slate-600">·</span>
          <h4 className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate max-w-[280px] sm:max-w-md">
            {stepTitle}
          </h4>
        </div>

        {/* Speed buttons */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/80 p-0.5 rounded-md border border-slate-200 dark:border-slate-800">
          <Gauge className="w-3 h-3 text-slate-400 dark:text-slate-500 ml-1.5" />
          {speeds.map((s) => (
            <button
              key={s}
              onClick={() => onChangeSpeed(s)}
              className={`px-2 py-0.5 text-[11px] font-mono rounded transition-colors ${
                speed === s
                  ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Step track */}
      <div className="flex items-center gap-1.5 w-full">
        {Array.from({ length: totalSteps }).map((_, idx) => {
          const isPassed = idx <= currentStepIndex;
          const isCurrent = idx === currentStepIndex;
          return (
            <button
              key={idx}
              onClick={() => onSelectStep(idx)}
              title={`Jump to step ${idx + 1}`}
              className="flex-1 h-2 rounded-full transition-all duration-200 relative group overflow-hidden"
            >
              <div
                className={`w-full h-full transition-all ${
                  isCurrent
                    ? 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.8)]'
                    : isPassed
                    ? 'bg-cyan-700/80 dark:bg-cyan-700/80'
                    : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Controls row & Description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {stepDescription}
        </p>

        <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
          <button
            onClick={onPrevStep}
            disabled={currentStepIndex === 0}
            className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:text-slate-300 dark:disabled:text-slate-600 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors"
            title="Previous step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={onTogglePlay}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Auto Play</span>
              </>
            )}
          </button>

          <button
            onClick={onNextStep}
            disabled={currentStepIndex === totalSteps - 1}
            className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:text-slate-300 dark:disabled:text-slate-600 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors"
            title="Next step"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
