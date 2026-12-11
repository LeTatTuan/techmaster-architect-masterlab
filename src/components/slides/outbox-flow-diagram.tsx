/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Transactional Outbox data-flow diagram for the talk deck, drawn to diagram-design rules
 * (.skills/diagram-design/references/primitives-core.md): orthogonal r=8 connectors drawn before
 * nodes, fanned ports, masked caps labels, dashed transaction zones, one italic editorial callout.
 */

import React, { useMemo, useRef, useState } from 'react';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import {
  DiagramToneKey,
  MONO_FONT,
  SANS_FONT,
  getTalkDiagramPalette,
  monoTextWidth,
} from './talk-diagram-palette';
import { TactileSvgStageBackdrop } from './tactile-svg-stage-backdrop';

export type OutboxFlowStep = 0 | 1 | 2 | 3;

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 440;
const LEGEND_Y = 408;
const ARROW_LABEL_SIZE = 9;
const SLUG = 'talk-outbox-flow';

interface FlowNode {
  id: string;
  step: Exclude<OutboxFlowStep, 0>;
  x: number;
  y: number;
  w: number;
  h: number;
  tag: string;
  title: string;
  subtitle: string;
  toneKey: DiagramToneKey;
  subtitleIsProse?: boolean;
}

interface FlowEdge {
  id: string;
  step: Exclude<OutboxFlowStep, 0>;
  d: string;
  dashed?: boolean;
  /** Carries a flow token while its step is active. */
  token?: boolean;
  label?: { text: string; x: number; y: number };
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
  { step: 1, x: 200, y: 20, w: 232, h: 200, label: '1 TRANSACTION · ORDER DB' },
  {
    step: 3,
    x: 456,
    y: 222,
    w: 228,
    h: 170,
    label: '1 TRANSACTION · INVENTORY DB',
  },
];

const NODES: FlowNode[] = [
  {
    id: 'order',
    step: 1,
    x: 32,
    y: 100,
    w: 136,
    h: 56,
    tag: 'SVC',
    title: 'Order Service',
    subtitle: 'POST /orders #8842',
    toneKey: 'blue',
  },
  {
    id: 'orders',
    step: 1,
    x: 236,
    y: 58,
    w: 168,
    h: 52,
    tag: 'TABLE',
    title: 'orders',
    subtitle: 'INSERT đơn #8842',
    toneKey: 'purple',
  },
  {
    id: 'outbox',
    step: 1,
    x: 236,
    y: 146,
    w: 168,
    h: 52,
    tag: 'TABLE',
    title: 'outbox',
    subtitle: 'OrderCreated · PENDING',
    toneKey: 'purple',
  },
  {
    id: 'relay',
    step: 2,
    x: 500,
    y: 144,
    w: 136,
    h: 56,
    tag: 'WORKER',
    title: 'Relay',
    subtitle: 'tiến trình riêng',
    toneKey: 'yellow',
    subtitleIsProse: true,
  },
  {
    id: 'broker',
    step: 2,
    x: 716,
    y: 144,
    w: 136,
    h: 56,
    tag: 'BROKER',
    title: 'Message Broker',
    subtitle: 'lưu bền · gửi lại',
    toneKey: 'orange',
    subtitleIsProse: true,
  },
  {
    id: 'inventory',
    step: 3,
    x: 716,
    y: 286,
    w: 136,
    h: 56,
    tag: 'SVC',
    title: 'Inventory Service',
    subtitle: 'ghi xong mới ACK',
    toneKey: 'green',
    subtitleIsProse: true,
  },
  {
    id: 'processed',
    step: 3,
    x: 480,
    y: 250,
    w: 168,
    h: 52,
    tag: 'TABLE',
    title: 'processed_events',
    subtitle: 'ON CONFLICT DO NOTHING',
    toneKey: 'green',
  },
  {
    id: 'stock',
    step: 3,
    x: 480,
    y: 326,
    w: 168,
    h: 52,
    tag: 'TABLE',
    title: 'inventory',
    subtitle: 'giữ hàng #8842',
    toneKey: 'green',
    subtitleIsProse: true,
  },
];

