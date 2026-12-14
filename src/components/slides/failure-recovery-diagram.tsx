/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 06 (Outbox v2): True Isometric 2:1 interactive SVG diagram for Failure & Recovery.
 * Pure SVG (zero <foreignObject>) showing 5 real-world fault scenarios:
 *   1. Crash · 2. Timeout · 3. Broker Down · 4. Poison · 5. Replay
 * Features IsoHexBlock + IsoCylinder25D, Floating Pills, dynamic Mini Load Gauges,
 * Click-to-Inspect node detail bar, and requestAnimationFrame packets (R / Space).
 */

import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, PlayCircle, X } from 'lucide-react';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import { TactileSvgStageBackdrop } from './tactile-svg-stage-backdrop';
import {
  DiagramToneKey,
  MONO_FONT,
  getTalkDiagramPalette,
} from './talk-diagram-palette';
import {
  IsoCylinder25D,
  IsoFloatingPill,
  IsoGlyphKind,
  IsoHexBlock,
  IsoMiniGauge,
  IsoPacketLegend,
  IsoPlaybackControls,
  IsometricPacket,
  IsometricSvgDefs,
  useIsoPlayback,
} from './isometric-svg-primitives';

export type FailureScenarioKey = 'crash' | 'timeout' | 'broker_down' | 'poison' | 'replay';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 382;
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
      standby: '✓ RECLAIM 30s',
      outbox: 'DURABLE',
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
      api: '✓ 200 OK',
      broker: '⚠ LAG / TIMEOUT',
      standby: 'BACKOFF RETRY',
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
      api: '✓ NHẬN ĐƠN',
      outbox: 'BUFFER BACKLOG',
      relay: 'CHỜ BROKER',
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
      consumer: '✕ BAD SCHEMA',
      quarantine: '✓ TRƯỚC TERM()',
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
      archive: 'REPLAY D+45',
      broker: 'REDELIVER',
      inbox: '✓ SKIP (0x)',
    },
    demoScenarioId: 'gd4_double_charge',
    demoTitle: 'Replay / Redeliver gây trừ tiền kép nếu thiếu Inbox',
  },
};

interface RecoveryNodeSpec {
  id: string;
  cx: number;
  cy: number;
  shape: 'hex' | 'cylinder';
  glyph?: IsoGlyphKind;
  title: string;
  defaultSub: string;
  roleTone: DiagramToneKey;
  inspectNote: string;
}

const TOP_NODES: readonly RecoveryNodeSpec[] = [
  { id: 'api', cx: 88, cy: 108, shape: 'hex', glyph: 'server', title: 'Order API', defaultSub: 'POST /orders', roleTone: 'blue', inspectNote: 'Ghi orders + outbox cục bộ, không gọi mạng tới Broker nên luôn tách biệt khỏi lag/down.' },
  { id: 'outbox', cx: 266, cy: 112, shape: 'cylinder', title: 'Outbox DB', defaultSub: 'orders + outbox', roleTone: 'purple', inspectNote: 'Vùng đệm bền trên đĩa — giữ backlog khi Broker sập hoặc Relay chết.' },
  { id: 'relay', cx: 454, cy: 108, shape: 'hex', glyph: 'relay', title: 'Relay', defaultSub: 'outside TX', roleTone: 'yellow', inspectNote: 'Claim dòng outbox bằng SKIP LOCKED + Lease 30s + claim_generation rồi mới publish.' },
  { id: 'broker', cx: 644, cy: 108, shape: 'hex', glyph: 'broker', title: 'Broker', defaultSub: 'NATS / Kafka', roleTone: 'orange', inspectNote: 'Nhận message kèm Nats-Msg-Id và phát at-least-once sang Consumer.' },
  { id: 'consumer', cx: 846, cy: 108, shape: 'hex', glyph: 'consumer', title: 'Consumer', defaultSub: 'Inv / Billing', roleTone: 'green', inspectNote: 'Phân loại lỗi 5 nhóm, ghi Inbox cùng TX nghiệp vụ và chỉ ACK sau khi COMMIT.' },
];

