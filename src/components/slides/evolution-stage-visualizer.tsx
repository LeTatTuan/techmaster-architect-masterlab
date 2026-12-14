/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 03 (Outbox v2): Upgraded Interactive 6-Stage Architecture Evolution Screen (GĐ 0 → GĐ 5).
 * Designed-to-scale spec:
 *   - True Isometric 2:1 staggered canvas (IsoHexBlock + IsoCylinder25D + Floating Pills + Mini Gauges)
 *   - Click-to-inspect any node on the diagram
 *   - Animated HUD metric chips (3px semantic bar + flash on change)
 *   - Horizontal Evolution Scale Rail with animated progress fill
 *   - 4-beat fault simulation (t1 → t4) + Replay (R) / Pause (Space)
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  EvolutionSimulationScenario,
  EvolutionStageItem,
} from '../../types/architecture';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import { getTalkDiagramPalette } from './talk-diagram-palette';
import { IsoHudStrip, IsoPacketLegend } from './isometric-svg-primitives';
import { EvolutionIsometricCanvas } from './evolution-isometric-canvas';

const SLUG = 'talk-outbox-evolution';

function compactScenarioLabel(scenario: EvolutionSimulationScenario): string {
  const idMap: Record<string, string> = {
    gd0_normal: '1 DB (ACID)',
    gd0_split_fault: 'Tách DB → Mất ACID',
    gd1_ghost: 'Lỗi A · Ghost Order',
    gd1_phantom: 'Lỗi B · Phantom Event',
    gd1_normal: 'Mạng lý tưởng',
    gd2_pool_exhaust: 'Lag 500ms → Cạn Pool',
    gd2_normal: 'NATS nhanh (2ms)',
    gd3_stale_worker: 'Lỗi A · Stale Overwrite',
    gd3_race_select: 'Lỗi B · 2 Worker Trùng',
    gd3_normal: '1 Worker tải thấp',
    gd4_double_charge: 'Lỗi A · Trừ tiền 2x',
    gd4_poison: 'Lỗi B · Poison Tắc Queue',
    gd4_normal: 'Publisher an toàn',
    gd5_stress_all: 'Stress: Crash + Replay + Poison',
    gd5_normal: 'Chạy Production chuẩn',
  };
  return idMap[scenario.id] ?? scenario.label;
}

function pickDefaultScenarioIndex(stage: EvolutionStageItem, preferredScenarioId?: string): number {
  if (preferredScenarioId) {
    const match = stage.scenarios.findIndex((sc) => sc.id === preferredScenarioId);
    if (match >= 0) return match;
  }
  const faultIdx = stage.scenarios.findIndex((sc) => sc.kind === 'fault');
  return faultIdx >= 0 ? faultIdx : 0;
}

