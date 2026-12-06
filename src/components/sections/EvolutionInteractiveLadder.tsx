/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive Causal Evolution Stepper + Whiteboard Fault Simulator Workbench.
 * Lets learners step through GĐ 0 → GĐ 5, trigger typical production faults,
 * observe 4-beat event timelines (with optional Auto-Play), and jump straight
 * to the next evolutionary stage that fixes each failure mode.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { EvolutionStageItem } from '../../types/architecture';
import { SketchIcon } from '../icons/SketchArchIcons';
import {
  ArrowRight,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Compass,
  Zap,
  Sparkles,
} from 'lucide-react';

interface EvolutionInteractiveLadderProps {
  stages: EvolutionStageItem[];
  /** Only show these stage codes (e.g. ['GĐ 1', 'GĐ 2']); every stage when omitted. */
  visibleStageCodes?: string[];
  /** Open this scenario on mount instead of the first scenario of the first stage. */
  initialScenarioId?: string;
  /** Slide layout: hides the causal explanation column and shrinks the stage stepper. */
  compact?: boolean;
}

function findScenarioPosition(stages: EvolutionStageItem[], scenarioId?: string) {
  if (!scenarioId) return null;
  for (let stageIdx = 0; stageIdx < stages.length; stageIdx++) {
    const scenarioIdx = stages[stageIdx].scenarios.findIndex((sc) => sc.id === scenarioId);
    if (scenarioIdx >= 0) return { stageIdx, scenarioIdx };
  }
  return null;
}

const WHITEBOARD_SURFACE =
  'bg-slate-50/90 dark:bg-[#070B14] bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]';

