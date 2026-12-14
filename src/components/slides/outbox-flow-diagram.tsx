/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 04 (Outbox v2): True Isometric 2:1 Transactional Outbox 3-step flow diagram.
 * Pure SVG (zero <foreignObject>), IsoHexBlock + IsoCylinder25D, Floating Pills,
 * Mini Load Gauges, Click-to-Inspect detail bar, requestAnimationFrame packets (R / Space).
 */

import React, { useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import {
  DiagramToneKey,
  MONO_FONT,
  SANS_FONT,
  getTalkDiagramPalette,
} from './talk-diagram-palette';
import { TactileSvgStageBackdrop } from './tactile-svg-stage-backdrop';
import {
  IsoCylinder25D,
  IsoFloatingPill,
  IsoGlyphKind,
  IsoHexBlock,
  IsoMiniGauge,
  IsoPacketKind,
  IsoPacketLegend,
  IsoPlaybackControls,
  IsometricPacket,
  IsometricSvgDefs,
  useIsoPlayback,
} from './isometric-svg-primitives';

export type OutboxFlowStep = 0 | 1 | 2 | 3;

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 468;
const LEGEND_Y = 434;
const SLUG = 'talk-outbox-flow';

interface FlowNodeSpec {
  id: string;
  step: Exclude<OutboxFlowStep, 0>;
  cx: number;
  cy: number;
  shape: 'hex' | 'cylinder';
  glyph?: IsoGlyphKind;
  title: string;
  subtitle: string;
  toneKey: DiagramToneKey;
  inspectNote: string;
}

interface FlowEdge {
  id: string;
  step: Exclude<OutboxFlowStep, 0>;
  d: string;
  dashed?: boolean;
  packetKind?: IsoPacketKind;
  delayRatio?: number;
  pill?: { text: string; x: number; y: number; variant?: 'neutral' | 'info' | 'success' | 'warn' };
}

interface FlowZone {
  step: Exclude<OutboxFlowStep, 0>;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

const ZONES: FlowZone[] = [
  { step: 1, x: 204, y: 18, w: 214, h: 218, label: '1 TRANSACTION · ORDER DB' },
  { step: 3, x: 446, y: 232, w: 222, h: 192, label: '1 TRANSACTION · INVENTORY DB' },
];

const NODES: FlowNodeSpec[] = [
  {
    id: 'order',
    step: 1,
    cx: 96,
    cy: 126,
    shape: 'hex',
    glyph: 'server',
    title: 'Order Svc',
    subtitle: 'POST #8842',
    toneKey: 'blue',
    inspectNote: 'Nhận request đặt đơn #8842 và ghi cả orders + outbox trong 1 ACID TX ngắn (không gọi Broker).',
  },
  {
    id: 'orders',
    step: 1,
    cx: 312,
    cy: 86,
    shape: 'cylinder',
    title: 'orders',
    subtitle: 'INSERT #8842',
    toneKey: 'purple',
    inspectNote: 'Bảng nghiệp vụ chính lưu đơn hàng #8842, commit nguyên tử cùng bảng outbox.',
  },
  {
    id: 'outbox',
    step: 1,
    cx: 312,
    cy: 182,
    shape: 'cylinder',
    title: 'outbox',
    subtitle: 'PENDING',
    toneKey: 'purple',
    inspectNote: 'Hàng đợi bền trên đĩa nằm chung DB; giữ ý định phát OrderCreated kể cả khi Broker sập.',
  },
  {
    id: 'relay',
    step: 2,
    cx: 564,
    cy: 162,
    shape: 'hex',
    glyph: 'relay',
    title: 'Relay',
    subtitle: 'SKIP LOCKED',
    toneKey: 'yellow',
    inspectNote: 'Worker đọc outbox bằng transaction claim rất ngắn, publish ngoài DB TX rồi mới đánh dấu PUBLISHED.',
  },
  {
    id: 'broker',
    step: 2,
    cx: 794,
    cy: 162,
    shape: 'hex',
    glyph: 'broker',
    title: 'Broker',
    subtitle: 'JetStream',
    toneKey: 'orange',
    inspectNote: 'Lưu bền sự kiện (khử trùng nóng bằng Nats-Msg-Id) và giao at-least-once tới Inventory.',
  },
  {
    id: 'inventory',
    step: 3,
    cx: 794,
    cy: 330,
    shape: 'hex',
    glyph: 'consumer',
    title: 'Inventory',
    subtitle: 'ACK sau COMMIT',
    toneKey: 'green',
    inspectNote: 'Chỉ gửi AckExplicit về Broker sau khi đã COMMIT cả processed_events và trừ tồn kho.',
  },
  {
    id: 'processed',
    step: 3,
    cx: 558,
    cy: 292,
    shape: 'cylinder',
    title: 'processed_events',
    subtitle: 'UNIQUE id',
    toneKey: 'green',
    inspectNote: 'INSERT ... ON CONFLICT DO NOTHING trong cùng TX nghiệp vụ → chặn mọi duplicate / replay.',
  },
  {
    id: 'stock',
    step: 3,
    cx: 558,
    cy: 376,
    shape: 'cylinder',
    title: 'inventory',
    subtitle: 'giữ hàng 1x',
    toneKey: 'green',
    inspectNote: 'Cập nhật tồn kho chính xác đúng 1 lần cho đơn #8842 dù message đến hơn 1 lần.',
  },
];

const EDGES: FlowEdge[] = [
  {
    id: 'write-orders',
    step: 1,
    d: 'M158,118 H188 Q196,118 196,110 V94 Q196,86 204,86 H262',
    packetKind: 'write',
    delayRatio: 0,
  },
  {
    id: 'write-outbox',
    step: 1,
    d: 'M158,142 H188 Q196,142 196,150 V174 Q196,182 204,182 H262',
    packetKind: 'write',
    delayRatio: 0.12,
  },
  {
    id: 'poll',
    step: 2,
    d: 'M362,168 H500',
    packetKind: 'message',
    delayRatio: 0.25,
    pill: { text: 'POLL PENDING', x: 432, y: 152, variant: 'info' },
  },
  {
    id: 'mark',
    step: 2,
    d: 'M500,192 H364',
    dashed: true,
    pill: { text: 'MARK PUBLISHED', x: 432, y: 212, variant: 'neutral' },
  },
  {
    id: 'publish',
    step: 2,
    d: 'M628,170 H730',
    packetKind: 'request',
    delayRatio: 0.5,
    pill: { text: 'PUBLISH', x: 679, y: 154, variant: 'warn' },
  },
  {
    id: 'deliver',
    step: 3,
    d: 'M794,218 V292',
    packetKind: 'response',
    delayRatio: 0.72,
    pill: { text: 'AT-LEAST-ONCE', x: 860, y: 256, variant: 'success' },
  },
  {
    id: 'consume-dedupe',
    step: 3,
    d: 'M730,322 H684 Q676,322 676,314 V300 Q676,292 668,292 H610',
    packetKind: 'response',
    delayRatio: 0.85,
  },
  {
    id: 'consume-stock',
    step: 3,
    d: 'M730,344 H684 Q676,344 676,352 V368 Q676,376 668,376 H610',
  },
];

const STEP_BADGES: { step: Exclude<OutboxFlowStep, 0>; cx: number; cy: number }[] = [
  { step: 1, cx: 218, cy: 30 },
  { step: 2, cx: 626, cy: 132 },
  { step: 3, cx: 460, cy: 244 },
];

const CALLOUT_LINES = [
  'Relay chết sau PUBLISH, trước',
  'MARK PUBLISHED → lần quét sau',
  'gửi lại → trùng. Bước 3 khử trùng.',
];

export const OutboxFlowDiagram: React.FC<{
  isDark: boolean;
  activeStep: OutboxFlowStep;
  onSelectStep: (step: OutboxFlowStep) => void;
}> = ({ isDark, activeStep, onSelectStep }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [focusLens, setFocusLens] = useState(false);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const { isPaused, replayTick, replay, togglePause } = useIsoPlayback(activeStep);

  const inspected = inspectedId ? NODES.find((n) => n.id === inspectedId) ?? null : null;

  const isActive = (step: OutboxFlowStep) => activeStep === step;
  const opacityFor = (step: OutboxFlowStep) => {
    if (activeStep === 0 || activeStep === step) return 1;
    return focusLens ? 0.12 : 0.3;
  };
  const selectableProps = (step: Exclude<OutboxFlowStep, 0>) => ({
    'data-interactive': 'true',
    onClick: () => onSelectStep(step),
    style: { cursor: 'pointer', transition: 'opacity 180ms ease' },
  });

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto">
      <polygon points="0 0, 7 3, 0 6" fill={color} />
    </marker>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <IsoPacketLegend isDark={isDark} />
        <IsoPlaybackControls isPaused={isPaused} onReplay={replay} onTogglePause={togglePause} />
      </div>

      <DiagramViewport
        title="Transactional Outbox 2.5D · 3 bước"
        subtitle="1 ghi chung · 2 relay · 3 consumer idempotent · Bấm vào khối để soi chi tiết"
        exportSlug={SLUG}
        isDark={isDark}
        focusLens={focusLens}
        onToggleFocusLens={() => setFocusLens((on) => !on)}
        svgRef={svgRef}
        minHeightClass="min-h-[275px]"
        footerLeft="Bấm vào từng khối Isometric để soi vai trò & chọn bước · Phím R phát lại, Space tạm dừng"
        footerRight={activeStep === 0 ? 'Toàn cảnh' : `Bước ${activeStep} / 3`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
          role="img"
          aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
          className="w-full max-w-[980px] h-auto block"
          style={{ maxHeight: 'max(295px, calc(100vh - 465px))' }}
        >
          <title id={`${SLUG}-title`}>Transactional Outbox 2.5D: đơn #8842 đi từ Order DB tới Inventory</title>
          <desc id={`${SLUG}-desc`}>
            Order Service ghi bảng orders và outbox trong một transaction; Relay đọc outbox, publish lên Message Broker
            rồi đánh dấu đã gửi; Inventory Service ghi processed_events và trừ tồn kho trong một transaction rồi mới ACK.
          </desc>
          <defs>
            <IsometricSvgDefs idPrefix="obflow" isDark={isDark} />
            {marker('arrow-ink', palette.inkStroke)}
            {marker('arrow-link', palette.link)}
          </defs>

          <g data-export-bg="true" onClick={() => setInspectedId(null)}>
            <TactileSvgStageBackdrop idPrefix="obflow" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} palette={palette} />
          </g>

          {ZONES.map((zone) => {
            const active = isActive(zone.step);
            return (
              <g key={zone.label} opacity={opacityFor(zone.step)} {...selectableProps(zone.step)}>
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.w}
                  height={zone.h}
                  rx="10"
                  fill={active ? palette.successWash : palette.frameFill}
                  fillOpacity={active ? 0.86 : 0.52}
                  stroke={palette.success}
                  strokeOpacity={active ? 1 : 0.72}
                  strokeWidth={active ? 1.8 : 1.3}
                  strokeDasharray="6 4"
                />
                <text
                  x={zone.x + 28}
                  y={zone.y + 15}
                  fill={palette.success}
                  fontSize="8.3"
                  fontWeight="700"
                  fontFamily={MONO_FONT}
                  letterSpacing="0.09em"
                >
                  {zone.label}
                </text>
              </g>
            );
          })}

          {EDGES.map((edge) => {
            const active = isActive(edge.step);
            const showPacket = Boolean(edge.packetKind) && (activeStep === 0 || active);
            const color = active ? palette.link : palette.inkStroke;
            return (
              <g key={edge.id} opacity={opacityFor(edge.step)} {...selectableProps(edge.step)}>
                <path
                  d={edge.d}
                  fill="none"
                  stroke={color}
                  strokeWidth={active ? 2.2 : 1.7}
                  strokeDasharray={edge.dashed ? '5 4' : undefined}
                  markerEnd={`url(#${SLUG}-arrow-${active ? 'link' : 'ink'})`}
                />
                {showPacket && edge.packetKind && (
                  <IsometricPacket
                    path={edge.d}
                    kind={edge.packetKind}
                    durationMs={active ? 1400 : 2050}
                    delayRatio={edge.delayRatio ?? 0}
                    isPaused={isPaused}
                    replayTick={replayTick}
                    isDark={isDark}
                  />
                )}
                {edge.pill && (
                  <IsoFloatingPill
                    x={edge.pill.x}
                    y={edge.pill.y}
                    text={edge.pill.text}
                    variant={edge.pill.variant ?? 'neutral'}
                    palette={palette}
                    isDark={isDark}
                  />
                )}
              </g>
            );
          })}

          {/* Editorial Callout Note */}
          <g opacity={activeStep === 0 || activeStep === 2 || activeStep === 3 ? 1 : 0.3} aria-hidden="true">
            <rect
              x="166"
              y="294"
              width="246"
              height="74"
              rx="8"
              transform="translate(2 3)"
              fill={palette.dropShadow}
              opacity={palette.dropShadowOpacity * 0.75}
            />
            <rect
              x="166"
              y="294"
              width="246"
              height="74"
              rx="8"
              fill={palette.tones.yellow.fill}
              stroke={palette.tones.yellow.stroke}
              strokeWidth="1.4"
              strokeDasharray="5 3"
            />
            {CALLOUT_LINES.map((line, idx) => (
              <text
                key={line}
                x="400"
                y={316 + idx * 18}
                textAnchor="end"
                fill={palette.ink}
                fontSize="11.2"
                fontStyle="italic"
                fontWeight="500"
                fontFamily={SANS_FONT}
              >
                {line}
              </text>
            ))}
            <path
              d="M412,310 Q432,304 432,226"
              fill="none"
              stroke={palette.inkStroke}
              strokeOpacity="0.65"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            <circle cx="432" cy="224" r="2.5" fill={palette.inkStroke} />
          </g>

          {/* True Isometric 2:1 Nodes */}
          {NODES.map((node) => {
            const active = isActive(node.step);
            const selected = inspectedId === node.id;
            const handleNodeClick = () => {
              setInspectedId((prev) => (prev === node.id ? null : node.id));
              onSelectStep(node.step);
            };
            return (
              <g key={node.id} opacity={opacityFor(node.step)} style={{ transition: 'opacity 180ms ease' }}>
                {node.shape === 'cylinder' ? (
                  <IsoCylinder25D
                    idPrefix="obflow"
                    cx={node.cx}
                    cy={node.cy}
                    rx={52}
                    ry={14}
                    bodyH={40}
                    toneKey={node.toneKey}
                    palette={palette}
                    isDark={isDark}
                    title={node.title}
                    subtitle={node.subtitle}
                    active={active}
                    selected={selected}
                    onClick={handleNodeClick}
                  />
                ) : (
                  <IsoHexBlock
                    idPrefix="obflow"
                    cx={node.cx}
                    cy={node.cy}
                    rx={62}
                    ry={35}
                    depth={19}
                    toneKey={node.toneKey}
                    palette={palette}
                    isDark={isDark}
                    glyph={node.glyph}
                    title={node.title}
                    subtitle={node.subtitle}
                    active={active}
                    selected={selected}
                    onClick={handleNodeClick}
                  />
                )}
              </g>
            );
          })}

          {/* Mini Pressure / Health Gauges */}
          <g opacity={opacityFor(2)}>
            <IsoMiniGauge x={552} y={104} percent={28} label="TX 0ms" level="good" palette={palette} isDark={isDark} />
          </g>
          <g opacity={opacityFor(3)}>
            <IsoMiniGauge x={794} y={398} percent={16} label="0× dup" level="good" palette={palette} isDark={isDark} />
          </g>

          {STEP_BADGES.map((badge) => {
            const active = isActive(badge.step);
            return (
              <g key={badge.step} opacity={opacityFor(badge.step)} {...selectableProps(badge.step)}>
                <circle cx={badge.cx + 1.5} cy={badge.cy + 2} r="9.5" fill={palette.dropShadow} opacity={palette.dropShadowOpacity} />
                <circle
                  cx={badge.cx}
                  cy={badge.cy}
                  r="9.5"
                  fill={active ? palette.tones.green.badgeBg : palette.paper}
                  stroke={active ? palette.inkStrokeOn : palette.inkStroke}
                  strokeWidth="1.6"
                />
                <text
                  x={badge.cx}
                  y={badge.cy + 3.5}
                  textAnchor="middle"
                  fill={active ? palette.tones.green.ink : palette.ink}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily={MONO_FONT}
                >
                  {badge.step}
                </text>
              </g>
            );
          })}

          <g transform={`translate(0, ${LEGEND_Y})`}>
            <rect x="0" y="0" width={CANVAS_WIDTH} height="34" fill={palette.paper} fillOpacity="0.9" />
            <line x1="24" y1="0" x2={CANVAS_WIDTH - 24} y2="0" stroke={palette.rule} strokeWidth="0.9" />
            <text x="28" y="22" fill={palette.muted} fontSize="8.5" fontWeight="700" fontFamily={MONO_FONT} letterSpacing="0.14em">
              CHÚ GIẢI
            </text>
            <line x1="112" y1="19" x2="144" y2="19" stroke={palette.inkStroke} strokeWidth="1.6" markerEnd={`url(#${SLUG}-arrow-ink)`} />
            <text x="154" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
              Dữ liệu đi
            </text>
            <line x1="280" y1="19" x2="312" y2="19" stroke={palette.inkStroke} strokeWidth="1.6" strokeDasharray="5 4" markerEnd={`url(#${SLUG}-arrow-ink)`} />
            <text x="322" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
              Cập nhật trạng thái
            </text>
            <rect x="496" y="11" width="32" height="16" rx="4" fill={palette.successWash} stroke={palette.success} strokeWidth="1.3" strokeDasharray="6 4" />
            <text x="538" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
              Cùng commit hoặc cùng rollback
            </text>
          </g>
        </svg>
      </DiagramViewport>

      {inspected && (
        <div className="shrink-0 rounded-xl px-3.5 py-2 bg-[var(--green-tile)] border border-[var(--green-tile-line)] flex items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="tactile-tag tactile-tag--mint font-mono text-[10px]">BƯỚC {inspected.step}</span>
            <strong className="text-[var(--ink)]">{inspected.title}:</strong>
            <span className="text-[var(--ink-2)]">{inspected.inspectNote}</span>
          </div>
          <button type="button" onClick={() => setInspectedId(null)} aria-label="Đóng" className="tactile-ghost p-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
