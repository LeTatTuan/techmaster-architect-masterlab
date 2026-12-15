/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  onRightRailChange,
  stageCommand,
}) => {
  const scenarios = getSequenceScenariosByTopic(topicId);
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastCommandSeqRef = useRef<number>(0);

  const currentScenario = scenarios[selectedScenarioIndex] || scenarios[0];
  const messages = currentScenario.messages;
  const totalSteps = messages.length;
  const currentMessage = messages[currentStepIndex] || messages[0];

  useEffect(() => {
    setCurrentStepIndex(0);
    setIsPlaying(false);
  }, [topicId, selectedScenarioIndex]);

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

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && currentStepIndex >= totalSteps - 1) {
        setCurrentStepIndex(0);
        return true;
      }
      return !prev;
    });
  }, [currentStepIndex, totalSteps]);

  const handlePrevStep = useCallback(() => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNextStep = useCallback(() => {
    setCurrentStepIndex((prev) => {
      if (prev < totalSteps - 1) return prev + 1;
      setIsPlaying(false);
      return prev;
    });
  }, [totalSteps]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setCurrentStepIndex(0);
  }, []);

  // Consume keyboard commands from App's Single Keyboard Arbiter
  useEffect(() => {
    if (!stageCommand || stageCommand.seq === lastCommandSeqRef.current) return;
    lastCommandSeqRef.current = stageCommand.seq;
    if (stageCommand.type === 'prev_step') handlePrevStep();
    else if (stageCommand.type === 'next_step') handleNextStep();
    else if (stageCommand.type === 'replay') handleReset();
    else if (stageCommand.type === 'toggle_pause') handleTogglePlay();
  }, [stageCommand, handlePrevStep, handleNextStep, handleReset, handleTogglePlay]);

  const liftRightRail = Boolean(onRightRailChange);

  // Push Sequence Contract Inspector + Learning Goals into AppShell Unified Right Rail
  useEffect(() => {
    if (!onRightRailChange || !currentMessage) return;

    onRightRailChange({
      stepLabel: `FRAME ${currentStepIndex + 1} / ${totalSteps}`,
      chapterLabel: currentMessage.contract.protocol,
      chapterTone: currentMessage.type === 'error_trailer' ? 'red' : 'violet',
      title: `${currentMessage.stepNumber}. ${currentMessage.label}`,
      body: (
        <div className="space-y-3">
          {currentMessage.sublabel && <p>{currentMessage.sublabel}</p>}
          <SequenceContractInspector
            message={currentMessage}
            lifelines={currentScenario.lifelines}
          />
        </div>
      ),
      callout: {
        kind: currentMessage.type === 'error_trailer' ? 'warn' : 'tip',
        title: 'MỤC TIÊU KIẾN TRÚC KỊCH BẢN',
        text: currentScenario.architecturalGoal,
      },
      objectives: messages.map((m, idx) => ({
        id: m.id,
        label: `${m.stepNumber}. ${m.label}`,
        completed: idx <= currentStepIndex,
      })),
      canPrev: currentStepIndex > 0,
      canNext: currentStepIndex < totalSteps - 1,
      prevLabel: 'Frame trước',
      nextLabel:
        currentStepIndex < totalSteps - 1
          ? `Tiếp: Frame ${currentStepIndex + 2}`
          : 'Cuối kịch bản',
      onPrev: handlePrevStep,
      onNext: handleNextStep,
      showKeyboardHints: true,
    });
  }, [
    onRightRailChange,
    currentMessage,
    currentStepIndex,
    totalSteps,
    currentScenario,
    messages,
    handlePrevStep,
    handleNextStep,
  ]);

  useEffect(() => {
    if (!onRightRailChange) return;
    return () => onRightRailChange(null);
  }, [onRightRailChange]);

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Scenario Selector & Playback Control Deck */}
      <div className="tactile-card bg-[var(--paper-2)] p-4 flex flex-col gap-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="tactile-tile tactile-tile--violet">
                <Workflow className="w-4 h-4" />
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Phân Khu 3 · Sequence Diagram &amp; Service Contracts
              </span>
            </div>
            <h2 className="text-[18px] font-extrabold text-[var(--ink)] leading-[1.28]">
              {currentScenario.title}
            </h2>
          </div>

          {/* Scenario Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {scenarios.map((sc, idx) => {
              const isSelected = idx === selectedScenarioIndex;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScenarioIndex(idx)}
                  className={`px-3 py-1.5 text-xs whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                    isSelected ? 'tactile-pop' : 'tactile-ghost'
                  }`}
                >
                  <span className="font-mono text-[11px] opacity-80">#{idx + 1}</span>
                  <span>{sc.title.split('.')[1] || sc.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scenario Summary Strip */}
        <div className="tactile-callout tactile-callout--insight">
          <Sparkles className="w-4 h-4 text-[var(--ink)] shrink-0 mt-0.5" />
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-[var(--ink-2)] leading-[1.6]">
              {currentScenario.description}
            </p>
            <span className="tactile-tag tactile-tag--violet font-mono text-[10.5px] shrink-0 self-start sm:self-auto">
              {currentScenario.badge}
            </span>
          </div>
        </div>

        {/* Playback Controls & Numbered Step Dots */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-[var(--line)]">
          <div className="flex items-center gap-1.5 w-full sm:w-auto flex-wrap">
            <button
              type="button"
              onClick={handleReset}
              title="Phát lại từ bước đầu (R)"
              className="tactile-ghost w-8 h-8 flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handlePrevStep}
              disabled={currentStepIndex === 0}
              title="Bước trước (←)"
              className="tactile-ghost w-8 h-8 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className={`h-8 px-3.5 text-xs flex items-center gap-1.5 cursor-pointer ${
                isPlaying ? 'tactile-pop' : 'tactile-ghost'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Tạm dừng' : 'Chạy mô phỏng'}</span>
            </button>

            <button
              type="button"
              onClick={handleNextStep}
              disabled={currentStepIndex === totalSteps - 1}
              title="Bước tiếp theo (→)"
              className="tactile-ghost w-8 h-8 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="ml-1 flex items-center gap-1 pl-2 border-l border-[var(--line)]">
              {[0.5, 1, 2].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-0.5 rounded-[6px] text-[11px] font-mono cursor-pointer ${
                    speed === s
                      ? 'bg-[var(--green)] text-[var(--ink)] dark:text-[var(--green-3)] font-bold border border-[var(--stroke-on)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto justify-start sm:justify-end">
            {messages.map((m, idx) => {
              const isCurrent = currentStepIndex === idx;
              const isPassed = idx < currentStepIndex;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentStepIndex(idx);
                  }}
                  title={`Bước ${idx + 1}: ${m.label}`}
                  className={`w-7 h-7 rounded-full font-mono text-[11px] font-bold border-[1.3px] transition-transform cursor-pointer shrink-0 ${
                    isCurrent
                      ? 'bg-[var(--green)] border-[var(--stroke-on)] text-[var(--ink)] dark:text-[var(--green-3)] scale-105 shadow-[1px_1.5px_0_var(--drop)]'
                      : isPassed
                        ? 'bg-[var(--green-done-bg)] border-[var(--stroke-2)] text-[var(--ink)]'
                        : 'bg-[var(--card)] border-[var(--line-strong)] text-[var(--muted)] hover:border-[var(--stroke)]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Sequence Diagram Canvas (Full-width when Right Rail is lifted to AppShell) */}
      <div
        className={
          liftRightRail
            ? 'flex flex-col gap-4'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch'
        }
      >
        <div className={liftRightRail ? 'flex flex-col' : 'lg:col-span-7 flex flex-col'}>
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

        {!liftRightRail && (
          <div className="lg:col-span-5 flex flex-col">
            {currentMessage ? (
              <SequenceContractInspector
                message={currentMessage}
                lifelines={currentScenario.lifelines}
              />
            ) : (
              <div className="tactile-card p-8 text-center text-[var(--muted)]">
                Chưa có dữ liệu bước này
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Goal Footer */}
      <div className="tactile-callout tactile-callout--tip text-xs">
        <Info className="w-4 h-4 text-[var(--green-ink)] shrink-0 mt-0.5" />
        <div className="text-[var(--ink-2)] leading-[1.6]">
          <strong className="text-[var(--ink)]">Mục tiêu kiến trúc của kịch bản này: </strong>
          {currentScenario.architecturalGoal}
        </div>
      </div>
    </div>
  );
};
