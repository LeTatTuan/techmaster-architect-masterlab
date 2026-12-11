/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 07 (Outbox v2): Minimal-text interactive SVG board for Production Operations.
 * Tactile 2D Editorial SVG covering 4 clickable operational quadrants:
 *   1. Retry & Backoff (+ Jitter -> Quarantine)
 *   2. Monitoring (4 Golden Metrics, led by Oldest PENDING Age)
 *   3. Retention Alignment (Broker Dedup 2m vs Archive Replay 90d = Inbox Retention >= 90d)
 *   4. Cleanup & Partitioning (DROP PARTITION O(1) vs DELETE Bloat)
 */

import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import { TactileSvgStageBackdrop } from './tactile-svg-stage-backdrop';
import { MONO_FONT, SANS_FONT, getTalkDiagramPalette } from './talk-diagram-palette';

export type OperationsPillar = 'all' | 'retry' | 'monitoring' | 'retention' | 'partitioning';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 384;
const SLUG = 'talk-outbox-ops';

const PILLAR_META: Record<
  OperationsPillar,
  {
    tabLabel: string;
    verdict: string;
    cue: string;
  }
> = {
  all: {
    tabLabel: 'Toàn cảnh',
    verdict: 'Vận hành bền vững: Backoff có giới hạn · Giám sát tuổi PENDING · Retention khớp Replay · DROP PARTITION.',
    cue: 'Triển khai Outbox không chỉ là viết code — cần đủ 4 trụ vận hành: retry có backoff/jitter, cảnh báo sớm theo tuổi sự kiện chưa gửi, giữ Consumer Inbox tối thiểu bằng Replay Horizon và dọn bảng theo partition.',
  },
  retry: {
    tabLabel: '1 · Retry & Backoff',
    verdict: 'Exponential Backoff + Jitter tránh retry storm; quá giới hạn chuyển Quarantine + Alert.',
    cue: 'Không retry liên tục 0ms vì sẽ tạo bão tải đánh sập Broker đang hồi phục. Tăng thời gian chờ theo lũy thừa (1s → 2s → 4s → 8s) kèm jitter ngẫu nhiên, và đặt ngưỡng tối đa để đẩy lỗi vĩnh viễn sang Quarantine.',
  },
  monitoring: {
    tabLabel: '2 · Monitoring',
    verdict: 'Chỉ số quan trọng nhất: Tuổi sự kiện PENDING cũ nhất (Oldest PENDING Age) & số Quarantine.',
    cue: 'Số lượng dòng outbox có thể tăng bình thường lúc flash sale, nhưng "tuổi của dòng PENDING cũ nhất" tăng vọt là dấu hiệu chắc chắn Relay đang kẹt hoặc Broker gặp sự cố. Luôn kèm alert ngay khi Quarantine > 0.',
  },
  retention: {
    tabLabel: '3 · Retention',
    verdict: 'Consumer Inbox Retention (≥ 90 ngày) bắt buộc lớn hơn hoặc bằng Archive Replay Horizon.',
    cue: 'Cửa sổ dedup trên Broker chỉ dài vài phút. Nếu hệ thống cho phép Replay sự kiện lưu trữ trong vòng 90 ngày, bảng processed_events cũng phải giữ tối thiểu 90 ngày để không bị trừ tiền/trừ kho kép.',
  },
  partitioning: {
    tabLabel: '4 · Partitioning',
    verdict: 'Partition theo thời gian → Archive → DETACH/DROP PARTITION (O(1), 0 bloat); tránh DELETE hàng loạt.',
    cue: 'Bảng outbox nhận hàng triệu dòng mỗi tuần. Chạy DELETE hàng loạt tạo dead tuples, làm phình bảng và đè autovacuum. Hãy chia partition theo ngày/tuần, archive xong rồi DROP PARTITION khi không còn dòng lỗi.',
  },
};

