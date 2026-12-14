/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shared True Isometric 2:1 interactive SVG stage for Evolution Stages (GĐ 0 → GĐ 5).
 * Used by both EvolutionInteractiveLadder (Learn & Slide demos) and Slide 03 (EvolutionStageVisualizer).
 * Pure SVG (zero <foreignObject>), 6-layer hexagonal blocks & DB cylinders positioned on a 2:1
 * staggered isometric grid, floating pills, mini pressure gauges, alert glow, click-to-inspect.
 */

import React from 'react';
import {
  EvolutionSimulationNode,
  EvolutionSimulationScenario,
  EvolutionStageItem,
} from '../../types/architecture';
import { TactileSvgStageBackdrop } from './tactile-svg-stage-backdrop';
import {
  DiagramToneKey,
  MONO_FONT,
  TalkDiagramPalette,
} from './talk-diagram-palette';
import {
  IsoCylinder25D,
  IsoFloatingPill,
  IsoGlyphKind,
  IsoHexBlock,
  IsoMiniGauge,
  IsoPacketKind,
  IsoPillVariant,
  IsometricPacket,
  IsometricSvgDefs,
} from './isometric-svg-primitives';

export const EVO_CANVAS_WIDTH = 920;
export const EVO_CANVAS_HEIGHT = 278;

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

function isCylinderNode(node: EvolutionSimulationNode): boolean {
  switch (node.icon) {
    case 'database_wal':
    case 'outbox_tray':
    case 'consumer_inbox':
    case 'quarantine_vault':
      return true;
    default: {
      const t = node.title.toLowerCase();
      return t.includes('db') || t.includes('postgres') || t.includes('outbox');
    }
  }
}

function mapNodeGlyph(node: EvolutionSimulationNode): IsoGlyphKind {
  switch (node.icon) {
    case 'database_wal':
      return 'database';
    case 'outbox_tray':
      return 'outbox';
    case 'relay_worker':
      return 'relay';
    case 'nats_stream':
    case 'replay_tape':
      return 'broker';
    case 'warehouse_box':
    case 'credit_card':
      return 'consumer';
    case 'consumer_inbox':
      return 'inbox';
    case 'fencing_shield':
      return 'shield';
    case 'quarantine_vault':
      return 'quarantine';
    case 'parallel_lanes':
      return 'lanes';
    case 'check_stamp':
      return 'check';
    case 'broken_wire':
    case 'ghost_order':
    case 'poison_flask':
    case 'traffic_jam':
    case 'cross_stamp':
    case 'bell_alert':
    case 'lease_clock':
      return 'alert';
    default:
      return 'server';
  }
}

function resolveTone(node: EvolutionSimulationNode, isTargetHealthy: boolean): DiagramToneKey {
  if (!isTargetHealthy && node.status === 'error') return 'red';
  if (!isTargetHealthy && node.status === 'warning') {
    if (node.icon === 'nats_stream' || node.icon === 'replay_tape') return 'orange';
    return 'yellow';
  }
  const lowerId = node.id.toLowerCase();
  const lowerTitle = node.title.toLowerCase();
  if (
    lowerId === 'api' ||
    lowerTitle.includes('api') ||
    lowerTitle.includes('monolith') ||
    lowerTitle.includes('client')
  ) {
    return 'blue';
  }
  switch (node.icon) {
    case 'database_wal':
    case 'outbox_tray':
    case 'partition_scissors':
      return 'purple';
    case 'relay_worker':
    case 'lease_clock':
    case 'fencing_shield':
    case 'parallel_lanes':
      return 'yellow';
    case 'nats_stream':
    case 'replay_tape':
    case 'quarantine_vault':
      return 'orange';
    case 'consumer_inbox':
    case 'warehouse_box':
    case 'credit_card':
    case 'check_stamp':
      return 'green';
    case 'ghost_order':
    case 'poison_flask':
    case 'broken_wire':
    case 'traffic_jam':
    case 'cross_stamp':
    case 'bell_alert':
      return 'red';
    default:
      return node.status === 'success' ? 'green' : 'slab';
  }
}

