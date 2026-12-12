/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Full-featured Isometric 2.5D Evolution Simulator (Slide 03 & Page 03):
 * Uses 100% of the 6-stage x 15-scenario x 4-beat (T1..T4) data from evolution-stages.ts,
 * rendered through crisp 3-face keycap IsoCube + IsoDatabase + IsoPipe + Zoom/Speed controls.
 */

import React, { useEffect, useMemo, useState } from 'react';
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
} from '../../../../types/architecture';
import { outboxV2EvolutionStages } from '../../../../modules/outbox-next/evolution-stages';
import {
  IsoArrowMarkers,
  IsoCallout,
  IsoCube,
  IsoDatabase,
  IsoIconKind,
  IsoPipe,
  IsoPipeLabel,
} from '../IsoPrimitives';
import { IsoTone } from '../palette';
import { IsoStage } from '../IsoStage';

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

function mapNodeTone(node: EvolutionSimulationNode): IsoTone {
  if (node.status === 'error') return 'red';
  if (node.status === 'warning') return 'orange';
  if (node.status === 'success') return 'green';
  if (node.icon === 'database_wal' || node.icon === 'consumer_inbox' || node.icon === 'quarantine_vault') {
    return 'purple';
  }
  if (node.icon === 'nats_stream' || node.icon === 'replay_tape') return 'orange';
  return 'blue';
}

function mapNodeIcon(node: EvolutionSimulationNode): IsoIconKind {
  switch (node.icon) {
    case 'database_wal':
    case 'quarantine_vault':
      return 'database';
    case 'nats_stream':
    case 'replay_tape':
      return 'broker';
    case 'consumer_inbox':
    case 'fencing_shield':
    case 'check_stamp':
      return 'shield';
    case 'warehouse_box':
    case 'outbox_tray':
      return 'inbox';
    case 'broken_wire':
    case 'poison_flask':
    case 'traffic_jam':
    case 'ghost_order':
    case 'cross_stamp':
    case 'bell_alert':
      return 'alert';
    case 'relay_worker':
    case 'lease_clock':
    case 'parallel_lanes':
      return 'relay';
    default:
      return 'server';
  }
}

function splitTitleTwoLines(raw: string): string | [string, string] {
  const clean = raw.replace(/\s*\([^)]*\)\s*/g, '').trim();
  if (clean.length <= 13) return clean;
  const words = clean.split(/\s+/);
  if (words.length <= 1) return clean.slice(0, 14);
  const mid = Math.ceil(words.length / 2);
  const l1 = words.slice(0, mid).join(' ');
  const l2 = words.slice(mid).join(' ');
  return [l1.slice(0, 14), l2.slice(0, 14)];
}

function shortSubtitle(raw: string): string {
  return raw.length <= 15 ? raw : `${raw.slice(0, 14).trimEnd()}…`;
}

