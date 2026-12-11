/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 02 (Outbox v2): Minimal-text interactive 2-way Dual-Write failure trap diagram.
 * Toggles cleanly between Direction 1 (DB first -> Ghost Order) and Direction 2
 * (Broker first -> Phantom Event), paired with a compact 3-item failed-fixes strip.
 */

import React, { useMemo, useRef, useState } from 'react';
import { XCircle } from 'lucide-react';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import {
  DiagramToneKey,
  MONO_FONT,
  SANS_FONT,
  getTalkDiagramPalette,
  monoTextWidth,
} from './talk-diagram-palette';
import { TactileSvgStageBackdrop } from './tactile-svg-stage-backdrop';

export type DualWriteTrapMode = 'ghost' | 'phantom';

const CANVAS_WIDTH = 880;
const CANVAS_HEIGHT = 288;
const ACTOR_Y = 16;
const ACTOR_W = 148;
const ACTOR_H = 40;
const HEADER_BOTTOM = ACTOR_Y + ACTOR_H;
const LIFELINE_BOTTOM = 264;
const SLUG = 'talk-dual-write-trap';

const LIFELINES: readonly {
  id: 'order' | 'db' | 'broker' | 'inventory';
  label: string;
  sublabel: string;
  x: number;
  toneKey: DiagramToneKey;
}[] = [
  { id: 'order', label: 'Order Service', sublabel: 'nhận đơn', x: 120, toneKey: 'blue' },
  { id: 'db', label: 'Order DB', sublabel: 'bảng orders', x: 336, toneKey: 'purple' },
  { id: 'broker', label: 'Message Broker', sublabel: 'topic orders', x: 552, toneKey: 'orange' },
  { id: 'inventory', label: 'Inventory', sublabel: 'giữ hàng', x: 760, toneKey: 'green' },
];

const FAILED_FIXES = [
  {
    id: 'retry',
    label: 'Retry',
    shortWhy: 'chết theo RAM',
    detail: 'Process chết sau COMMIT thì hàng đợi retry trong bộ nhớ mất theo.',
  },
  {
    id: 'tx',
    label: 'Publish trong TX',
    shortWhy: 'cạn DB Pool',
    detail: 'Giữ DB connection chờ mạng và COMMIT lỗi vẫn tạo Phantom Event.',
  },
  {
    id: '2pc',
    label: '2PC / XA',
    shortWhy: 'Broker không hỗ trợ',
    detail: 'Kafka/NATS/RabbitMQ không hỗ trợ XA; 2PC giữ khóa 2 pha và khóa chặt DB theo Broker.',
  },
] as const;

