/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ContentTopicId } from '../../types/architecture';
import { getSequenceScenariosByTopic } from '../../data/sequenceData';
import { InteractiveSequenceCanvas } from '../sequence/InteractiveSequenceCanvas';
import { SequenceContractInspector } from '../sequence/SequenceContractInspector';
import type { RightGuideRailProps } from '../RightGuideRail';
import type { StageKeyboardCommand } from '../../App';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Workflow,
  Sparkles,
  Info,
} from 'lucide-react';

interface SequenceContractsSectionProps {
  topicId: ContentTopicId;
  isDark: boolean;
  onRightRailChange?: (config: RightGuideRailProps | null) => void;
  stageCommand?: StageKeyboardCommand | null;
}

export const SequenceContractsSection: React.FC<SequenceContractsSectionProps> = ({
  topicId,
  isDark,
}) => {
  const scenarios = getSequenceScenariosByTopic(topicId);
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Fallback scenario
  const currentScenario = scenarios[selectedScenarioIndex] || scenarios[0];
  const messages = currentScenario.messages;
  const totalSteps = messages.length;
  const currentMessage = messages[currentStepIndex] || messages[0];

  // Reset steps when scenario or topic changes
  useEffect(() => {
    setCurrentStepIndex(0);
    setIsPlaying(false);
  }, [topicId, selectedScenarioIndex]);

  // Playback timer
  useEffect(() => {
    if (isPlaying) {
      const intervalMs = 2800 / speed;
      timerRef.current = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev >= totalSteps - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, intervalMs);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, totalSteps, speed]);

  const handleTogglePlay = () => {
    if (currentStepIndex >= totalSteps - 1) {
      setCurrentStepIndex(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const handlePrevStep = () => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextStep = () => {
    if (currentStepIndex < totalSteps - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIndex(0);
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      {/* 1. Header & Scenario Selector Deck */}
      <div className="bg-white dark:bg-[#090D18] border border-slate-200 dark:border-slate-800/80 rounded-xl p-4 sm:p-5 shadow-xs transition-colors flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                <Workflow className="w-4 h-4" />
              </span>
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                Phân Khu 3 · Sequence Diagram &amp; Service Contracts
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white">
              Tương Tác Giữa Các Thành Phần & Đặc Tả Contract Mạng
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
              Quan sát trực quan dòng dữ liệu mạng, từng frame HTTP/2, gói tin nhị phân Protobuf hoặc thông báo Push Invalidation RESP3 truyền qua các lifelines giữa các service.
            </p>
          </div>

          {/* Scenario Selector Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg overflow-x-auto max-w-full">
            {scenarios.map((sc, idx) => {
              const isSelected = idx === selectedScenarioIndex;
              return (
                <button
                  key={sc.id}
                  onClick={() => setSelectedScenarioIndex(idx)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-all duration-150 flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="font-mono text-[11px] opacity-70">#{idx + 1}</span>
                  <span>{sc.title.split('.')[1] || sc.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Current Scenario Summary Card */}
        <div className="p-3 bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/20 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {currentScenario.title}:
              </span>{' '}
              <span className="text-slate-600 dark:text-slate-300">
                {currentScenario.description}
              </span>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-mono text-[11px] shrink-0 self-start sm:self-auto font-medium">
            {currentScenario.badge}
          </span>
        </div>

        {/* Timeline Controller Deck */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
          {/* Playback Buttons */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <button
              onClick={handleReset}
              title="Reset về bước đầu"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handlePrevStep}
              disabled={currentStepIndex === 0}
              title="Bước trước"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleTogglePlay}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs ${
                isPlaying
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Tạm dừng' : 'Chạy mô phỏng'}</span>
            </button>

            <button
              onClick={handleNextStep}
              disabled={currentStepIndex === totalSteps - 1}
              title="Bước tiếp theo"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            {/* Speed Buttons */}
            <div className="ml-2 flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-2">
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono hidden sm:inline">
                Tốc độ:
              </span>
              {[0.5, 1, 2].map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                    speed === s
                      ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 font-bold border border-cyan-500/30'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          {/* Step Progress Indicators */}
          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto justify-start sm:justify-end">
            {messages.map((m, idx) => {
              const isCurrent = currentStepIndex === idx;
              const isPassed = idx < currentStepIndex;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentStepIndex(idx);
                  }}
                  title={`Bước ${idx + 1}: ${m.label}`}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-medium transition-all ${
                    isCurrent
                      ? 'bg-cyan-500 text-white font-bold shadow-xs'
                      : isPassed
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Split-Screen Cockpit Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Interactive Sequence Diagram Canvas (7 cols on Desktop) */}
        <div className="lg:col-span-7 flex flex-col">
          <InteractiveSequenceCanvas
            scenario={currentScenario}
            currentStepIndex={currentStepIndex}
            onSelectStep={(idx) => {
              setIsPlaying(false);
              setCurrentStepIndex(idx);
            }}
            isPlaying={isPlaying}
            isDark={isDark}
          />
        </div>

        {/* Right Column: Deep Service Contract & Wire Inspector (5 cols on Desktop) */}
        <div className="lg:col-span-5 flex flex-col">
          {currentMessage ? (
            <SequenceContractInspector
              message={currentMessage}
              lifelines={currentScenario.lifelines}
            />
          ) : (
            <div className="p-8 text-center text-slate-400 bg-white dark:bg-[#090D18] rounded-xl border border-slate-200 dark:border-slate-800">
              Chưa có dữ liệu bước này
            </div>
          )}
        </div>
      </div>

      {/* 3. Architectural Takeaway Footer Card */}
      <div className="p-4 bg-slate-100/80 dark:bg-[#090D18] border border-slate-200 dark:border-slate-800/80 rounded-xl flex items-start gap-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        <Info className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-900 dark:text-white">
            Mục tiêu kiến trúc của kịch bản này:
          </span>{' '}
          {currentScenario.architecturalGoal}
        </div>
      </div>
    </div>
  );
};
