/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 03 (Outbox v2): Interactive 6-stage architecture evolution screen (GĐ 0 → GĐ 5).
 * Inspired by the clean whiteboard bottleneck flow (EraBottleneckVisual) and enhanced with
 * live 4-beat fault simulation (t1 → t4) directly on a pure inline SVG canvas.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  EvolutionSimulationNode,
  EvolutionSimulationScenario,
  EvolutionStageItem,
} from '../../types/architecture';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import { MONO_FONT, SANS_FONT, getTalkDiagramPalette, monoTextWidth } from './talk-diagram-palette';

const CANVAS_WIDTH = 920;
const CANVAS_HEIGHT = 212;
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

function truncateSvgText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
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
  const [isPlaying, setIsPlaying] = useState(false);
  const [focusLens, setFocusLens] = useState(false);
  const [showPresenterCue, setShowPresenterCue] = useState(false);

  const activeScenario = activeStage?.scenarios[scenarioIdx] ?? activeStage?.scenarios[0];
  const timeline = activeScenario?.timeline ?? [];
  const activeBeat = activeBeatIdx !== null ? timeline[activeBeatIdx] ?? null : null;

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const amberColor = isDark ? '#FBBF24' : '#D97706';
  const amberWash = isDark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(217, 119, 6, 0.08)';

  const handleSelectStage = (nextIdx: number) => {
    const targetStage = stages[nextIdx];
    if (!targetStage) return;
    setStageIdx(nextIdx);
    setScenarioIdx(pickDefaultScenarioIndex(targetStage));
    setActiveBeatIdx(null);
    setIsPlaying(false);
  };

  const handleSelectScenario = (nextScenarioIdx: number) => {
    setScenarioIdx(nextScenarioIdx);
    setActiveBeatIdx(null);
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (activeBeatIdx === null || activeBeatIdx >= timeline.length - 1) {
      setActiveBeatIdx(0);
    }
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setActiveBeatIdx(null);
  };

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
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlaying, timeline.length]);

  if (!activeStage || !activeScenario) return null;

  const isTargetHealthy = Boolean(activeStage.isTargetArchitecture);
  const nodes = activeScenario.nodes;
  const nodeCount = nodes.length;
  const gap = nodeCount >= 4 ? 36 : 56;
  const boxW = nodeCount >= 4 ? 192 : 244;
  const boxH = 92;
  const totalW = nodeCount * boxW + Math.max(0, nodeCount - 1) * gap;
  const startX = Math.round((CANVAS_WIDTH - totalW) / 2);
  const boxY = 66;

  const nextStage = stages[stageIdx + 1] ?? null;

  const getNodeStyle = (node: EvolutionSimulationNode) => {
    if (isTargetHealthy || node.status === 'success') {
      return {
        stroke: palette.success,
        fill: palette.successWash,
        badgeColor: palette.success,
      };
    }
    if (node.status === 'error') {
      return {
        stroke: palette.danger,
        fill: palette.dangerWash,
        badgeColor: palette.danger,
      };
    }
    if (node.status === 'warning') {
      return {
        stroke: amberColor,
        fill: amberWash,
        badgeColor: amberColor,
      };
    }
    return {
      stroke: palette.link,
      fill: palette.rowActiveFill,
      badgeColor: palette.link,
    };
  };

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill={color} />
    </marker>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5">
      {/* Top 6-Stage Evolution Stepper (GĐ 0 → GĐ 5) */}
      <div
        role="tablist"
        aria-label="Các giai đoạn tiến hóa kiến trúc"
        className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 shrink-0"
      >
        {stages.map((stage, idx) => {
          const isActive = idx === stageIdx;
          const isTarget = Boolean(stage.isTargetArchitecture);
          return (
            <button
              key={stage.stageCode}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectStage(idx)}
              className={`px-2.5 py-2 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isActive
                  ? isTarget
                    ? 'bg-emerald-500/12 dark:bg-emerald-500/18 border-emerald-500/60'
                    : 'bg-cyan-500/10 dark:bg-cyan-500/15 border-cyan-500/55'
                  : 'bg-slate-50 dark:bg-[#0F1627] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10.5px] font-mono mb-0.5">
                <span
                  className={`font-bold uppercase ${
                    isTarget
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : isActive
                      ? 'text-cyan-700 dark:text-cyan-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {stage.stageCode}
                </span>
                {isTarget && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold" aria-hidden="true">
                    ✓
                  </span>
                )}
              </div>
              <p className="text-[11.5px] font-bold text-slate-900 dark:text-white leading-tight truncate">
                {stage.shortTitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Compact Control Strip: Scenario Switcher + Playback + Optional Presenter Cue */}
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
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isSelected
                    ? isTargetHealthy
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : isFault
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 border-cyan-600 dark:border-cyan-500'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {compactScenarioLabel(sc)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-cyan-700 dark:hover:bg-cyan-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Tạm dừng' : 'Mô phỏng'}</span>
          </button>

          {activeBeatIdx !== null && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Đặt lại mô phỏng"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowPresenterCue((v) => !v)}
            aria-pressed={showPresenterCue}
            className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
              showPresenterCue
                ? 'bg-amber-500/15 border-amber-500/45 text-amber-800 dark:text-amber-200'
                : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {showPresenterCue ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span className="hidden sm:inline">Lời dẫn</span>
          </button>
        </div>
      </div>

      {/* Main Whiteboard SVG Canvas */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title={`${activeStage.stageCode} · ${activeStage.shortTitle}`}
          subtitle={compactScenarioLabel(activeScenario)}
          exportSlug={`${SLUG}-${activeStage.stageNumber}`}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[190px]"
          footerLeft="Bấm GĐ 0 → GĐ 5 hoặc từng nhịp t1–t4 để bước qua điểm nghẽn"
          footerRight={activeBeat ? `${activeBeat.timeTag} · ${activeBeat.label}` : activeStage.evolutionTriggerLabel}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
            role="img"
            aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
            className="w-full max-w-[940px] h-auto block"
            style={{ maxHeight: 'max(200px, calc(100vh - 430px))' }}
          >
            <title id={`${SLUG}-title`}>
              {activeStage.stageCode}: {activeStage.shortTitle}
            </title>
            <desc id={`${SLUG}-desc`}>
              Luồng {nodeCount} khối của {activeStage.stageCode}: {nodes.map((n) => n.title).join(' → ')}.
            </desc>

            <defs>
              {marker('arrow-link', palette.link)}
              {marker('arrow-success', palette.success)}
              {marker('arrow-danger', palette.danger)}
              {marker('arrow-muted', palette.muted)}
            </defs>

            <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill={palette.paper} data-export-bg="true" />

            {/* Top stage banner label inside SVG */}
            <text
              x={startX}
              y="26"
              fill={isTargetHealthy ? palette.success : palette.muted}
              fontSize="9.5"
              fontWeight="700"
              fontFamily={MONO_FONT}
              letterSpacing="0.12em"
            >
              {isTargetHealthy
                ? '✓ PRODUCTION BASELINE · 0 DUPLICATE SIDE-EFFECT'
                : `${activeStage.stageCode} · ${activeStage.evolutionTriggerLabel.toUpperCase()}`}
            </text>

            {/* Connecting Arrows (drawn BEFORE boxes) */}
            {nodes.slice(0, -1).map((node, idx) => {
              const nextNode = nodes[idx + 1];
              const x1 = startX + idx * (boxW + gap) + boxW;
              const x2 = startX + (idx + 1) * (boxW + gap) - 4;
              const cy = boxY + boxH / 2;

              const isEdgeDanger =
                !isTargetHealthy && (node.status === 'error' || nextNode.status === 'error');
              const edgeColor = isTargetHealthy
                ? palette.success
                : isEdgeDanger
                ? palette.danger
                : palette.link;
              const markerId = isTargetHealthy
                ? 'arrow-success'
                : isEdgeDanger
                ? 'arrow-danger'
                : 'arrow-link';

              const isEdgeActive =
                activeBeat !== null &&
                (activeBeat.activeNodeIds.includes(node.id) ||
                  activeBeat.activeNodeIds.includes(nextNode.id));
              const edgeOpacity =
                activeBeat && !isEdgeActive ? (focusLens ? 0.16 : 0.35) : 1;

              return (
                <g key={`edge-${node.id}-${nextNode.id}`} opacity={edgeOpacity}>
                  <line
                    x1={x1}
                    y1={cy}
                    x2={x2}
                    y2={cy}
                    stroke={edgeColor}
                    strokeWidth={isEdgeActive ? 2.4 : 1.8}
                    strokeDasharray={isEdgeDanger ? '5 4' : undefined}
                    markerEnd={`url(#${SLUG}-${markerId})`}
                  />
                  {(isPlaying || isEdgeActive) && (
                    <circle
                      r="3.5"
                      fill={edgeColor}
                      stroke={palette.paper}
                      strokeWidth="1"
                      aria-hidden="true"
                      data-viewer-only="true"
                      className="motion-reduce:hidden"
                    >
                      <animateMotion dur="1.2s" repeatCount="indefinite" path={`M${x1},${cy} L${x2},${cy}`} />
                    </circle>
                  )}
                </g>
              );
            })}

            {/* Pipeline Nodes */}
            {nodes.map((node, idx) => {
              const x = startX + idx * (boxW + gap);
              const cx = x + boxW / 2;
              const style = getNodeStyle(node);
              const isBeatFocused = activeBeat ? activeBeat.activeNodeIds.includes(node.id) : false;
              const dimmed = activeBeat !== null && !isBeatFocused;
              const nodeOpacity = dimmed ? (focusLens ? 0.18 : 0.42) : 1;
              const isBottleneck = !isTargetHealthy && node.status === 'error';

              const badgeText = truncateSvgText(node.badgeText, nodeCount >= 4 ? 18 : 24);
              const badgeW = Math.min(boxW - 20, monoTextWidth(badgeText, 8) + 14);
              const titleText = truncateSvgText(node.title, nodeCount >= 4 ? 22 : 28);
              const subText = truncateSvgText(node.subtitle, nodeCount >= 4 ? 26 : 34);

              return (
                <g
                  key={node.id}
                  opacity={nodeOpacity}
                  data-focus-dim={dimmed ? 'true' : undefined}
                  style={{ transition: 'opacity 160ms ease' }}
                >
                  {isBottleneck && (
                    <text
                      x={cx}
                      y={boxY - 12}
                      textAnchor="middle"
                      fill={palette.danger}
                      fontSize="9"
                      fontWeight="700"
                      fontFamily={MONO_FONT}
                      letterSpacing="0.08em"
                    >
                      ▲ ĐIỂM NGHẼN
                    </text>
                  )}

                  {/* Opaque paper base */}
                  <rect x={x} y={boxY} width={boxW} height={boxH} rx="8" fill={palette.paper} />

                  {/* Node body */}
                  <rect
                    x={x}
                    y={boxY}
                    width={boxW}
                    height={boxH}
                    rx="8"
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth={isBeatFocused ? 2.4 : isBottleneck ? 1.8 : 1.2}
                    strokeDasharray={isBottleneck ? '5 3' : undefined}
                  />

                  {/* Top status badge */}
                  <rect
                    x={cx - badgeW / 2}
                    y={boxY + 12}
                    width={badgeW}
                    height="16"
                    rx="3"
                    fill={palette.paper}
                    stroke={style.badgeColor}
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                  />
                  <text
                    x={cx}
                    y={boxY + 23}
                    textAnchor="middle"
                    fill={style.badgeColor}
                    fontSize="8"
                    fontWeight="700"
                    fontFamily={MONO_FONT}
                    letterSpacing="0.06em"
                  >
                    {badgeText}
                  </text>

                  {/* Node Title */}
                  <text
                    x={cx}
                    y={boxY + 52}
                    textAnchor="middle"
                    fill={palette.ink}
                    fontSize="13"
                    fontWeight="700"
                    fontFamily={SANS_FONT}
                  >
                    {titleText}
                  </text>

                  {/* Node Subtitle */}
                  <text
                    x={cx}
                    y={boxY + 72}
                    textAnchor="middle"
                    fill={palette.muted}
                    fontSize="10"
                    fontFamily={SANS_FONT}
                  >
                    {subText}
                  </text>
                </g>
              );
            })}

            {/* Bottom concise progress bar of active beat inside SVG */}
            <g transform={`translate(${startX}, ${boxY + boxH + 20})`}>
              <line x1="0" y1="8" x2={totalW} y2="8" stroke={palette.rule} strokeWidth="1" />
              {timeline.map((beat, idx) => {
                const segX =
                  timeline.length > 1
                    ? Math.round((idx / (timeline.length - 1)) * totalW)
                    : Math.round(totalW / 2);
                const isCurrent = activeBeatIdx === idx;
                const isPast = activeBeatIdx !== null && idx < activeBeatIdx;
                const dotColor =
                  beat.severity === 'error'
                    ? palette.danger
                    : beat.severity === 'warning'
                    ? amberColor
                    : beat.severity === 'success'
                    ? palette.success
                    : palette.link;
                return (
                  <g key={beat.timeTag}>
                    <circle
                      cx={segX}
                      cy="8"
                      r={isCurrent ? 6 : 4}
                      fill={isCurrent || isPast ? dotColor : palette.paper}
                      stroke={dotColor}
                      strokeWidth="1.6"
                    />
                  </g>
                );
              })}
            </g>
          </svg>
        </DiagramViewport>
      </div>

      {/* 4-Beat Clickable Timeline Strip (Zero Long Prose) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 shrink-0">
        {timeline.map((beat, idx) => {
          const isCurrent = activeBeatIdx === idx;
          const toneClass =
            beat.severity === 'error'
              ? isCurrent
                ? 'bg-rose-500/12 border-rose-500/60 text-rose-800 dark:text-rose-200'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              : beat.severity === 'warning'
              ? isCurrent
                ? 'bg-amber-500/12 border-amber-500/60 text-amber-800 dark:text-amber-200'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              : beat.severity === 'success'
              ? isCurrent
                ? 'bg-emerald-500/12 border-emerald-500/60 text-emerald-800 dark:text-emerald-200'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              : isCurrent
              ? 'bg-cyan-500/12 border-cyan-500/60 text-cyan-800 dark:text-cyan-200'
              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300';

          return (
            <button
              key={beat.timeTag}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => {
                setIsPlaying(false);
                setActiveBeatIdx((prev) => (prev === idx ? null : idx));
              }}
              className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors bg-slate-50 dark:bg-[#0F1627] hover:border-slate-300 dark:hover:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${toneClass}`}
            >
              <div className="flex items-center gap-1.5 text-xs truncate">
                <span className="font-mono font-bold text-[10.5px] uppercase opacity-75 shrink-0">
                  {beat.timeTag}
                </span>
                <span className="font-semibold truncate">{beat.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Optional Collapsible Presenter Cue (Hidden by default) */}
      {showPresenterCue && (
        <div className="shrink-0 rounded-lg px-3.5 py-2 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-300/60 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-100 leading-snug">
          <strong className="font-mono uppercase text-[10.5px] mr-1.5">
            {activeBeat ? `Lời dẫn ${activeBeat.timeTag}:` : `Động lực ${activeStage.stageCode}:`}
          </strong>
          {activeBeat ? activeBeat.detail : activeStage.nextEvolutionDriver}
        </div>
      )}

      {/* Bottom Slim 1-Line Verdict + Next Stage Quick Advance */}
      <div
        className={`shrink-0 rounded-xl px-3.5 py-2 border flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] ${
          isTargetHealthy
            ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-900 dark:text-emerald-200'
            : 'bg-rose-500/8 border-rose-500/30 text-rose-900 dark:text-rose-200'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isTargetHealthy ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          )}
          <span className="font-semibold truncate">
            {activeBeat
              ? `${activeBeat.timeTag} · ${activeBeat.label}`
              : `${activeStage.stageCode}: ${activeStage.evolutionTriggerLabel}`}
          </span>
        </div>

        {nextStage ? (
          <button
            type="button"
            onClick={() => handleSelectStage(stageIdx + 1)}
            className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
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
            className="px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Xem lại từ GĐ 0</span>
          </button>
        )}
      </div>
    </div>
  );
};
