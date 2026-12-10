/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 05 (Outbox v2): Minimal-text interactive SVG diagram for Reliability & Concurrency.
 * Covers 3 core production guarantees via 1-click mode tabs:
 *   1. Idempotency (Consumer Inbox ON CONFLICT DO NOTHING)
 *   2. Multi-Relay Concurrency (FOR UPDATE SKIP LOCKED + Lease + Fencing Token)
 *   3. Per-Aggregate Ordering (Ordered Lanes + Consumer Version Guard)
 */

import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, PlayCircle } from 'lucide-react';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import { MONO_FONT, SANS_FONT, getTalkDiagramPalette, monoTextWidth } from './talk-diagram-palette';

export type ReliabilityMode = 'idempotency' | 'concurrency' | 'ordering';

const CANVAS_WIDTH = 920;
const CANVAS_HEIGHT = 312;
const SLUG = 'talk-outbox-reliability';

const MODE_META: Record<
  ReliabilityMode,
  {
    tabLabel: string;
    diagramTitle: string;
    verdict: string;
    sqlHint: string;
    cue: string;
    demoScenarioId?: string;
    demoTitle?: string;
  }
> = {
  idempotency: {
    tabLabel: '1 · Idempotency',
    diagramTitle: 'Chống trùng lặp · Consumer Inbox cùng Transaction',
    verdict: 'Giao nhận At-Least-Once → Ghi event_id cùng TX nghiệp vụ để trừ kho đúng 1 lần.',
    sqlHint: 'INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING',
    cue: 'Duplicate có thể đến từ cả Relay (chết trước khi mark PUBLISHED) lẫn Consumer (chết trước ACK). Dedup của Broker chỉ kéo dài vài phút nên bảng processed_events có UNIQUE(event_id) trong cùng DB transaction là tuyến phòng thủ bắt buộc.',
    demoScenarioId: 'gd4_double_charge',
    demoTitle: 'Trùng sự kiện → Trừ tiền kép khi thiếu Inbox',
  },
  concurrency: {
    tabLabel: '2 · Multi-Relay & Fencing',
    diagramTitle: 'Nhiều Relay song song · SKIP LOCKED + Lease + Fencing Token',
    verdict: 'SKIP LOCKED tách dòng cho từng Relay · claim_generation chặn Relay cũ ghi đè.',
    sqlHint: 'FOR UPDATE SKIP LOCKED · UPDATE outbox SET status=$1 WHERE id=$2 AND claim_generation=$3',
    cue: 'Khi scale nhiều Relay, FOR UPDATE SKIP LOCKED giúp mỗi worker bốc tập dòng tách biệt. Nếu Relay B bị GC pause quá hạn lease 30s rồi tỉnh dậy, điều kiện WHERE claim_generation = $gen sẽ chặn nó ghi đè trạng thái của Relay A.',
    demoScenarioId: 'gd3_stale_worker',
    demoTitle: 'GC Pause → Stale Worker ghi đè khi thiếu Fencing Token',
  },
  ordering: {
    tabLabel: '3 · Ordering',
    diagramTitle: 'Giữ thứ tự theo Aggregate · Chia làn & kiểm tra Version',
    verdict: 'SKIP LOCKED tự nó phá thứ tự → Chia làn theo aggregate_id + kiểm tra version.',
    sqlHint: 'ORDER BY aggregate_id, aggregate_version · Consumer: version != last + 1 → NAK delay',
    cue: 'Nếu 2 Relay cùng bốc sự kiện Created và Cancelled của cùng đơn #8842, đơn có thể bị huỷ trước khi tạo. Phải chỉ claim sự kiện cũ nhất của mỗi aggregate_id (hoặc gán làn theo key), kết hợp Consumer kiểm tra version liên tiếp.',
  },
};