export const EvolutionStageVisualizer: React.FC<{
  stages: EvolutionStageItem[];
  isDark: boolean;
  initialStageCode?: string;
  initialScenarioId?: string;
}> = ({ stages, isDark, initialStageCode = 'GĐ 1', initialScenarioId }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const initialStageIdx = useMemo(() => {
    const idx = stages.findIndex((st) => st.stageCode === initialStageCode);
    return idx >= 0 ? idx : 0;
  }, [stages, initialStageCode]);

  const [stageIdx, setStageIdx] = useState(initialStageIdx);
  const activeStage = stages[stageIdx] ?? stages[0];

  const [scenarioIdx, setScenarioIdx] = useState(() =>
    activeStage ? pickDefaultScenarioIndex(activeStage, initialScenarioId) : 0
  );
  const [activeBeatIdx, setActiveBeatIdx] = useState<number | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPacketPaused, setIsPacketPaused] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const [focusLens, setFocusLens] = useState(false);
  const [showPresenterCue, setShowPresenterCue] = useState(false);

  const activeScenario = activeStage?.scenarios[scenarioIdx] ?? activeStage?.scenarios[0];
  const timeline = activeScenario?.timeline ?? [];
  const metrics = activeScenario?.metrics ?? [];
  const activeBeat = activeBeatIdx !== null ? timeline[activeBeatIdx] ?? null : null;
  const inspectedNode =
    selectedNodeId ? activeScenario?.nodes.find((n) => n.id === selectedNodeId) ?? null : null;

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);

  const handleSelectStage = (nextIdx: number) => {
    const targetStage = stages[nextIdx];
    if (!targetStage) return;
    setStageIdx(nextIdx);
    setScenarioIdx(pickDefaultScenarioIndex(targetStage));
    setActiveBeatIdx(null);
    setSelectedNodeId(null);
    setIsPlaying(false);
    setIsPacketPaused(false);
    setReplayTick((t) => t + 1);
  };

  const handleSelectScenario = (nextScenarioIdx: number) => {
    setScenarioIdx(nextScenarioIdx);
    setActiveBeatIdx(null);
    setSelectedNodeId(null);
    setIsPlaying(false);
    setIsPacketPaused(false);
    setReplayTick((t) => t + 1);
  };

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      setIsPacketPaused(true);
      return;
    }
    setIsPacketPaused(false);
    if (activeBeatIdx === null || activeBeatIdx >= timeline.length - 1) {
      setActiveBeatIdx(0);
    }
    setIsPlaying(true);
    setReplayTick((t) => t + 1);
  }, [isPlaying, activeBeatIdx, timeline.length]);

  const handleReplay = useCallback(() => {
    setIsPacketPaused(false);
    setActiveBeatIdx(0);
    setIsPlaying(true);
    setReplayTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReplay();
      } else if (e.code === 'Space' && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReplay, handleTogglePlay]);

  useEffect(() => {
    if (!isPlaying || timeline.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveBeatIdx((prev) => {
        if (prev === null) return 0;
        if (prev >= timeline.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1450);
    return () => window.clearInterval(timer);
  }, [isPlaying, timeline.length]);

  if (!activeStage || !activeScenario) return null;

  const isTargetHealthy = Boolean(activeStage.isTargetArchitecture);
  const nextStage = stages[stageIdx + 1] ?? null;
  const railPercent = stages.length > 1 ? (stageIdx / (stages.length - 1)) * 100 : 100;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      {/* Top Designed-to-Scale Horizontal Evolution Rail (GĐ 0 → GĐ 5) */}
      <div className="tactile-card px-3 py-2 shrink-0">
        <div className="relative">
          <div
            className="absolute top-[13px] h-[2px] bg-[var(--line-rail)] rounded-full"
            style={{
              left: `calc(100% / ${stages.length} / 2)`,
              right: `calc(100% / ${stages.length} / 2)`,
            }}
          >
            <div
              className="dts-timeline-rail-fill h-full bg-[var(--ink)] dark:bg-[var(--green-3)] rounded-full"
              style={{ width: `${railPercent}%` }}
            />
          </div>

          <div
            role="tablist"
            aria-label="Các giai đoạn tiến hóa kiến trúc"
            className="grid gap-1 relative z-10"
            style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}
          >
            {stages.map((stage, idx) => {
              const isActive = idx === stageIdx;
              const isDone = idx < stageIdx;
              const isTarget = Boolean(stage.isTargetArchitecture);
              return (
                <button
                  key={stage.stageCode}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectStage(idx)}
                  className="group flex flex-col items-center text-center gap-1 cursor-pointer focus-visible:outline-none"
                >
                  <span
                    className={`w-6 h-6 rounded-full font-mono text-[10.5px] font-bold tabular-nums inline-flex items-center justify-center transition-transform ${
                      isActive
                        ? 'bg-[var(--green)] border-[1.6px] border-[var(--stroke-on)] text-[var(--ink)] dark:text-[var(--green-3)] shadow-[1px_1.5px_0_var(--drop)] dark:shadow-none scale-110'
                        : isDone
                        ? 'bg-[var(--green-done-bg)] border border-[var(--stroke-2)] dark:border-[var(--tone-green)] text-[var(--ink)] dark:text-[var(--tone-green-ink)]'
                        : 'bg-[var(--card)] border border-[var(--line-strong)] text-[var(--muted)] group-hover:border-[var(--stroke)]'
                    }`}
                  >
                    {isTarget ? '✓' : idx}
                  </span>
                  <span
                    className={`text-[10.5px] leading-tight truncate max-w-full px-0.5 ${
                      isActive
                        ? 'font-extrabold text-[var(--ink)]'
                        : 'font-medium text-[var(--muted)] group-hover:text-[var(--ink)]'
                    }`}
                  >
                    {stage.stageCode} · {stage.shortTitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Control Strip: Scenario Switcher + Playback (Space / R) + Presenter Cue */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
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
                className={`px-2.5 py-1 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                  isSelected ? 'tactile-pop' : 'tactile-ghost'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isTargetHealthy
                      ? 'bg-[var(--green-ink)]'
                      : isFault
                      ? 'bg-[var(--red-danger)]'
                      : 'bg-[var(--folder-blue-fill)]'
                  }`}
                />
                <span>{compactScenarioLabel(sc)}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            title="Chạy / Tạm dừng mô phỏng (Phím Space)"
            className="tactile-pop px-2.5 py-1 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Mô phỏng'}</span>
            <kbd className="tactile-kbd hidden md:inline">Space</kbd>
          </button>

          <button
            type="button"
            onClick={handleReplay}
            title="Phát lại từ đầu (Phím R)"
            aria-label="Phát lại mô phỏng"
            className="tactile-ghost px-2 py-1 text-[11px] inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <kbd className="tactile-kbd hidden sm:inline">R</kbd>
          </button>

          <button
            type="button"
            onClick={() => setShowPresenterCue((v) => !v)}
            aria-pressed={showPresenterCue}
            className={`px-2.5 py-1 text-[11px] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
              showPresenterCue ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            {showPresenterCue ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span className="hidden sm:inline">Lời dẫn</span>
          </button>
        </div>
      </div>

      {/* Main True Isometric 2:1 SVG Stage */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title={`${activeStage.stageCode} · ${activeStage.shortTitle}`}
          subtitle={compactScenarioLabel(activeScenario)}
          exportSlug={`${SLUG}-${activeStage.stageNumber}`}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[195px]"
          footerLeft="Bấm trực tiếp khối 2.5D để soi vai trò · Phím R phát lại, Space tạm dừng"
          footerRight={activeBeat ? `${activeBeat.timeTag} · ${activeBeat.label}` : activeStage.evolutionTriggerLabel}
        >
          <EvolutionIsometricCanvas
            svgRef={svgRef}
            idPrefix="esv"
            stage={activeStage}
            scenario={activeScenario}
            activeBeat={activeBeat}
            activeBeatIdx={activeBeatIdx}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            palette={palette}
            isDark={isDark}
            isPaused={isPacketPaused}
            isPlaying={isPlaying}
            replayTick={replayTick}
            focusLens={focusLens}
            maxHeightStyle="max(195px, calc(100vh - 495px))"
          />
        </DiagramViewport>
      </div>

      {/* Inline Click-to-Inspect Node Card (.bp-part style) */}
      {inspectedNode && (
        <div className="shrink-0 rounded-xl px-3 py-1.5 bg-[var(--green-tile)] border border-[var(--green-tile-line)] flex items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="tactile-tag tactile-tag--mint font-mono text-[10px]">
              {inspectedNode.badgeText}
            </span>
            <strong className="text-[var(--ink)]">{inspectedNode.title}</strong>
            <span className="text-[var(--ink-2)] truncate">— {inspectedNode.subtitle}</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedNodeId(null)}
            aria-label="Đóng chi tiết khối"
            className="tactile-ghost p-1 cursor-pointer shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Animated HUD Metric Chips + Packet Legend */}
      {metrics.length > 0 && (
        <IsoHudStrip
          metrics={metrics}
          changeKey={`${activeStage.stageCode}-${activeScenario.id}`}
          compact
        />
      )}

      {/* 4-Beat Clickable Timeline Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 shrink-0">
        {timeline.map((beat, idx) => {
          const isCurrent = activeBeatIdx === idx;
          const severityDot =
            beat.severity === 'error'
              ? 'bg-[var(--red-danger)]'
              : beat.severity === 'warning'
              ? 'bg-[var(--amber-accent)]'
              : beat.severity === 'success'
              ? 'bg-[var(--green-ink)]'
              : 'bg-[var(--folder-blue-fill)]';

          return (
            <button
              key={beat.timeTag}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => {
                setIsPlaying(false);
                setActiveBeatIdx((prev) => (prev === idx ? null : idx));
              }}
              className={`px-2.5 py-1.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                isCurrent ? 'tactile-pop' : 'tactile-ghost'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs truncate">
                <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full shrink-0 ${severityDot}`} />
                <span className="font-mono tabular-nums font-bold text-[10.5px] uppercase opacity-80 shrink-0">
                  {beat.timeTag}
                </span>
                <span className="font-semibold truncate">{beat.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Optional Collapsible Presenter Cue */}
      {showPresenterCue && (
        <div className="shrink-0 rounded-lg px-3.5 py-2 bg-[var(--amber)] border border-[var(--amber-mark-line)] text-xs text-[var(--amber-ink)] leading-snug">
          <strong className="font-mono uppercase text-[10.5px] mr-1.5">
            {activeBeat ? `Lời dẫn ${activeBeat.timeTag}:` : `Động lực ${activeStage.stageCode}:`}
          </strong>
          {activeBeat ? activeBeat.detail : activeStage.nextEvolutionDriver}
        </div>
      )}

      {/* Bottom Slim Verdict + Packet Legend + Next Stage Advance */}
      <div
        className={`shrink-0 rounded-xl px-3.5 py-2 border flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] ${
          isTargetHealthy
            ? 'bg-[var(--green-tile)] border-[var(--green-tile-line)] text-[var(--ink)]'
            : 'bg-[var(--red-tint)] border-[var(--red-border)] text-[var(--red-ink)]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isTargetHealthy ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[var(--red-danger)] shrink-0" />
          )}
          <span className="font-semibold truncate">
            {activeBeat
              ? `${activeBeat.timeTag} · ${activeBeat.label}`
              : `${activeStage.stageCode}: ${activeStage.evolutionTriggerLabel}`}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden xl:block">
            <IsoPacketLegend isDark={isDark} />
          </div>
          {nextStage ? (
            <button
              type="button"
              onClick={() => handleSelectStage(stageIdx + 1)}
              className="tactile-pop px-3 py-1 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
            >
              <span>
                Tiếp → {nextStage.stageCode}: {nextStage.shortTitle}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectStage(0)}
              className="tactile-pop px-3 py-1 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xem lại từ GĐ 0</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
