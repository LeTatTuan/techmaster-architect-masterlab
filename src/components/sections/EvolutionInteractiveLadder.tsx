/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Upgraded Interactive Causal Evolution Workbench (GĐ 0 → GĐ 5) modeled after designed-to-scale:
 *   - Left: True Isometric 2:1 Stage + Top-Left HUD Chips (3px semantic bar + flash) +
 *     Stage Tools (Replay R / Pause Space / Fullscreen) + Click-to-Inspect Node Card +
 *     Packet Legend + Horizontal Evolution Scale Rail (GĐ 0 → GĐ 5).
 *   - Right (Full mode): Complementary Guide Rail with Chapter Pill, 4-Beat Interactive Timeline,
 *     Callout Box (Watch Out / Key Idea), WHAT CHANGED diff list, and Back/Next navigation.
 *   - Compact mode (inside Slides 04, 05, 06 demos): Clean single-column Isometric 2.5D workbench.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EvolutionStageItem } from '../../types/architecture';
import type { RightGuideRailProps } from '../RightGuideRail';
import type { StageKeyboardCommand } from '../../App';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import { getTalkDiagramPalette } from '../slides/talk-diagram-palette';
import {
  IsoHudStrip,
  IsoPacketLegend,
  IsoPlaybackControls,
} from '../slides/isometric-svg-primitives';
import { EvolutionIsometricCanvas } from '../slides/evolution-isometric-canvas';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Info,
  Pause,
  Play,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';

interface EvolutionInteractiveLadderProps {
  stages: EvolutionStageItem[];
  /** Only show these stage codes (e.g. ['GĐ 1', 'GĐ 2']); every stage when omitted. */
  visibleStageCodes?: string[];
  /** Open this scenario on mount instead of the first scenario of the first stage. */
  initialScenarioId?: string;
  /** Slide layout: hides the right guide rail and shrinks the stage stepper. */
  compact?: boolean;
  /** When supplied in full Learn mode, lifts the right guide rail into the AppShell 3rd column. */
  onRightRailChange?: (config: RightGuideRailProps | null) => void;
  /** Keyboard command routed from App's Single Keyboard Arbiter. */
  stageCommand?: StageKeyboardCommand | null;
}

function findScenarioPosition(stages: EvolutionStageItem[], scenarioId?: string) {
  if (!scenarioId) return null;
  for (let stageIdx = 0; stageIdx < stages.length; stageIdx++) {
    const scenarioIdx = stages[stageIdx].scenarios.findIndex((sc) => sc.id === scenarioId);
    if (scenarioIdx >= 0) return { stageIdx, scenarioIdx };
  }
  return null;
}

function useDocumentDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return (
      document.documentElement.classList.contains('dark') ||
      document.documentElement.dataset.theme === 'dark'
    );
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => {
      setIsDark(
        document.documentElement.classList.contains('dark') ||
          document.documentElement.dataset.theme === 'dark'
      );
    };
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

interface StageDiffItem {
  kind: 'add' | 'mod' | 'del';
  text: string;
}

function getStageDiffs(stage: EvolutionStageItem): StageDiffItem[] {
  switch (stage.stageNumber) {
    case 0:
      return [
        { kind: 'add', text: '1 PostgreSQL chung → local ACID BEGIN..COMMIT' },
        { kind: 'mod', text: 'Không cần Message Broker hay bảng Outbox' },
      ];
    case 1:
      return [
        { kind: 'add', text: 'Tách Order DB & Inventory DB + thêm Message Broker' },
        { kind: 'del', text: 'Mất ranh giới local ACID giữa 2 hệ thống độc lập' },
      ];
    case 2:
      return [
        { kind: 'mod', text: 'Đưa nats.publish() vào bên trong DB transaction' },
        { kind: 'del', text: 'Giữ DB connection chờ mạng → cạn pool & vẫn Phantom' },
      ];
    case 3:
      return [
        { kind: 'add', text: 'Thêm bảng outbox_events ghi chung 1 ACID TX với orders' },
        { kind: 'add', text: 'Tách Network I/O sang background Polling Worker' },
        { kind: 'mod', text: 'Chưa có SKIP LOCKED / Fencing nên scale bị race' },
      ];
    case 4:
      return [
        { kind: 'add', text: 'Nâng Publisher: FOR UPDATE SKIP LOCKED + Lease 30s + Fencing' },
        { kind: 'del', text: 'Còn thiếu Consumer Inbox (processed_events) & Quarantine' },
      ];
    case 5:
      return [
        { kind: 'add', text: 'Consumer Inbox (90d) chặn trừ kép khi crash / replay' },
        { kind: 'add', text: 'Durable Quarantine trước msg.term() + Per-Aggregate lanes' },
        { kind: 'add', text: 'Dọn bảng bằng DETACH / DROP PARTITION (O(1))' },
      ];
    default:
      return [{ kind: 'mod', text: stage.evolutionTriggerLabel }];
  }
}