export const DualWriteTrapDiagram: React.FC<{
  isDark: boolean;
}> = ({ isDark }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [trapMode, setTrapMode] = useState<DualWriteTrapMode>('ghost');
  const [selectedFixId, setSelectedFixId] = useState<string | null>(null);
  const [focusLens, setFocusLens] = useState(false);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const selectedFix = FAILED_FIXES.find((f) => f.id === selectedFixId) ?? null;

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill={color} />
    </marker>
  );

  const openMarker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
      <polyline points="1 1, 8 3.5, 1 6" fill="none" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
    </marker>
  );

  const renderLabel = (text: string, x: number, y: number, color: string, isProse = false) => {
    const w = monoTextWidth(text, 10) + 16;
    return (
      <g>
        <rect
          x={x - w / 2}
          y={y - 12}
          width={w}
          height="17"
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
          fontSize="10"
          fontWeight="700"
          fontFamily={isProse ? SANS_FONT : MONO_FONT}
        >
          {text}
        </text>
      </g>
    );
  };

  const renderStepBadge = (num: string, cx: number, cy: number, color: string) => (
    <g>
      <circle cx={cx + 1.5} cy={cy + 2} r="10" fill={palette.dropShadow} opacity={palette.dropShadowOpacity} />
      <circle cx={cx} cy={cy} r="10" fill={color} stroke={palette.inkStroke} strokeWidth="1.2" />
      <text
        x={cx}
        y={cy + 3.5}
        textAnchor="middle"
        fill={palette.paper}
        fontSize="10"
        fontWeight="700"
        fontFamily={MONO_FONT}
      >
        {num}
      </text>
    </g>
  );

  const renderCrashMark = (cx: number, cy: number, label: string) => {
    const redTone = palette.tones.red;
    const pillW = monoTextWidth(label, 10) + 14;
    return (
      <g>
        <circle cx={cx + 1.5} cy={cy + 2} r="12" fill={palette.dropShadow} opacity={palette.dropShadowOpacity} />
        <circle cx={cx} cy={cy} r="12" fill={redTone.badgeBg} stroke={palette.danger} strokeWidth="2" />
        <path
          d={`M${cx - 5},${cy - 5} L${cx + 5},${cy + 5} M${cx + 5},${cy - 5} L${cx - 5},${cy + 5}`}
          stroke={palette.danger}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <rect
          x={cx + 18}
          y={cy - 10}
          width={pillW}
          height="20"
          rx="4"
          transform="translate(1.5 2)"
          fill={palette.dropShadow}
          opacity={palette.dropShadowOpacity}
        />
        <rect
          x={cx + 18}
          y={cy - 10}
          width={pillW}
          height="20"
          rx="4"
          fill={redTone.fill}
          stroke={redTone.stroke}
          strokeWidth="1.5"
        />
        <text
          x={cx + 25}
          y={cy + 3.5}
          fill={redTone.ink}
          fontSize="10"
          fontWeight="700"
          fontFamily={MONO_FONT}
        >
          {label}
        </text>
      </g>
    );
  };

  const renderOutcomeCard = (x: number, y: number, title: string, sub: string) => {
    const redTone = palette.tones.red;
    return (
      <g>
        <rect
          x={x - 76}
          y={y - 22}
          width="152"
          height="44"
          rx="6"
          transform="translate(2 3)"
          fill={palette.dropShadow}
          opacity={palette.dropShadowOpacity}
        />
        <rect
          x={x - 76}
          y={y - 22}
          width="152"
          height="44"
          rx="6"
          fill={redTone.fill}
          stroke={redTone.stroke}
          strokeWidth="1.8"
        />
        <text
          x={x}
          y={y - 3}
          textAnchor="middle"
          fill={redTone.ink}
          fontSize="11"
          fontWeight="700"
          fontFamily={MONO_FONT}
          letterSpacing="0.06em"
        >
          {title}
        </text>
        <text
          x={x}
          y={y + 13}
          textAnchor="middle"
          fill={palette.ink}
          fontSize="10"
          fontWeight="600"
          fontFamily={SANS_FONT}
        >
          {sub}
        </text>
      </g>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      {/* Top 2-Way Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div role="tablist" aria-label="Chọn chiều Dual-Write" className="inline-flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={trapMode === 'ghost'}
            onClick={() => setTrapMode('ghost')}
            className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-3)] ${
              trapMode === 'ghost' ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            1 · DB trước → Ghost
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={trapMode === 'phantom'}
            onClick={() => setTrapMode('phantom')}
            className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-3)] ${
              trapMode === 'phantom' ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            2 · Broker trước → Phantom
          </button>
        </div>

        <span className="text-[11px] font-mono text-[var(--muted)] hidden sm:inline whitespace-nowrap">
          Đảo thứ tự vẫn còn khe hở giữa 2 hệ thống
        </span>
      </div>

      {/* Main Minimalist 4-Lifeline Sequence Diagram */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title={trapMode === 'ghost' ? 'Chiều 1 · DB trước → Ghost Order' : 'Chiều 2 · Broker trước → Phantom Event'}
          subtitle="4 lifelines · 2 bước rời rạc"
          exportSlug={`${SLUG}-${trapMode}`}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[240px]"
          footerLeft="Bấm tab phía trên để đảo chiều ghi · Nhấn N xem lời giảng chi tiết"
          footerRight={trapMode === 'ghost' ? 'GHOST ORDER' : 'PHANTOM EVENT'}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
            role="img"
            aria-labelledby={`${SLUG}-title ${SLUG}-desc`}
            className="w-full max-w-[920px] h-auto block"
            style={{ maxHeight: 'max(250px, calc(100vh - 380px))' }}
          >
            <title id={`${SLUG}-title`}>
              {trapMode === 'ghost'
                ? 'Dual-Write chiều 1: Ghi DB trước gây Ghost Order'
                : 'Dual-Write chiều 2: Publish Broker trước gây Phantom Event'}
            </title>
            <desc id={`${SLUG}-desc`}>
              {trapMode === 'ghost'
                ? 'Order Service commit đơn #8842 vào Order DB thành công, nhưng pod bị kill trước khi publish lên Broker nên Inventory không nhận được sự kiện.'
                : 'Order Service publish OrderCreated #8843 lên Broker, Inventory đã trừ kho, nhưng lệnh INSERT vào Order DB bị rollback tạo sự kiện ma.'}
            </desc>

            <defs>
              {marker('arrow-success', palette.success)}
              {marker('arrow-link', palette.link)}
              {marker('arrow-danger', palette.danger)}
              {openMarker('open-link', palette.link)}
            </defs>

            <g data-export-bg="true">
              <TactileSvgStageBackdrop idPrefix="dwt" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} palette={palette} />
            </g>

            {/* Lifelines */}
            {LIFELINES.map((ll) => (
              <line
                key={`ll-${ll.id}`}
                x1={ll.x}
                y1={HEADER_BOTTOM}
                x2={ll.x}
                y2={LIFELINE_BOTTOM}
                stroke={palette.lifeline}
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
            ))}

            {/* Scenario Flows */}
            {trapMode === 'ghost' ? (
              <g>
                {/* Step 1: Order Service -> Order DB COMMIT OK */}
                <rect x="116" y="88" width="8" height="28" rx="1.5" fill={palette.activationFill} stroke={palette.muted} strokeWidth="0.8" />
                <rect x="332" y="88" width="8" height="28" rx="1.5" fill={palette.activationFill} stroke={palette.success} strokeWidth="0.9" />
                {renderStepBadge('1', 96, 102, palette.ink)}
                <line
                  x1="124"
                  y1="102"
                  x2="328"
                  y2="102"
                  stroke={palette.success}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-success)`}
                />
                {renderLabel('INSERT + COMMIT OK', 228, 92, palette.success)}

                {/* Crash right in the gap */}
                {renderCrashMark(120, 152, 'POD KILLED (OOM / DEPLOY)')}

                {/* Step 2: Lost publish */}
                {renderStepBadge('2', 96, 208, palette.danger)}
                <line
                  x1="124"
                  y1="208"
                  x2="546"
                  y2="208"
                  stroke={palette.danger}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  markerEnd={`url(#${SLUG}-arrow-danger)`}
                />
                {/* Cross on broken publish */}
                <circle cx="336" cy="208" r="9" fill={palette.paper} stroke={palette.danger} strokeWidth="1.4" />
                <path d="M332,204 L340,212 M340,204 L332,212" stroke={palette.danger} strokeWidth="1.8" strokeLinecap="round" />
                {renderLabel('publish bị mất', 444, 196, palette.danger, true)}

                {/* Outcome on Inventory */}
                {renderOutcomeCard(760, 208, 'GHOST ORDER', 'DB có · Kho không biết')}
              </g>
            ) : (
              <g>
                {/* Step 1: Order Service -> Broker -> Inventory */}
                <rect x="116" y="88" width="8" height="28" rx="1.5" fill={palette.activationFill} stroke={palette.muted} strokeWidth="0.8" />
                <rect x="548" y="88" width="8" height="40" rx="1.5" fill={palette.activationFill} stroke={palette.link} strokeWidth="0.9" />
                <rect x="756" y="106" width="8" height="28" rx="1.5" fill={palette.activationFill} stroke={palette.link} strokeWidth="0.9" />

                {renderStepBadge('1', 96, 102, palette.link)}
                <line
                  x1="124"
                  y1="102"
                  x2="544"
                  y2="102"
                  stroke={palette.link}
                  strokeWidth="2.2"
                  markerEnd={`url(#${SLUG}-arrow-link)`}
                />
                {renderLabel('publish OrderCreated', 336, 92, palette.link)}

                <line
                  x1="556"
                  y1="118"
                  x2="752"
                  y2="118"
                  stroke={palette.link}
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  markerEnd={`url(#${SLUG}-open-link)`}
                />
                {renderLabel('ĐÃ TRỪ KHO', 656, 108, palette.link, true)}

                {/* Step 2: Order Service -> Order DB ROLLBACK */}
                <rect x="116" y="184" width="8" height="28" rx="1.5" fill={palette.activationFill} stroke={palette.danger} strokeWidth="0.9" />
                {renderStepBadge('2', 96, 198, palette.danger)}
                <line
                  x1="124"
                  y1="198"
                  x2="322"
                  y2="198"
                  stroke={palette.danger}
                  strokeWidth="2.2"
                  strokeDasharray="5 3"
                  markerEnd={`url(#${SLUG}-arrow-danger)`}
                />
                {renderLabel('INSERT → ROLLBACK', 224, 186, palette.danger)}
                {renderCrashMark(336, 198, 'DB LỖI / ROLLBACK')}

                {/* Outcome on Inventory */}
                {renderOutcomeCard(760, 198, 'PHANTOM EVENT', 'Kho trừ hàng · Đơn ma')}
              </g>
            )}

            {/* Actor Boxes drawn AFTER edges */}
            {LIFELINES.map((ll) => {
              const boxX = ll.x - ACTOR_W / 2;
              const isDangerActor =
                (trapMode === 'ghost' && ll.id === 'inventory') ||
                (trapMode === 'phantom' && (ll.id === 'db' || ll.id === 'inventory'));
              const tone = isDangerActor ? palette.tones.red : palette.tones[ll.toneKey];
              return (
                <g key={`actor-${ll.id}`}>
                  <rect
                    x={boxX}
                    y={ACTOR_Y}
                    width={ACTOR_W}
                    height={ACTOR_H}
                    rx="6"
                    transform="translate(2 3)"
                    fill={palette.dropShadow}
                    opacity={palette.dropShadowOpacity}
                  />
                  <rect
                    x={boxX}
                    y={ACTOR_Y}
                    width={ACTOR_W}
                    height={ACTOR_H}
                    rx="6"
                    fill={tone.fill}
                    stroke={tone.stroke}
                    strokeWidth="1.8"
                  />
                  <text
                    x={ll.x}
                    y={ACTOR_Y + 18}
                    textAnchor="middle"
                    fill={palette.ink}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily={SANS_FONT}
                  >
                    {ll.label}
                  </text>
                  <text
                    x={ll.x}
                    y={ACTOR_Y + 32}
                    textAnchor="middle"
                    fill={tone.ink}
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily={SANS_FONT}
                  >
                    {ll.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </DiagramViewport>
      </div>

      {/* Bottom Compact 3-Cell Failed-Fixes Strip (Zero Prose Walls) */}
      <div className="shrink-0 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {FAILED_FIXES.map((fix) => {
            const isSelected = selectedFixId === fix.id;
            return (
              <button
                key={fix.id}
                type="button"
                onClick={() => setSelectedFixId((prev) => (prev === fix.id ? null : fix.id))}
                aria-pressed={isSelected}
                className={`px-3.5 py-2.5 text-left flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-3)] ${
                  isSelected ? 'tactile-pop' : 'tactile-ghost'
                }`}
              >
                <XCircle className="w-4 h-4 text-[var(--red-danger)] shrink-0" />
                <div className="min-w-0 text-xs sm:text-[13px] leading-snug truncate">
                  <span className="font-bold text-[var(--ink)]">{fix.label}</span>
                  <span className="mx-1.5 text-[var(--muted)]">→</span>
                  <span className="text-[var(--ink-2)] font-medium">{fix.shortWhy}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Optional 1-line reveal ONLY when presenter clicks a failed-fix chip */}
        {selectedFix && (
          <div className="rounded-xl px-3.5 py-2.5 bg-[var(--paper-2)] border border-[var(--line)] text-xs text-[var(--ink)] flex items-center justify-between gap-2">
            <span>
              <strong className="font-semibold text-[var(--red-ink)]">{selectedFix.label}:</strong> {selectedFix.detail}
            </span>
            <button
              type="button"
              onClick={() => setSelectedFixId(null)}
              className="tactile-ghost px-2 py-0.5 text-[11px] font-mono shrink-0 cursor-pointer"
            >
              Ẩn
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
