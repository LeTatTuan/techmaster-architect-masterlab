/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 06 (Outbox v2): Minimal-text interactive SVG diagram for Failure & Recovery.
 * Tactile 2D Editorial SVG topology showing 5 real-world fault scenarios:
 *   1. Crash (Relay crash -> Lease expiry -> Reclaim)
 *   2. Timeout (Publish/ACK timeout -> Bounded deadline, API DB pool isolated)
 *   3. Broker Down (Broker offline -> Outbox DB buffers safely -> Auto-drain)
 *   4. Poison (Invalid schema -> Durable Quarantine BEFORE msg.term())
 *   5. Replay (Archive Replay day 45 -> Consumer Inbox blocks 2x side-effect)
 */

import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, PlayCircle } from 'lucide-react';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import { TactileSvgStageBackdrop } from './tactile-svg-stage-backdrop';
import {
  DiagramToneKey,
  MONO_FONT,
  SANS_FONT,
  getTalkDiagramPalette,
  monoTextWidth,
} from './talk-diagram-palette';

export type FailureScenarioKey = 'crash' | 'timeout' | 'broker_down' | 'poison' | 'replay';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 336;
const SLUG = 'talk-outbox-recovery';

interface ScenarioConfig {
  tabLabel: string;
  title: string;
  verdict: string;
  cue: string;
  dangerNodeIds: string[];
  activeNodeIds: string[];
  badgeOverrides: Record<string, string>;
  demoScenarioId?: string;
  demoTitle?: string;
}