const BOTTOM_NODES: readonly RecoveryNodeSpec[] = [
  { id: 'standby', cx: 454, cy: 282, shape: 'hex', glyph: 'shield', title: 'Standby', defaultSub: 'Lease 30s', roleTone: 'yellow', inspectNote: 'Tự động reclaim các dòng quá hạn locked_until với claim_generation mới hoặc retry có backoff.' },
  { id: 'archive', cx: 644, cy: 286, shape: 'cylinder', title: 'Archive', defaultSub: 'Replay 90d', roleTone: 'purple', inspectNote: 'Kho lưu trữ dài hạn cho phép vận hành Replay lại sự kiện lịch sử trong 90 ngày.' },
  { id: 'inbox', cx: 786, cy: 286, shape: 'cylinder', title: 'Inbox', defaultSub: 'UNIQUE id', roleTone: 'green', inspectNote: 'processed_events giữ tối thiểu 90 ngày (≥ Replay Horizon) để chặn trừ tiền/trừ kho kép.' },
  { id: 'quarantine', cx: 896, cy: 286, shape: 'cylinder', title: 'Quarantine', defaultSub: 'before Term', roleTone: 'purple', inspectNote: 'Lưu bền payload lỗi vĩnh viễn (idempotent) TRƯỚC khi gọi msg.term() để mở tắc hàng đợi.' },
];