function resolveNodeGauge(
  scenarioId: string,
  node: EvolutionSimulationNode,
  isTargetHealthy: boolean
): { percent: number; label: string; level: 'good' | 'warn' | 'bad' } | null {
  if (scenarioId === 'gd2_pool_exhaust' && node.id === 'pg_pool') {
    return { percent: 100, label: 'Pool 100%', level: 'bad' };
  }
  if (scenarioId === 'gd2_pool_exhaust' && node.id === 'nats_lag') {
    return { percent: 88, label: '500ms+', level: 'bad' };
  }
  if (scenarioId === 'gd3_race_select' && node.id === 'nats') {
    return { percent: 90, label: '2× dup', level: 'warn' };
  }
  if (scenarioId === 'gd3_stale_worker' && node.id === 'w1') {
    return { percent: 96, label: 'Pause 45s', level: 'bad' };
  }
  if (scenarioId === 'gd4_double_charge' && node.id === 'db') {
    return { percent: 100, label: '2× charge', level: 'bad' };
  }
  if (scenarioId === 'gd4_poison' && node.id === 'queue') {
    return { percent: 98, label: 'Blocked', level: 'bad' };
  }
  if (isTargetHealthy && (node.id === 'outbox' || node.id === 'pg')) {
    return { percent: 24, label: 'Pool 24%', level: 'good' };
  }
  if (isTargetHealthy && (node.id === 'inbox' || node.id === 'consumer')) {
    return { percent: 18, label: '0× dup', level: 'good' };
  }
  return null;
}

/** Computes staggered 2:1 isometric coordinates for 3 or 4 nodes. */
function getStaggeredCoords(count: number): { cx: number; cy: number }[] {
  if (count === 3) {
    return [
      { cx: 188, cy: 156 },
      { cx: 460, cy: 112 },
      { cx: 732, cy: 156 },
    ];
  }
  if (count === 4) {
    return [
      { cx: 144, cy: 162 },
      { cx: 356, cy: 114 },
      { cx: 568, cy: 162 },
      { cx: 778, cy: 114 },
    ];
  }
  const spacing = Math.floor(720 / Math.max(1, count - 1));
  return Array.from({ length: count }, (_, idx) => ({
    cx: 100 + idx * spacing,
    cy: idx % 2 === 0 ? 158 : 114,
  }));
}

/** Generates a 2:1 isometric elbow link between two staggered node centers. */
function buildIsoLink(
  from: { cx: number; cy: number },
  to: { cx: number; cy: number },
  fromIsCyl: boolean,
  toIsCyl: boolean
): { path: string; midX: number; midY: number } {
  const startOffset = fromIsCyl ? 44 : 60;
  const endOffset = toIsCyl ? 46 : 62;
  const x1 = from.cx + startOffset;
  const y1 = from.cy + 4;
  const x2 = to.cx - endOffset;
  const y2 = to.cy + 4;
  const midX = Math.round((x1 + x2) / 2);
  const midY = Math.round((y1 + y2) / 2);

  const bendX = midX;
  const dirY = y2 >= y1 ? 1 : -1;
  const r = Math.min(10, Math.abs(y2 - y1) / 2);

  if (Math.abs(y2 - y1) < 6) {
    return { path: `M ${x1} ${y1} L ${x2} ${y2}`, midX, midY };
  }

  return {
    path: `M ${x1} ${y1} L ${bendX - r} ${y1} Q ${bendX} ${y1} ${bendX} ${y1 + dirY * r} L ${bendX} ${y2 - dirY * r} Q ${bendX} ${y2} ${bendX + r} ${y2} L ${x2} ${y2}`,
    midX,
    midY,
  };
}

export interface EvolutionIsometricCanvasProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  idPrefix: string;
  stage: EvolutionStageItem;
  scenario: EvolutionSimulationScenario;
  activeBeat: EvolutionSimulationScenario['timeline'][number] | null;
  activeBeatIdx: number | null;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  palette: TalkDiagramPalette;
  isDark: boolean;
  isPaused: boolean;
  isPlaying: boolean;
  replayTick: number;
  focusLens: boolean;
  maxHeightStyle?: string;
}