const SCENARIOS: Record<FailureScenarioKey, ScenarioConfig> = {
  crash: {
    tabLabel: '1 · Crash',
    title: 'Relay Crash → Hết hạn Lease 30s → Standby nhận lại',
    verdict: 'Relay chết giữa chừng → Hết Lease 30s, Standby Relay tự reclaim và gửi tiếp (0 mất tin).',
    cue: 'Vì sự kiện nằm bền trong outbox_events, Relay chết chỉ tạm dừng tiến độ. Khi locked_until quá 30s, Relay dự phòng bốc lại với claim_generation mới và publish lên Broker.',
    dangerNodeIds: ['relay'],
    activeNodeIds: ['outbox', 'relay', 'standby', 'broker'],
    badgeOverrides: {
      relay: '✕ OOM / KILLED',
      standby: '✓ RECLAIM (30s)',
      outbox: 'GIỮ BỀN TRÊN ĐĨA',
    },
  },
  timeout: {
    tabLabel: '2 · Timeout',
    title: 'Publish / ACK Timeout → Tách biệt DB Pool, thử lại có hạn',
    verdict: 'Publish/ACK quá hạn → Cắt theo deadline, API DB Pool giữ nguyên 200 OK, Relay backoff retry.',
    cue: 'Mọi gọi mạng tới Broker đều nằm ngoài DB transaction của API và có deadline cứng. Nếu quá thời gian chờ PubAck hoặc Consumer ACK, hệ thống thử lại theo backoff thay vì giữ lock DB.',
    dangerNodeIds: ['broker'],
    activeNodeIds: ['api', 'outbox', 'relay', 'standby', 'broker'],
    badgeOverrides: {
      api: '✓ 200 OK (TÁCH BIỆT)',
      broker: '⚠ LAG / TIMEOUT',
      standby: 'RETRY + BACKOFF',
    },
    demoScenarioId: 'gd2_pool_exhaust',
    demoTitle: 'So sánh: Cạn DB Pool khi publish nằm trong TX',
  },
  broker_down: {
    tabLabel: '3 · Broker Down',
    title: 'Broker sập → Outbox DB làm vùng đệm, API vẫn nhận đơn',
    verdict: 'Broker sập 5 phút → Order API vẫn trả 200 OK; Outbox DB giữ backlog và tự xả khi Broker hồi.',
    cue: 'Đây là giá trị sống còn của Outbox: độ sẵn sàng của đường nhận đơn (API + DB) tách rời hoàn toàn khỏi Message Broker. Khi Broker sống lại, Relay tự xả toàn bộ dòng PENDING theo thứ tự.',
    dangerNodeIds: ['broker'],
    activeNodeIds: ['api', 'outbox', 'relay', 'broker'],
    badgeOverrides: {
      api: '✓ VẪN NHẬN ĐƠN',
      outbox: 'BUFFER BACKLOG',
      relay: 'CHỜ BROKER HỒI',
      broker: '✕ OFFLINE',
    },
    demoScenarioId: 'gd5_stress_all',
    demoTitle: 'Stress Test GĐ 5: Broker sập + Replay + Poison',
  },
  poison: {
    tabLabel: '4 · Poison',
    title: 'Poison Event → Ghi Quarantine bền TRƯỚC msg.term()',
    verdict: 'Payload sai schema → Ghi bền event_quarantine TRƯỚC khi gọi msg.term() (không tắc hàng đợi).',
    cue: 'Lỗi vĩnh viễn (INVALID_SCHEMA) nếu retry vô hạn sẽ chặn các đơn bình thường phía sau. Bắt buộc ghi payload vào bảng event_quarantine (idempotent) trước rồi mới chấm dứt delivery bằng msg.term().',
    dangerNodeIds: ['consumer'],
    activeNodeIds: ['broker', 'consumer', 'quarantine'],
    badgeOverrides: {
      consumer: '✕ INVALID SCHEMA',
      quarantine: '✓ LƯU TRƯỚC TERM()',
    },
    demoScenarioId: 'gd4_poison',
    demoTitle: 'Poison Event gây tắc hàng đợi / mất dữ liệu',
  },
  replay: {
    tabLabel: '5 · Replay',
    title: 'Archive Replay ngày 45 → Consumer Inbox chặn trừ kép',
    verdict: 'Replay sự kiện cũ từ Archive → Consumer Inbox (processed_events) bỏ qua an toàn, 0x tác dụng phụ.',
    cue: 'Cửa sổ dedup của Broker chỉ vài phút, không thể cứu khi vận hành Replay sự kiện cũ từ kho lưu trữ ngày thứ 45. Bảng processed_events giữ đủ Replay Horizon (90 ngày) sẽ chặn mọi xử lý lặp.',
    dangerNodeIds: [],
    activeNodeIds: ['archive', 'broker', 'consumer', 'inbox'],
    badgeOverrides: {
      archive: 'REPLAY NGÀY 45',
      broker: 'GỬI LẠI EVENT CŨ',
      inbox: '✓ ĐÃ XỬ LÝ (0x)',
    },
    demoScenarioId: 'gd4_double_charge',
    demoTitle: 'Replay / Redeliver gây trừ tiền kép nếu thiếu Inbox',
  },
};

interface RecoveryNodeSpec {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tag: string;
  title: string;
  defaultSub: string;
  roleTone: DiagramToneKey;
}

const TOP_NODES: readonly RecoveryNodeSpec[] = [
  { id: 'api', x: 24, y: 72, w: 132, h: 64, tag: 'API', title: 'Order API', defaultSub: 'POST /orders', roleTone: 'blue' },
  { id: 'outbox', x: 204, y: 72, w: 140, h: 64, tag: 'DB', title: 'Outbox DB', defaultSub: 'orders + outbox', roleTone: 'purple' },
  { id: 'relay', x: 392, y: 72, w: 136, h: 64, tag: 'WORKER', title: 'Relay', defaultSub: 'publish ngoài TX', roleTone: 'yellow' },
  { id: 'broker', x: 576, y: 72, w: 140, h: 64, tag: 'BROKER', title: 'Broker', defaultSub: 'NATS / Kafka', roleTone: 'orange' },
  { id: 'consumer', x: 764, y: 72, w: 172, h: 64, tag: 'CONSUMER', title: 'Consumer', defaultSub: 'Inventory / Billing', roleTone: 'green' },
];