function getChapterBadge(stage: EvolutionStageItem): { label: string; className: string } {
  if (stage.isTargetArchitecture) {
    return { label: 'PRODUCTION', className: 'tactile-tag tactile-tag--mint' };
  }
  if (stage.stageNumber === 0) {
    return { label: 'BASELINE', className: 'tactile-tag tactile-tag--blue' };
  }
  if (stage.stageNumber <= 2) {
    return { label: 'PROBLEM', className: 'tactile-tag tactile-tag--red' };
  }
  return { label: 'EVOLVING', className: 'tactile-tag tactile-tag--sand' };
}

export const EvolutionInteractiveLadder: React.FC<EvolutionInteractiveLadderProps> = ({
  stages: allStages,
  visibleStageCodes,
  initialScenarioId,
  compact = false,
  onRightRailChange,
  stageCommand,
}) => {
  const stages = useMemo(
    () =>
      visibleStageCodes
        ? allStages.filter((st) => visibleStageCodes.includes(st.stageCode))
        : allStages,
    [allStages, visibleStageCodes]
  );

  const svgRef = useRef<SVGSVGElement | null>(null);
  const isDark = useDocumentDarkMode();
  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);

  const [stageIdx, setStageIdx] = useState<number>(0);
  const [scenarioIdx, setScenarioIdx] = useState<number>(0);
  const [activeBeatIdx, setActiveBeatIdx] = useState<number | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [isPacketPaused, setIsPacketPaused] = useState<boolean>(false);
  const [replayTick, setReplayTick] = useState<number>(0);
  const [focusLens, setFocusLens] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const position = findScenarioPosition(stages, initialScenarioId);
    setStageIdx(position?.stageIdx ?? 0);
    setScenarioIdx(position?.scenarioIdx ?? 0);
    setActiveBeatIdx(null);
    setSelectedNodeId(null);
    setIsAutoPlaying(false);
    setIsPacketPaused(false);
    setReplayTick((t) => t + 1);
  }, [stages, initialScenarioId]);

  const activeStage = stages[stageIdx] || stages[0];
  const activeScenario = activeStage?.scenarios[scenarioIdx] || activeStage?.scenarios[0];
  const timeline = activeScenario?.timeline || [];
  const activeBeat = activeBeatIdx !== null ? timeline[activeBeatIdx] ?? null : null;
  const inspectedNode =
    selectedNodeId ? activeScenario?.nodes.find((n) => n.id === selectedNodeId) ?? null : null;

  useEffect(() => {
    if (!isAutoPlaying || timeline.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveBeatIdx((prev) => {
        if (prev === null) return 0;
        if (prev >= timeline.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1350);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, timeline.length]);

  const handleSelectStage = useCallback(
    (nextIdx: number) => {
      const safeIdx = Math.max(0, Math.min(stages.length - 1, nextIdx));
      const targetStage = stages[safeIdx];
      if (!targetStage) return;
      const defaultFaultIdx = targetStage.scenarios.findIndex((s) => s.kind === 'fault');
      const chosenScenarioIdx = safeIdx === 0 ? 0 : defaultFaultIdx >= 0 ? defaultFaultIdx : 0;

      setStageIdx(safeIdx);
      setScenarioIdx(chosenScenarioIdx);
      setActiveBeatIdx(null);
      setSelectedNodeId(null);
      setIsAutoPlaying(false);
      setIsPacketPaused(false);
      setReplayTick((t) => t + 1);
    },
    [stages]
  );

  const handleSelectScenario = (nextScenarioIdx: number) => {
    setScenarioIdx(nextScenarioIdx);
    setActiveBeatIdx(0);
    setSelectedNodeId(null);
    setIsAutoPlaying(true);
    setIsPacketPaused(false);
    setReplayTick((t) => t + 1);
  };

  const handleReplay = useCallback(() => {
    setIsPacketPaused(false);
    setActiveBeatIdx(0);
    setIsAutoPlaying(true);
    setReplayTick((t) => t + 1);
  }, []);

  const handleTogglePause = useCallback(() => {
    if (isAutoPlaying || !isPacketPaused) {
      setIsAutoPlaying(false);
      setIsPacketPaused(true);
    } else {
      setIsPacketPaused(false);
      if (activeBeatIdx === null || activeBeatIdx >= timeline.length - 1) {
        setActiveBeatIdx(0);
      }
      setIsAutoPlaying(true);
    }
  }, [isAutoPlaying, isPacketPaused, activeBeatIdx, timeline.length]);

  // Handle keyboard commands routed from App's Single Keyboard Arbiter
  const lastCommandSeqRef = useRef<number>(0);
  useEffect(() => {
    if (compact || !stageCommand || stageCommand.seq === lastCommandSeqRef.current) return;
    lastCommandSeqRef.current = stageCommand.seq;
    if (stageCommand.type === 'prev_step' && stageIdx > 0) {
      handleSelectStage(stageIdx - 1);
    } else if (stageCommand.type === 'next_step' && stageIdx < stages.length - 1) {
      handleSelectStage(stageIdx + 1);
    } else if (stageCommand.type === 'replay') {
      handleReplay();
    } else if (stageCommand.type === 'toggle_pause') {
      handleTogglePause();
    }
  }, [compact, stageCommand, stageIdx, stages.length, handleSelectStage, handleReplay, handleTogglePause]);

  // Local keyboard listener only for Esc fullscreen exit (and standalone fallback if no App arbiter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        setIsFullscreen(false);
        return;
      }

      // When App's Single Keyboard Arbiter is connected (onRightRailChange present), avoid double-handling
      if (!compact && onRightRailChange) return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReplay();
      } else if (e.code === 'Space' && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        handleTogglePause();
      } else if (!compact && e.key === 'ArrowRight') {
        if (stageIdx < stages.length - 1) {
          e.preventDefault();
          handleSelectStage(stageIdx + 1);
        }
      } else if (!compact && e.key === 'ArrowLeft') {
        if (stageIdx > 0) {
          e.preventDefault();
          handleSelectStage(stageIdx - 1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, compact, onRightRailChange, stageIdx, stages.length, handleReplay, handleTogglePause, handleSelectStage]);

  // Lift Right Guide Rail into AppShell 3rd column when in full Learn mode
  useEffect(() => {
    if (compact || !onRightRailChange || !activeStage || !activeScenario) return;
    const isTarget = Boolean(activeStage.isTargetArchitecture);
    const nextSt = stageIdx < stages.length - 1 ? stages[stageIdx + 1] : null;
    const stageDiffs = getStageDiffs(activeStage);

    onRightRailChange({
      stepLabel: `GIAI ĐOẠN ${stageIdx + 1} / ${stages.length}`,
      chapterLabel: isTarget ? 'SOLUTION' : stageIdx === 0 ? 'BASELINE' : 'PROBLEM',
      chapterTone: isTarget ? 'green' : stageIdx === 0 ? 'sand' : 'red',
      title: activeStage.fullTitle,
      body: (
        <div className="space-y-3">
          <p>{activeStage.architectureSummary}</p>
          <div className="rounded-[10px] border border-[var(--line)] bg-[var(--card)] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-[0.06em] text-[var(--muted)]">
                Diễn biến 4 nhịp (t1 → t4)
              </span>
              <button
                type="button"
                onClick={handleTogglePause}
                className="tactile-ghost px-2 py-0.5 text-[11px] inline-flex items-center gap-1 cursor-pointer"
              >
                {isAutoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{isAutoPlaying ? 'Dừng' : 'Tự chạy'}</span>
              </button>
            </div>
            <div className="space-y-1">
              {timeline.map((beat, idx) => {
                const isActiveBeat = activeBeatIdx === idx;
                return (
                  <button
                    key={`${beat.timeTag}-${idx}`}
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setActiveBeatIdx(idx);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-[8px] border text-[12px] transition-colors cursor-pointer ${
                      isActiveBeat
                        ? 'bg-[var(--surface-selected)] border-[var(--stroke-on)] text-[var(--ink)]'
                        : 'bg-transparent border-transparent hover:bg-[var(--surface-hover)] text-[var(--ink-2)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="font-mono text-[10.5px] text-[var(--muted)]">{beat.timeTag}</span>
                      <span className="truncate">{beat.label}</span>
                    </div>
                    <p className="text-[11.5px] text-[var(--muted)] leading-[1.48] mt-0.5">
                      {beat.detail}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ),
      callout: {
        kind: isTarget ? 'tip' : 'warn',
        title: isTarget ? 'KEY IDEA · BASELINE ĐẠT CHUẨN' : `WATCH OUT · ${activeStage.typicalIssueTitle}`,
        text: activeStage.typicalIssueDetail,
      },
      changes: stageDiffs,
      objectives: stages.map((st, idx) => ({
        id: st.stageCode,
        label: `${st.stageCode} · ${st.shortTitle}`,
        completed: idx <= stageIdx,
      })),
      canPrev: stageIdx > 0,
      canNext: stageIdx < stages.length - 1,
      prevLabel: 'Lùi',
      nextLabel: nextSt ? `Tiếp: ${nextSt.stageCode}` : 'Hoàn tất GĐ 5',
      onPrev: () => handleSelectStage(stageIdx - 1),
      onNext: () => handleSelectStage(stageIdx + 1),
      showKeyboardHints: true,
    });
  }, [
    compact,
    onRightRailChange,
    activeStage,
    activeScenario,
    stageIdx,
    stages,
    timeline,
    activeBeatIdx,
    isAutoPlaying,
    handleTogglePause,
    handleSelectStage,
  ]);

  useEffect(() => {
    if (compact || !onRightRailChange) return;
    return () => onRightRailChange(null);
  }, [compact, onRightRailChange]);

  if (!activeStage || !activeScenario) return null;

  const isTargetHealthy = Boolean(activeStage.isTargetArchitecture);
  const nextStage = stageIdx < stages.length - 1 ? stages[stageIdx + 1] : null;
  const prevStage = stageIdx > 0 ? stages[stageIdx - 1] : null;
  const railPercent = stages.length > 1 ? (stageIdx / (stages.length - 1)) * 100 : 100;
  const chapter = getChapterBadge(activeStage);
  const diffs = getStageDiffs(activeStage);

  const inspectedRelatedBeats = inspectedNode
    ? timeline.filter((b) => b.activeNodeIds.includes(inspectedNode.id))
    : [];

  const renderStageCard = () => (
    <div
      className={`tactile-card rounded-2xl border border-[var(--line-strong,#c6bbac)] dark:border-[var(--line-strong,#343740)] bg-[var(--stage-bg,#faf3e9)] dark:bg-[var(--stage-bg,#0e1015)] p-3.5 sm:p-4 flex flex-col gap-3 transition-all ${
        isFullscreen ? 'dts-stage-full overflow-y-auto' : ''
      }`}
    >
      {/* Top Row: Scenario Tabs + Replay / Pause / Fullscreen Tools */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {activeStage.scenarios.map((sc, idx) => {
            const isSelected = idx === scenarioIdx;
            const isFault = sc.kind === 'fault';
            return (
              <button
                key={sc.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectScenario(idx)}
                className={`px-2.5 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                  isSelected ? 'tactile-pop' : 'tactile-ghost'
                }`}
              >
                {isFault ? (
                  <Zap
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isTargetHealthy ? 'text-[var(--green-ink,#2f8a43)]' : 'text-[var(--red-danger,#c0392b)]'
                    }`}
                  />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[var(--green-ink,#2f8a43)]" />
                )}
                <span>{sc.label}</span>
              </button>
            );
          })}
        </div>

        <IsoPlaybackControls
          isPaused={isPacketPaused}
          onReplay={handleReplay}
          onTogglePause={handleTogglePause}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen((f) => !f)}
        />
      </div>

      {/* Metrics HUD Strip (3px left semantic bar + flash on change) */}
      <IsoHudStrip
        metrics={activeScenario.metrics}
        changeKey={`${activeStage.stageCode}-${activeScenario.id}`}
        compact={compact}
      />

      {/* True Isometric 2:1 Interactive Stage */}
      <DiagramViewport
        title={`${activeStage.stageCode} · ${activeStage.shortTitle}`}
        subtitle={activeScenario.label}
        exportSlug={`evo-iso-${activeStage.stageNumber}-${activeScenario.id}`}
        isDark={isDark}
        focusLens={focusLens}
        onToggleFocusLens={() => setFocusLens((v) => !v)}
        svgRef={svgRef}
        minHeightClass={compact ? 'min-h-[210px]' : 'min-h-[260px]'}
        footerLeft="Bấm trực tiếp từng khối 2.5D để soi vai trò · Cuộn Ctrl+Wheel để zoom"
        footerRight={activeBeat ? `${activeBeat.timeTag} · ${activeBeat.label}` : activeStage.evolutionTriggerLabel}
      >
        <EvolutionIsometricCanvas
          svgRef={svgRef}
          idPrefix={`ladder-${compact ? 'c' : 'f'}`}
          stage={activeStage}
          scenario={activeScenario}
          activeBeat={activeBeat}
          activeBeatIdx={activeBeatIdx}
          selectedNodeId={selectedNodeId}
          onSelectNode={setSelectedNodeId}
          palette={palette}
          isDark={isDark}
          isPaused={isPacketPaused}
          isPlaying={isAutoPlaying}
          replayTick={replayTick}
          focusLens={focusLens}
          maxHeightStyle={
            isFullscreen
              ? 'calc(100vh - 280px)'
              : compact
              ? 'max(200px, calc(100vh - 460px))'
              : '320px'
          }
        />
      </DiagramViewport>

      {/* Node Inspector Card (.bp-part style, revealed on clicking any Isometric node) */}
      {inspectedNode && (
        <div className="rounded-xl px-3.5 py-2.5 bg-[var(--green-tile,#e8efd9)] dark:bg-[var(--green-tile,#13231a)] border border-[var(--green-tile-line,#c9d6b3)] dark:border-[var(--green-tile-line,#2c5334)] flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tactile-tag tactile-tag--mint font-mono text-[10px] uppercase">
                INSPECT · {inspectedNode.badgeText}
              </span>
              <span className="text-[13px] font-extrabold text-[var(--ink,#1d1b18)] dark:text-[var(--ink,#f2f3f5)]">
                {inspectedNode.title}
              </span>
              <span className="text-xs text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)]">
                — {inspectedNode.subtitle}
              </span>
            </div>
            {inspectedRelatedBeats.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {inspectedRelatedBeats.map((beat) => {
                  const beatIndex = timeline.findIndex((b) => b.timeTag === beat.timeTag);
                  return (
                    <button
                      key={beat.timeTag}
                      type="button"
                      onClick={() => {
                        setIsAutoPlaying(false);
                        setActiveBeatIdx(beatIndex);
                      }}
                      className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--surface-elevated,#fbf7f1)] dark:bg-[var(--surface-elevated,#16181e)] border border-[var(--line-strong,#c6bbac)] dark:border-[var(--line-strong,#343740)] text-[var(--ink,#1d1b18)] dark:text-[var(--ink,#f2f3f5)] hover:border-[var(--stroke-on,#1d1b18)] cursor-pointer"
                    >
                      ▶ {beat.timeTag}: {beat.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelectedNodeId(null)}
            aria-label="Đóng bảng soi khối"
            className="tactile-ghost p-1 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bottom Packet Legend + Compact 4-Beat Strip (when compact) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <IsoPacketLegend isDark={isDark} />
        <span className="text-[11px] font-mono text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)] hidden sm:inline">
          Click node để soi · <kbd className="tactile-kbd">R</kbd> replay · <kbd className="tactile-kbd">Space</kbd> pause
        </span>
      </div>

      {compact && (
        <div className="space-y-2 pt-1 border-t border-[var(--line,#ddd3c5)] dark:border-[var(--line,#23262d)]">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5">
            {timeline.map((beat, idx) => {
              const isCurrent = activeBeatIdx === idx;
              const dotClass =
                beat.severity === 'error'
                  ? 'bg-[#e5534b]'
                  : beat.severity === 'warning'
                  ? 'bg-[#e8a33a]'
                  : beat.severity === 'success'
                  ? 'bg-[#2f8a43]'
                  : 'bg-[#2f86ce]';
              return (
                <button
                  key={beat.timeTag}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setActiveBeatIdx((prev) => (prev === idx ? null : idx));
                  }}
                  className={`px-2.5 py-1.5 text-left cursor-pointer ${
                    isCurrent ? 'tactile-pop' : 'tactile-ghost'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs truncate">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
                    <span className="font-mono text-[10.5px] font-bold uppercase opacity-80">{beat.timeTag}</span>
                    <span className="font-semibold truncate">{beat.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
          {activeBeat && (
            <div className="rounded-lg px-3 py-2 bg-[var(--paper-2,#f7efe4)] dark:bg-[var(--paper-2,#101116)] border border-[var(--line,#ddd3c5)] dark:border-[var(--line,#23262d)] text-xs text-[var(--ink-2,#34302b)] dark:text-[var(--ink-2,#d3d6dc)] leading-relaxed">
              <strong className="font-mono uppercase mr-1.5 text-[var(--ink,#1d1b18)] dark:text-[var(--green-3,#62d26f)]">
                [{activeBeat.timeTag}]
              </strong>
              {activeBeat.detail}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (compact) {
    return (
      <div className="flex flex-col gap-2.5">
        {stages.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {stages.map((st, idx) => {
              const isSelected = idx === stageIdx;
              return (
                <button
                  key={st.stageCode}
                  type="button"
                  onClick={() => handleSelectStage(idx)}
                  aria-current={isSelected ? 'step' : undefined}
                  className={`px-2.5 py-1 text-xs inline-flex items-center gap-1.5 cursor-pointer ${
                    isSelected ? 'tactile-pop' : 'tactile-ghost'
                  }`}
                >
                  <span className="font-mono font-bold">{st.stageCode}</span>
                  <span className="font-semibold">{st.shortTitle}</span>
                </button>
              );
            })}
          </div>
        )}
        {renderStageCard()}
      </div>
    );
  }

  const liftRightRail = !compact && Boolean(onRightRailChange);

  return (
    <div
      className={
        liftRightRail
          ? 'flex flex-col gap-3'
          : 'grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_376px] gap-4 items-start'
      }
    >
      {/* LEFT COLUMN: Interactive 2.5D Stage + Horizontal Evolution Scale Rail */}
      <div className="flex flex-col gap-3 min-w-0">
        {renderStageCard()}

        {/* Horizontal Evolution Scale Rail (designed-to-scale `.timeline` + `.bp-scale`) */}
        <div className="tactile-card rounded-2xl border border-[var(--line-strong,#c6bbac)] dark:border-[var(--line-strong,#343740)] bg-[var(--card,#f8f0e6)] dark:bg-[var(--card,#121419)] px-4 py-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] font-extrabold uppercase tracking-[0.06em] text-[var(--ink,#1d1b18)] dark:text-[var(--ink,#f2f3f5)]">
                Thang Tiến Hóa Kiến Trúc
              </span>
              <span className="text-[11px] font-mono text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)] tabular-nums">
                {activeStage.stageCode} / GĐ {stages.length - 1}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevStage}
                onClick={() => handleSelectStage(stageIdx - 1)}
                aria-label="Giai đoạn trước"
                className="tactile-ghost w-8 h-8 inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!nextStage}
                onClick={() => handleSelectStage(stageIdx + 1)}
                aria-label="Giai đoạn tiếp theo"
                className="tactile-ghost w-8 h-8 inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="relative pt-1">
            {/* Rail track centered on dots */}
            <div
              className="absolute top-[17px] h-[2px] bg-[var(--line-rail,#b9b0a3)] dark:bg-[var(--line-rail,#343740)] rounded-full"
              style={{
                left: `calc(100% / ${stages.length} / 2)`,
                right: `calc(100% / ${stages.length} / 2)`,
              }}
            >
              <div
                className="dts-timeline-rail-fill h-full bg-[var(--ink,#1d1b18)] dark:bg-[var(--green-3,#62d26f)] rounded-full"
                style={{ width: `${railPercent}%` }}
              />
            </div>

            <div
              className="grid gap-1 relative z-10"
              style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}
            >
              {stages.map((st, idx) => {
                const isCurrent = idx === stageIdx;
                const isDone = idx < stageIdx;
                const isTarget = Boolean(st.isTargetArchitecture);
                return (
                  <button
                    key={st.stageCode}
                    type="button"
                    onClick={() => handleSelectStage(idx)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className="group flex flex-col items-center text-center gap-1.5 cursor-pointer focus-visible:outline-none"
                  >
                    <span
                      className={`w-7 h-7 rounded-full font-mono text-[11px] font-bold tabular-nums inline-flex items-center justify-center transition-transform ${
                        isCurrent
                          ? 'bg-[var(--green,#cfe3b2)] dark:bg-[var(--green,#1a3320)] border-[1.6px] border-[var(--stroke-on,#1d1b18)] dark:border-[var(--stroke-on,#62d26f)] text-[var(--ink,#1d1b18)] dark:text-[var(--green-3,#62d26f)] shadow-[1px_1.5px_0_var(--drop,#1d1b18)] dark:shadow-none scale-110'
                          : isDone
                          ? 'bg-[var(--green-done-bg,#e7efd9)] dark:bg-[var(--green-done-bg,#15281c)] border border-[var(--stroke-2,#34302b)] dark:border-[var(--tone-green,#62d26f)] text-[var(--ink,#1d1b18)] dark:text-[var(--tone-green-ink,#b6edba)]'
                          : 'bg-[var(--card,#f8f0e6)] dark:bg-[var(--card,#121419)] border border-[var(--line-strong,#5f584f)] dark:border-[var(--line-strong,#343740)] text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)] group-hover:border-[var(--stroke,#1d1b18)]'
                      }`}
                    >
                      {isTarget ? '✓' : idx}
                    </span>
                    <span
                      className={`text-[11px] leading-tight line-clamp-2 px-0.5 ${
                        isCurrent
                          ? 'font-extrabold text-[var(--ink,#1d1b18)] dark:text-[var(--ink,#f2f3f5)]'
                          : 'font-medium text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)] group-hover:text-[var(--ink,#1d1b18)]'
                      }`}
                    >
                      {st.shortTitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Rendered inline only when AppShell Unified Right Rail is not managing it */}
      {!liftRightRail && (
      <aside className="tactile-card rounded-2xl border border-[var(--line-strong,#c6bbac)] dark:border-[var(--line-strong,#343740)] bg-[var(--paper-2,#f7efe4)] dark:bg-[var(--paper-2,#101116)] p-4 flex flex-col gap-3.5">
        {/* Guide Meta Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.06em] text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)] tabular-nums">
            GIAI ĐOẠN {stageIdx + 1} / {stages.length}
          </span>
          <span className={`${chapter.className} font-mono text-[10px] font-extrabold uppercase tracking-[0.06em]`}>
            {chapter.label}
          </span>
        </div>

        {/* Guide Title & Summary */}
        <div>
          <h3 className="text-[18px] font-extrabold leading-[1.28] tracking-[-0.015em] text-[var(--ink,#1d1b18)] dark:text-[var(--ink,#f2f3f5)]">
            {activeStage.fullTitle}
          </h3>
          <p className="text-[13px] text-[var(--ink-2,#34302b)] dark:text-[var(--ink-2,#d3d6dc)] leading-[1.65] mt-2">
            {activeStage.architectureSummary}
          </p>
        </div>

        {/* Interactive 4-Beat Stepper inside Guide Rail */}
        <div className="rounded-xl border border-[var(--line,#ddd3c5)] dark:border-[var(--line,#23262d)] bg-[var(--card,#f8f0e6)] dark:bg-[var(--card,#121419)] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-mono font-bold uppercase tracking-[0.06em] text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)]">
              Diễn biến 4 nhịp (t1 → t4)
            </span>
            <button
              type="button"
              onClick={handleTogglePause}
              className="tactile-ghost px-2 py-0.5 text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              {isAutoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{isAutoPlaying ? 'Dừng' : 'Tự chạy'}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            {timeline.map((beat, idx) => {
              const isCurrent = activeBeatIdx === idx;
              const dotClass =
                beat.severity === 'error'
                  ? 'bg-[#e5534b]'
                  : beat.severity === 'warning'
                  ? 'bg-[#e8a33a]'
                  : beat.severity === 'success'
                  ? 'bg-[#2f8a43]'
                  : 'bg-[#2f86ce]';
              return (
                <button
                  key={beat.timeTag}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setActiveBeatIdx((prev) => (prev === idx ? null : idx));
                  }}
                  className={`w-full text-left rounded-lg px-2.5 py-2 border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--surface-selected,#eef3e2)] dark:bg-[var(--surface-selected,#16271b)] border-[var(--stroke-on,#1d1b18)] dark:border-[var(--stroke-on,#62d26f)]'
                      : 'bg-[var(--surface-elevated,#fbf7f1)] dark:bg-[var(--surface-elevated,#16181e)] border-[var(--line,#ddd3c5)] dark:border-[var(--line,#23262d)] hover:border-[var(--line-strong,#c6bbac)]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                    <span className="font-mono text-[10.5px] font-bold uppercase text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)]">
                      {beat.timeTag}
                    </span>
                    <span className="font-bold text-[var(--ink,#1d1b18)] dark:text-[var(--ink,#f2f3f5)] truncate">
                      {beat.label}
                    </span>
                  </div>
                  {isCurrent && (
                    <p className="text-[12px] text-[var(--ink-2,#34302b)] dark:text-[var(--ink-2,#d3d6dc)] leading-[1.58] mt-1.5 pl-4">
                      {beat.detail}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Callout Box (WATCH OUT or KEY IDEA matching designed-to-scale `.callout`) */}
        <div
          className={`rounded-xl p-3 border flex items-start gap-2.5 ${
            isTargetHealthy
              ? 'bg-[var(--green-tile,#e8efd9)] dark:bg-[var(--green-tile,#13231a)] border-[var(--green-tile-line,#c9d6b3)] dark:border-[var(--green-tile-line,#2c5334)]'
              : 'bg-[var(--red-tint,#fbebe7)] dark:bg-[var(--red-tint,#27161a)] border-[var(--red-border,#ebbcb3)] dark:border-[var(--red-border,#ef6a61)]'
          }`}
        >
          <span
            className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
              isTargetHealthy
                ? 'bg-[var(--green,#cfe3b2)] dark:bg-[var(--green,#1a3320)] border-[var(--green-tile-line,#c9d6b3)] text-[var(--green-ink,#2f8a43)] dark:text-[var(--green-3,#62d26f)]'
                : 'bg-[var(--red-icon-bg,#f6cfc7)] dark:bg-[#3a1c20] border-[var(--red-border,#ebbcb3)] text-[var(--red-ink,#8f2a22)] dark:text-[var(--tone-red-ink,#ffb1aa)]'
            }`}
          >
            {isTargetHealthy ? <Sparkles className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
          </span>
          <div className="min-w-0">
            <span
              className={`block text-[10px] font-extrabold uppercase tracking-[0.07em] ${
                isTargetHealthy
                  ? 'text-[var(--green-ink,#2f8a43)] dark:text-[var(--green-3,#62d26f)]'
                  : 'text-[var(--red-ink,#8f2a22)] dark:text-[var(--tone-red-ink,#ffb1aa)]'
              }`}
            >
              {isTargetHealthy ? 'KEY IDEA · BASELINE ĐẠT CHUẨN' : 'WATCH OUT · ĐIỂM GÃY CỐT TỬ'}
            </span>
            <p className="text-[12.5px] font-bold text-[var(--ink,#1d1b18)] dark:text-[var(--ink,#f2f3f5)] leading-snug mt-0.5">
              {activeStage.typicalIssueTitle}
            </p>
            <p className="text-[12px] text-[var(--ink-2,#34302b)] dark:text-[var(--ink-2,#d3d6dc)] leading-[1.58] mt-1">
              {activeStage.typicalIssueDetail}
            </p>
          </div>
        </div>

        {/* WHAT CHANGED Diff List (matching designed-to-scale `.changes`) */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.07em] text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)]">
            <Info className="w-3 h-3" />
            <span>What Changed Ở {activeStage.stageCode}</span>
          </div>
          <ul className="space-y-1.5">
            {diffs.map((item) => {
              const badgeStyle =
                item.kind === 'add'
                  ? 'bg-[#dcefd2] text-[#24521c] dark:bg-[#1a3320] dark:text-[#b6edba]'
                  : item.kind === 'del'
                  ? 'bg-[#f8d5cf] text-[#8f2a22] dark:bg-[#3a1c20] dark:text-[#ffb1aa]'
                  : 'bg-[#fbe5bd] text-[#6d4a0c] dark:bg-[#2b2313] dark:text-[#f6d58f]';
              const symbol = item.kind === 'add' ? '+' : item.kind === 'del' ? '−' : '~';
              return (
                <li
                  key={item.text}
                  className="flex items-start gap-2 text-[12px] text-[var(--ink-2,#34302b)] dark:text-[var(--ink-2,#d3d6dc)] leading-[1.5]"
                >
                  <span
                    className={`w-4 h-4 rounded-[4px] font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${badgeStyle}`}
                  >
                    {symbol}
                  </span>
                  <span>{item.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Next Evolution Driver / Optional Horizon */}
        <div className="rounded-xl p-2.5 bg-[var(--violet-tile,#ebe3f1)] dark:bg-[var(--violet-tile,#1b192b)] border border-[var(--violet-tile-line,#d5c8e2)] dark:border-[var(--tone-violet,#9d88e2)] text-[12px] text-[var(--ink-2,#34302b)] dark:text-[var(--tone-violet-ink,#d5caff)] leading-[1.55] flex items-start gap-2">
          <Compass className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{activeStage.nextEvolutionDriver}</span>
        </div>

        {/* Guide Navigation Footer */}
        <div className="pt-1 space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prevStage}
              onClick={() => handleSelectStage(stageIdx - 1)}
              className="tactile-ghost h-9 px-3 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Lùi</span>
            </button>
            {nextStage ? (
              <button
                type="button"
                onClick={() => handleSelectStage(stageIdx + 1)}
                className="tactile-pop flex-1 h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="truncate">
                  Tiếp: {nextStage.stageCode} · {nextStage.shortTitle}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectStage(0)}
                className="tactile-pop flex-1 h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Xem lại từ GĐ 0</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
          <p className="text-[10.5px] font-mono text-center text-[var(--muted-2,#8b847a)] dark:text-[var(--muted-2,#777a85)] hidden sm:block">
            <kbd className="tactile-kbd">←</kbd> <kbd className="tactile-kbd">→</kbd> giai đoạn ·{' '}
            <kbd className="tactile-kbd">R</kbd> replay · <kbd className="tactile-kbd">Space</kbd> pause
          </p>
        </div>
      </aside>
      )}
    </div>
  );
};