export const EvolutionIsometricCanvas: React.FC<EvolutionIsometricCanvasProps> = ({
  svgRef,
  idPrefix,
  stage,
  scenario,
  activeBeat,
  activeBeatIdx,
  selectedNodeId,
  onSelectNode,
  palette,
  isDark,
  isPaused,
  isPlaying,
  replayTick,
  focusLens,
  maxHeightStyle = 'max(225px, calc(100vh - 430px))',
}) => {
  const isTargetHealthy = Boolean(stage.isTargetArchitecture);
  const nodes = scenario.nodes;
  const timeline = scenario.timeline;
  const coords = getStaggeredCoords(nodes.length);

  const marker = (id: string, color: string) => (
    <marker id={`${idPrefix}-${id}`} markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto">
      <polygon points="0 0, 7 3, 0 6" fill={color} />
    </marker>
  );

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${EVO_CANVAS_WIDTH} ${EVO_CANVAS_HEIGHT}`}
      role="img"
      aria-labelledby={`${idPrefix}-title ${idPrefix}-desc`}
      className="w-full max-w-[940px] h-auto block"
      style={{ maxHeight: maxHeightStyle }}
    >
      <title id={`${idPrefix}-title`}>
        {stage.stageCode}: {stage.shortTitle} (Isometric 2.5D)
      </title>
      <desc id={`${idPrefix}-desc`}>
        Sơ đồ Isometric 2.5D của {stage.stageCode}: {nodes.map((n) => n.title).join(' → ')}.
      </desc>

      <defs>
        <IsometricSvgDefs idPrefix={idPrefix} isDark={isDark} />
        {marker('arrow-link', palette.link)}
        {marker('arrow-success', palette.success)}
        {marker('arrow-danger', palette.danger)}
        {marker('arrow-amber', palette.amber)}
        {marker('arrow-ink', palette.inkStroke)}
      </defs>

      <g data-export-bg="true" onClick={() => onSelectNode(null)}>
        <TactileSvgStageBackdrop
          idPrefix={idPrefix}
          width={EVO_CANVAS_WIDTH}
          height={EVO_CANVAS_HEIGHT}
          palette={palette}
        />
      </g>

      {/* Top left stage eyebrow */}
      <text
        x="24"
        y="24"
        fill={isTargetHealthy ? palette.success : palette.muted}
        fontSize="9.2"
        fontWeight="700"
        fontFamily={MONO_FONT}
        letterSpacing="0.11em"
      >
        {isTargetHealthy
          ? '✓ PRODUCTION BASELINE · 0 DUPLICATE SIDE-EFFECT'
          : `${stage.stageCode} · ${stage.evolutionTriggerLabel.toUpperCase()}`}
      </text>

      {/* Click-to-inspect subtle affordance top right */}
      <text
        x={EVO_CANVAS_WIDTH - 24}
        y="24"
        textAnchor="end"
        fill={palette.muted}
        fontSize="8.8"
        fontWeight="600"
        fontFamily={MONO_FONT}
      >
        BẤM VÀO KHỐI ĐỂ SOI CHI TIẾT
      </text>

      {/* Staggered 2:1 Isometric Connectors (drawn BEFORE blocks) */}
      {nodes.slice(0, -1).map((node, idx) => {
        const nextNode = nodes[idx + 1];
        const fromPt = coords[idx];
        const toPt = coords[idx + 1];
        const link = buildIsoLink(fromPt, toPt, isCylinderNode(node), isCylinderNode(nextNode));

        const isEdgeDanger = !isTargetHealthy && (node.status === 'error' || nextNode.status === 'error');
        const isEdgeWarn =
          !isTargetHealthy && !isEdgeDanger && (node.status === 'warning' || nextNode.status === 'warning');
        const edgeColor = isTargetHealthy
          ? palette.success
          : isEdgeDanger
          ? palette.danger
          : isEdgeWarn
          ? palette.amber
          : isDark
          ? '#dfe2e8'
          : '#1d1b18';
        const markerId = isTargetHealthy
          ? 'arrow-success'
          : isEdgeDanger
          ? 'arrow-danger'
          : isEdgeWarn
          ? 'arrow-amber'
          : 'arrow-ink';
        const packetKind: IsoPacketKind = isTargetHealthy
          ? 'response'
          : isEdgeDanger
          ? 'fail'
          : isEdgeWarn
          ? 'message'
          : 'request';

        const isEdgeActive =
          activeBeat !== null &&
          (activeBeat.activeNodeIds.includes(node.id) || activeBeat.activeNodeIds.includes(nextNode.id));
        const edgeOpacity = activeBeat && !isEdgeActive ? (focusLens ? 0.16 : 0.34) : 1;

        return (
          <g key={`link-${node.id}-${nextNode.id}`} opacity={edgeOpacity} style={{ transition: 'opacity 180ms ease' }}>
            <path
              d={link.path}
              fill="none"
              stroke={edgeColor}
              strokeWidth={isEdgeActive ? 2.4 : 1.9}
              strokeDasharray={isEdgeDanger ? '6 5' : undefined}
              markerEnd={`url(#${idPrefix}-${markerId})`}
            />
            {(isPlaying || isEdgeActive || activeBeat === null) && (
              <IsometricPacket
                path={link.path}
                kind={packetKind}
                durationMs={isPlaying || isEdgeActive ? 1300 : 1950}
                delayRatio={idx * 0.28}
                isPaused={isPaused}
                replayTick={replayTick}
                isDark={isDark}
                stopAtRatio={isEdgeDanger ? 0.68 : 1}
              />
            )}
            {isEdgeDanger && (
              <g transform={`translate(${link.midX}, ${link.midY})`}>
                <circle r="8.5" fill={palette.paper} stroke={palette.danger} strokeWidth="1.7" />
                <path
                  d="M-3.5,-3.5 L3.5,3.5 M3.5,-3.5 L-3.5,3.5"
                  stroke={palette.danger}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            )}
          </g>
        );
      })}

      {/* True Isometric 2:1 Nodes + Floating Pills + Mini Load Gauges */}
      {nodes.map((node, idx) => {
        const pt = coords[idx];
        const cyl = isCylinderNode(node);
        const toneKey = resolveTone(node, isTargetHealthy);
        const isBeatFocused = activeBeat ? activeBeat.activeNodeIds.includes(node.id) : false;
        const isSelected = selectedNodeId === node.id;
        const dimmed =
          (activeBeat !== null && !isBeatFocused && !isSelected) ||
          (selectedNodeId !== null && !isSelected && focusLens);
        const isBottleneck = !isTargetHealthy && node.status === 'error';
        const gauge = resolveNodeGauge(scenario.id, node, isTargetHealthy);

        const pillVariant: IsoPillVariant = isBottleneck
          ? 'danger'
          : isTargetHealthy
          ? 'success'
          : node.status === 'warning'
          ? 'warn'
          : 'neutral';

        const pillText = truncateText(node.badgeText, nodes.length >= 4 ? 17 : 22);
        const titleText = truncateText(node.title, nodes.length >= 4 ? 14 : 18);
        const subText = truncateText(node.subtitle, nodes.length >= 4 ? 14 : 18);

        const topPillY = cyl ? pt.cy - 44 : pt.cy - 54;
        const bottomPillY = cyl ? pt.cy + 58 : pt.cy + 68;

        return (
          <g key={node.id}>
            {cyl ? (
              <IsoCylinder25D
                idPrefix={idPrefix}
                cx={pt.cx}
                cy={pt.cy}
                rx={44}
                ry={15}
                bodyH={42}
                toneKey={toneKey}
                palette={palette}
                isDark={isDark}
                title={titleText}
                subtitle={subText}
                alert={isBottleneck}
                active={isBeatFocused}
                selected={isSelected}
                dimmed={dimmed}
                dashed={isBottleneck}
                onClick={() => onSelectNode(isSelected ? null : node.id)}
              />
            ) : (
              <IsoHexBlock
                idPrefix={idPrefix}
                cx={pt.cx}
                cy={pt.cy}
                rx={64}
                ry={36}
                depth={20}
                toneKey={toneKey}
                palette={palette}
                isDark={isDark}
                glyph={mapNodeGlyph(node)}
                title={titleText}
                subtitle={subText}
                alert={isBottleneck}
                active={isBeatFocused}
                selected={isSelected}
                dimmed={dimmed}
                dashed={isBottleneck}
                onClick={() => onSelectNode(isSelected ? null : node.id)}
              />
            )}

            {/* Top Mini Load Gauge OR Bottleneck Callout Pill */}
            {gauge ? (
              <IsoMiniGauge
                x={pt.cx}
                y={topPillY}
                percent={gauge.percent}
                label={gauge.label}
                level={gauge.level}
                palette={palette}
                isDark={isDark}
              />
            ) : (
              isBottleneck && (
                <IsoFloatingPill
                  x={pt.cx}
                  y={topPillY}
                  text="▲ BOTTLENECK"
                  variant="danger"
                  palette={palette}
                  isDark={isDark}
                />
              )
            )}

            {/* Bottom Floating Status Pill */}
            <IsoFloatingPill
              x={pt.cx}
              y={bottomPillY}
              text={pillText}
              variant={pillVariant}
              palette={palette}
              isDark={isDark}
              dotColor={
                pillVariant === 'danger'
                  ? palette.danger
                  : pillVariant === 'success'
                  ? palette.success
                  : pillVariant === 'warn'
                  ? palette.amber
                  : palette.link
              }
            />
          </g>
        );
      })}

      {/* Bottom 4-beat inline progress dots */}
      <g transform="translate(88, 254)">
        <line x1="0" y1="6" x2={EVO_CANVAS_WIDTH - 176} y2="6" stroke={palette.rule} strokeWidth="1.3" />
        {timeline.map((beat, idx) => {
          const span = EVO_CANVAS_WIDTH - 176;
          const x = timeline.length > 1 ? Math.round((idx / (timeline.length - 1)) * span) : Math.round(span / 2);
          const isCurrent = activeBeatIdx === idx;
          const isPast = activeBeatIdx !== null && idx < activeBeatIdx;
          const dotColor =
            beat.severity === 'error'
              ? palette.danger
              : beat.severity === 'warning'
              ? palette.amber
              : beat.severity === 'success'
              ? palette.success
              : palette.link;
          return (
            <g key={beat.timeTag}>
              <circle
                cx={x}
                cy="6"
                r={isCurrent ? 6.2 : 4}
                fill={isCurrent || isPast ? dotColor : palette.paper}
                stroke={dotColor}
                strokeWidth="1.8"
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
};