const BOTTOM_NODES: readonly RecoveryNodeSpec[] = [
  { id: 'standby', x: 392, y: 224, w: 136, h: 60, tag: 'RECOVERY', title: 'Standby / Retry', defaultSub: 'Lease 30s · Backoff', roleTone: 'yellow' },
  { id: 'archive', x: 576, y: 224, w: 140, h: 60, tag: 'ARCHIVE', title: 'Archive Store', defaultSub: 'Replay 90 ngày', roleTone: 'purple' },
  { id: 'inbox', x: 728, y: 224, w: 104, h: 60, tag: 'INBOX', title: 'Inbox', defaultSub: 'UNIQUE id', roleTone: 'green' },
  { id: 'quarantine', x: 844, y: 224, w: 104, h: 60, tag: 'DLQ', title: 'Quarantine', defaultSub: 'trước Term()', roleTone: 'purple' },
];

export const FailureRecoveryDiagram: React.FC<{
  isDark: boolean;
  onOpenDemo?: (scenarioId: string, title: string) => void;
}> = ({ isDark, onOpenDemo }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [scenario, setScenario] = useState<FailureScenarioKey>('crash');
  const [focusLens, setFocusLens] = useState(false);
  const [showCue, setShowCue] = useState(false);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const cfg = SCENARIOS[scenario];

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill={color} />
    </marker>
  );

  const renderEdgeLabel = (text: string, x: number, y: number, color: string) => {
    const w = monoTextWidth(text, 8.5) + 12;
    return (
      <g>
        <rect
          x={x - w / 2}
          y={y - 10}
          width={w}
          height="14"
          rx="3"
          fill={palette.paper}
          stroke={palette.rule}
          strokeWidth="0.7"
        />
        <text
          x={x}
          y={y}
          textAnchor="middle"
          fill={color}
          fontSize="8.5"
          fontWeight="700"
          fontFamily={MONO_FONT}
        >
          {text}
        </text>
      </g>
    );
  };

  const renderBox = (node: RecoveryNodeSpec) => {
    const isDanger = cfg.dangerNodeIds.includes(node.id);
    const isActive = cfg.activeNodeIds.includes(node.id);
    const dimmed = !isActive;
    const opacity = dimmed ? (focusLens ? 0.16 : 0.36) : 1;

    const toneKey: DiagramToneKey = isDanger ? 'red' : isActive ? node.roleTone : 'slab';
    const tone = palette.tones[toneKey];
    const stroke = isDanger ? palette.danger : isActive ? tone.stroke : palette.rule;
    const sub = cfg.badgeOverrides[node.id] ?? node.defaultSub;
    const subColor = isDanger
      ? palette.tones.red.ink
      : cfg.badgeOverrides[node.id]
      ? palette.tones.green.ink
      : isActive
      ? tone.ink
      : palette.muted;
    const cx = node.x + node.w / 2;
    const tagW = monoTextWidth(node.tag, 7) + 10;

    return (
      <g
        key={node.id}
        opacity={opacity}
        data-focus-dim={dimmed ? 'true' : undefined}
        style={{ transition: 'opacity 180ms ease' }}
      >
        {/* Hard-offset tactile shadow */}
        <rect
          x={node.x}
          y={node.y}
          width={node.w}
          height={node.h}
          rx="7"
          transform="translate(2 3)"
          fill={palette.dropShadow}
          opacity={dimmed ? palette.dropShadowOpacity * 0.45 : palette.dropShadowOpacity}
        />

        {/* Pastel node body */}
        <rect
          x={node.x}
          y={node.y}
          width={node.w}
          height={node.h}
          rx="7"
          fill={tone.fill}
          stroke={stroke}
          strokeWidth={isDanger || isActive ? 1.8 : 1.2}
          strokeDasharray={isDanger ? '5 3' : undefined}
        />

        {/* Role tag pill */}
        <rect
          x={node.x + 8}
          y={node.y + 6}
          width={tagW}
          height="13"
          rx="2.5"
          fill={tone.badgeBg}
          stroke={tone.stroke}
          strokeOpacity="0.45"
          strokeWidth="0.8"
        />
        <text
          x={node.x + 8 + tagW / 2}
          y={node.y + 15}
          textAnchor="middle"
          fill={tone.ink}
          fontSize="7"
          fontWeight="700"
          fontFamily={MONO_FONT}
          letterSpacing="0.06em"
        >
          {node.tag}
        </text>

        {/* Title (Be Vietnam Pro) */}
        <text
          x={cx}
          y={node.y + node.h - 21}
          textAnchor="middle"
          fill={palette.ink}
          fontSize="12"
          fontWeight="700"
          fontFamily={SANS_FONT}
        >
          {node.title}
        </text>

        {/* Status / Technical subtitle (JetBrains Mono) */}
        <text
          x={cx}
          y={node.y + node.h - 7}
          textAnchor="middle"
          fill={subColor}
          fontSize="8.5"
          fontWeight="700"
          fontFamily={MONO_FONT}
        >
          {sub}
        </text>
      </g>
    );
  };

  const renderAnimatedDot = (path: string, color: string) => (
    <circle
      r="3.8"
      fill={color}
      stroke={palette.paper}
      strokeWidth="1.2"
      aria-hidden="true"
      data-viewer-only="true"
      className="motion-reduce:hidden"
    >
      <animateMotion dur="1.7s" repeatCount="indefinite" path={path} />
    </circle>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5">
      {/* Top 5-Scenario Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div role="tablist" aria-label="5 kịch bản sự cố và phục hồi" className="flex flex-wrap items-center gap-1.5">
          {(['crash', 'timeout', 'broker_down', 'poison', 'replay'] as const).map((key) => {
            const isSelected = scenario === key;
            const isReplay = key === 'replay';
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setScenario(key)}
                className={`px-3 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                  isSelected ? 'tactile-pop' : 'tactile-ghost'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isReplay ? 'bg-[var(--green-ink)]' : 'bg-[var(--red-danger)]'
                  }`}
                />
                <span>{SCENARIOS[key].tabLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {cfg.demoScenarioId && cfg.demoTitle && onOpenDemo && (
            <button
              type="button"
              onClick={() => onOpenDemo(cfg.demoScenarioId!, cfg.demoTitle!)}
              className="tactile-ghost px-2.5 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
            >
              <PlayCircle className="w-3.5 h-3.5 text-[var(--green-ink)]" />
              <span>Xem mô phỏng</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCue((v) => !v)}
            aria-pressed={showCue}
            className={`px-2.5 py-1.5 text-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
              showCue ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            {showCue ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Lời dẫn</span>
          </button>
        </div>
      </div>

      {/* Main End-to-End SVG Recovery Topology */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title={cfg.title}
          subtitle="Sơ đồ phục hồi tự động theo 5 kịch bản sự cố"
          exportSlug={`${SLUG}-${scenario}`}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[240px]"
          footerLeft="Bấm 1–5 phía trên để xem luồng lỗi (đỏ) và đường tự hồi phục (xanh)"
          footerRight={cfg.tabLabel}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
            role="img"
            aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
            className="w-full max-w-[960px] h-auto block"
            style={{ maxHeight: 'max(255px, calc(100vh - 375px))' }}
          >
            <title id={`${SLUG}-title`}>{cfg.title}</title>
            <desc id={`${SLUG}-desc`}>{cfg.verdict}</desc>

            <defs>
              {marker('arrow-muted', palette.muted)}
              {marker('arrow-link', palette.link)}
              {marker('arrow-success', palette.success)}
              {marker('arrow-danger', palette.danger)}
              {marker('arrow-amber', palette.amber)}
            </defs>

            <g data-export-bg="true">
              <TactileSvgStageBackdrop
                idPrefix="frd"
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                palette={palette}
              />
            </g>

            {/* Subtle Base Backbone Edges */}
            {[
              { id: 'e1', x1: 156, x2: 200 },
              { id: 'e2', x1: 344, x2: 388 },
              { id: 'e3', x1: 528, x2: 572 },
              { id: 'e4', x1: 716, x2: 760 },
            ].map((edge) => (
              <line
                key={edge.id}
                x1={edge.x1}
                y1="104"
                x2={edge.x2}
                y2="104"
                stroke={palette.rule}
                strokeWidth="1.5"
                markerEnd={`url(#${SLUG}-arrow-muted)`}
              />
            ))}

            {/* ================= SCENARIO-SPECIFIC FLOW OVERLAYS ================= */}
            {scenario === 'crash' && (
              <g>
                {/* Broken path through dead relay */}
                <line
                  x1="344"
                  y1="104"
                  x2="388"
                  y2="104"
                  stroke={palette.danger}
                  strokeWidth="2.1"
                  strokeDasharray="5 4"
                  markerEnd={`url(#${SLUG}-arrow-danger)`}
                />
                {/* Recovery path: Outbox -> Standby -> Broker */}
                <path
                  d="M274,136 V246 Q274,254 282,254 H388"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderAnimatedDot('M274,136 V246 Q274,254 282,254 H388', palette.success)}
                {renderEdgeLabel('HẾT LEASE 30s', 320, 240, palette.tones.green.ink)}

                <path
                  d="M528,254 H544 Q552,254 552,246 V128 Q552,120 560,120 H572"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderAnimatedDot('M528,254 H544 Q552,254 552,246 V128 Q552,120 560,120 H572', palette.success)}
                {renderEdgeLabel('GỬI LẠI AN TOÀN', 550, 184, palette.tones.green.ink)}
              </g>
            )}

            {scenario === 'timeout' && (
              <g>
                {/* Healthy API -> Outbox */}
                <line
                  x1="156"
                  y1="104"
                  x2="200"
                  y2="104"
                  stroke={palette.success}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderEdgeLabel('1 ACID TX', 178, 90, palette.tones.green.ink)}
                {/* Slow / Timed out call Relay -> Broker */}
                <line
                  x1="528"
                  y1="104"
                  x2="572"
                  y2="104"
                  stroke={palette.danger}
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  markerEnd={`url(#${SLUG}-arrow-danger)`}
                />
                {renderEdgeLabel('TIMEOUT', 550, 88, palette.tones.red.ink)}
                {/* Retry loop Relay <-> Standby */}
                <path
                  d="M444,136 V220"
                  fill="none"
                  stroke={palette.amber}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-amber)`}
                />
                <path
                  d="M476,224 V140"
                  fill="none"
                  stroke={palette.link}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />
                {renderAnimatedDot('M476,224 V140', palette.link)}
                {renderEdgeLabel('BACKOFF RETRY', 460, 184, palette.amberInk)}
              </g>
            )}

            {scenario === 'broker_down' && (
              <g>
                {/* Healthy API -> Outbox */}
                <line
                  x1="156"
                  y1="104"
                  x2="200"
                  y2="104"
                  stroke={palette.success}
                  strokeWidth="2.4"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderAnimatedDot('M156,104 L200,104', palette.success)}
                {renderEdgeLabel('200 OK', 178, 90, palette.tones.green.ink)}

                {/* Outbox -> Relay waiting */}
                <line
                  x1="344"
                  y1="104"
                  x2="388"
                  y2="104"
                  stroke={palette.link}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />

                {/* Blocked Relay -> Broker */}
                <line
                  x1="528"
                  y1="104"
                  x2="572"
                  y2="104"
                  stroke={palette.danger}
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <circle cx="550" cy="104" r="10" fill={palette.paper} stroke={palette.danger} strokeWidth="1.8" />
                <path
                  d="M546,100 L554,108 M554,100 L546,108"
                  stroke={palette.danger}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {renderEdgeLabel('TỰ XẢ KHI HỒI', 550, 134, palette.tones.blue.ink)}
              </g>
            )}

            {scenario === 'poison' && (
              <g>
                {/* Poison event Broker -> Consumer */}
                <line
                  x1="716"
                  y1="104"
                  x2="760"
                  y2="104"
                  stroke={palette.danger}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-danger)`}
                />
                {renderEdgeLabel('POISON', 738, 90, palette.tones.red.ink)}

                {/* Consumer -> Quarantine (Durable write BEFORE Term) */}
                <path
                  d="M896,136 V220"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2.4"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderAnimatedDot('M896,136 V220', palette.success)}
                {renderEdgeLabel('1 · GHI BỀN', 896, 174, palette.tones.green.ink)}

                {/* Return Term() signal back to Broker */}
                <path
                  d="M844,254 H790 Q782,254 782,246 V176 Q782,168 774,168 H654 Q646,168 646,160 V140"
                  fill="none"
                  stroke={palette.link}
                  strokeWidth="1.9"
                  strokeDasharray="5 4"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />
                {renderEdgeLabel('2 · msg.term() SAU KHI LƯU', 714, 168, palette.tones.blue.ink)}
              </g>
            )}

            {scenario === 'replay' && (
              <g>
                {/* Archive -> Broker (Day 45 Replay) */}
                <path
                  d="M646,224 V140"
                  fill="none"
                  stroke={palette.link}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />
                {renderAnimatedDot('M646,224 V140', palette.link)}
                {renderEdgeLabel('REPLAY NGÀY 45', 646, 184, palette.tones.blue.ink)}

                {/* Broker -> Consumer */}
                <line
                  x1="716"
                  y1="104"
                  x2="760"
                  y2="104"
                  stroke={palette.link}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />

                {/* Consumer -> Inbox check */}
                <path
                  d="M780,136 V220"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2.4"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderAnimatedDot('M780,136 V220', palette.success)}
                {renderEdgeLabel('CHECK UNIQUE ✓', 780, 184, palette.tones.green.ink)}
              </g>
            )}

            {/* Draw All Nodes AFTER Edges */}
            {TOP_NODES.map(renderBox)}
            {BOTTOM_NODES.map(renderBox)}

            {/* Top Legend Line */}
            <text
              x="24"
              y="32"
              fill={palette.muted}
              fontSize="9"
              fontWeight="700"
              fontFamily={MONO_FONT}
              letterSpacing="0.12em"
            >
              LUỒNG PHỤC HỒI · {cfg.tabLabel.toUpperCase()}
            </text>
          </svg>
        </DiagramViewport>
      </div>

      {/* Optional Collapsible Presenter Cue (Hidden by default) */}
      {showCue && (
        <div className="shrink-0 rounded-lg px-3.5 py-2 bg-[var(--amber)] border border-[var(--amber-mark-line)] text-xs text-[var(--amber-ink)] leading-snug">
          <strong className="font-mono uppercase text-[10.5px] mr-1.5">Lời dẫn:</strong>
          {cfg.cue}
        </div>
      )}

      {/* Slim Bottom 1-Line Verdict */}
      <div
        className={`shrink-0 rounded-xl px-3.5 py-2 border flex items-center gap-2 text-xs sm:text-[13px] ${
          scenario === 'replay'
            ? 'bg-[var(--green-tile)] border-[var(--green-tile-line)] text-[var(--ink)]'
            : 'bg-[var(--red-tint)] border-[var(--red-border)] text-[var(--red-ink)]'
        }`}
      >
        {scenario === 'replay' ? (
          <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] shrink-0" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-[var(--red-danger)] shrink-0" />
        )}
        <span className="font-semibold truncate">{cfg.verdict}</span>
      </div>
    </div>
  );
};
