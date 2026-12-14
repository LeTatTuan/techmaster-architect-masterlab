/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * True Isometric 2.5D Packet Flow Canvas for all 5 MasterLab topics
 * (caching, grpc, saga, outbox / outbox-v2).
 * Pure SVG (zero <foreignObject>, zero CSS var(...) inside SVG) reusing
 * `isometric-svg-primitives.tsx` + `TactileSvgStageBackdrop`.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NodeItem,
  NodeConnection,
  PacketItem,
  ContentTopicId,
  PacketType,
} from '../types/architecture';
import { DiagramViewport } from './diagrams/DiagramViewport';
import { TactileSvgStageBackdrop } from './slides/tactile-svg-stage-backdrop';
import {
  DiagramToneKey,
  getTalkDiagramPalette,
  MONO_FONT,
} from './slides/talk-diagram-palette';
import {
  IsoCylinder25D,
  IsoFloatingPill,
  IsoGlyphKind,
  IsoHexBlock,
  IsoHudMetric,
  IsoHudStrip,
  IsometricPacket,
  IsometricSvgDefs,
  IsoPacketKind,
  IsoPacketLegend,
  IsoPlaybackControls,
} from './slides/isometric-svg-primitives';

interface PacketFlowCanvasProps {
  topicId: ContentTopicId;
  nodes: NodeItem[];
  connections: NodeConnection[];
  activePackets: PacketItem[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  isDark: boolean;
  modeLabel?: string;
  exportSlug?: string;
  hudMetrics?: IsoHudMetric[];
  isPausedExternal?: boolean;
  onTogglePauseExternal?: () => void;
  onReplayExternal?: () => void;
}

interface IsoPoint {
  cx: number;
  cy: number;
}

const VIEWBOX_W = 880;
const VIEWBOX_H = 500;

/** Carefully balanced 2:1 isometric canvas coordinates for all 4 base topologies */
const TOPIC_ISO_POSITIONS: Record<ContentTopicId, Record<string, IsoPoint>> = {
  caching: {
    client_a: { cx: 168, cy: 156 },
    client_b: { cx: 168, cy: 334 },
    redis_primary: { cx: 452, cy: 238 },
    database: { cx: 716, cy: 238 },
  },
  grpc: {
    external_client: { cx: 148, cy: 244 },
    envoy_gateway: { cx: 416, cy: 244 },
    order_service: { cx: 696, cy: 154 },
    inventory_service: { cx: 696, cy: 336 },
  },
  saga: {
    saga_orchestrator: { cx: 440, cy: 138 },
    order_service: { cx: 176, cy: 332 },
    inventory_service: { cx: 440, cy: 354 },
    payment_service: { cx: 704, cy: 332 },
  },
  outbox: {
    business_api: { cx: 158, cy: 150 },
    postgres_outbox: { cx: 158, cy: 334 },
    polling_publisher: { cx: 446, cy: 334 },
    nats_jetstream: { cx: 446, cy: 150 },
    consumer_inbox: { cx: 726, cy: 242 },
  },
};

function mapNodeToneAndGlyph(node: NodeItem): {
  toneKey: DiagramToneKey;
  glyph: IsoGlyphKind;
  isCylinder: boolean;
} {
  if (node.status === 'failed') {
    return {
      toneKey: 'red',
      glyph: 'alert',
      isCylinder: node.kind === 'database' || node.kind === 'redis',
    };
  }
  if (node.status === 'invalidated') {
    return {
      toneKey: 'orange',
      glyph: 'alert',
      isCylinder: node.kind === 'database' || node.kind === 'redis',
    };
  }

  switch (node.kind) {
    case 'database':
      return {
        toneKey: node.status === 'success' ? 'green' : 'purple',
        glyph: 'database',
        isCylinder: true,
      };
    case 'redis':
    case 'cache':
      return {
        toneKey: 'green',
        glyph: 'database',
        isCylinder: true,
      };
    case 'client':
      return {
        toneKey: node.status === 'success' ? 'green' : 'slab',
        glyph: 'server',
        isCylinder: false,
      };
    case 'gateway':
      return {
        toneKey: 'orange',
        glyph: 'relay',
        isCylinder: false,
      };
    case 'orchestrator':
      return {
        toneKey: 'yellow',
        glyph: 'lanes',
        isCylinder: false,
      };
    case 'event_bus':
      return {
        toneKey: 'yellow',
        glyph: 'broker',
        isCylinder: false,
      };
    case 'internal_service':
    default:
      return {
        toneKey: node.status === 'success' ? 'green' : 'blue',
        glyph: node.id.includes('inbox') ? 'inbox' : node.id.includes('poll') ? 'relay' : 'server',
        isCylinder: false,
      };
  }
}

function mapPacketKind(type: PacketType): IsoPacketKind {
  switch (type) {
    case 'response':
    case 'commit':
      return 'response';
    case 'invalidation':
    case 'compensate':
      return 'message';
    case 'stream':
      return 'write';
    case 'error':
      return 'fail';
    case 'request':
    default:
      return 'request';
  }
}

function buildCurvedIsoPath(a: IsoPoint, b: IsoPoint, curveOffset = 0): {
  d: string;
  midX: number;
  midY: number;
} {
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  const dist = Math.hypot(dx, dy) || 1;
  const trimStart = Math.min(58, dist * 0.25);
  const trimEnd = Math.min(62, dist * 0.26);

  const sx = a.cx + (dx / dist) * trimStart;
  const sy = a.cy + (dy / dist) * trimStart;
  const ex = b.cx - (dx / dist) * trimEnd;
  const ey = b.cy - (dy / dist) * trimEnd;

  // Gentle perpendicular bend for parallel or bidirectional links
  const nx = -dy / dist;
  const ny = dx / dist;
  const mx = (sx + ex) / 2 + nx * curveOffset;
  const my = (sy + ey) / 2 + ny * curveOffset;

  const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  const midX = 0.25 * sx + 0.5 * mx + 0.25 * ex;
  const midY = 0.25 * sy + 0.5 * my + 0.25 * ey;
  return { d, midX, midY };
}

export const PacketFlowCanvas: React.FC<PacketFlowCanvasProps> = ({
  topicId,
  nodes,
  connections,
  activePackets,
  selectedNodeId,
  onSelectNode,
  isDark,
  modeLabel = 'Isometric 2.5D Topology',
  exportSlug,
  hudMetrics,
  isPausedExternal,
  onTogglePauseExternal,
  onReplayExternal,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [focusLens, setFocusLens] = useState(false);
  const [localPaused, setLocalPaused] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isPaused = isPausedExternal ?? localPaused;
  const handleTogglePause = () => {
    if (onTogglePauseExternal) onTogglePauseExternal();
    else setLocalPaused((p) => !p);
  };
  const handleReplay = () => {
    setReplayTick((t) => t + 1);
    if (onReplayExternal) onReplayExternal();
    else setLocalPaused(false);
  };

  // Close stage fullscreen on Escape
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const positions = TOPIC_ISO_POSITIONS[topicId] || {};
  const idPrefix = `pfc-${topicId}-${isDark ? 'd' : 'l'}`;

  const getPos = (node: NodeItem, idx: number): IsoPoint => {
    if (positions[node.id]) return positions[node.id];
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    return { cx: 180 + col * 260, cy: 165 + row * 175 };
  };

  const nodePosMap = useMemo(() => {
    const map: Record<string, IsoPoint> = {};
    nodes.forEach((n, idx) => {
      map[n.id] = getPos(n, idx);
    });
    return map;
  }, [nodes, topicId]);

  const activeNodeIds = useMemo(() => {
    const set = new Set<string>();
    nodes.forEach((n) => {
      if (n.status !== 'idle') set.add(n.id);
    });
    activePackets.forEach((p) => {
      set.add(p.from);
      set.add(p.to);
    });
    if (selectedNodeId) set.add(selectedNodeId);
    return set;
  }, [nodes, activePackets, selectedNodeId]);

  const computedHudMetrics: IsoHudMetric[] = useMemo(() => {
    if (hudMetrics && hudMetrics.length > 0) return hudMetrics;
    const failedCount = nodes.filter((n) => n.status === 'failed').length;
    const warnCount = nodes.filter((n) => n.status === 'invalidated').length;
    const healthyActive = nodes.filter(
      (n) => n.status === 'active' || n.status === 'success' || n.status === 'processing'
    ).length;
    const hasErrorPkt = activePackets.some((p) => p.type === 'error');
    const primaryProto = connections[0]?.protocol || 'RPC / Event';

    return [
      {
        label: 'Nodes Hoạt Động',
        value: `${healthyActive}/${nodes.length}`,
        tone: failedCount > 0 ? 'bad' : warnCount > 0 ? 'warn' : 'good',
      },
      {
        label: 'Gói Tin Đang Bay',
        value: `${activePackets.length} pkt`,
        tone: hasErrorPkt ? 'bad' : activePackets.length > 0 ? 'good' : 'neutral',
      },
      {
        label: 'Trạng Thái',
        value: failedCount > 0 || hasErrorPkt ? 'FAULT DETECTED' : warnCount > 0 ? 'WARNING' : 'HEALTHY',
        tone: failedCount > 0 || hasErrorPkt ? 'bad' : warnCount > 0 ? 'warn' : 'good',
      },
      {
        label: 'Giao Thức Chính',
        value: primaryProto,
        tone: 'neutral',
      },
    ];
  }, [hudMetrics, nodes, activePackets, connections]);

  const changeKey = `${topicId}-${activePackets.map((p) => p.id).join('|')}-${nodes
    .map((n) => n.status)
    .join(',')}`;

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;

  const content = (
    <div className={isFullscreen ? 'dts-stage-full flex flex-col bg-[var(--stage-bg)] rounded-[14px] overflow-hidden border-[1.5px] border-[var(--stroke)]' : 'flex flex-col gap-2.5'}>
      {/* Top Stage Overlay Bar: Metrics HUD (Left) + Playback Controls (Right) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 px-1">
        <div className="flex-1 min-w-0">
          <IsoHudStrip metrics={computedHudMetrics} changeKey={changeKey} compact />
        </div>
        <IsoPlaybackControls
          isPaused={isPaused}
          onReplay={handleReplay}
          onTogglePause={handleTogglePause}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen((f) => !f)}
        />
      </div>

      {/* Main Pan/Zoom SVG Stage */}
      <DiagramViewport
        title={modeLabel}
        subtitle={`Isometric 2.5D · ${nodes.length} thành phần`}
        exportSlug={exportSlug || `masterlab-${topicId}-isometric`}
        isDark={isDark}
        focusLens={focusLens}
        onToggleFocusLens={() => setFocusLens((f) => !f)}
        svgRef={svgRef}
        minHeightClass={isFullscreen ? 'flex-1 min-h-[520px]' : 'min-h-[420px]'}
        footerLeft={<IsoPacketLegend isDark={isDark} />}
        footerRight={
          selectedNode ? (
            <span className="font-mono text-[11px] text-[var(--ink)] font-semibold">
              Inspecting: {selectedNode.label} ({selectedNode.status.toUpperCase()})
            </span>
          ) : (
            'Click khối 2.5D để inspect bộ nhớ & trạng thái'
          )
        }
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
          className="w-full h-auto max-h-[500px] block"
          role="img"
          aria-label={`Sơ đồ kiến trúc Isometric 2.5D cho ${topicId}`}
        >
          <defs>
            <IsometricSvgDefs idPrefix={idPrefix} isDark={isDark} />
            <marker
              id={`${idPrefix}-arrow`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.4"
              markerHeight="5.4"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 Z" fill={palette.link} />
            </marker>
            <marker
              id={`${idPrefix}-arrow-err`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.4"
              markerHeight="5.4"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 Z" fill={palette.danger} />
            </marker>
            <marker
              id={`${idPrefix}-arrow-muted`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 Z" fill={palette.muted} />
            </marker>
          </defs>

          {/* Layer 1: Isometric 28x14 Radial-Fade Backdrop */}
          <TactileSvgStageBackdrop
            idPrefix={idPrefix}
            width={VIEWBOX_W}
            height={VIEWBOX_H}
            palette={palette}
          />

          {/* Layer 2: Base Static Topology Connections */}
          <g>
            {connections.map((conn) => {
              const pA = nodePosMap[conn.from];
              const pB = nodePosMap[conn.to];
              if (!pA || !pB) return null;

              const hasActivePacket = activePackets.some(
                (p) =>
                  (p.from === conn.from && p.to === conn.to) ||
                  (conn.bidirectional && p.from === conn.to && p.to === conn.from)
              );
              const isDimmed = focusLens && !hasActivePacket;
              const { d, midX, midY } = buildCurvedIsoPath(pA, pB, 0);

              return (
                <g key={conn.id} opacity={isDimmed ? 0.25 : 1} data-focus-dim={isDimmed ? 'true' : undefined}>
                  <path
                    d={d}
                    fill="none"
                    stroke={hasActivePacket ? palette.link : palette.muted}
                    strokeWidth={hasActivePacket ? 2.1 : 1.5}
                    strokeDasharray={hasActivePacket ? undefined : '5,4.5'}
                    strokeLinecap="round"
                    markerEnd={`url(#${idPrefix}-${hasActivePacket ? 'arrow' : 'arrow-muted'})`}
                  />
                  {!hasActivePacket && (
                    <text
                      x={midX}
                      y={midY - 7}
                      textAnchor="middle"
                      fontFamily={MONO_FONT}
                      fontSize="9.5"
                      fontWeight="600"
                      fill={palette.muted}
                    >
                      {conn.protocol}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Layer 3: Active Packet Paths + Animated Isometric Packets */}
          <g>
            {activePackets.map((pkt, idx) => {
              const pFrom = nodePosMap[pkt.from];
              const pTo = nodePosMap[pkt.to];
              if (!pFrom || !pTo) return null;

              const kind = mapPacketKind(pkt.type);
              const curveOffset = activePackets.length > 1 ? (idx % 2 === 0 ? -18 : 18) : -8;
              const { d, midX, midY } = buildCurvedIsoPath(pFrom, pTo, curveOffset);
              const isErr = pkt.type === 'error';

              return (
                <g key={pkt.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke={isErr ? palette.danger : palette.link}
                    strokeWidth={2.2}
                    strokeDasharray={isErr ? '7,5' : undefined}
                    strokeLinecap="round"
                    markerEnd={`url(#${idPrefix}-${isErr ? 'arrow-err' : 'arrow'})`}
                  />
                  <IsometricPacket
                    path={d}
                    kind={kind}
                    durationMs={isErr ? 1400 : 1850}
                    delayRatio={(idx * 0.28) % 1}
                    isPaused={isPaused}
                    replayTick={replayTick}
                    isDark={isDark}
                  />
                  <IsoFloatingPill
                    x={midX}
                    y={midY - 12}
                    text={pkt.label.length > 28 ? `${pkt.label.slice(0, 27)}…` : pkt.label}
                    variant={
                      pkt.type === 'error'
                        ? 'danger'
                        : pkt.type === 'commit' || pkt.type === 'response'
                          ? 'success'
                          : pkt.type === 'invalidation' || pkt.type === 'compensate'
                            ? 'warn'
                            : 'neutral'
                    }
                    palette={palette}
                    isDark={isDark}
                  />
                </g>
              );
            })}
          </g>

          {/* Layer 4: 6-Layer True Isometric 2.5D Nodes */}
          <g>
            {nodes.map((node) => {
              const pos = nodePosMap[node.id];
              if (!pos) return null;
              const { toneKey, glyph, isCylinder } = mapNodeToneAndGlyph(node);
              const isSelected = selectedNodeId === node.id;
              const isAlert = node.status === 'failed';
              const isActive =
                node.status === 'active' ||
                node.status === 'processing' ||
                node.status === 'success';
              const isDimmed = focusLens && !activeNodeIds.has(node.id);

              return (
                <g key={node.id} data-interactive="true">
                  {isCylinder ? (
                    <IsoCylinder25D
                      idPrefix={idPrefix}
                      cx={pos.cx}
                      cy={pos.cy}
                      rx={48}
                      ry={17}
                      bodyH={44}
                      toneKey={toneKey}
                      palette={palette}
                      isDark={isDark}
                      title={node.label}
                      subtitle={node.sublabel}
                      alert={isAlert}
                      active={isActive}
                      selected={isSelected}
                      dimmed={isDimmed}
                      onClick={() => onSelectNode(node.id)}
                    />
                  ) : (
                    <IsoHexBlock
                      idPrefix={idPrefix}
                      cx={pos.cx}
                      cy={pos.cy}
                      rx={66}
                      ry={37}
                      depth={22}
                      toneKey={toneKey}
                      palette={palette}
                      isDark={isDark}
                      glyph={glyph}
                      title={node.label}
                      subtitle={node.sublabel}
                      alert={isAlert}
                      active={isActive}
                      selected={isSelected}
                      dimmed={isDimmed}
                      onClick={() => onSelectNode(node.id)}
                    />
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </DiagramViewport>

      {/* Click-to-Inspect Live Node Card */}
      {selectedNode && (
        <div className="tactile-card bg-[var(--green-tile)] border-[var(--green-tile-line)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="tactile-chapter tactile-chapter--green">Node Inspector</span>
              <span className="text-sm font-extrabold text-[var(--ink)] truncate">
                {selectedNode.label}
              </span>
              <span className="font-mono text-[11px] uppercase text-[var(--muted)]">
                · {selectedNode.status}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-2)]">{selectedNode.sublabel}</p>
          </div>
          {selectedNode.memoryData && Object.keys(selectedNode.memoryData).length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {Object.entries(selectedNode.memoryData)
                .slice(0, 3)
                .map(([k, v]) => (
                  <span
                    key={k}
                    className="font-mono text-[11px] px-2 py-0.5 rounded-[6px] bg-[var(--surface-elevated)] border border-[var(--line-strong)] text-[var(--ink)]"
                  >
                    {k}: <strong>{String(v)}</strong>
                  </span>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return content;
};