export const ReliabilityConcurrencyDiagram: React.FC<{
  isDark: boolean;
  onOpenDemo?: (scenarioId: string, title: string) => void;
}> = ({ isDark, onOpenDemo }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [mode, setMode] = useState<ReliabilityMode>('idempotency');
  const [focusLens, setFocusLens] = useState(false);
  const [showCue, setShowCue] = useState(false);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const amberColor = isDark ? '#FBBF24' : '#D97706';
  const amberWash = isDark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(217, 119, 6, 0.08)';
  const meta = MODE_META[mode];

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill={color} />
    </marker>
  );

  const renderNode = (opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    tag: string;
    title: string;
    subtitle: string;
    stroke: string;
    fill?: string;
    dashed?: boolean;
    subtitleColor?: string;
  }) => {
    const cx = opts.x + opts.w / 2;
    const tagW = monoTextWidth(opts.tag, 7.5) + 12;
    return (
      <g>
        <rect x={opts.x} y={opts.y} width={opts.w} height={opts.h} rx="7" fill={palette.paper} />
        <rect
          x={opts.x}
          y={opts.y}
          width={opts.w}
          height={opts.h}
          rx="7"
          fill={opts.fill ?? 'transparent'}
          stroke={opts.stroke}
          strokeWidth="1.4"
          strokeDasharray={opts.dashed ? '5 3' : undefined}
        />
        <rect
          x={opts.x + 10}
          y={opts.y + 8}
          width={tagW}
          height="13"
          rx="2.5"
          fill={palette.paper}
          stroke={palette.muted}
          strokeOpacity="0.45"
          strokeWidth="0.8"
        />
        <text
          x={opts.x + 10 + tagW / 2}
          y={opts.y + 17.5}
          textAnchor="middle"
          fill={palette.muted}
          fontSize="7.5"
          fontFamily={MONO_FONT}
          letterSpacing="0.08em"
        >
          {opts.tag}
        </text>
        <text
          x={cx}
          y={opts.y + opts.h - 24}
          textAnchor="middle"
          fill={palette.ink}
          fontSize="13"
          fontWeight="700"
          fontFamily={SANS_FONT}
        >
          {opts.title}
        </text>
        <text
          x={cx}
          y={opts.y + opts.h - 9}
          textAnchor="middle"
          fill={opts.subtitleColor ?? palette.muted}
          fontSize="9.5"
          fontWeight={opts.subtitleColor ? '700' : '500'}
          fontFamily={MONO_FONT}
        >
          {opts.subtitle}
        </text>
      </g>
    );
  };

  const renderEdgeLabel = (text: string, x: number, y: number, color: string) => {
    const w = monoTextWidth(text, 9) + 12;
    return (
      <g>
        <rect x={x - w / 2} y={y - 10.5} width={w} height="14" rx="2.5" fill={palette.paper} />
        <text
          x={x}
          y={y}
          textAnchor="middle"
          fill={color}
          fontSize="9"
          fontWeight="700"
          fontFamily={MONO_FONT}
          letterSpacing="0.04em"
        >
          {text}
        </text>
      </g>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5">
      {/* Top 3-Mode Selector + Optional Presenter Cue */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div role="tablist" aria-label="Cơ chế độ tin cậy và đồng thời" className="flex flex-wrap items-center gap-1.5">
          {(['idempotency', 'concurrency', 'ordering'] as const).map((key) => {
            const isSelected = mode === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setMode(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isSelected
                    ? 'bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 border-cyan-600 dark:border-cyan-500'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {MODE_META[key].tabLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {meta.demoScenarioId && meta.demoTitle && onOpenDemo && (
            <button
              type="button"
              onClick={() => onOpenDemo(meta.demoScenarioId!, meta.demoTitle!)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-cyan-500/40 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/20 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Xem mô phỏng</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCue((v) => !v)}
            aria-pressed={showCue}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
              showCue
                ? 'bg-amber-500/15 border-amber-500/45 text-amber-800 dark:text-amber-200'
                : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {showCue ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Lời dẫn</span>
          </button>
        </div>
      </div>

      {/* Main SVG Stage */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title={meta.diagramTitle}
          subtitle="Bấm tab phía trên để chuyển cơ chế"
          exportSlug={`${SLUG}-${mode}`}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[240px]"
          footerLeft="Reliability & Concurrency · Nhấn N mở ghi chú diễn giả"
          footerRight={meta.tabLabel}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
            role="img"
            aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
            className="w-full max-w-[940px] h-auto block"
            style={{ maxHeight: 'max(250px, calc(100vh - 370px))' }}
          >
            <title id={`${SLUG}-title`}>{meta.diagramTitle}</title>
            <desc id={`${SLUG}-desc`}>{meta.verdict}</desc>

            <defs>
              {marker('arrow-link', palette.link)}
              {marker('arrow-success', palette.success)}
              {marker('arrow-danger', palette.danger)}
              {marker('arrow-amber', amberColor)}
            </defs>

            <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill={palette.paper} data-export-bg="true" />

            {/* ================= MODE 1: IDEMPOTENCY ================= */}
            {mode === 'idempotency' && (
              <g>
                {/* Dashed 1 ACID TX Boundary */}
                <rect
                  x="448"
                  y="32"
                  width="444"
                  height="248"
                  rx="10"
                  fill={palette.successWash}
                  stroke={palette.success}
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
                <text
                  x="468"
                  y="54"
                  fill={palette.success}
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily={MONO_FONT}
                  letterSpacing="0.1em"
                >
                  1 ACID TRANSACTION · INVENTORY DB
                </text>

                {/* Delivery #1 (Success path) */}
                <path
                  d="M176,120 H256 Q264,120 264,112 V112 H472"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                <circle
                  r="4"
                  fill={palette.success}
                  stroke={palette.paper}
                  strokeWidth="1"
                  aria-hidden="true"
                  data-viewer-only="true"
                  className="motion-reduce:hidden"
                >
                  <animateMotion dur="2s" repeatCount="indefinite" path="M176,120 H472" />
                </circle>
                {renderEdgeLabel('LẦN 1 · event #8842', 324, 108, palette.success)}

                {/* processed_events -> inventory */}
                <path
                  d="M652,120 H700"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderEdgeLabel('MỚI ✓', 676, 108, palette.success)}

                {/* Delivery #2 (Duplicate path -> blocked) */}
                <path
                  d="M176,156 H244 Q252,156 252,164 V216 Q252,224 260,224 H472"
                  fill="none"
                  stroke={amberColor}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  markerEnd={`url(#${SLUG}-arrow-amber)`}
                />
                {renderEdgeLabel('LẦN 2 · REDELIVER TRÙNG', 356, 212, amberColor)}

                {/* Block marker from Inbox to Inventory on duplicate */}
                <path
                  d="M652,224 H700"
                  fill="none"
                  stroke={palette.danger}
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                />
                <circle cx="676" cy="224" r="10" fill={palette.paper} stroke={palette.danger} strokeWidth="1.6" />
                <path
                  d="M672,220 L680,228 M680,220 L672,228"
                  stroke={palette.danger}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />

                {/* Nodes */}
                {renderNode({
                  x: 28,
                  y: 100,
                  w: 148,
                  h: 76,
                  tag: 'AT-LEAST-ONCE',
                  title: 'Message Broker',
                  subtitle: 'có thể gửi ×2',
                  stroke: palette.ink,
                })}
                {renderNode({
                  x: 476,
                  y: 84,
                  w: 176,
                  h: 72,
                  tag: 'INBOX TABLE',
                  title: 'processed_events',
                  subtitle: 'UNIQUE(event_id)',
                  stroke: palette.link,
                  fill: palette.rowActiveFill,
                  subtitleColor: palette.link,
                })}
                {renderNode({
                  x: 704,
                  y: 84,
                  w: 168,
                  h: 72,
                  tag: 'BUSINESS',
                  title: 'inventory',
                  subtitle: '✓ TRỪ KHO ĐÚNG 1x',
                  stroke: palette.success,
                  subtitleColor: palette.success,
                })}
                {renderNode({
                  x: 476,
                  y: 192,
                  w: 176,
                  h: 64,
                  tag: 'GUARD',
                  title: 'ON CONFLICT',
                  subtitle: 'DO NOTHING → ACK',
                  stroke: amberColor,
                  fill: amberWash,
                  subtitleColor: amberColor,
                })}
                {renderNode({
                  x: 704,
                  y: 192,
                  w: 168,
                  h: 64,
                  tag: 'RESULT',
                  title: 'Không chạy lại',
                  subtitle: '0 DUPLICATE EFFECT',
                  stroke: palette.success,
                  dashed: true,
                  subtitleColor: palette.success,
                })}
              </g>
            )}

            {/* ================= MODE 2: MULTI-RELAY CONCURRENCY ================= */}
            {mode === 'concurrency' && (
              <g>
                {/* Outbox -> Relay A (Active gen=2) */}
                <path
                  d="M196,136 H252 Q260,136 260,128 V92 Q260,84 268,84 H336"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                <circle
                  r="4"
                  fill={palette.success}
                  stroke={palette.paper}
                  strokeWidth="1"
                  aria-hidden="true"
                  data-viewer-only="true"
                  className="motion-reduce:hidden"
                >
                  <animateMotion dur="1.8s" repeatCount="indefinite" path="M196,136 H252 Q260,136 260,128 V92 Q260,84 268,84 H336" />
                </circle>
                {renderEdgeLabel('SKIP LOCKED · gen=2', 268, 66, palette.success)}

                {/* Relay A -> Fencing Gate (Success) */}
                <path
                  d="M524,84 H664"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderEdgeLabel('WHERE gen = 2 ✓', 594, 72, palette.success)}

                {/* Outbox -> Relay B (Stale gen=1) */}
                <path
                  d="M196,168 H252 Q260,168 260,176 V220 Q260,228 268,228 H336"
                  fill="none"
                  stroke={palette.danger}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  markerEnd={`url(#${SLUG}-arrow-danger)`}
                />
                {renderEdgeLabel('LEASE HẾT HẠN (GC PAUSE)', 276, 248, palette.danger)}

                {/* Relay B -> Fencing Gate (Blocked) */}
                <path
                  d="M524,228 H664"
                  fill="none"
                  stroke={palette.danger}
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />
                <circle cx="600" cy="228" r="11" fill={palette.paper} stroke={palette.danger} strokeWidth="1.8" />
                <path
                  d="M595,223 L605,233 M605,223 L595,233"
                  stroke={palette.danger}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {renderEdgeLabel('gen=1 ≠ 2 · BỊ CHẶN', 596, 206, palette.danger)}

                {/* Nodes */}
                {renderNode({
                  x: 24,
                  y: 112,
                  w: 172,
                  h: 80,
                  tag: 'OUTBOX TABLE',
                  title: 'outbox_events',
                  subtitle: 'locked_until · gen=2',
                  stroke: palette.link,
                  fill: palette.rowActiveFill,
                  subtitleColor: palette.link,
                })}
                {renderNode({
                  x: 340,
                  y: 48,
                  w: 184,
                  h: 72,
                  tag: 'ACTIVE WORKER',
                  title: 'Relay A (Mới)',
                  subtitle: 'Lease 30s · gen = 2',
                  stroke: palette.success,
                  fill: palette.successWash,
                  subtitleColor: palette.success,
                })}
                {renderNode({
                  x: 340,
                  y: 192,
                  w: 184,
                  h: 72,
                  tag: 'STALE WORKER',
                  title: 'Relay B (Tỉnh dậy)',
                  subtitle: 'Giữ token cũ gen = 1',
                  stroke: palette.danger,
                  fill: palette.dangerWash,
                  dashed: true,
                  subtitleColor: palette.danger,
                })}
                {renderNode({
                  x: 668,
                  y: 48,
                  w: 224,
                  h: 72,
                  tag: 'FENCING GUARD',
                  title: 'UPDATE PUBLISHED',
                  subtitle: '✓ KHỚP GEN = 2 (1 ROW)',
                  stroke: palette.success,
                  fill: palette.successWash,
                  subtitleColor: palette.success,
                })}
                {renderNode({
                  x: 668,
                  y: 192,
                  w: 224,
                  h: 72,
                  tag: 'REJECTED WRITE',
                  title: '0 Rows Affected',
                  subtitle: '✕ KHÔNG GHI ĐÈ TRẠNG THÁI',
                  stroke: palette.danger,
                  dashed: true,
                  subtitleColor: palette.danger,
                })}
              </g>
            )}

            {/* ================= MODE 3: PER-AGGREGATE ORDERING ================= */}
            {mode === 'ordering' && (
              <g>
                {/* Lane 1 Container (#8842) */}
                <rect
                  x="236"
                  y="36"
                  width="428"
                  height="104"
                  rx="8"
                  fill={palette.rowActiveFill}
                  stroke={palette.link}
                  strokeWidth="1.2"
                  strokeDasharray="6 4"
                />
                <text
                  x="252"
                  y="54"
                  fill={palette.link}
                  fontSize="9"
                  fontWeight="700"
                  fontFamily={MONO_FONT}
                  letterSpacing="0.1em"
                >
                  LANE 1 · AGGREGATE #8842 (TUẦN TỰ NGHIÊM NGẶT)
                </text>

                {/* Lane 2 Container (#8849) */}
                <rect
                  x="236"
                  y="172"
                  width="428"
                  height="104"
                  rx="8"
                  fill={palette.successWash}
                  stroke={palette.success}
                  strokeWidth="1.2"
                  strokeDasharray="6 4"
                />
                <text
                  x="252"
                  y="190"
                  fill={palette.success}
                  fontSize="9"
                  fontWeight="700"
                  fontFamily={MONO_FONT}
                  letterSpacing="0.1em"
                >
                  LANE 2 · AGGREGATE #8849 (CHẠY SONG SONG ĐỘC LẬP)
                </text>

                {/* Outbox -> Lane 1 & Lane 2 */}
                <path
                  d="M172,136 H204 Q212,136 212,128 V104 Q212,96 220,96 H252"
                  fill="none"
                  stroke={palette.link}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />
                <path
                  d="M172,172 H204 Q212,172 212,180 V224 Q212,232 220,232 H252"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />

                {/* Intra-lane arrows */}
                <path
                  d="M416,96 H472"
                  fill="none"
                  stroke={palette.link}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />
                {renderEdgeLabel('FIFO', 444, 86, palette.link)}

                <path
                  d="M416,232 H472"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderEdgeLabel('FIFO', 444, 222, palette.success)}

                {/* Lanes -> Consumer Version Guard */}
                <path
                  d="M644,96 H684 Q692,96 692,104 V136 Q692,144 700,144 H716"
                  fill="none"
                  stroke={palette.link}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />
                <path
                  d="M644,232 H684 Q692,232 692,224 V180 Q692,172 700,172 H716"
                  fill="none"
                  stroke={palette.success}
                  strokeWidth="2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />

                {/* Nodes */}
                {renderNode({
                  x: 24,
                  y: 116,
                  w: 148,
                  h: 76,
                  tag: 'PARTITION KEY',
                  title: 'Outbox Router',
                  subtitle: 'by aggregate_id',
                  stroke: palette.ink,
                })}
                {renderNode({
                  x: 256,
                  y: 66,
                  w: 160,
                  h: 60,
                  tag: 'v1',
                  title: 'OrderCreated',
                  subtitle: '#8842 · gửi trước',
                  stroke: palette.link,
                })}
                {renderNode({
                  x: 476,
                  y: 66,
                  w: 168,
                  h: 60,
                  tag: 'v2',
                  title: 'OrderCancelled',
                  subtitle: '#8842 · chờ v1 xong',
                  stroke: palette.link,
                })}
                {renderNode({
                  x: 256,
                  y: 202,
                  w: 160,
                  h: 60,
                  tag: 'v1',
                  title: 'OrderCreated',
                  subtitle: '#8849 · không bị chặn',
                  stroke: palette.success,
                })}
                {renderNode({
                  x: 476,
                  y: 202,
                  w: 168,
                  h: 60,
                  tag: 'v2',
                  title: 'OrderPaid',
                  subtitle: '#8849 · song song',
                  stroke: palette.success,
                })}
                {renderNode({
                  x: 720,
                  y: 112,
                  w: 176,
                  h: 88,
                  tag: 'VERSION GUARD',
                  title: 'Consumer',
                  subtitle: 'v ≠ last+1 → NAK',
                  stroke: palette.success,
                  fill: palette.successWash,
                  subtitleColor: palette.success,
                })}
              </g>
            )}
          </svg>
        </DiagramViewport>
      </div>

      {/* Optional Collapsible Presenter Cue (Hidden by default) */}
      {showCue && (
        <div className="shrink-0 rounded-lg px-3.5 py-2 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-300/60 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-100 leading-snug">
          <strong className="font-mono uppercase text-[10.5px] mr-1.5">Lời dẫn:</strong>
          {meta.cue}
        </div>
      )}

      {/* Slim Bottom 1-Line Verdict + SQL Hint */}
      <div className="shrink-0 rounded-xl px-3.5 py-2 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 text-xs sm:text-[13px] text-slate-800 dark:text-slate-100">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="font-semibold truncate">{meta.verdict}</span>
        </div>
        <code className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-slate-900 dark:bg-slate-950 text-cyan-200 border border-slate-800 whitespace-nowrap overflow-x-auto shrink-0">
          {meta.sqlHint}
        </code>
      </div>
    </div>
  );
};