export const OperationsLifecycleDiagram: React.FC<{
  isDark: boolean;
}> = ({ isDark }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [pillar, setPillar] = useState<OperationsPillar>('all');
  const [focusLens, setFocusLens] = useState(false);
  const [showCue, setShowCue] = useState(false);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const meta = PILLAR_META[pillar];

  const opacityOf = (key: Exclude<OperationsPillar, 'all'>) => {
    if (pillar === 'all' || pillar === key) return 1;
    return focusLens ? 0.14 : 0.28;
  };

  const cardStrokeOf = (key: Exclude<OperationsPillar, 'all'>, accent: string) => {
    if (pillar === key) return accent;
    if (pillar === 'all') return palette.inkStroke;
    return palette.frameStroke;
  };

  const togglePillar = (key: Exclude<OperationsPillar, 'all'>) => {
    setPillar((curr) => (curr === key ? 'all' : key));
  };

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill={color} />
    </marker>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5">
      {/* Top 5-Pillar Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div role="tablist" aria-label="4 trụ vận hành Outbox" className="flex flex-wrap items-center gap-1.5">
          {(['all', 'retry', 'monitoring', 'retention', 'partitioning'] as const).map((key) => {
            const isSelected = pillar === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setPillar(key)}
                className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                  isSelected ? 'tactile-pop' : 'tactile-ghost'
                }`}
              >
                {PILLAR_META[key].tabLabel}
              </button>
            );
          })}
        </div>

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

      {/* Main 2x2 SVG Operations Board */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title="Production Operations · Retry · Monitoring · Retention · Partitioning"
          subtitle="Bấm trực tiếp từng khối để tập trung"
          exportSlug={`${SLUG}-${pillar}`}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[260px]"
          footerLeft="Bấm 1 trong 4 góc trên sơ đồ để phóng tập trung · Nhấn N mở ghi chú"
          footerRight={meta.tabLabel}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
            role="img"
            aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
            className="w-full max-w-[960px] h-auto block"
            style={{ maxHeight: 'max(280px, calc(100vh - 365px))' }}
          >
            <title id={`${SLUG}-title`}>4 trụ vận hành Production cho Transactional Outbox</title>
            <desc id={`${SLUG}-desc`}>{meta.verdict}</desc>

            <defs>
              {marker('arrow-link', palette.link)}
              {marker('arrow-success', palette.success)}
              {marker('arrow-danger', palette.danger)}
              {marker('arrow-amber', palette.amber)}
            </defs>

            <g data-export-bg="true">
              <TactileSvgStageBackdrop
                idPrefix="old"
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                palette={palette}
              />
            </g>

            {/* ================= Q1: RETRY & BACKOFF (TOP-LEFT) ================= */}
            <g
              data-interactive="true"
              onClick={() => togglePillar('retry')}
              opacity={opacityOf('retry')}
              data-focus-dim={opacityOf('retry') < 1 ? 'true' : undefined}
              style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
            >
              {/* Tactile quadrant shadow & card */}
              <rect
                x="16"
                y="16"
                width="456"
                height="168"
                rx="10"
                transform="translate(2 3)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity}
              />
              <rect
                x="16"
                y="16"
                width="456"
                height="168"
                rx="10"
                fill={palette.frameFill}
                stroke={cardStrokeOf('retry', palette.amber)}
                strokeWidth={pillar === 'retry' ? 2.2 : 1.6}
              />
              <text
                x="32"
                y="38"
                fill={palette.amberInk}
                fontSize="9.5"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.12em"
              >
                01 · RETRY &amp; EXPONENTIAL BACKOFF
              </text>

              {/* Backoff step bars */}
              {[
                { x: 40, h: 24, label: '1s' },
                { x: 100, h: 40, label: '2s' },
                { x: 160, h: 58, label: '4s' },
                { x: 220, h: 78, label: '8s' },
              ].map((bar) => (
                <g key={bar.label}>
                  <rect
                    x={bar.x}
                    y={144 - bar.h}
                    width="44"
                    height={bar.h}
                    rx="4"
                    transform="translate(1.5 2)"
                    fill={palette.dropShadow}
                    opacity={palette.dropShadowOpacity * 0.85}
                  />
                  <rect
                    x={bar.x}
                    y={144 - bar.h}
                    width="44"
                    height={bar.h}
                    rx="4"
                    fill={palette.tones.yellow.fill}
                    stroke={palette.tones.yellow.stroke}
                    strokeWidth="1.6"
                  />
                  <text
                    x={bar.x + 22}
                    y={144 - bar.h - 6}
                    textAnchor="middle"
                    fill={palette.ink}
                    fontSize="10"
                    fontWeight="700"
                    fontFamily={MONO_FONT}
                  >
                    {bar.label}
                  </text>
                </g>
              ))}
              <line x1="34" y1="144" x2="274" y2="144" stroke={palette.inkStroke} strokeOpacity="0.45" strokeWidth="1.2" />
              <text x="154" y="164" textAnchor="middle" fill={palette.muted} fontSize="9.5" fontFamily={MONO_FONT}>
                + JITTER NGẪU NHIÊN (TRÁNH RETRY STORM)
              </text>

              {/* Arrow to Quarantine after max attempts */}
              <path
                d="M276,104 H316"
                fill="none"
                stroke={palette.danger}
                strokeWidth="2.1"
                markerEnd={`url(#${SLUG}-arrow-danger)`}
              />
              <rect
                x="320"
                y="72"
                width="136"
                height="64"
                rx="7"
                transform="translate(2 3)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity}
              />
              <rect
                x="320"
                y="72"
                width="136"
                height="64"
                rx="7"
                fill={palette.tones.red.fill}
                stroke={palette.danger}
                strokeWidth="1.8"
                strokeDasharray="5 3"
              />
              <text x="388" y="98" textAnchor="middle" fill={palette.tones.red.ink} fontSize="11.5" fontWeight="700" fontFamily={SANS_FONT}>
                Quarantine
              </text>
              <text x="388" y="118" textAnchor="middle" fill={palette.muted} fontSize="9" fontFamily={MONO_FONT}>
                &gt; max retry · Alert
              </text>
            </g>

            {/* ================= Q2: MONITORING (TOP-RIGHT) ================= */}
            <g
              data-interactive="true"
              onClick={() => togglePillar('monitoring')}
              opacity={opacityOf('monitoring')}
              data-focus-dim={opacityOf('monitoring') < 1 ? 'true' : undefined}
              style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
            >
              {/* Tactile quadrant shadow & card */}
              <rect
                x="488"
                y="16"
                width="456"
                height="168"
                rx="10"
                transform="translate(2 3)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity}
              />
              <rect
                x="488"
                y="16"
                width="456"
                height="168"
                rx="10"
                fill={palette.frameFill}
                stroke={cardStrokeOf('monitoring', palette.link)}
                strokeWidth={pillar === 'monitoring' ? 2.2 : 1.6}
              />
              <text
                x="504"
                y="38"
                fill={palette.tones.blue.ink}
                fontSize="9.5"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.12em"
              >
                02 · MONITORING (4 CHỈ SỐ VÀNG)
              </text>

              {[
                {
                  x: 504,
                  y: 52,
                  title: 'Oldest PENDING Age',
                  sub: '★ ƯU TIÊN #1 · ALERT',
                  tone: palette.tones.red,
                  barColor: palette.danger,
                },
                {
                  x: 724,
                  y: 52,
                  title: 'Quarantine Count',
                  sub: 'ALERT NGAY KHI > 0',
                  tone: palette.tones.yellow,
                  barColor: palette.amber,
                },
                {
                  x: 504,
                  y: 118,
                  title: 'Outbox Table Size',
                  sub: 'THEO DÕI BLOAT / ĐĨA',
                  tone: palette.tones.blue,
                  barColor: palette.link,
                },
                {
                  x: 724,
                  y: 118,
                  title: 'Consumer Lag',
                  sub: 'TIẾN ĐỘ NGHIỆP VỤ',
                  tone: palette.tones.green,
                  barColor: palette.success,
                },
              ].map((card) => (
                <g key={card.title}>
                  <rect
                    x={card.x}
                    y={card.y}
                    width="204"
                    height="54"
                    rx="6"
                    transform="translate(1.5 2)"
                    fill={palette.dropShadow}
                    opacity={palette.dropShadowOpacity * 0.85}
                  />
                  <rect
                    x={card.x}
                    y={card.y}
                    width="204"
                    height="54"
                    rx="6"
                    fill={card.tone.fill}
                    stroke={card.tone.stroke}
                    strokeWidth="1.6"
                  />
                  {/* Left 3.5px semantic indicator bar */}
                  <rect
                    x={card.x + 1}
                    y={card.y + 7}
                    width="3.5"
                    height="40"
                    rx="1.75"
                    fill={card.barColor}
                  />
                  <text
                    x={card.x + 14}
                    y={card.y + 23}
                    fill={palette.ink}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily={SANS_FONT}
                  >
                    {card.title}
                  </text>
                  <text
                    x={card.x + 14}
                    y={card.y + 41}
                    fill={card.tone.ink}
                    fontSize="8.5"
                    fontWeight="700"
                    fontFamily={MONO_FONT}
                  >
                    {card.sub}
                  </text>
                </g>
              ))}
            </g>

            {/* ================= Q3: RETENTION ALIGNMENT (BOTTOM-LEFT) ================= */}
            <g
              data-interactive="true"
              onClick={() => togglePillar('retention')}
              opacity={opacityOf('retention')}
              data-focus-dim={opacityOf('retention') < 1 ? 'true' : undefined}
              style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
            >
              {/* Tactile quadrant shadow & card */}
              <rect
                x="16"
                y="200"
                width="456"
                height="168"
                rx="10"
                transform="translate(2 3)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity}
              />
              <rect
                x="16"
                y="200"
                width="456"
                height="168"
                rx="10"
                fill={palette.frameFill}
                stroke={cardStrokeOf('retention', palette.success)}
                strokeWidth={pillar === 'retention' ? 2.2 : 1.6}
              />
              <text
                x="32"
                y="222"
                fill={palette.tones.green.ink}
                fontSize="9.5"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.12em"
              >
                03 · RETENTION ALIGNMENT (KHỚP REPLAY)
              </text>

              {/* Vertical 90-day alignment line */}
              <line
                x1="408"
                y1="238"
                x2="408"
                y2="346"
                stroke={palette.success}
                strokeWidth="1.4"
                strokeDasharray="4 3"
              />
              <text x="408" y="360" textAnchor="middle" fill={palette.tones.green.ink} fontSize="8.5" fontWeight="700" fontFamily={MONO_FONT}>
                90 NGÀY
              </text>

              {/* Bar 1: Broker Dedup (2m) */}
              <text x="32" y="258" fill={palette.muted} fontSize="10.5" fontWeight="600" fontFamily={SANS_FONT}>
                Broker Dedup
              </text>
              <rect
                x="148"
                y="244"
                width="28"
                height="20"
                rx="4"
                fill={palette.tones.orange.fill}
                stroke={palette.tones.orange.stroke}
                strokeWidth="1.5"
              />
              <text x="184" y="258" fill={palette.tones.orange.ink} fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT}>
                2 phút (chỉ khử trùng nóng)
              </text>

              {/* Bar 2: Archive Replay (90d) */}
              <text x="32" y="294" fill={palette.ink} fontSize="10.5" fontWeight="700" fontFamily={SANS_FONT}>
                Archive Replay
              </text>
              <rect
                x="148"
                y="280"
                width="260"
                height="20"
                rx="4"
                fill={palette.tones.purple.fill}
                stroke={palette.tones.purple.stroke}
                strokeWidth="1.5"
              />
              <text x="278" y="294" textAnchor="middle" fill={palette.tones.purple.ink} fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT}>
                Cửa sổ Replay · 90 ngày
              </text>

              {/* Bar 3: Consumer Inbox (>= 90d) */}
              <text x="32" y="330" fill={palette.ink} fontSize="10.5" fontWeight="700" fontFamily={SANS_FONT}>
                Consumer Inbox
              </text>
              <rect
                x="148"
                y="316"
                width="284"
                height="20"
                rx="4"
                fill={palette.tones.green.fill}
                stroke={palette.tones.green.stroke}
                strokeWidth="1.6"
              />
              <text x="290" y="330" textAnchor="middle" fill={palette.tones.green.ink} fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT}>
                processed_events ≥ 90 ngày ✓
              </text>
            </g>

            {/* ================= Q4: CLEANUP & PARTITIONING (BOTTOM-RIGHT) ================= */}
            <g
              data-interactive="true"
              onClick={() => togglePillar('partitioning')}
              opacity={opacityOf('partitioning')}
              data-focus-dim={opacityOf('partitioning') < 1 ? 'true' : undefined}
              style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
            >
              {/* Tactile quadrant shadow & card */}
              <rect
                x="488"
                y="200"
                width="456"
                height="168"
                rx="10"
                transform="translate(2 3)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity}
              />
              <rect
                x="488"
                y="200"
                width="456"
                height="168"
                rx="10"
                fill={palette.frameFill}
                stroke={cardStrokeOf('partitioning', palette.tones.purple.ink)}
                strokeWidth={pillar === 'partitioning' ? 2.2 : 1.6}
              />
              <text
                x="504"
                y="222"
                fill={palette.tones.purple.ink}
                fontSize="9.5"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.12em"
              >
                04 · CLEANUP &amp; TIME PARTITIONING
              </text>

              {/* Partition 1: DROP (Warm dashed border) */}
              <rect
                x="508"
                y="244"
                width="124"
                height="68"
                rx="6"
                transform="translate(1.5 2)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity * 0.7}
              />
              <rect
                x="508"
                y="244"
                width="124"
                height="68"
                rx="6"
                fill={palette.tones.green.fill}
                stroke={palette.amber}
                strokeWidth="1.8"
                strokeDasharray="5 3"
              />
              <text x="570" y="266" textAnchor="middle" fill={palette.ink} fontSize="11.5" fontWeight="700" fontFamily={MONO_FONT}>
                P_T1 (Cũ)
              </text>
              <text x="570" y="284" textAnchor="middle" fill={palette.tones.green.ink} fontSize="9" fontWeight="700" fontFamily={MONO_FONT}>
                ARCHIVE → DROP ✓
              </text>
              <text x="570" y="300" textAnchor="middle" fill={palette.muted} fontSize="8.5" fontFamily={MONO_FONT}>
                O(1) · 0 Bloat
              </text>

              {/* Partition 2: Draining */}
              <rect
                x="654"
                y="244"
                width="124"
                height="68"
                rx="6"
                transform="translate(1.5 2)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity * 0.85}
              />
              <rect
                x="654"
                y="244"
                width="124"
                height="68"
                rx="6"
                fill={palette.tones.yellow.fill}
                stroke={palette.tones.yellow.stroke}
                strokeWidth="1.6"
              />
              <text x="716" y="266" textAnchor="middle" fill={palette.ink} fontSize="11.5" fontWeight="700" fontFamily={MONO_FONT}>
                P_T2 (Chốt)
              </text>
              <text x="716" y="284" textAnchor="middle" fill={palette.tones.yellow.ink} fontSize="9" fontWeight="700" fontFamily={MONO_FONT}>
                CHỜ 0 DÒNG LỖI
              </text>
              <text x="716" y="300" textAnchor="middle" fill={palette.muted} fontSize="8.5" fontFamily={SANS_FONT}>
                An toàn mới drop
              </text>

              {/* Partition 3: Active */}
              <rect
                x="800"
                y="244"
                width="124"
                height="68"
                rx="6"
                transform="translate(1.5 2)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity * 0.85}
              />
              <rect
                x="800"
                y="244"
                width="124"
                height="68"
                rx="6"
                fill={palette.tones.blue.fill}
                stroke={palette.tones.blue.stroke}
                strokeWidth="1.8"
              />
              <text x="862" y="266" textAnchor="middle" fill={palette.ink} fontSize="11.5" fontWeight="700" fontFamily={MONO_FONT}>
                P_T3 (Hiện tại)
              </text>
              <text x="862" y="284" textAnchor="middle" fill={palette.tones.blue.ink} fontSize="9" fontWeight="700" fontFamily={MONO_FONT}>
                ACTIVE WRITE
              </text>
              <text x="862" y="300" textAnchor="middle" fill={palette.muted} fontSize="8.5" fontFamily={SANS_FONT}>
                Theo ngày / tuần
              </text>

              {/* Anti-pattern footer bar */}
              <rect
                x="508"
                y="326"
                width="416"
                height="28"
                rx="5"
                fill={palette.tones.red.fill}
                stroke={palette.danger}
                strokeWidth="1.3"
              />
              <text x="716" y="344" textAnchor="middle" fill={palette.tones.red.ink} fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT}>
                ✕ Tránh DELETE hàng loạt (Dead Tuples · Table Bloat · Đè Autovacuum)
              </text>
            </g>
          </svg>
        </DiagramViewport>
      </div>

      {/* Optional Collapsible Presenter Cue (Hidden by default) */}
      {showCue && (
        <div className="shrink-0 rounded-lg px-3.5 py-2 bg-[var(--amber)] border border-[var(--amber-mark-line)] text-xs text-[var(--amber-ink)] leading-snug">
          <strong className="font-mono uppercase text-[10.5px] mr-1.5">Lời dẫn:</strong>
          {meta.cue}
        </div>
      )}

      {/* Slim Bottom 1-Line Takeaway */}
      <div className="shrink-0 rounded-xl px-3.5 py-2 bg-[var(--green-tile)] border border-[var(--green-tile-line)] text-xs sm:text-[13px] text-[var(--ink)] flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] shrink-0" />
        <span className="font-semibold truncate">{meta.verdict}</span>
      </div>
    </div>
  );
};
