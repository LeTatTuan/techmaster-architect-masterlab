/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 01 (Outbox v2): Before / After Architecture Delta diagram comparing
 * Naive Dual-Write (Problem) against Transactional Outbox (Pattern).
 * Drawn to diagram-design rules: 4px grid, orthogonal r=8 connectors before boxes,
 * opaque label masks, dashed ACID boundary, zero <foreignObject>.
 */

import React, { useMemo, useRef, useState } from 'react';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import { MONO_FONT, SANS_FONT, getTalkDiagramPalette, monoTextWidth } from './talk-diagram-palette';

export type DeltaFocusMode = 'compare' | 'problem' | 'pattern';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 408;
const SLUG = 'talk-outbox-delta';

const TAB_BUTTON =
  'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500';
const TAB_SELECTED =
  'bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 border-cyan-600 dark:border-cyan-500';
const TAB_IDLE =
  'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800';

interface DeltaNodeProps {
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
  strokeWidth?: number;
  dimmed?: boolean;
  subtitleColor?: string;
}

export const ProblemPatternDeltaDiagram: React.FC<{
  isDark: boolean;
}> = ({ isDark }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [focusMode, setFocusMode] = useState<DeltaFocusMode>('compare');
  const [focusLens, setFocusLens] = useState(false);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);

  const leftOpacity = focusMode === 'pattern' ? (focusLens ? 0.14 : 0.28) : 1;
  const rightOpacity = focusMode === 'problem' ? (focusLens ? 0.14 : 0.28) : 1;
  const centerOpacity = focusMode === 'compare' ? 1 : 0.72;

  const renderNode = (node: DeltaNodeProps) => {
    const cx = node.x + node.w / 2;
    const tagW = monoTextWidth(node.tag, 7) + 10;
    return (
      <g key={`${node.x}-${node.y}-${node.title}`} opacity={node.dimmed ? 0.55 : 1}>
        {/* Opaque paper mask */}
        <rect x={node.x} y={node.y} width={node.w} height={node.h} rx="6" fill={palette.paper} />
        <rect
          x={node.x}
          y={node.y}
          width={node.w}
          height={node.h}
          rx="6"
          fill={node.fill ?? 'transparent'}
          stroke={node.stroke}
          strokeWidth={node.strokeWidth ?? 1.1}
          strokeDasharray={node.dashed ? '5 3' : undefined}
        />
        {/* Type tag */}
        <rect
          x={node.x + 8}
          y={node.y + 6}
          width={tagW}
          height="12"
          rx="2"
          fill={palette.paper}
          stroke={palette.muted}
          strokeOpacity="0.45"
          strokeWidth="0.8"
        />
        <text
          x={node.x + 8 + tagW / 2}
          y={node.y + 14.5}
          textAnchor="middle"
          fill={palette.muted}
          fontSize="7"
          fontFamily={MONO_FONT}
          letterSpacing="0.08em"
        >
          {node.tag}
        </text>
        {/* Title */}
        <text
          x={cx}
          y={node.y + node.h - 20}
          textAnchor="middle"
          fill={palette.ink}
          fontSize="12"
          fontWeight="700"
          fontFamily={SANS_FONT}
        >
          {node.title}
        </text>
        {/* Sublabel */}
        <text
          x={cx}
          y={node.y + node.h - 7}
          textAnchor="middle"
          fill={node.subtitleColor ?? palette.muted}
          fontSize="9"
          fontWeight={node.subtitleColor ? '700' : '500'}
          fontFamily={MONO_FONT}
        >
          {node.subtitle}
        </text>
      </g>
    );
  };

  const renderEdgeLabel = (text: string, x: number, y: number, color: string) => {
    const w = monoTextWidth(text, 8.5) + 10;
    return (
      <g>
        <rect x={x - w / 2} y={y - 9.5} width={w} height="13" rx="2" fill={palette.paper} />
        <text
          x={x}
          y={y}
          textAnchor="middle"
          fill={color}
          fontSize="8.5"
          fontWeight="700"
          fontFamily={MONO_FONT}
          letterSpacing="0.05em"
        >
          {text}
        </text>
      </g>
    );
  };

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill={color} />
    </marker>
  );

  const deltaItems = [
    { badge: '+', title: 'outbox', sub: 'cùng DB', color: palette.link },
    { badge: '+', title: 'Relay', sub: 'gửi ngoài TX', color: palette.link },
    { badge: '1', title: 'ACID TX', sub: 'cùng commit', color: palette.success },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      {/* Compact Single-Line Focus Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div role="tablist" aria-label="Chế độ xem sơ đồ Problem & Pattern" className="flex items-center gap-1.5">
          {(
            [
              { id: 'compare', label: 'So sánh Trước / Sau' },
              { id: 'problem', label: 'Chỉ xem Lỗi (Dual-Write)' },
              { id: 'pattern', label: 'Chỉ xem Outbox Pattern' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={focusMode === tab.id}
              onClick={() => setFocusMode(tab.id)}
              className={`${TAB_BUTTON} ${focusMode === tab.id ? TAB_SELECTED : TAB_IDLE}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
          Nhấn <strong className="text-slate-700 dark:text-slate-200">N</strong> để mở kịch bản nói (#8842)
        </span>
      </div>

      {/* Main Architecture Delta SVG */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title="Architecture Delta · Dual-Write → Transactional Outbox"
          subtitle="Bấm trực tiếp từng khung để tập trung"
          exportSlug={SLUG}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[300px]"
          footerLeft="Bấm khung Trái / Phải để làm nổi bật · Ctrl+Cuộn để thu phóng"
          footerRight={
            focusMode === 'compare'
              ? 'So sánh 2 trạng thái'
              : focusMode === 'problem'
              ? 'Trọng tâm: Dual-Write'
              : 'Trọng tâm: Outbox'
          }
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
            role="img"
            aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
            className="w-full max-w-[980px] h-auto block"
            style={{ maxHeight: 'max(340px, calc(100vh - 300px))' }}
          >
            <title id={`${SLUG}-title`}>So sánh Dual-Write và Transactional Outbox</title>
            <desc id={`${SLUG}-desc`}>
              Bên trái: Dual-Write ghi Order DB rồi publish Broker riêng rẽ nên crash giữa chừng tạo Ghost Order.
              Ở giữa: thêm bảng outbox, Relay tách rời và gộp trong 1 ACID TX.
              Bên phải: Order Service ghi orders và outbox chung 1 transaction, Relay đẩy lên Broker cho Inventory.
            </desc>

            <defs>
              {marker('arrow-muted', palette.muted)}
              {marker('arrow-link', palette.link)}
              {marker('arrow-success', palette.success)}
              {marker('arrow-danger', palette.danger)}
            </defs>

            <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill={palette.paper} data-export-bg="true" />

            {/* ================= LEFT PANEL: BEFORE (DUAL-WRITE) ================= */}
            <g
              data-snapshot="before"
              data-interactive="true"
              onClick={() => setFocusMode((m) => (m === 'problem' ? 'compare' : 'problem'))}
              opacity={leftOpacity}
              data-focus-dim={leftOpacity < 1 ? 'true' : undefined}
              style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
            >
              <rect
                x="16"
                y="16"
                width="388"
                height="340"
                rx="8"
                fill="transparent"
                stroke={focusMode === 'problem' ? palette.danger : palette.rule}
                strokeWidth={focusMode === 'problem' ? 1.5 : 1}
              />
              <text
                x="32"
                y="38"
                fill={palette.danger}
                fontSize="9.5"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.12em"
              >
                TRƯỚC · DUAL-WRITE (2 LỆNH RỜI)
              </text>

              {/* Edges drawn BEFORE boxes */}
              {/* Order Service -> Order DB (COMMIT OK) */}
              <path
                d="M156,144 H192 Q200,144 200,136 V96 Q200,88 208,88 H242"
                fill="none"
                stroke={palette.success}
                strokeWidth="1.8"
                markerEnd={`url(#${SLUG}-arrow-success)`}
              />
              {renderEdgeLabel('1 · COMMIT OK', 200, 72, palette.success)}

              {/* Order Service -> Broker (BROKEN CRASH) */}
              <path
                d="M156,164 H192 Q200,164 200,172 V204 Q200,212 208,212 H242"
                fill="none"
                stroke={palette.danger}
                strokeWidth="1.8"
                strokeDasharray="5 4"
                markerEnd={`url(#${SLUG}-arrow-danger)`}
              />
              {/* Crash X Marker right on the split gap */}
              <circle
                cx="200"
                cy="212"
                r="10"
                fill={palette.paper}
                stroke={palette.danger}
                strokeWidth="1.6"
              />
              <path
                d="M196,208 L204,216 M204,208 L196,216"
                stroke={palette.danger}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {renderEdgeLabel('2 · CRASH', 196, 238, palette.danger)}

              {/* Broker -> Inventory (No event) */}
              <path
                d="M312,240 V282"
                fill="none"
                stroke={palette.muted}
                strokeWidth="1.2"
                strokeDasharray="4 4"
                opacity="0.55"
                markerEnd={`url(#${SLUG}-arrow-muted)`}
              />
              {renderEdgeLabel('0 EVENT', 312, 265, palette.danger)}

              {/* Nodes */}
              {renderNode({
                x: 32,
                y: 128,
                w: 124,
                h: 52,
                tag: 'SVC',
                title: 'Order Service',
                subtitle: 'POST #8842',
                stroke: palette.ink,
              })}
              {renderNode({
                x: 244,
                y: 62,
                w: 140,
                h: 52,
                tag: 'DB',
                title: 'Order DB',
                subtitle: '✓ ĐÃ LƯU ĐƠN',
                stroke: palette.success,
                fill: palette.successWash,
                subtitleColor: palette.success,
              })}
              {renderNode({
                x: 244,
                y: 186,
                w: 140,
                h: 52,
                tag: 'BROKER',
                title: 'Message Broker',
                subtitle: '✕ KHÔNG NHẬN TIN',
                stroke: palette.danger,
                fill: palette.dangerWash,
                dashed: true,
                subtitleColor: palette.danger,
              })}
              {renderNode({
                x: 244,
                y: 284,
                w: 140,
                h: 52,
                tag: 'CONSUMER',
                title: 'Inventory',
                subtitle: 'GHOST ORDER',
                stroke: palette.danger,
                dashed: true,
                dimmed: true,
                subtitleColor: palette.danger,
              })}
            </g>

            {/* ================= CENTER PANEL: DELTA LEDGER ================= */}
            <g
              data-interactive="true"
              onClick={() => setFocusMode('compare')}
              opacity={centerOpacity}
              style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
            >
              <rect
                x="420"
                y="16"
                width="120"
                height="340"
                rx="8"
                fill={palette.tagFill}
                stroke={palette.rule}
                strokeWidth="1"
              />
              <text
                x="480"
                y="38"
                textAnchor="middle"
                fill={palette.muted}
                fontSize="9"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.12em"
              >
                Δ THAY ĐỔI
              </text>

              {deltaItems.map((item, idx) => {
                const topY = 68 + idx * 96;
                return (
                  <g key={item.title}>
                    {idx > 0 && (
                      <line
                        x1="436"
                        y1={topY - 12}
                        x2="524"
                        y2={topY - 12}
                        stroke={palette.rule}
                        strokeWidth="1"
                      />
                    )}
                    <rect
                      x="468"
                      y={topY}
                      width="24"
                      height="24"
                      rx="6"
                      fill={palette.paper}
                      stroke={item.color}
                      strokeWidth="1.4"
                    />
                    <text
                      x="480"
                      y={topY + 16}
                      textAnchor="middle"
                      fill={item.color}
                      fontSize="13"
                      fontWeight="700"
                      fontFamily={MONO_FONT}
                    >
                      {item.badge}
                    </text>
                    <text
                      x="480"
                      y={topY + 44}
                      textAnchor="middle"
                      fill={palette.ink}
                      fontSize="12.5"
                      fontWeight="700"
                      fontFamily={SANS_FONT}
                    >
                      {item.title}
                    </text>
                    <text
                      x="480"
                      y={topY + 60}
                      textAnchor="middle"
                      fill={palette.muted}
                      fontSize="9.5"
                      fontFamily={MONO_FONT}
                    >
                      {item.sub}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* ================= RIGHT PANEL: AFTER (TRANSACTIONAL OUTBOX) ================= */}
            <g
              data-snapshot="after"
              data-interactive="true"
              onClick={() => setFocusMode((m) => (m === 'pattern' ? 'compare' : 'pattern'))}
              opacity={rightOpacity}
              data-focus-dim={rightOpacity < 1 ? 'true' : undefined}
              style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
            >
              <rect
                x="556"
                y="16"
                width="388"
                height="340"
                rx="8"
                fill="transparent"
                stroke={focusMode === 'pattern' ? palette.link : palette.rule}
                strokeWidth={focusMode === 'pattern' ? 1.5 : 1}
              />
              <text
                x="572"
                y="38"
                fill={palette.success}
                fontSize="9.5"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.12em"
              >
                SAU · TRANSACTIONAL OUTBOX
              </text>

              {/* Dashed 1 ACID TX Boundary */}
              <rect
                x="712"
                y="52"
                width="216"
                height="104"
                rx="8"
                fill={palette.successWash}
                stroke={palette.success}
                strokeWidth="1.4"
                strokeDasharray="6 4"
              />
              <text
                x="724"
                y="68"
                fill={palette.success}
                fontSize="8.5"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.1em"
              >
                1 ACID TRANSACTION · ORDER DB
              </text>

              {/* Edges drawn BEFORE boxes */}
              {/* Order Service -> ACID TX */}
              <path
                d="M684,104 H722"
                fill="none"
                stroke={palette.success}
                strokeWidth="1.8"
                markerEnd={`url(#${SLUG}-arrow-success)`}
              />

              {/* outbox -> Relay */}
              <path
                d="M872,136 V164 Q872,172 864,172 H772 Q764,172 764,180 V194"
                fill="none"
                stroke={palette.link}
                strokeWidth="1.8"
                markerEnd={`url(#${SLUG}-arrow-link)`}
              />
              {focusMode !== 'problem' && (
                <circle
                  r="3.5"
                  fill={palette.link}
                  stroke={palette.paper}
                  strokeWidth="1"
                  aria-hidden="true"
                  data-viewer-only="true"
                  className="motion-reduce:hidden"
                >
                  <animateMotion
                    dur="1.9s"
                    repeatCount="indefinite"
                    path="M872,136 V164 Q872,172 864,172 H772 Q764,172 764,180 V194"
                  />
                </circle>
              )}
              {renderEdgeLabel('POLL', 816, 175, palette.link)}

              {/* Relay -> Broker */}
              <path
                d="M808,220 H826"
                fill="none"
                stroke={palette.link}
                strokeWidth="1.8"
                markerEnd={`url(#${SLUG}-arrow-link)`}
              />

              {/* Broker -> Inventory */}
              <path
                d="M876,248 V282"
                fill="none"
                stroke={palette.link}
                strokeWidth="1.8"
                markerEnd={`url(#${SLUG}-arrow-link)`}
              />
              {renderEdgeLabel('AT-LEAST-ONCE', 876, 268, palette.link)}

              {/* Nodes */}
              {renderNode({
                x: 568,
                y: 78,
                w: 116,
                h: 52,
                tag: 'SVC',
                title: 'Order Service',
                subtitle: '1 TX duy nhất',
                stroke: palette.ink,
              })}
              {renderNode({
                x: 724,
                y: 80,
                w: 92,
                h: 56,
                tag: 'TABLE',
                title: 'orders',
                subtitle: '#8842',
                stroke: palette.success,
              })}
              {renderNode({
                x: 828,
                y: 80,
                w: 88,
                h: 56,
                tag: 'TABLE',
                title: 'outbox',
                subtitle: 'PENDING',
                stroke: palette.link,
                strokeWidth: 1.5,
                subtitleColor: palette.link,
              })}
              {renderNode({
                x: 724,
                y: 196,
                w: 84,
                h: 52,
                tag: 'WORKER',
                title: 'Relay',
                subtitle: 'retry bền',
                stroke: palette.link,
                strokeWidth: 1.5,
              })}
              {renderNode({
                x: 828,
                y: 196,
                w: 96,
                h: 52,
                tag: 'BROKER',
                title: 'Broker',
                subtitle: 'JetStream',
                stroke: palette.ink,
              })}
              {renderNode({
                x: 724,
                y: 284,
                w: 200,
                h: 52,
                tag: 'CONSUMER',
                title: 'Inventory',
                subtitle: 'Idempotent · 1x',
                stroke: palette.success,
                fill: palette.successWash,
                subtitleColor: palette.success,
              })}
            </g>

            {/* ================= BOTTOM LEGEND STRIP ================= */}
            <g transform="translate(0, 368)">
              <line x1="20" y1="0" x2={CANVAS_WIDTH - 20} y2="0" stroke={palette.rule} strokeWidth="0.8" />
              <text x="24" y="24" fill={palette.muted} fontSize="8.5" fontFamily={MONO_FONT} letterSpacing="0.14em">
                CHÚ GIẢI
              </text>

              <line
                x1="108"
                y1="21"
                x2="140"
                y2="21"
                stroke={palette.link}
                strokeWidth="1.6"
                markerEnd={`url(#${SLUG}-arrow-link)`}
              />
              <text x="150" y="24.5" fill={palette.muted} fontSize="10" fontFamily={MONO_FONT}>
                Luồng Outbox / Relay
              </text>

              <line
                x1="312"
                y1="21"
                x2="344"
                y2="21"
                stroke={palette.danger}
                strokeWidth="1.6"
                strokeDasharray="5 4"
                markerEnd={`url(#${SLUG}-arrow-danger)`}
              />
              <text x="354" y="24.5" fill={palette.muted} fontSize="10" fontFamily={MONO_FONT}>
                Đứt gãy khi crash
              </text>

              <rect
                x="504"
                y="13"
                width="28"
                height="16"
                rx="4"
                fill={palette.successWash}
                stroke={palette.success}
                strokeDasharray="5 3"
              />
              <text x="542" y="24.5" fill={palette.muted} fontSize="10" fontFamily={MONO_FONT}>
                Cùng commit hoặc cùng rollback
              </text>
            </g>
          </svg>
        </DiagramViewport>
      </div>
    </div>
  );
};