const EDGES: FlowEdge[] = [
  {
    id: 'write-orders',
    step: 1,
    d: 'M168,116 H208 Q216,116 216,108 V92 Q216,84 224,84 H235',
    token: true,
  },
  {
    id: 'write-outbox',
    step: 1,
    d: 'M168,140 H208 Q216,140 216,148 V164 Q216,172 224,172 H235',
    token: true,
  },
  {
    id: 'poll',
    step: 2,
    d: 'M404,160 H499',
    token: true,
    label: { text: 'POLL PENDING', x: 452, y: 150 },
  },
  {
    id: 'mark',
    step: 2,
    d: 'M500,184 H405',
    dashed: true,
    label: { text: 'MARK PUBLISHED', x: 452, y: 202 },
  },
  {
    id: 'publish',
    step: 2,
    d: 'M636,172 H715',
    token: true,
    label: { text: 'PUBLISH', x: 676, y: 162 },
  },
  {
    id: 'deliver',
    step: 3,
    d: 'M784,200 V285',
    token: true,
    label: { text: 'AT-LEAST-ONCE', x: 836, y: 246 },
  },
  {
    id: 'consume-dedupe',
    step: 3,
    d: 'M716,302 H672 Q664,302 664,294 V284 Q664,276 656,276 H649',
    token: true,
  },
  {
    id: 'consume-stock',
    step: 3,
    d: 'M716,326 H672 Q664,326 664,334 V344 Q664,352 656,352 H649',
  },
];