export const FailureRecoveryDiagram: React.FC<{
  isDark: boolean;
  onOpenDemo?: (scenarioId: string, title: string) => void;
}> = ({ isDark, onOpenDemo }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [scenario, setScenario] = useState<FailureScenarioKey>('crash');
  const [focusLens, setFocusLens] = useState(false);
  const [showCue, setShowCue] = useState(false);
  const [inspectedId, setInspectedId] = useState<string | null>(null);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const cfg = SCENARIOS[scenario];
  const { isPaused, replayTick, replay, togglePause } = useIsoPlayback(scenario);

  const inspected = inspectedId
    ? [...TOP_NODES, ...BOTTOM_NODES].find((n) => n.id === inspectedId) ?? null
    : null;

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto">
      <polygon points="0 0, 7 3, 0 6" fill={color} />
    </marker>
  );

  const renderNode = (node: RecoveryNodeSpec) => {
    const isDanger = cfg.dangerNodeIds.includes(node.id);
    const isActive = cfg.activeNodeIds.includes(node.id);
    const isSelected = inspectedId === node.id;
    const dimmed = !isActive && !isSelected;
    const opacity = dimmed ? (focusLens ? 0.16 : 0.36) : 1;

    const toneKey: DiagramToneKey = isDanger ? 'red' : isActive ? node.roleTone : 'slab';
    const sub = cfg.badgeOverrides[node.id] ?? node.defaultSub;

    return (
      <g
        key={node.id}
        opacity={opacity}
        data-focus-dim={dimmed ? 'true' : undefined}
        style={{ transition: 'opacity 180ms ease' }}
      >
        {node.shape === 'cylinder' ? (
          <IsoCylinder25D
            idPrefix="frd"
            cx={node.cx}
            cy={node.cy}
            rx={42}
            ry={13}
            bodyH={38}
            toneKey={toneKey}
            palette={palette}
            isDark={isDark}
            title={node.title}
            subtitle={sub}
            alert={isDanger}
            active={isActive && !isDanger}
            selected={isSelected}
            dimmed={dimmed}
            dashed={isDanger}
            onClick={() => setInspectedId((prev) => (prev === node.id ? null : node.id))}
          />
        ) : (
          <IsoHexBlock
            idPrefix="frd"
            cx={node.cx}
            cy={node.cy}
            rx={60}
            ry={34}
            depth={18}
            toneKey={toneKey}
            palette={palette}
            isDark={isDark}
            glyph={node.glyph}
            title={node.title}
            subtitle={sub}
            alert={isDanger}
            active={isActive && !isDanger}
            selected={isSelected}
            dimmed={dimmed}
            dashed={isDanger}
            onClick={() => setInspectedId((prev) => (prev === node.id ? null : node.id))}
          />
        )}
      </g>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      {/* Top 5-Scenario Selector + Playback Controls */}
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
                onClick={() => {
                  setScenario(key);
                  setInspectedId(null);
                }}
                className={`px-3 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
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

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <IsoPlaybackControls isPaused={isPaused} onReplay={replay} onTogglePause={togglePause} />
          {cfg.demoScenarioId && cfg.demoTitle && onOpenDemo && (
            <button
              type="button"
              onClick={() => onOpenDemo(cfg.demoScenarioId!, cfg.demoTitle!)}
              className="tactile-ghost px-2.5 py-1 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
            >
              <PlayCircle className="w-3.5 h-3.5 text-[var(--green-ink)]" />
              <span>Xem mô phỏng</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCue((v) => !v)}
            aria-pressed={showCue}
            className={`px-2.5 py-1 text-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
              showCue ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            {showCue ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Lời dẫn</span>
          </button>
        </div>
      </div>

      {/* Main End-to-End True Isometric 2:1 SVG Recovery Topology */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title={cfg.title}
          subtitle="Sơ đồ 2.5D tự phục hồi · Bấm vào bất kỳ khối nào để soi vai trò"
          exportSlug={`${SLUG}-${scenario}`}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[250px]"
          footerLeft="Bấm 1–5 phía trên để xem luồng lỗi (đỏ) & tự phục hồi (xanh) · Phím R phát lại, Space tạm dừng"
          footerRight={cfg.tabLabel}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
            role="img"
            aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
            className="w-full max-w-[960px] h-auto block"
            style={{ maxHeight: 'max(265px, calc(100vh - 385px))' }}
          >
            <title id={`${SLUG}-title`}>{cfg.title}</title>
            <desc id={`${SLUG}-desc`}>{cfg.verdict}</desc>

            <defs>
              <IsometricSvgDefs idPrefix="frd" isDark={isDark} />
              {marker('arrow-muted', palette.muted)}
              {marker('arrow-link', palette.link)}
              {marker('arrow-success', palette.success)}
              {marker('arrow-danger', palette.danger)}
              {marker('arrow-amber', palette.amber)}
            </defs>

            <g data-export-bg="true" onClick={() => setInspectedId(null)}>
              <TactileSvgStageBackdrop idPrefix="frd" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} palette={palette} />
            </g>

            {/* Base Backbone Edges */}
            {[
              { id: 'e1', x1: 146, x2: 220 },
              { id: 'e2', x1: 312, x2: 394 },
              { id: 'e3', x1: 514, x2: 584 },
              { id: 'e4', x1: 704, x2: 786 },
            ].map((edge) => (
              <line
                key={edge.id}
                x1={edge.x1}
                y1="112"
                x2={edge.x2}
                y2="112"
                stroke={palette.rule}
                strokeWidth="1.5"
                markerEnd={`url(#${SLUG}-arrow-muted)`}
              />
            ))}

            {/* ================= SCENARIO-SPECIFIC FLOW OVERLAYS ================= */}
            {scenario === 'crash' && (
              <g>
                <line x1="312" y1="112" x2="394" y2="112" stroke={palette.danger} strokeWidth="2.1" strokeDasharray="5 4" markerEnd={`url(#${SLUG}-arrow-danger)`} />
                <path d="M266,158 V276 Q266,284 274,284 H392" fill="none" stroke={palette.success} strokeWidth="2.2" markerEnd={`url(#${SLUG}-arrow-success)`} />
                <IsometricPacket path="M266,158 V276 Q266,284 274,284 H392" kind="message" durationMs={1650} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={324} y={266} text="HẾT LEASE 30s" variant="success" palette={palette} isDark={isDark} />

                <path d="M514,284 H544 Q552,284 552,276 V134 Q552,126 560,126 H584" fill="none" stroke={palette.success} strokeWidth="2.2" markerEnd={`url(#${SLUG}-arrow-success)`} />
                <IsometricPacket path="M514,284 H544 Q552,284 552,276 V134 Q552,126 560,126 H584" kind="response" durationMs={1650} delayRatio={0.45} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={552} y={204} text="RECLAIM + PUBLISH" variant="success" palette={palette} isDark={isDark} />
              </g>
            )}

            {scenario === 'timeout' && (
              <g>
                <line x1="146" y1="112" x2="220" y2="112" stroke={palette.success} strokeWidth="2.2" markerEnd={`url(#${SLUG}-arrow-success)`} />
                <IsometricPacket path="M146,112 L220,112" kind="write" durationMs={1250} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={182} y={88} text="1 ACID TX" variant="success" palette={palette} isDark={isDark} />

                <line x1="514" y1="112" x2="584" y2="112" stroke={palette.danger} strokeWidth="2.2" strokeDasharray="5 4" markerEnd={`url(#${SLUG}-arrow-danger)`} />
                <IsoFloatingPill x={549} y={88} text="TIMEOUT" variant="danger" palette={palette} isDark={isDark} />

                <path d="M438,158 V244" fill="none" stroke={palette.amber} strokeWidth="2" markerEnd={`url(#${SLUG}-arrow-amber)`} />
                <path d="M470,248 V160" fill="none" stroke={palette.link} strokeWidth="2" markerEnd={`url(#${SLUG}-arrow-link)`} />
                <IsometricPacket path="M470,248 V160" kind="message" durationMs={1500} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={454} y={204} text="BACKOFF RETRY" variant="warn" palette={palette} isDark={isDark} />
              </g>
            )}

            {scenario === 'broker_down' && (
              <g>
                <line x1="146" y1="112" x2="220" y2="112" stroke={palette.success} strokeWidth="2.4" markerEnd={`url(#${SLUG}-arrow-success)`} />
                <IsometricPacket path="M146,112 L220,112" kind="write" durationMs={1250} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={182} y={88} text="200 OK" variant="success" palette={palette} isDark={isDark} />

                <line x1="312" y1="112" x2="394" y2="112" stroke={palette.link} strokeWidth="2" markerEnd={`url(#${SLUG}-arrow-link)`} />
                <line x1="514" y1="112" x2="584" y2="112" stroke={palette.danger} strokeWidth="2" strokeDasharray="4 4" />
                <circle cx="549" cy="112" r="10" fill={palette.paper} stroke={palette.danger} strokeWidth="1.8" />
                <path d="M545,108 L553,116 M553,108 L545,116" stroke={palette.danger} strokeWidth="2" strokeLinecap="round" />
                <IsoFloatingPill x={549} y={144} text="TỰ XẢ KHI HỒI" variant="info" palette={palette} isDark={isDark} />
              </g>
            )}

            {scenario === 'poison' && (
              <g>
                <line x1="704" y1="112" x2="786" y2="112" stroke={palette.danger} strokeWidth="2.2" markerEnd={`url(#${SLUG}-arrow-danger)`} />
                <IsometricPacket path="M704,112 L786,112" kind="fail" durationMs={1400} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={745} y={88} text="POISON" variant="danger" palette={palette} isDark={isDark} />

                <path d="M896,154 V242" fill="none" stroke={palette.success} strokeWidth="2.4" markerEnd={`url(#${SLUG}-arrow-success)`} />
                <IsometricPacket path="M896,154 V242" kind="write" durationMs={1500} delayRatio={0.35} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={896} y={200} text="1 · GHI BỀN" variant="success" palette={palette} isDark={isDark} />

                <path
                  d="M852,286 H764 Q756,286 756,278 V194 Q756,186 748,186 H652 Q644,186 644,178 V158"
                  fill="none"
                  stroke={palette.link}
                  strokeWidth="1.9"
                  strokeDasharray="5 4"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />
                <IsoFloatingPill x={718} y={186} text="2 · msg.term() SAU KHI LƯU" variant="info" palette={palette} isDark={isDark} />
              </g>
            )}

            {scenario === 'replay' && (
              <g>
                <path d="M644,244 V158" fill="none" stroke={palette.link} strokeWidth="2.2" markerEnd={`url(#${SLUG}-arrow-link)`} />
                <IsometricPacket path="M644,244 V158" kind="message" durationMs={1550} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={644} y={202} text="REPLAY NGÀY 45" variant="info" palette={palette} isDark={isDark} />

                <line x1="704" y1="112" x2="786" y2="112" stroke={palette.link} strokeWidth="2.2" markerEnd={`url(#${SLUG}-arrow-link)`} />
                <path d="M786,154 V242" fill="none" stroke={palette.success} strokeWidth="2.4" markerEnd={`url(#${SLUG}-arrow-success)`} />
                <IsometricPacket path="M786,154 V242" kind="response" durationMs={1550} delayRatio={0.5} isPaused={isPaused} replayTick={replayTick} isDark={isDark} />
                <IsoFloatingPill x={786} y={202} text="CHECK UNIQUE ✓" variant="success" palette={palette} isDark={isDark} />
              </g>
            )}

            {/* Draw All True Isometric 2:1 Nodes AFTER Edges */}
            {TOP_NODES.map(renderNode)}
            {BOTTOM_NODES.map(renderNode)}

            {/* Dynamic Mini Gauges per Scenario */}
            {scenario === 'timeout' && (
              <>
                <IsoMiniGauge x={88} y={56} percent={22} label="Pool 22%" level="good" palette={palette} isDark={isDark} />
                <IsoMiniGauge x={644} y={56} percent={92} label="Lag 500ms" level="bad" palette={palette} isDark={isDark} />
              </>
            )}
            {scenario === 'broker_down' && (
              <>
                <IsoMiniGauge x={88} y={56} percent={25} label="200 OK" level="good" palette={palette} isDark={isDark} />
                <IsoMiniGauge x={266} y={56} percent={72} label="Buffered" level="warn" palette={palette} isDark={isDark} />
              </>
            )}
            {scenario === 'replay' && (
              <IsoMiniGauge x={786} y={356} percent={12} label="0× dup" level="good" palette={palette} isDark={isDark} />
            )}

            {/* Top Legend Line */}
            <text x="24" y="28" fill={palette.muted} fontSize="9" fontWeight="700" fontFamily={MONO_FONT} letterSpacing="0.12em">
              LUỒNG PHỤC HỒI · {cfg.tabLabel.toUpperCase()}
            </text>
          </svg>
        </DiagramViewport>
      </div>

      {/* Inline Click-to-Inspect Node Card */}
      {inspected && (
        <div className="shrink-0 rounded-xl px-3.5 py-2 bg-[var(--green-tile)] border border-[var(--green-tile-line)] flex items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="tactile-tag tactile-tag--mint font-mono text-[10px]">INSPECT</span>
            <strong className="text-[var(--ink)]">{inspected.title}:</strong>
            <span className="text-[var(--ink-2)]">{inspected.inspectNote}</span>
          </div>
          <button type="button" onClick={() => setInspectedId(null)} aria-label="Đóng" className="tactile-ghost p-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Optional Collapsible Presenter Cue */}
      {showCue && (
        <div className="shrink-0 rounded-lg px-3.5 py-2 bg-[var(--amber)] border border-[var(--amber-mark-line)] text-xs text-[var(--amber-ink)] leading-snug">
          <strong className="font-mono uppercase text-[10.5px] mr-1.5">Lời dẫn:</strong>
          {cfg.cue}
        </div>
      )}

      {/* Slim Bottom Verdict + Packet Legend */}
      <div
        className={`shrink-0 rounded-xl px-3.5 py-2 border flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] ${
          scenario === 'replay'
            ? 'bg-[var(--green-tile)] border-[var(--green-tile-line)] text-[var(--ink)]'
            : 'bg-[var(--surface-elevated)] border-[var(--line-strong)] text-[var(--ink)]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {scenario === 'replay' ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[var(--amber-ink)] shrink-0" />
          )}
          <span className="font-semibold truncate">{cfg.verdict}</span>
        </div>
        <div className="hidden xl:block shrink-0">
          <IsoPacketLegend isDark={isDark} />
        </div>
      </div>
    </div>
  );
};