export const IsoEvolutionDiagram: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const stages = outboxV2EvolutionStages;
  const [stageIdx, setStageIdx] = useState(0);
  const [scenarioIdx, setScenarioIdx] = useState(1); // default to fault scenario on GĐ 0
  const [beatIdx, setBeatIdx] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  const stage = stages[stageIdx] ?? stages[0];
  const scenario = stage.scenarios[scenarioIdx] ?? stage.scenarios[0];
  const timeline = scenario.timeline;
  const activeBeat = timeline[beatIdx] ?? timeline[0];
  const nextStage = stageIdx < stages.length - 1 ? stages[stageIdx + 1] : null;

  // Reset scenario & beat when stage changes
  const handleSelectStage = (idx: number) => {
    setStageIdx(idx);
    const targetStage = stages[idx];
    const faultIdx = targetStage.scenarios.findIndex((s) => s.kind === 'fault');
    setScenarioIdx(faultIdx >= 0 ? faultIdx : 0);
    setBeatIdx(0);
    setAutoPlaying(false);
  };

  const handleSelectScenario = (idx: number) => {
    setScenarioIdx(idx);
    setBeatIdx(0);
    setAutoPlaying(false);
  };

  // Auto-play 4-beat timeline (T1 -> T4)
  useEffect(() => {
    if (!autoPlaying) return;
    const timer = window.setInterval(() => {
      setBeatIdx((prev) => {
        if (prev >= timeline.length - 1) {
          setAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [autoPlaying, timeline.length]);

  const handleToggleSimulate = () => {
    if (autoPlaying) {
      setAutoPlaying(false);
    } else {
      if (beatIdx >= timeline.length - 1) setBeatIdx(0);
      setAutoPlaying(true);
    }
  };

  // Compute balanced horizontal isometric coordinates for 3 or 4 nodes
  const layoutNodes = useMemo(() => {
    const count = scenario.nodes.length;
    const xs =
      count <= 3
        ? [190, 480, 770]
        : [148, 368, 592, 812];
    const ys =
      count <= 3
        ? [196, 172, 196]
        : [204, 168, 204, 168];

    return scenario.nodes.map((node, idx) => ({
      node,
      cx: xs[idx] ?? 180 + idx * 220,
      cy: ys[idx] ?? 186,
      isDb: node.icon === 'database_wal',
    }));
  }, [scenario.nodes]);

  const slug = `iso-evo-${stage.stageNumber}-${scenario.id}`;

  return (
    <div className="flex flex-col gap-3">
      {/* Row 1: 6 Stage Selector Strip (GĐ 0 -> GĐ 5) */}
      <div
        role="tablist"
        aria-label="Chọn giai đoạn tiến hóa"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5"
      >
        {stages.map((st, idx) => {
          const isSelected = idx === stageIdx;
          const isFinal = idx === stages.length - 1;
          return (
            <button
              key={st.stageCode}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectStage(idx)}
              className="px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer"
              style={
                isSelected
                  ? {
                      backgroundColor: 'var(--vnext-accent-soft)',
                      border: '1px solid var(--vnext-accent-border)',
                    }
                  : {
                      backgroundColor: 'var(--vnext-bg-surface)',
                      border: '1px solid var(--vnext-border-subtle)',
                    }
              }
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="vnext-mono text-[10px] font-bold uppercase tracking-wider"
                  style={{
                    color: isSelected ? 'var(--vnext-accent)' : 'var(--vnext-ink-muted)',
                  }}
                >
                  {st.stageCode}
                </span>
                {isFinal && (
                  <CheckCircle2
                    className="w-3 h-3 shrink-0"
                    style={{ color: 'var(--vnext-sem-success)' }}
                  />
                )}
              </div>
              <div
                className="text-xs font-bold truncate mt-0.5"
                style={{
                  color: isSelected
                    ? 'var(--vnext-ink-primary)'
                    : 'var(--vnext-ink-secondary)',
                }}
              >
                {st.shortTitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Row 2: Per-Stage Scenarios + Simulate (Auto-Play) + Lời dẫn */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {stage.scenarios.map((sc, idx) => {
            const isSelected = idx === scenarioIdx;
            const isFault = sc.kind === 'fault';
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(idx)}
                className="vnext-mono inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors"
                style={
                  isSelected
                    ? {
                        backgroundColor: isFault
                          ? 'var(--vnext-sem-danger-soft)'
                          : 'var(--vnext-sem-success-soft)',
                        color: isFault
                          ? 'var(--vnext-sem-danger)'
                          : 'var(--vnext-sem-success)',
                        border: `1px solid ${isFault ? 'var(--vnext-sem-danger)' : 'var(--vnext-sem-success)'}`,
                      }
                    : {
                        backgroundColor: 'var(--vnext-bg-surface)',
                        color: 'var(--vnext-ink-secondary)',
                        border: '1px solid var(--vnext-border-subtle)',
                      }
                }
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: isFault
                      ? 'var(--vnext-sem-danger)'
                      : 'var(--vnext-sem-success)',
                  }}
                />
                <span>{compactScenarioLabel(sc)}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleSimulate}
            className="vnext-mono inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--vnext-accent)',
              color: 'var(--vnext-accent-contrast)',
            }}
          >
            {autoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoPlaying ? 'Đang chạy' : 'Mô phỏng'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAutoPlaying(false);
              setBeatIdx(0);
            }}
            aria-label="Đặt lại nhịp T1"
            className="p-1.5 rounded-md cursor-pointer"
            style={{
              backgroundColor: 'var(--vnext-bg-surface)',
              color: 'var(--vnext-ink-secondary)',
              border: '1px solid var(--vnext-border-subtle)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowSummary((v) => !v)}
            aria-pressed={showSummary}
            className="vnext-mono inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: showSummary ? 'var(--vnext-accent-soft)' : 'var(--vnext-bg-surface)',
              color: showSummary ? 'var(--vnext-accent)' : 'var(--vnext-ink-secondary)',
              border: `1px solid ${showSummary ? 'var(--vnext-accent-border)' : 'var(--vnext-border-subtle)'}`,
            }}
          >
            {showSummary ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Lời dẫn</span>
          </button>
        </div>
      </div>

      {/* Optional Summary Strip */}
      {showSummary && (
        <p
          className="px-3.5 py-2.5 rounded-lg text-xs sm:text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--vnext-bg-surface)',
            border: '1px solid var(--vnext-border-subtle)',
            color: 'var(--vnext-ink-secondary)',
          }}
        >
          <strong style={{ color: 'var(--vnext-ink-primary)' }}>
            {stage.stageCode} · {stage.fullTitle}:{' '}
          </strong>
          {scenario.summary}
        </p>
      )}

      {/* Isometric 2.5D Stage */}
      <IsoStage
        ariaLabel={`Mô phỏng Isometric ${stage.stageCode} - ${scenario.label}`}
        slug={slug}
        viewBoxWidth={960}
        viewBoxHeight={340}
        isDark={isDark}
      >
        {({ palette, playing, speed }) => {
          const activeSet = new Set(activeBeat?.activeNodeIds ?? []);

          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />

              {/* Pipes with uniform 12px clearance outside every node perimeter */}
              {layoutNodes.slice(0, -1).map((fromItem, idx) => {
                const toItem = layoutNodes[idx + 1];
                const fromEdgeX = fromItem.cx + (fromItem.isDb ? 58 : 88);
                const toEdgeX = toItem.cx - (toItem.isDb ? 58 : 88);
                const fromY = fromItem.cy + 4;
                const toY = toItem.cy + 4;
                const isErrEdge =
                  fromItem.node.status === 'error' || toItem.node.status === 'error';
                const isWarnEdge =
                  !isErrEdge &&
                  (fromItem.node.status === 'warning' || toItem.node.status === 'warning');
                const colorKey = isErrEdge
                  ? 'red'
                  : isWarnEdge
                  ? 'orange'
                  : scenario.kind === 'normal'
                  ? 'green'
                  : 'cyan';
                const packetColor =
                  colorKey === 'red'
                    ? palette.packets.red
                    : colorKey === 'orange'
                    ? palette.packets.orange
                    : colorKey === 'green'
                    ? palette.packets.green
                    : palette.packets.cyan;

                return (
                  <IsoPipe
                    key={`${fromItem.node.id}-${toItem.node.id}`}
                    slug={slug}
                    id={`link-${idx}`}
                    d={`M ${fromEdgeX} ${fromY} L ${toEdgeX} ${toY}`}
                    colorKey={colorKey}
                    dashed={isErrEdge || isWarnEdge}
                    playing={playing}
                    speed={speed}
                    packetColors={[packetColor]}
                    palette={palette}
                  />
                );
              })}

              {/* 2.5D Nodes */}
              {layoutNodes.map(({ node, cx, cy, isDb }) => {
                const isHighlighted = activeSet.size === 0 || activeSet.has(node.id);
                const tone = mapNodeTone(node);

                if (isDb) {
                  return (
                    <IsoDatabase
                      key={node.id}
                      cx={cx}
                      cy={cy - 22}
                      rx={46}
                      ry={19}
                      height={46}
                      tone={tone}
                      title={node.title.replace(/\s*\([^)]*\)\s*/g, '').trim()}
                      dimmed={!isHighlighted}
                      palette={palette}
                    />
                  );
                }

                return (
                  <IsoCube
                    key={node.id}
                    cx={cx}
                    cy={cy - 6}
                    rx={76}
                    ry={42}
                    depth={24}
                    tone={tone}
                    icon={mapNodeIcon(node)}
                    title={splitTitleTwoLines(node.title)}
                    subtitle={shortSubtitle(node.subtitle)}
                    dimmed={!isHighlighted}
                    palette={palette}
                  />
                );
              })}

              {/* Top Layer: Status Badges & Active Beat Callout (ALWAYS on top, zero overlap) */}
              {layoutNodes.map(({ node, cx, cy, isDb }) => {
                if (!node.badgeText) return null;
                const isHighlighted = activeSet.size === 0 || activeSet.has(node.id);
                return (
                  <IsoCallout
                    key={`badge-${node.id}`}
                    x={cx}
                    y={isDb ? cy - 58 : cy - 68}
                    text={node.badgeText}
                    tone={mapNodeTone(node)}
                    dimmed={!isHighlighted}
                    palette={palette}
                  />
                );
              })}

              {activeBeat && (
                <IsoPipeLabel
                  x={480}
                  y={308}
                  text={`${activeBeat.timeTag.toUpperCase()} · ${activeBeat.label}`}
                  colorKey={
                    activeBeat.severity === 'error'
                      ? 'red'
                      : activeBeat.severity === 'warning'
                      ? 'orange'
                      : activeBeat.severity === 'success'
                      ? 'green'
                      : 'cyan'
                  }
                  palette={palette}
                />
              )}
            </>
          );
        }}
      </IsoStage>

      {/* Row 3: 4 Live Telemetry Chips */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {scenario.metrics.map((m) => (
          <div
            key={m.label}
            className="px-3 py-2 rounded-lg flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--vnext-bg-surface)',
              border: '1px solid var(--vnext-border-subtle)',
            }}
          >
            <span className="text-[11px] truncate" style={{ color: 'var(--vnext-ink-muted)' }}>
              {m.label}
            </span>
            <span
              className="vnext-mono text-xs font-bold shrink-0"
              style={{
                color:
                  m.tone === 'bad'
                    ? 'var(--vnext-sem-danger)'
                    : m.tone === 'warn'
                    ? 'var(--vnext-sem-warn)'
                    : m.tone === 'good'
                    ? 'var(--vnext-sem-success)'
                    : 'var(--vnext-ink-primary)',
              }}
            >
              {m.value}
            </span>
          </div>
        ))}
      </div>

      {/* Row 4: 4-Beat Interactive Timeline (T1 -> T4) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {timeline.map((beat, idx) => {
          const isCurrent = idx === beatIdx;
          const dotColor =
            beat.severity === 'error'
              ? 'var(--vnext-sem-danger)'
              : beat.severity === 'warning'
              ? 'var(--vnext-sem-warn)'
              : beat.severity === 'success'
              ? 'var(--vnext-sem-success)'
              : 'var(--vnext-accent)';
          return (
            <button
              key={beat.timeTag}
              type="button"
              onClick={() => {
                setAutoPlaying(false);
                setBeatIdx(idx);
              }}
              className="px-3 py-2 rounded-lg text-left transition-colors cursor-pointer"
              style={
                isCurrent
                  ? {
                      backgroundColor: 'var(--vnext-accent-soft)',
                      border: '1px solid var(--vnext-accent-border)',
                    }
                  : {
                      backgroundColor: 'var(--vnext-bg-surface)',
                      border: '1px solid var(--vnext-border-subtle)',
                    }
              }
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span
                  className="vnext-mono text-[10.5px] font-bold uppercase"
                  style={{ color: dotColor }}
                >
                  {beat.timeTag}
                </span>
                <span
                  className="text-xs font-semibold truncate"
                  style={{ color: 'var(--vnext-ink-primary)' }}
                >
                  {beat.label}
                </span>
              </div>
              {isCurrent && (
                <p
                  className="text-[11.5px] leading-snug mt-1"
                  style={{ color: 'var(--vnext-ink-secondary)' }}
                >
                  {beat.detail}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Row 5: Bottom Causal Driver Bar + Quick Jump to Next Stage */}
      <div
        className="px-3.5 py-2.5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        style={{
          backgroundColor: nextStage
            ? 'var(--vnext-sem-danger-soft)'
            : 'var(--vnext-sem-success-soft)',
          border: `1px solid ${nextStage ? 'var(--vnext-sem-danger)' : 'var(--vnext-sem-success)'}`,
        }}
      >
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold min-w-0">
          {nextStage ? (
            <AlertTriangle
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--vnext-sem-danger)' }}
            />
          ) : (
            <CheckCircle2
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--vnext-sem-success)' }}
            />
          )}
          <span
            className="truncate"
            style={{
              color: nextStage ? 'var(--vnext-sem-danger)' : 'var(--vnext-sem-success)',
            }}
          >
            {stage.stageCode}: {stage.evolutionTriggerLabel}
          </span>
        </div>

        {nextStage && (
          <button
            type="button"
            onClick={() => handleSelectStage(stageIdx + 1)}
            className="vnext-mono inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold shrink-0 cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: 'var(--vnext-accent)',
              color: 'var(--vnext-accent-contrast)',
            }}
          >
            <span>
              Tiếp → {nextStage.stageCode}: {nextStage.shortTitle}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