const STEP_BADGES: {
  step: Exclude<OutboxFlowStep, 0>;
  cx: number;
  cy: number;
}[] = [
  { step: 1, cx: 214, cy: 29 },
  { step: 2, cx: 622, cy: 158 },
  { step: 3, cx: 470, cy: 231 },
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
  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);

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
    <marker id={`${SLUG}-${id}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill={color} />
    </marker>
  );

  return (
    <DiagramViewport
      title="Transactional Outbox · 3 bước"
      subtitle="1 ghi chung · 2 relay · 3 consumer idempotent"
      exportSlug={SLUG}
      isDark={isDark}
      focusLens={focusLens}
      onToggleFocusLens={() => setFocusLens((on) => !on)}
      svgRef={svgRef}
      minHeightClass="min-h-[280px]"
      footerLeft="Bấm vào một bước trên sơ đồ để làm nổi bật · Ctrl+Cuộn để thu phóng"
      footerRight={activeStep === 0 ? 'Toàn cảnh' : `Bước ${activeStep} / 3`}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
        role="img"
        aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
        className="w-full max-w-[980px] h-auto block"
        style={{ maxHeight: 'max(300px, calc(100vh - 480px))' }}
      >
        <title id={`${SLUG}-title`}>Transactional Outbox: đơn #8842 đi từ Order DB tới Inventory</title>
        <desc id={`${SLUG}-desc`}>
          Order Service ghi bảng orders và outbox trong một transaction; Relay đọc outbox, publish lên Message Broker
          rồi đánh dấu đã gửi; Inventory Service ghi processed_events và trừ tồn kho trong một transaction rồi mới ACK.
        </desc>
        <defs>
          {marker('arrow-ink', palette.inkStroke)}
          {marker('arrow-link', palette.link)}
        </defs>

        <g data-export-bg="true">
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
                y={zone.y + 13}
                fill={palette.success}
                fontSize="8.5"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.1em"
              >
                {zone.label}
              </text>
            </g>
          );
        })}

        {EDGES.map((edge) => {
          const active = isActive(edge.step);
          const color = active ? palette.link : palette.inkStroke;
          return (
            <g key={edge.id} opacity={opacityFor(edge.step)} {...selectableProps(edge.step)}>
              <path
                d={edge.d}
                fill="none"
                stroke={color}
                strokeWidth={active ? 2.1 : 1.5}
                strokeDasharray={edge.dashed ? '5 4' : undefined}
                markerEnd={`url(#${SLUG}-arrow-${active ? 'link' : 'ink'})`}
              />
              {active && edge.token && (
                <circle
                  r="4"
                  fill={palette.link}
                  stroke={palette.paper}
                  strokeWidth="1.2"
                  aria-hidden="true"
                  className="motion-reduce:hidden"
                >
                  <animateMotion dur="1.6s" repeatCount="indefinite" path={edge.d} />
                </circle>
              )}
              {edge.label && (
                <>
                  <rect
                    x={edge.label.x - (monoTextWidth(edge.label.text, ARROW_LABEL_SIZE) + 12) / 2}
                    y={edge.label.y - 10.5}
                    width={monoTextWidth(edge.label.text, ARROW_LABEL_SIZE) + 12}
                    height="14.5"
                    rx="3"
                    fill={palette.paper}
                    stroke={palette.rule}
                    strokeWidth="0.7"
                  />
                  <text
                    x={edge.label.x}
                    y={edge.label.y}
                    textAnchor="middle"
                    fill={active ? palette.link : palette.ink}
                    fontSize={ARROW_LABEL_SIZE}
                    fontWeight="700"
                    fontFamily={MONO_FONT}
                    letterSpacing="0.04em"
                  >
                    {edge.label.text}
                  </text>
                </>
              )}
            </g>
          );
        })}

        <g opacity={activeStep === 0 || activeStep === 2 || activeStep === 3 ? 1 : 0.3} aria-hidden="true">
          <rect
            x="194"
            y="278"
            width="240"
            height="74"
            rx="8"
            transform="translate(2 3)"
            fill={palette.dropShadow}
            opacity={palette.dropShadowOpacity * 0.75}
          />
          <rect
            x="194"
            y="278"
            width="240"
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
              x="422"
              y={300 + idx * 18}
              textAnchor="end"
              fill={palette.ink}
              fontSize="11.5"
              fontStyle="italic"
              fontWeight="500"
              fontFamily={SANS_FONT}
            >
              {line}
            </text>
          ))}
          <path
            d="M434,296 Q450,292 452,216"
            fill="none"
            stroke={palette.inkStroke}
            strokeOpacity="0.65"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          <circle cx="452" cy="214" r="2.5" fill={palette.inkStroke} />
        </g>

        {NODES.map((node) => {
          const active = isActive(node.step);
          const centerX = node.x + node.w / 2;
          const tagWidth = monoTextWidth(node.tag, 7) + 10;
          const tone = palette.tones[node.toneKey];
          return (
            <g key={node.id} opacity={opacityFor(node.step)} {...selectableProps(node.step)}>
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx="6"
                transform="translate(2 3)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity}
              />
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx="6"
                fill={tone.fill}
                stroke={active ? palette.inkStrokeOn : tone.stroke}
                strokeWidth={active ? 2.1 : 1.8}
              />
              <rect
                x={node.x + 8}
                y={node.y + 6}
                width={tagWidth}
                height="13"
                rx="3"
                fill={tone.badgeBg}
                stroke={tone.stroke}
                strokeOpacity="0.35"
                strokeWidth="0.9"
              />
              <text
                x={node.x + 8 + tagWidth / 2}
                y={node.y + 15}
                textAnchor="middle"
                fill={tone.ink}
                fontSize="7"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.08em"
              >
                {node.tag}
              </text>
              <text
                x={centerX}
                y={node.y + node.h - 21}
                textAnchor="middle"
                fill={palette.ink}
                fontSize="12.5"
                fontWeight="700"
                fontFamily={SANS_FONT}
              >
                {node.title}
              </text>
              <text
                x={centerX}
                y={node.y + node.h - 7.5}
                textAnchor="middle"
                fill={tone.ink}
                fontSize="9"
                fontWeight="600"
                fontFamily={node.subtitleIsProse ? SANS_FONT : MONO_FONT}
              >
                {node.subtitle}
              </text>
            </g>
          );
        })}

        {STEP_BADGES.map((badge) => {
          const active = isActive(badge.step);
          return (
            <g key={badge.step} opacity={opacityFor(badge.step)} {...selectableProps(badge.step)}>
              <circle
                cx={badge.cx + 1.5}
                cy={badge.cy + 2}
                r="9.5"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity}
              />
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
          <rect x="0" y="0" width={CANVAS_WIDTH} height="32" fill={palette.paper} fillOpacity="0.86" />
          <line x1="24" y1="0" x2={CANVAS_WIDTH - 24} y2="0" stroke={palette.rule} strokeWidth="0.9" />
          <text x="28" y="22" fill={palette.muted} fontSize="8.5" fontWeight="700" fontFamily={MONO_FONT} letterSpacing="0.14em">
            CHÚ GIẢI
          </text>
          <line
            x1="112"
            y1="19"
            x2="144"
            y2="19"
            stroke={palette.inkStroke}
            strokeWidth="1.6"
            markerEnd={`url(#${SLUG}-arrow-ink)`}
          />
          <text x="154" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
            Dữ liệu đi
          </text>
          <line
            x1="280"
            y1="19"
            x2="312"
            y2="19"
            stroke={palette.inkStroke}
            strokeWidth="1.6"
            strokeDasharray="5 4"
            markerEnd={`url(#${SLUG}-arrow-ink)`}
          />
          <text x="322" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
            Cập nhật trạng thái
          </text>
          <rect
            x="496"
            y="11"
            width="32"
            height="16"
            rx="4"
            fill={palette.successWash}
            stroke={palette.success}
            strokeWidth="1.3"
            strokeDasharray="6 4"
          />
          <text x="538" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
            Cùng commit hoặc cùng rollback
          </text>
        </g>
      </svg>
    </DiagramViewport>
  );
};
