/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import { NodeItem, NodeConnection, PacketItem, ContentTopicId } from '../types/architecture';
import { DiagramViewport } from './diagrams/DiagramViewport';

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
}

interface BoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TrustZone {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const VIEWBOX_W = 880;
const VIEWBOX_H = 500;

// Editorial 4px-grid layout coordinates per topic (diagram-design §7)
const TOPIC_NODE_BOXES: Record<ContentTopicId, Record<string, BoxRect>> = {
  caching: {
    client_a: { x: 48, y: 84, w: 216, h: 120 },
    client_b: { x: 48, y: 268, w: 216, h: 120 },
    redis_primary: { x: 336, y: 176, w: 216, h: 124 },
    database: { x: 624, y: 176, w: 208, h: 124 },
  },
  grpc: {
    external_client: { x: 44, y: 176, w: 208, h: 124 },
    envoy_gateway: { x: 324, y: 176, w: 216, h: 124 },
    order_service: { x: 612, y: 84, w: 220, h: 120 },
    inventory_service: { x: 612, y: 268, w: 220, h: 120 },
  },
  saga: {
    saga_orchestrator: { x: 328, y: 80, w: 224, h: 116 },
    order_service: { x: 44, y: 276, w: 224, h: 120 },
    inventory_service: { x: 328, y: 276, w: 224, h: 120 },
    payment_service: { x: 612, y: 276, w: 224, h: 120 },
  },
  outbox: {
    business_api: { x: 44, y: 80, w: 200, h: 112 },
    postgres_outbox: { x: 44, y: 268, w: 200, h: 120 },
    polling_publisher: { x: 320, y: 268, w: 228, h: 120 },
    nats_jetstream: { x: 320, y: 80, w: 228, h: 112 },
    consumer_inbox: { x: 624, y: 172, w: 212, h: 128 },
  },
};

const TOPIC_ZONES: Record<ContentTopicId, TrustZone[]> = {
  caching: [
    { id: 'zone_workers', label: 'APPLICATION TIER · WORKERS', x: 28, y: 44, w: 256, h: 368 },
    { id: 'zone_redis', label: 'TRACKING CORE · RESP3', x: 316, y: 136, w: 256, h: 188 },
    { id: 'zone_db', label: 'PERSISTENT STORAGE', x: 604, y: 136, w: 248, h: 188 },
  ],
  grpc: [
    { id: 'zone_public', label: 'PUBLIC INTERNET · UNTRUSTED', x: 28, y: 136, w: 240, h: 188 },
    { id: 'zone_edge', label: 'EDGE INGRESS · DMZ', x: 308, y: 136, w: 248, h: 188 },
    { id: 'zone_vpc', label: 'INTERNAL VPC MESH · H2C / MTLS', x: 592, y: 44, w: 260, h: 368 },
  ],
  saga: [
    { id: 'zone_orch', label: 'ORCHESTRATION CONTROL PLANE', x: 304, y: 40, w: 272, h: 176 },
    { id: 'zone_mesh', label: 'PARTICIPATING MICROSERVICES · LOCAL ACID DB', x: 24, y: 236, w: 832, h: 180 },
  ],
  outbox: [
    { id: 'zone_producer', label: 'PRODUCER TIER · ATOMIC TX', x: 24, y: 40, w: 240, h: 372 },
    { id: 'zone_relay', label: 'RELAY & BROKER · JETSTREAM', x: 296, y: 40, w: 276, h: 372 },
    { id: 'zone_consumer', label: 'CONSUMER · IDEMPOTENT INBOX', x: 604, y: 40, w: 252, h: 372 },
  ],
};

function getNodeKindTag(kind: NodeItem['kind']): string {
  switch (kind) {
    case 'client':
      return 'CLIENT';
    case 'redis':
      return 'TRACKING HUB';
    case 'database':
      return 'DATABASE';
    case 'gateway':
      return 'EDGE GATEWAY';
    case 'orchestrator':
      return 'COORDINATOR';
    case 'event_bus':
      return 'EVENT BUS';
    case 'internal_service':
    default:
      return 'SERVICE';
  }
}

function getStatusMeta(status: NodeItem['status'], isDark: boolean) {
  switch (status) {
    case 'active':
      return {
        label: 'ACTIVE',
        stroke: isDark ? '#22D3EE' : '#0891B2',
        tint: isDark ? 'rgba(6, 182, 212, 0.14)' : 'rgba(8, 145, 178, 0.08)',
        text: isDark ? '#67E8F9' : '#0E7490',
      };
    case 'processing':
      return {
        label: 'PROCESSING',
        stroke: isDark ? '#FBBF24' : '#D97706',
        tint: isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(217, 119, 6, 0.08)',
        text: isDark ? '#FCD34D' : '#B45309',
      };
    case 'invalidated':
      return {
        label: 'INVALIDATED',
        stroke: isDark ? '#FB7185' : '#E11D48',
        tint: isDark ? 'rgba(244, 63, 94, 0.16)' : 'rgba(225, 29, 72, 0.08)',
        text: isDark ? '#FDA4AF' : '#BE123C',
      };
    case 'failed':
      return {
        label: 'FAILED',
        stroke: isDark ? '#F87171' : '#DC2626',
        tint: isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(220, 38, 38, 0.09)',
        text: isDark ? '#FCA5A5' : '#B91C1C',
      };
    case 'success':
      return {
        label: 'SYNCED',
        stroke: isDark ? '#34D399' : '#059669',
        tint: isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(5, 150, 105, 0.08)',
        text: isDark ? '#6EE7B7' : '#047857',
      };
    case 'idle':
    default:
      return {
        label: 'STANDBY',
        stroke: isDark ? '#334155' : '#CBD5E1',
        tint: isDark ? '#0F1626' : '#FFFFFF',
        text: isDark ? '#94A3B8' : '#64748B',
      };
  }
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1)}…`;
}

/**
 * Mandatory Orthogonal Elbow Connector Builder (diagram-design §6).
 * Produces straight lines for axis-aligned centers, single-bend L-paths for vertical
 * tier drops (Saga), and rounded 2-bend orthogonal elbows (r=8) with fanned ports.
 */
function buildOrthogonalRoute(
  fromBox: BoxRect,
  toBox: BoxRect,
  topicId: ContentTopicId,
  fromId: string,
  toId: string
): { d: string; labelX: number; labelY: number } {
  const r = 8;
  const fCx = fromBox.x + fromBox.w / 2;
  const fCy = fromBox.y + fromBox.h / 2;
  const tCx = toBox.x + toBox.w / 2;
  const tCy = toBox.y + toBox.h / 2;

  // Special clean L-paths for Saga hub-and-spoke (top orchestrator <-> bottom tier)
  if (topicId === 'saga') {
    if (fromId === 'order_service' && toId === 'saga_orchestrator') {
      const x1 = fCx;
      const y1 = fromBox.y;
      const x2 = toBox.x;
      const y2 = tCy;
      return {
        d: `M ${x1},${y1} V ${y2 + r} Q ${x1},${y2} ${x1 + r},${y2} H ${x2}`,
        labelX: x1 + 68,
        labelY: y2 - 12,
      };
    }
    if (fromId === 'saga_orchestrator' && toId === 'order_service') {
      const x1 = fromBox.x;
      const y1 = fCy;
      const x2 = tCx;
      const y2 = toBox.y;
      return {
        d: `M ${x1},${y1} H ${x2 + r} Q ${x2},${y1} ${x2},${y1 + r} V ${y2}`,
        labelX: x2 + 68,
        labelY: y1 - 12,
      };
    }
    if (fromId === 'saga_orchestrator' && toId === 'payment_service') {
      const x1 = fromBox.x + fromBox.w;
      const y1 = fCy;
      const x2 = tCx;
      const y2 = toBox.y;
      return {
        d: `M ${x1},${y1} H ${x2 - r} Q ${x2},${y1} ${x2},${y1 + r} V ${y2}`,
        labelX: x2 - 68,
        labelY: y1 - 12,
      };
    }
    if (fromId === 'payment_service' && toId === 'saga_orchestrator') {
      const x1 = fCx;
      const y1 = fromBox.y;
      const x2 = toBox.x + toBox.w;
      const y2 = tCy;
      return {
        d: `M ${x1},${y1} V ${y2 + r} Q ${x1},${y2} ${x1 - r},${y2} H ${x2}`,
        labelX: x1 - 68,
        labelY: y2 - 12,
      };
    }
  }

  // Bypass route if worker talks directly to DB in caching (never transit behind redis box!)
  if (topicId === 'caching' && ((fromId === 'client_a' && toId === 'database') || (fromId === 'database' && toId === 'client_a'))) {
    const startX = fromId === 'client_a' ? fromBox.x + fromBox.w : fromBox.x + fromBox.w / 2;
    const startY = fromId === 'client_a' ? fromBox.y + 28 : fromBox.y;
    const endX = toId === 'database' ? toBox.x + toBox.w / 2 : toBox.x + toBox.w;
    const endY = toId === 'database' ? toBox.y : toBox.y + 28;
    const topCorridorY = 64;
    if (fromId === 'client_a') {
      return {
        d: `M ${startX},${startY} H ${startX + 16} Q ${startX + 24},${startY} ${startX + 24},${startY - r} V ${topCorridorY + r} Q ${startX + 24},${topCorridorY} ${startX + 32},${topCorridorY} H ${endX - r} Q ${endX},${topCorridorY} ${endX},${topCorridorY + r} V ${endY}`,
        labelX: 444,
        labelY: topCorridorY - 10,
      };
    }
    return {
      d: `M ${startX},${startY} V ${topCorridorY + r} Q ${startX},${topCorridorY} ${startX - r},${topCorridorY} H ${endX + 32} Q ${endX + 24},${topCorridorY} ${endX + 24},${topCorridorY + r} V ${endY - r} Q ${endX + 24},${endY} ${endX + 16},${endY} H ${endX}`,
      labelX: 444,
      labelY: topCorridorY - 10,
    };
  }

  // Same horizontal band -> straight horizontal line
  if (Math.abs(fCy - tCy) < 16) {
    const goRight = fCx < tCx;
    const x1 = goRight ? fromBox.x + fromBox.w : fromBox.x;
    const x2 = goRight ? toBox.x : toBox.x + toBox.w;
    const y = Math.round((fCy + tCy) / 2);
    return {
      d: `M ${x1},${y} H ${x2}`,
      labelX: Math.round((x1 + x2) / 2),
      labelY: y - 14,
    };
  }

  // Same vertical column -> straight vertical line
  if (Math.abs(fCx - tCx) < 16) {
    const goDown = fCy < tCy;
    const x = Math.round((fCx + tCx) / 2);
    const y1 = goDown ? fromBox.y + fromBox.h : fromBox.y;
    const y2 = goDown ? toBox.y : toBox.y + toBox.h;
    return {
      d: `M ${x},${y1} V ${y2}`,
      labelX: x,
      labelY: Math.round((y1 + y2) / 2),
    };
  }

  // Off-axis horizontal flow -> Fanned 2-bend orthogonal elbow (r=8)
  const goRight = fCx < tCx;
  const x1 = goRight ? fromBox.x + fromBox.w : fromBox.x;
  const x2 = goRight ? toBox.x : toBox.x + toBox.w;

  // Fan attach points so upper/lower edges entering the same central hub stay separated >= 24px
  const fanOffsetFrom = fCy < tCy ? 12 : -12;
  const fanOffsetTo = fCy < tCy ? -22 : 22;
  const y1 = Math.round(fCy + (Math.abs(fCy - tCy) > 80 ? fanOffsetFrom : 0));
  const y2 = Math.round(tCy + (Math.abs(fCy - tCy) > 80 ? fanOffsetTo : 0));

  const midX = Math.round((x1 + x2) / 2);
  const dxSign = goRight ? 1 : -1;
  const dySign = y2 > y1 ? 1 : -1;

  const d = [
    `M ${x1},${y1}`,
    `H ${midX - dxSign * r}`,
    `Q ${midX},${y1} ${midX},${y1 + dySign * r}`,
    `V ${y2 - dySign * r}`,
    `Q ${midX},${y2} ${midX + dxSign * r},${y2}`,
    `H ${x2}`,
  ].join(' ');

  return {
    d,
    labelX: midX,
    labelY: Math.round((y1 + y2) / 2),
  };
}

export const PacketFlowCanvas: React.FC<PacketFlowCanvasProps> = ({
  topicId,
  nodes,
  connections,
  activePackets,
  selectedNodeId,
  onSelectNode,
  isDark,
  modeLabel = 'Topology Schematic',
  exportSlug,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [focusLens, setFocusLens] = useState(false);

  // Semantic tokens resolved for both browser and standalone SVG/PNG export
  const palette = useMemo(
    () => ({
      paper: isDark ? '#0B0F19' : '#FFFFFF',
      paperSub: isDark ? '#080C15' : '#F8FAFC',
      ink: isDark ? '#F1F5F9' : '#0F172A',
      muted: isDark ? '#94A3B8' : '#64748B',
      soft: isDark ? '#64748B' : '#94A3B8',
      rule: isDark ? '#1E293B' : '#CBD5E1',
      zoneFill: isDark ? 'rgba(241, 245, 249, 0.025)' : 'rgba(15, 23, 42, 0.02)',
      zoneStroke: isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.14)',
      dot: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.09)',
      accent: isDark ? '#22D3EE' : '#0891B2',
      amber: isDark ? '#FBBF24' : '#D97706',
      emerald: isDark ? '#34D399' : '#059669',
      rose: isDark ? '#FB7185' : '#E11D48',
      violet: isDark ? '#A78BFA' : '#7C3AED',
    }),
    [isDark]
  );

  // Resolve 4px-grid bounding box for every node
  const nodeBoxes = useMemo(() => {
    const preset = TOPIC_NODE_BOXES[topicId] || {};
    const map = new Map<string, BoxRect>();
    nodes.forEach((n) => {
      if (preset[n.id]) {
        map.set(n.id, preset[n.id]);
      } else {
        const w = 204;
        const h = 112;
        const x = Math.round(((n.x / 100) * (VIEWBOX_W - w - 48) + 24) / 4) * 4;
        const y = Math.round(((n.y / 100) * (VIEWBOX_H - h - 96) + 48) / 4) * 4;
        map.set(n.id, { x, y, w, h });
      }
    });
    return map;
  }, [topicId, nodes]);

  // Active sets for Focus Lens
  const activeNodeSet = useMemo(() => {
    const set = new Set<string>();
    if (selectedNodeId) {
      set.add(selectedNodeId);
      connections.forEach((c) => {
        if (c.from === selectedNodeId) set.add(c.to);
        if (c.to === selectedNodeId) set.add(c.from);
      });
    }
    activePackets.forEach((p) => {
      set.add(p.from);
      set.add(p.to);
    });
    return set;
  }, [selectedNodeId, connections, activePackets]);

  const hasFocusContext = focusLens && activeNodeSet.size > 0;
  const zones = TOPIC_ZONES[topicId] || [];

  const getPacketStrokeColor = (pkt: PacketItem): string => {
    switch (pkt.type) {
      case 'invalidation':
      case 'compensate':
        return palette.amber;
      case 'error':
        return palette.rose;
      case 'response':
      case 'commit':
        return palette.emerald;
      case 'stream':
        return palette.violet;
      case 'request':
      default:
        return palette.accent;
    }
  };

  const getPacketMarker = (pkt: PacketItem): string => {
    if (pkt.type === 'invalidation') return 'url(#topo-arrow-open-amber)';
    if (pkt.type === 'error') return 'url(#topo-arrow-rose)';
    if (pkt.type === 'response' || pkt.type === 'commit') return 'url(#topo-arrow-emerald)';
    if (pkt.type === 'stream') return 'url(#topo-arrow-violet)';
    if (pkt.type === 'compensate') return 'url(#topo-arrow-amber)';
    return 'url(#topo-arrow-cyan)';
  };

  const slug = exportSlug || `architecture-topology-${topicId}`;

  return (
    <DiagramViewport
      title="Architecture Topology Schematic"
      subtitle={`${modeLabel} · ${nodes.length} nodes`}
      exportSlug={slug}
      isDark={isDark}
      focusLens={focusLens}
      onToggleFocusLens={() => setFocusLens((f) => !f)}
      svgRef={svgRef}
      minHeightClass="min-h-[430px] sm:min-h-[470px]"
      footerLeft="Nhấp vào bất kỳ node nào để mở Semantic Passport · Kéo nền để pan"
      footerRight={`${connections.length} kết nối orthogonal`}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
        role="img"
        aria-labelledby={`${slug}-title ${slug}-desc`}
        className="w-full max-w-[880px] h-auto block"
      >
        <title id={`${slug}-title`}>{`${topicId.toUpperCase()} Architecture Topology`}</title>
        <desc id={`${slug}-desc`}>
          Interactive orthogonal architecture schematic showing trust boundaries, service nodes, protocol channels, and live packet flows.
        </desc>

        <defs>
          {/* Subtle editorial dot grid */}
          <pattern id="topo-dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill={palette.dot} />
          </pattern>

          {/* Filled arrowheads for sync calls & returns */}
          <marker id="topo-arrow-muted" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.muted} />
          </marker>
          <marker id="topo-arrow-cyan" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.accent} />
          </marker>
          <marker id="topo-arrow-emerald" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.emerald} />
          </marker>
          <marker id="topo-arrow-amber" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.amber} />
          </marker>
          <marker id="topo-arrow-rose" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.rose} />
          </marker>
          <marker id="topo-arrow-violet" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.violet} />
          </marker>

          {/* Open hollow arrowhead for async push / invalidation (diagram-design standard) */}
          <marker id="topo-arrow-open-amber" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="8" markerHeight="6" orient="auto">
            <polyline points="1 1, 9 4, 1 7" fill="none" stroke={palette.amber} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        </defs>

        {/* Layer 0: Editorial dotted paper */}
        <rect x="0" y="0" width={VIEWBOX_W} height={VIEWBOX_H} fill={palette.paper} data-export-bg="true" />
        <rect x="0" y="0" width={VIEWBOX_W} height={VIEWBOX_H - 44} fill="url(#topo-dot-grid)" />

        {/* Layer 1: Trust Boundary Zones (drawn before arrows & nodes) */}
        <g>
          {zones.map((zone) => {
            const labelW = Math.min(zone.w - 24, zone.label.length * 5.8 + 18);
            const labelX = zone.x + 12;
            return (
              <g key={zone.id} opacity={hasFocusContext ? 0.55 : 1} data-focus-dim={hasFocusContext ? 'true' : undefined}>
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.w}
                  height={zone.h}
                  rx="8"
                  fill={palette.zoneFill}
                  stroke={palette.zoneStroke}
                  strokeWidth="1"
                  strokeDasharray="4 3"
                />
                {/* Opaque paper mask behind zone eyebrow */}
                <rect x={labelX} y={zone.y - 7} width={labelW} height="14" rx="2" fill={palette.paper} />
                <text
                  x={labelX + 8}
                  y={zone.y + 3}
                  fill={palette.muted}
                  fontSize="8.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="600"
                  letterSpacing="0.1em"
                >
                  {zone.label}
                </text>
              </g>
            );
          })}
        </g>

        {/* Layer 2: Base Orthogonal Connectors */}
        <g>
          {connections.map((conn) => {
            const fromBox = nodeBoxes.get(conn.from);
            const toBox = nodeBoxes.get(conn.to);
            if (!fromBox || !toBox) return null;

            const route = buildOrthogonalRoute(fromBox, toBox, topicId, conn.from, conn.to);
            const isRelatedToActive =
              activePackets.some(
                (p) =>
                  (p.from === conn.from && p.to === conn.to) ||
                  (p.from === conn.to && p.to === conn.from)
              ) ||
              (selectedNodeId !== null && (conn.from === selectedNodeId || conn.to === selectedNodeId));

            const dimmed = hasFocusContext && !isRelatedToActive;
            const protoText = conn.protocol.toUpperCase();
            const maskW = protoText.length * 5.8 + 14;

            return (
              <g
                key={conn.id}
                opacity={dimmed ? 0.2 : 1}
                data-focus-dim={dimmed ? 'true' : undefined}
                style={{ transition: 'opacity 180ms ease' }}
              >
                <path
                  d={route.d}
                  fill="none"
                  stroke={isRelatedToActive ? palette.muted : palette.rule}
                  strokeWidth={isRelatedToActive ? 1.5 : 1.25}
                  strokeDasharray={conn.protocol === 'Kafka Event' ? '4 3' : undefined}
                  markerEnd="url(#topo-arrow-muted)"
                />
                {/* Opaque label mask so protocol tag never bleeds through the stroke */}
                <rect
                  x={route.labelX - maskW / 2}
                  y={route.labelY - 8}
                  width={maskW}
                  height="16"
                  rx="2"
                  fill={palette.paper}
                  stroke={palette.rule}
                  strokeWidth="0.7"
                />
                <text
                  x={route.labelX}
                  y={route.labelY + 3}
                  textAnchor="middle"
                  fill={palette.muted}
                  fontSize="8.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="600"
                >
                  {protoText}
                </text>
              </g>
            );
          })}
        </g>

        {/* Layer 3: Active Packet Flows along exact orthogonal paths */}
        <g>
          {activePackets.map((pkt, idx) => {
            const fromBox = nodeBoxes.get(pkt.from);
            const toBox = nodeBoxes.get(pkt.to);
            if (!fromBox || !toBox) return null;

            const route = buildOrthogonalRoute(fromBox, toBox, topicId, pkt.from, pkt.to);
            const strokeColor = getPacketStrokeColor(pkt);
            const isDashed =
              pkt.type === 'response' ||
              pkt.type === 'invalidation' ||
              pkt.type === 'compensate' ||
              pkt.type === 'error';
            const pathId = `active-pkt-path-${topicId}-${pkt.id}-${idx}`;
            const label = truncateText(pkt.label, 28);
            const pillW = Math.min(200, label.length * 5.9 + 18);
            const labelOffsetY = idx % 2 === 0 ? -18 : 18;

            return (
              <g key={`${pkt.id}-${idx}`}>
                <path
                  id={pathId}
                  d={route.d}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.4"
                  strokeDasharray={isDashed ? '5 3' : undefined}
                  markerEnd={getPacketMarker(pkt)}
                />

                {/* Smooth travelling packet pulse along orthogonal route */}
                <circle r="4.5" fill={strokeColor} stroke={palette.paper} strokeWidth="1.5" data-viewer-only="true">
                  <animateMotion dur="1.5s" repeatCount="indefinite" rotate="auto">
                    <mpath href={`#${pathId}`} />
                  </animateMotion>
                </circle>

                {/* Active packet caption on opaque mask */}
                <g transform={`translate(${route.labelX}, ${route.labelY + labelOffsetY})`}>
                  <rect
                    x={-pillW / 2}
                    y="-10"
                    width={pillW}
                    height="20"
                    rx="3"
                    fill={palette.paper}
                    stroke={strokeColor}
                    strokeWidth="1.2"
                  />
                  <text
                    x="0"
                    y="3.5"
                    textAnchor="middle"
                    fill={strokeColor}
                    fontSize="9.5"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontWeight="700"
                  >
                    {label}
                  </text>
                </g>
              </g>
            );
          })}
        </g>

        {/* Layer 4: Editorial Node Boxes (drawn AFTER arrows so connectors stay cleanly behind) */}
        <g>
          {nodes.map((node) => {
            const box = nodeBoxes.get(node.id);
            if (!box) return null;

            const isSelected = selectedNodeId === node.id;
            const isFocal = node.kind === 'redis' || node.kind === 'gateway' || node.kind === 'orchestrator';
            const statusMeta = getStatusMeta(node.status, isDark);
            const dimmed = hasFocusContext && !activeNodeSet.has(node.id);

            const borderStroke = isSelected
              ? palette.accent
              : node.status !== 'idle'
              ? statusMeta.stroke
              : isFocal
              ? palette.accent
              : palette.rule;

            const borderWidth = isSelected || node.status !== 'idle' ? 1.8 : isFocal ? 1.4 : 1;
            const kindTag = getNodeKindTag(node.kind);
            const kindTagW = kindTag.length * 5.2 + 12;
            const memoryEntries = node.memoryData ? Object.entries(node.memoryData).slice(0, 2) : [];

            return (
              <g
                key={node.id}
                data-interactive="true"
                onClick={() => onSelectNode(node.id)}
                opacity={dimmed ? 0.22 : 1}
                data-focus-dim={dimmed ? 'true' : undefined}
                style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
              >
                {/* Opaque paper backing mask (diagram-design §6) */}
                <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="6" fill={palette.paper} />

                {/* Main node box */}
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  rx="6"
                  fill={statusMeta.tint}
                  stroke={borderStroke}
                  strokeWidth={borderWidth}
                />

                {/* Subtle top cylinder accent for database nodes (visual hierarchy) */}
                {node.kind === 'database' && (
                  <path
                    d={`M ${box.x + 12},${box.y + 4} H ${box.x + box.w - 12}`}
                    stroke={borderStroke}
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.6"
                  />
                )}

                {/* Rectangular role tag (rx=2, never pill) + Status text */}
                <rect
                  x={box.x + 10}
                  y={box.y + 10}
                  width={kindTagW}
                  height="15"
                  rx="2"
                  fill={isFocal ? (isDark ? 'rgba(34,211,238,0.16)' : 'rgba(8,145,178,0.12)') : (isDark ? '#1E293B' : '#F1F5F9')}
                />
                <text
                  x={box.x + 16}
                  y={box.y + 20.5}
                  fill={isFocal ? palette.accent : palette.muted}
                  fontSize="8"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="700"
                  letterSpacing="0.06em"
                >
                  {kindTag}
                </text>

                <text
                  x={box.x + box.w - 10}
                  y={box.y + 20.5}
                  textAnchor="end"
                  fill={statusMeta.text}
                  fontSize="8.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="700"
                >
                  {statusMeta.label}
                </text>

                {/* Node Name (Sans SemiBold) */}
                <text
                  x={box.x + 10}
                  y={box.y + 42}
                  fill={palette.ink}
                  fontSize="12"
                  fontFamily="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
                  fontWeight="700"
                >
                  {truncateText(node.label, 25)}
                </text>

                {/* Sublabel (Mono) */}
                <text
                  x={box.x + 10}
                  y={box.y + 56}
                  fill={palette.muted}
                  fontSize="9"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {truncateText(node.sublabel, 31)}
                </text>

                {/* Divider hairline */}
                <line
                  x1={box.x + 10}
                  y1={box.y + 66}
                  x2={box.x + box.w - 10}
                  y2={box.y + 66}
                  stroke={palette.rule}
                  strokeWidth="0.8"
                  opacity="0.7"
                />

                {/* Compact Live State / Memory Preview */}
                {memoryEntries.map(([k, v], mIdx) => (
                  <g key={k}>
                    <text
                      x={box.x + 10}
                      y={box.y + 82 + mIdx * 16}
                      fill={palette.muted}
                      fontSize="8.5"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      {truncateText(k, 13)}:
                    </text>
                    <text
                      x={box.x + box.w - 10}
                      y={box.y + 82 + mIdx * 16}
                      textAnchor="end"
                      fill={palette.ink}
                      fontSize="8.5"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fontWeight="600"
                    >
                      {truncateText(String(v ?? 'null'), 18)}
                    </text>
                  </g>
                ))}
              </g>
            );
          })}
        </g>

        {/* Layer 5: Canonical Bottom Legend Strip (never floats inside diagram area) */}
        <g transform={`translate(0, ${VIEWBOX_H - 40})`}>
          <line x1="24" y1="0" x2={VIEWBOX_W - 24} y2="0" stroke={palette.rule} strokeWidth="0.8" />

          {/* Sync Call */}
          <line x1="28" y1="20" x2="56" y2="20" stroke={palette.accent} strokeWidth="2" markerEnd="url(#topo-arrow-cyan)" />
          <text x="64" y="23.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Sync Call / Request
          </text>

          {/* Response / Commit */}
          <line x1="204" y1="20" x2="232" y2="20" stroke={palette.emerald} strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#topo-arrow-emerald)" />
          <text x="240" y="23.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Reply / Commit
          </text>

          {/* Async Push / Invalidation */}
          <line x1="360" y1="20" x2="388" y2="20" stroke={palette.amber} strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#topo-arrow-open-amber)" />
          <text x="396" y="23.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Async Push / Invalidate
          </text>

          {/* Error / Fault */}
          <line x1="564" y1="20" x2="592" y2="20" stroke={palette.rose} strokeWidth="2" strokeDasharray="3 2" markerEnd="url(#topo-arrow-rose)" />
          <text x="600" y="23.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Error / Rollback
          </text>

          {/* Trust Zone */}
          <rect x="720" y="13" width="22" height="14" rx="2" fill={palette.zoneFill} stroke={palette.zoneStroke} strokeWidth="1" strokeDasharray="3 2" />
          <text x="748" y="23.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Trust Boundary
          </text>
        </g>
      </svg>
    </DiagramViewport>
  );
};