export const EvolutionInteractiveLadder: React.FC<EvolutionInteractiveLadderProps> = ({
  stages: allStages,
  visibleStageCodes,
  initialScenarioId,
  compact = false,
}) => {
  const stages = useMemo(
    () =>
      visibleStageCodes
        ? allStages.filter((st) => visibleStageCodes.includes(st.stageCode))
        : allStages,
    [allStages, visibleStageCodes]
  );
  const [stageIdx, setStageIdx] = useState<number>(0);
  const [scenarioIdx, setScenarioIdx] = useState<number>(0);
  const [activeBeatIdx, setActiveBeatIdx] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);

  // Start at the requested scenario, otherwise at the first stage so the story flows chronologically
  useEffect(() => {
    const position = findScenarioPosition(stages, initialScenarioId);
    setStageIdx(position?.stageIdx ?? 0);
    setScenarioIdx(position?.scenarioIdx ?? 0);
    setActiveBeatIdx(0);
    setIsAutoPlaying(false);
  }, [stages, initialScenarioId]);

  const activeStage = stages[stageIdx] || stages[0];
  const activeScenario = activeStage?.scenarios[scenarioIdx] || activeStage?.scenarios[0];
  const timeline = activeScenario?.timeline || [];
  const activeBeat = timeline[activeBeatIdx] || timeline[timeline.length - 1];

  // Auto-play step-by-step beats (t1 -> t2 -> t3 -> t4)
  useEffect(() => {
    if (!isAutoPlaying || timeline.length === 0) return;
    const timer = setInterval(() => {
      setActiveBeatIdx((prev) => {
        if (prev >= timeline.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1150);
    return () => clearInterval(timer);
  }, [isAutoPlaying, timeline.length]);

  if (!activeStage || !activeScenario) return null;

  const handleSelectStage = (nextIdx: number) => {
    const safeIdx = Math.max(0, Math.min(stages.length - 1, nextIdx));
    const targetStage = stages[safeIdx];
    // Prefer first fault scenario on stages 1-4 so learner immediately sees the motivating failure, or index 0
    const defaultFaultIdx = targetStage.scenarios.findIndex((s) => s.kind === 'fault');
    const chosenScenarioIdx =
      safeIdx === 0 ? 0 : defaultFaultIdx >= 0 ? defaultFaultIdx : 0;

    setStageIdx(safeIdx);
    setScenarioIdx(chosenScenarioIdx);
    setActiveBeatIdx(
      Math.max(0, (targetStage.scenarios[chosenScenarioIdx]?.timeline.length ?? 1) - 1)
    );
    setIsAutoPlaying(false);
  };

  const handleSelectScenario = (nextScenarioIdx: number) => {
    setScenarioIdx(nextScenarioIdx);
    setActiveBeatIdx(0);
    setIsAutoPlaying(true);
  };

  const handleTogglePlay = () => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
    } else {
      if (activeBeatIdx >= timeline.length - 1) {
        setActiveBeatIdx(0);
      }
      setIsAutoPlaying(true);
    }
  };

  const handleResetBeats = () => {
    setIsAutoPlaying(false);
    setActiveBeatIdx(0);
  };

  const nextStage = stageIdx < stages.length - 1 ? stages[stageIdx + 1] : null;

  const renderSimulator = () => (
    <div
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between shadow-sm ${WHITEBOARD_SURFACE}`}
    >
      {/* Simulator Top Controls Bar */}
      <div className="px-4 py-3 bg-white/95 dark:bg-[#0B101D]/95 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {activeStage.scenarios.map((sc, idx) => {
            const isSelected = idx === scenarioIdx;
            const isFault = sc.kind === 'fault';
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isSelected
                    ? isFault
                      ? activeStage.isTargetArchitecture
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-rose-600 text-white border-rose-600'
                      : 'bg-cyan-600 text-white border-cyan-600'
                    : isFault
                    ? 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800/70 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isFault && <Zap className="w-3.5 h-3.5 shrink-0" />}
                <span>{sc.label}</span>
              </button>
            );
          })}
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            {isAutoPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Tạm dừng</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Tự chạy</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleResetBeats}
            aria-label="Chạy lại từ nhịp đầu tiên"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Whiteboard Canvas */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        {/* Sketch Node Flow Cards */}
        <div
          className={`grid grid-cols-1 gap-3 items-stretch ${
            activeScenario.nodes.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
          }`}
        >
          {activeScenario.nodes.map((node) => {
            const isNodeActiveNow = activeBeat?.activeNodeIds.includes(node.id);
            const toneClasses =
              node.status === 'error'
                ? isNodeActiveNow
                  ? 'border-rose-500 dark:border-rose-400 bg-rose-50/75 dark:bg-rose-950/35 ring-2 ring-rose-500/20'
                  : 'border-rose-300/80 dark:border-rose-900/60 bg-white/95 dark:bg-[#0B101D]/95'
                : node.status === 'warning'
                ? isNodeActiveNow
                  ? 'border-amber-500 dark:border-amber-400 bg-amber-50/75 dark:bg-amber-950/30 ring-2 ring-amber-500/20'
                  : 'border-amber-300/80 dark:border-amber-900/50 bg-white/95 dark:bg-[#0B101D]/95'
                : node.status === 'success'
                ? isNodeActiveNow
                  ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20'
                  : 'border-emerald-300/70 dark:border-emerald-900/50 bg-white/95 dark:bg-[#0B101D]/95'
                : isNodeActiveNow
                ? 'border-cyan-500 dark:border-cyan-400 bg-cyan-50/70 dark:bg-cyan-950/30 ring-2 ring-cyan-500/20'
                : 'border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B101D]/95';

            const iconColor =
              node.status === 'error'
                ? 'text-rose-600 dark:text-rose-400'
                : node.status === 'warning'
                ? 'text-amber-700 dark:text-amber-400'
                : node.status === 'success'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-cyan-700 dark:text-cyan-400';

            return (
              <div
                key={node.id}
                className={`rounded-xl p-3.5 border transition-all duration-200 flex flex-col justify-between gap-2.5 ${toneClasses}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={iconColor}>
                    <SketchIcon name={node.icon} size={30} />
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold tracking-tight ${iconColor}`}
                  >
                    {node.badgeText}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {node.title}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                    {node.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive 4-Beat Event Timeline (t1 → t2 → t3 → t4) */}
        <div className="rounded-xl bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>Diễn biến sự cố theo từng nhịp (bấm để soi từng bước)</span>
            <span className="tabular-nums font-semibold text-cyan-700 dark:text-cyan-400">
              Nhịp {activeBeatIdx + 1} / {timeline.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {timeline.map((beat, bIdx) => {
              const isCurrent = bIdx === activeBeatIdx;
              const isPassed = bIdx < activeBeatIdx;
              const beatTone =
                beat.severity === 'error'
                  ? isCurrent
                    ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/35 text-rose-900 dark:text-rose-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-rose-300 dark:hover:border-rose-800'
                  : beat.severity === 'warning'
                  ? isCurrent
                    ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-300 dark:hover:border-amber-800'
                  : beat.severity === 'success'
                  ? isCurrent
                    ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-300 dark:hover:border-emerald-800'
                  : isCurrent
                  ? 'border-cyan-500 bg-cyan-50/80 dark:bg-cyan-950/30 text-cyan-900 dark:text-cyan-200'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-300 dark:hover:border-cyan-800';

              return (
                <button
                  key={beat.timeTag}
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setActiveBeatIdx(bIdx);
                  }}
                  className={`text-left rounded-lg p-2.5 border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${beatTone} ${
                    !isCurrent && !isPassed ? 'opacity-70' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10.5px] font-mono mb-0.5">
                    <span className="font-bold uppercase tabular-nums">{beat.timeTag}</span>
                    <span className="text-[10px]">
                      {beat.severity === 'error'
                        ? 'LỖI'
                        : beat.severity === 'warning'
                        ? 'CẢNH BÁO'
                        : beat.severity === 'success'
                        ? 'AN TOÀN'
                        : 'BƯỚC'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold leading-snug line-clamp-2">
                    {beat.label}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Beat Detail Callout */}
          {activeBeat && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-2">
              <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 shrink-0 uppercase">
                [{activeBeat.timeTag}]
              </span>
              <span>{activeBeat.detail}</span>
            </div>
          )}
        </div>

        {/* Scenario Summary + Live Telemetry Strip */}
        <div className="space-y-2.5">
          <div
            className={`rounded-lg px-3.5 py-2.5 border text-xs leading-relaxed ${
              activeScenario.kind === 'fault' && !activeStage.isTargetArchitecture
                ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200'
                : activeStage.isTargetArchitecture
                ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
                : 'bg-white/95 dark:bg-[#0B101D]/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {activeScenario.summary}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {activeScenario.metrics.map((metric, mIdx) => {
              const valColor =
                metric.tone === 'bad'
                  ? 'text-rose-600 dark:text-rose-400'
                  : metric.tone === 'warn'
                  ? 'text-amber-700 dark:text-amber-300'
                  : metric.tone === 'good'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-800 dark:text-slate-200';
              return (
                <div
                  key={mIdx}
                  className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800"
                >
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {metric.label}
                  </span>
                  <span
                    className={`text-xs font-mono font-bold tabular-nums mt-0.5 block truncate ${valColor}`}
                  >
                    {metric.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  if (compact) {
    return (
      <div className="flex flex-col gap-3">
        {stages.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {stages.map((st, idx) => {
              const isSelected = idx === stageIdx;
              return (
                <button
                  key={st.stageCode}
                  type="button"
                  onClick={() => handleSelectStage(idx)}
                  aria-current={isSelected ? 'step' : undefined}
                  className={`px-3 py-1.5 rounded-lg text-xs border transition-colors inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    isSelected
                      ? 'bg-cyan-50 dark:bg-cyan-950/40 border-cyan-500 dark:border-cyan-400 text-cyan-900 dark:text-cyan-100'
                      : 'bg-slate-50 dark:bg-[#0F1627] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span className="font-mono font-bold">{st.stageCode}</span>
                  <span className="font-semibold">{st.shortTitle}</span>
                </button>
              );
            })}
          </div>
        )}
        {renderSimulator()}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1: Causal Evolution Chain Stepper (GĐ 0 → GĐ 5) */}
      <div className="rounded-2xl bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
            Chuỗi Tiến Hóa Nhân Quả ({stages.length} Giai Đoạn · Lỗi bước trước tạo ra bước sau)
          </span>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Đang xem: {activeStage.stageCode} / GĐ {stages.length - 1}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {stages.map((st, idx) => {
            const isSelected = idx === stageIdx;
            const isTarget = Boolean(st.isTargetArchitecture);
            return (
              <button
                key={st.stageCode}
                type="button"
                onClick={() => handleSelectStage(idx)}
                aria-current={isSelected ? 'step' : undefined}
                className={`text-left rounded-xl p-3 border transition-colors flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isSelected
                    ? isTarget
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-500 dark:border-emerald-400 shadow-sm'
                      : 'bg-cyan-50/90 dark:bg-cyan-950/35 border-cyan-500 dark:border-cyan-400 shadow-sm'
                    : 'bg-slate-50/75 dark:bg-[#0F1627] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
                    <span
                      className={`font-bold tabular-nums ${
                        isTarget
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : isSelected
                          ? 'text-cyan-700 dark:text-cyan-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {st.stageCode}
                    </span>
                    {idx < stages.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                    )}
                    {isTarget && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1 leading-snug">
                    {st.shortTitle}
                  </p>
                </div>

                <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800/80 text-[10.5px] font-mono leading-tight">
                  <span
                    className={
                      isTarget
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-rose-700 dark:text-rose-400'
                    }
                  >
                    {isTarget ? '✓ ' : '⚡ '}
                    {st.evolutionTriggerLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: 2-Column Stage Workbench (Causal Explanation + Interactive Whiteboard Simulator) */}
      <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-5 items-stretch">
        {/* Left Column: Stage Causal Breakdown */}
        <div className="rounded-2xl bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 shadow-sm">
          <div className="space-y-4">
            {/* Stage Header */}
            <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono">
                <span
                  className={`font-bold ${
                    activeStage.isTargetArchitecture
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-cyan-700 dark:text-cyan-400'
                  }`}
                >
                  {activeStage.stageCode}
                </span>
                {activeStage.decisionRefs && activeStage.decisionRefs.length > 0 && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {activeStage.decisionRefs.join(' · ')}
                    </span>
                  </>
                )}
              </div>
              <h4 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 mt-1 leading-snug">
                {activeStage.fullTitle}
              </h4>
            </div>

            {/* 1. Architecture Summary */}
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 block">
                1. Kiến trúc ở giai đoạn này
              </span>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeStage.architectureSummary}
              </p>
            </div>

            {/* 2. Critical Issue */}
            <div
              className={`rounded-xl p-3.5 border space-y-1 ${
                activeStage.isTargetArchitecture
                  ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40'
                  : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40'
              }`}
            >
              <div
                className={`flex items-center gap-1.5 text-[11px] font-mono font-semibold ${
                  activeStage.isTargetArchitecture
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {activeStage.isTargetArchitecture
                    ? '2. Đánh đổi còn lại'
                    : '2. Issue chí mạng phát sinh'}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {activeStage.typicalIssueTitle}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeStage.typicalIssueDetail}
              </p>
            </div>

            {/* 3. Next Evolution Driver */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-cyan-700 dark:text-cyan-400">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {nextStage
                    ? `3. Vì sao phải tiến hóa sang ${nextStage.stageCode}?`
                    : '3. Ý nghĩa của Baseline Production'}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeStage.nextEvolutionDriver}
              </p>
            </div>

            {/* Optional Next Horizon (e.g., CDC / Debezium WAL on GĐ 5) */}
            {activeStage.optionalNextHorizon && (
              <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-violet-700 dark:text-violet-400">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{activeStage.optionalNextHorizon.title}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {activeStage.optionalNextHorizon.detail}
                </p>
              </div>
            )}
          </div>

          {/* Bottom Causal Jump Action */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            {stageIdx > 0 ? (
              <button
                type="button"
                onClick={() => handleSelectStage(stageIdx - 1)}
                className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                ← Quay lại {stages[stageIdx - 1].stageCode}
              </button>
            ) : (
              <span className="text-[11px] font-mono text-slate-400">Điểm xuất phát</span>
            )}

            {nextStage ? (
              <button
                type="button"
                onClick={() => handleSelectStage(stageIdx + 1)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-cyan-500 dark:hover:bg-cyan-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                <span>Khắc phục ở {nextStage.stageCode}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectStage(1)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>So lại GĐ 1 (Dual-Write)</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Interactive Whiteboard Fault Simulator */}
        {renderSimulator()}
      </div>
    </div>
  );
};
