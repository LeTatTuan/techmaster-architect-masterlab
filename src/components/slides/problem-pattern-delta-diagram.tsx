/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide 01 (Outbox v2): Before / After True Isometric 2:1 Architecture Delta comparing
 * Dual-Write against Transactional Outbox.
 * Pure SVG (zero <foreignObject>), IsoHexBlock + IsoCylinder25D, Floating Pills,
 * Click-to-Inspect node detail bar, requestAnimationFrame packets with Replay (R) & Pause (Space).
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
  IsoHexBlock,
  IsoPacketLegend,
  IsoPlaybackControls,
  IsometricPacket,
  IsometricSvgDefs,
  useIsoPlayback,
} from './isometric-svg-primitives';

export type DeltaFocusMode = 'compare' | 'problem' | 'pattern';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 432;
const SLUG = 'talk-outbox-delta';

const TAB_BUTTON =
  'px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-3)]';
const TAB_SELECTED = 'tactile-pop';
const TAB_IDLE = 'tactile-ghost';

const PATH_LEFT_SAVE = 'M152,162 H194 Q202,162 202,154 V104 Q202,96 210,96 H266';
const PATH_LEFT_CRASH = 'M152,184 H194 Q202,184 202,192 V218 Q202,226 210,226 H252';
const PATH_RIGHT_SAVE = 'M666,110 H720';
const PATH_RIGHT_POLL = 'M876,150 V172 Q876,180 868,180 H774 Q766,180 766,188 V202';
const PATH_RIGHT_SEND = 'M818,236 H836';
const PATH_RIGHT_DELIVER = 'M882,276 V300';

const INSPECT_COPY: Record<string, { badge: string; title: string; detail: string }> = {
  left_order: {
    badge: 'DUAL-WRITE',
    title: 'Order Service (Trước)',
    detail: 'Phải thực hiện 2 lệnh ghi rời rạc sang Order DB và Message Broker — không có ranh giới ACID chung.',
  },
  left_db: {
    badge: 'COMMITTED',
    title: 'Order DB (Trước)',
    detail: 'Đơn #8842 đã COMMIT bền vững vào đĩa. Nếu pod chết ngay sau bước này thì không thể tự rollback.',
  },
  left_broker: {
    badge: '0 EVENT',
    title: 'Message Broker (Trước)',
    detail: 'Không hề nhận được OrderCreated vì Order Service đã bị kill trước khi gọi publish.',
  },
  left_inv: {
    badge: 'GHOST ORDER',
    title: 'Inventory (Trước)',
    detail: 'Không biết đơn #8842 tồn tại → không giữ tồn kho, bán vượt tồn và chỉ lộ ra khi khách khiếu nại.',
  },
  right_order: {
    badge: '1 ACID TX',
    title: 'Order Service (Outbox)',
    detail: 'Chỉ ghi vào 1 database duy nhất trong 1 ACID transaction ngắn; hoàn toàn không gọi mạng sang Broker.',
  },
  right_orders: {
    badge: 'ATOMIC',
    title: 'orders (#8842)',
    detail: 'Cùng commit hoặc cùng rollback với bảng outbox trong cùng 1 transaction PostgreSQL.',
  },
  right_outbox: {
    badge: 'PENDING',
    title: 'outbox table',
    detail: 'Lưu ý định phát sự kiện bền vững trên đĩa; kể cả pod hay broker sập, sự kiện không bao giờ mất.',
  },
  right_relay: {
    badge: 'OUTSIDE TX',
    title: 'Relay Worker',
    detail: 'Tiến trình nền claim outbox bằng transaction ngắn rồi mới publish lên Broker, retry bền tới khi thành công.',
  },
  right_broker: {
    badge: 'JETSTREAM',
    title: 'Message Broker',
    detail: 'Lưu bền stream và giao at-least-once tới Inventory Consumer.',
  },
  right_inv: {
    badge: 'IDEMPOTENT',
    title: 'Inventory Consumer',
    detail: 'Ghi event_id vào processed_events cùng TX trừ kho → nhận trùng vẫn chỉ giữ hàng đúng 1 lần.',
  },
};

export const ProblemPatternDeltaDiagram: React.FC<{
  isDark: boolean;
}> = ({ isDark }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [focusMode, setFocusMode] = useState<DeltaFocusMode>('compare');
  const [focusLens, setFocusLens] = useState(false);
  const [inspectedId, setInspectedId] = useState<string | null>(null);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const { isPaused, replayTick, replay, togglePause } = useIsoPlayback(focusMode);

  const leftOpacity = focusMode === 'pattern' ? (focusLens ? 0.14 : 0.28) : 1;
  const rightOpacity = focusMode === 'problem' ? (focusLens ? 0.14 : 0.28) : 1;
  const centerOpacity = focusMode === 'compare' ? 1 : 0.72;
  const inspected = inspectedId ? INSPECT_COPY[inspectedId] : null;

  const marker = (id: string, color: string) => (
    <marker id={`${SLUG}-${id}`} markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto">
      <polygon points="0 0, 7 3, 0 6" fill={color} />
    </marker>
  );

  const deltaItems: { badge: string; title: string; sub: string; toneKey: DiagramToneKey }[] = [
    { badge: '+', title: 'outbox', sub: 'cùng DB', toneKey: 'purple' },
    { badge: '+', title: 'Relay', sub: 'gửi ngoài TX', toneKey: 'yellow' },
    { badge: '1', title: 'ACID TX', sub: 'cùng commit', toneKey: 'green' },
  ];

  const handleInspect = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setInspectedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5">
      {/* Compact Single-Line Focus Filter + Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div role="tablist" aria-label="Chế độ xem sơ đồ Problem & Pattern" className="flex flex-wrap items-center gap-1.5">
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

        <IsoPlaybackControls isPaused={isPaused} onReplay={replay} onTogglePause={togglePause} />
      </div>

      {/* Main True Isometric 2:1 Architecture Delta SVG */}
      <div className="flex-1 min-h-0 flex flex-col">
        <DiagramViewport
          title="Architecture Delta 2.5D · Dual-Write → Transactional Outbox"
          subtitle="Bấm vào từng khối 2.5D để soi vai trò · Phím R phát lại, Space tạm dừng"
          exportSlug={SLUG}
          isDark={isDark}
          focusLens={focusLens}
          onToggleFocusLens={() => setFocusLens((on) => !on)}
          svgRef={svgRef}
          minHeightClass="min-h-[290px]"
          footerLeft="Click từng khối Isometric để mở Inspector · Nhấn N mở kịch bản nói (#8842)"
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
            style={{ maxHeight: 'max(320px, calc(100vh - 330px))' }}
          >
            <title id={`${SLUG}-title`}>So sánh Dual-Write và Transactional Outbox (True Isometric 2.5D)</title>
            <desc id={`${SLUG}-desc`}>
              Bên trái: Dual-Write ghi Order DB rồi publish Broker riêng rẽ nên crash giữa chừng tạo Ghost Order.
              Ở giữa: thêm bảng outbox, Relay tách rời và gộp trong 1 ACID TX.
              Bên phải: Order Service ghi orders và outbox chung 1 transaction, Relay đẩy lên Broker cho Inventory.
            </desc>

            <defs>
              <IsometricSvgDefs idPrefix="ppd" isDark={isDark} />
              {marker('arrow-muted', palette.muted)}
              {marker('arrow-link', palette.link)}
              {marker('arrow-success', palette.success)}
              {marker('arrow-danger', palette.danger)}
            </defs>

            <g data-export-bg="true" onClick={() => setInspectedId(null)}>
              <TactileSvgStageBackdrop idPrefix="ppd" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} palette={palette} />
            </g>

            {/* ================= LEFT PANEL: BEFORE (DUAL-WRITE) ================= */}
            <g
              data-snapshot="before"
              opacity={leftOpacity}
              data-focus-dim={leftOpacity < 1 ? 'true' : undefined}
              style={{ transition: 'opacity 180ms ease' }}
            >
              <rect
                x="16"
                y="14"
                width="388"
                height="376"
                rx="10"
                fill={palette.paper}
                fillOpacity="0.4"
                stroke={focusMode === 'problem' ? palette.danger : palette.rule}
                strokeWidth={focusMode === 'problem' ? 1.8 : 1.2}
                onClick={() => setFocusMode((m) => (m === 'problem' ? 'compare' : 'problem'))}
                style={{ cursor: 'pointer' }}
              />
              <rect
                x="26"
                y="23"
                width="228"
                height="18"
                rx="3.5"
                fill={palette.tones.red.fill}
                stroke={palette.tones.red.stroke}
                strokeOpacity="0.4"
                strokeWidth="0.9"
              />
              <text
                x="34"
                y="35.5"
                fill={palette.tones.red.ink}
                fontSize="9"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.08em"
              >
                TRƯỚC · DUAL-WRITE (2 LỆNH RỜI)
              </text>

              {/* Edges drawn BEFORE isometric nodes */}
              <path
                d={PATH_LEFT_SAVE}
                fill="none"
                stroke={palette.success}
                strokeWidth="2"
                markerEnd={`url(#${SLUG}-arrow-success)`}
              />
              {focusMode !== 'pattern' && (
                <IsometricPacket
                  path={PATH_LEFT_SAVE}
                  kind="write"
                  durationMs={1650}
                  isPaused={isPaused}
                  replayTick={replayTick}
                  isDark={isDark}
                />
              )}
              <IsoFloatingPill x={196} y={76} text="1 · COMMIT OK" variant="success" palette={palette} isDark={isDark} />

              <path
                d={PATH_LEFT_CRASH}
                fill="none"
                stroke={palette.danger}
                strokeWidth="2"
                strokeDasharray="6 4"
                markerEnd={`url(#${SLUG}-arrow-danger)`}
              />
              {focusMode !== 'pattern' && (
                <IsometricPacket
                  path={PATH_LEFT_CRASH}
                  kind="fail"
                  durationMs={1550}
                  stopAtRatio={0.62}
                  isPaused={isPaused}
                  replayTick={replayTick}
                  isDark={isDark}
                />
              )}
              <circle cx="202" cy="226" r="10" fill={palette.paper} stroke={palette.danger} strokeWidth="1.8" />
              <path
                d="M198,222 L206,230 M206,222 L198,230"
                stroke={palette.danger}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <IsoFloatingPill x={192} y={252} text="2 · CRASH" variant="danger" palette={palette} isDark={isDark} />

              <path
                d="M312,268 V302"
                fill="none"
                stroke={palette.muted}
                strokeWidth="1.4"
                strokeDasharray="4 4"
                opacity="0.6"
                markerEnd={`url(#${SLUG}-arrow-muted)`}
              />
              <IsoFloatingPill x={312} y={284} text="0 EVENT" variant="danger" palette={palette} isDark={isDark} />

              {/* True Isometric 2:1 Left Nodes */}
              <IsoHexBlock
                idPrefix="ppd"
                cx={92}
                cy={168}
                rx={56}
                ry={30}
                depth={20}
                toneKey="blue"
                palette={palette}
                isDark={isDark}
                glyph="server"
                title="Order Svc"
                subtitle="POST #8842"
                selected={inspectedId === 'left_order'}
                onClick={() => handleInspect('left_order')}
              />
              <IsoCylinder25D
                idPrefix="ppd"
                cx={312}
                cy={96}
                rx={44}
                ry={14}
                bodyH={38}
                toneKey="purple"
                palette={palette}
                isDark={isDark}
                title="Order DB"
                subtitle="✓ COMMITTED"
                selected={inspectedId === 'left_db'}
                onClick={() => handleInspect('left_db')}
              />
              <IsoHexBlock
                idPrefix="ppd"
                cx={312}
                cy={218}
                rx={56}
                ry={29}
                depth={18}
                toneKey="red"
                palette={palette}
                isDark={isDark}
                glyph="broker"
                title="Broker"
                subtitle="✕ NO EVENT"
                dashed
                alert
                selected={inspectedId === 'left_broker'}
                onClick={() => handleInspect('left_broker')}
              />
              <IsoHexBlock
                idPrefix="ppd"
                cx={312}
                cy={332}
                rx={56}
                ry={28}
                depth={16}
                toneKey="red"
                palette={palette}
                isDark={isDark}
                glyph="consumer"
                title="Inventory"
                subtitle="GHOST ORDER"
                dashed
                dimmed
                selected={inspectedId === 'left_inv'}
                onClick={() => handleInspect('left_inv')}
              />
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
                y="14"
                width="120"
                height="376"
                rx="10"
                transform="translate(2 3)"
                fill={palette.dropShadow}
                opacity={palette.dropShadowOpacity * 0.75}
              />
              <rect
                x="420"
                y="14"
                width="120"
                height="376"
                rx="10"
                fill={palette.frameFill}
                stroke={palette.inkStroke}
                strokeWidth="1.4"
              />
              <text
                x="480"
                y="36"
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
                const topY = 74 + idx * 106;
                const itemTone = palette.tones[item.toneKey];
                return (
                  <g key={item.title}>
                    {idx > 0 && (
                      <line x1="436" y1={topY - 16} x2="524" y2={topY - 16} stroke={palette.rule} strokeWidth="1" />
                    )}
                    <rect
                      x="467"
                      y={topY}
                      width="26"
                      height="26"
                      rx="6"
                      transform="translate(1.5 2)"
                      fill={palette.dropShadow}
                      opacity={palette.dropShadowOpacity}
                    />
                    <rect
                      x="467"
                      y={topY}
                      width="26"
                      height="26"
                      rx="6"
                      fill={itemTone.fill}
                      stroke={itemTone.stroke}
                      strokeWidth="1.5"
                    />
                    <text
                      x="480"
                      y={topY + 17.5}
                      textAnchor="middle"
                      fill={itemTone.ink}
                      fontSize="13"
                      fontWeight="700"
                      fontFamily={MONO_FONT}
                    >
                      {item.badge}
                    </text>
                    <text
                      x="480"
                      y={topY + 46}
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
                      y={topY + 62}
                      textAnchor="middle"
                      fill={palette.muted}
                      fontSize="10"
                      fontWeight="500"
                      fontFamily={SANS_FONT}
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
              opacity={rightOpacity}
              data-focus-dim={rightOpacity < 1 ? 'true' : undefined}
              style={{ transition: 'opacity 180ms ease' }}
            >
              <rect
                x="556"
                y="14"
                width="388"
                height="376"
                rx="10"
                fill={palette.paper}
                fillOpacity="0.4"
                stroke={focusMode === 'pattern' ? palette.inkStrokeOn : palette.rule}
                strokeWidth={focusMode === 'pattern' ? 1.8 : 1.2}
                onClick={() => setFocusMode((m) => (m === 'pattern' ? 'compare' : 'pattern'))}
                style={{ cursor: 'pointer' }}
              />
              <rect
                x="566"
                y="23"
                width="208"
                height="18"
                rx="3.5"
                fill={palette.tones.green.fill}
                stroke={palette.tones.green.stroke}
                strokeOpacity="0.4"
                strokeWidth="0.9"
              />
              <text
                x="574"
                y="35.5"
                fill={palette.tones.green.ink}
                fontSize="9"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.08em"
              >
                SAU · TRANSACTIONAL OUTBOX
              </text>

              {/* Dashed 1 ACID TX Boundary */}
              <rect
                x="714"
                y="48"
                width="218"
                height="118"
                rx="8"
                fill={palette.successWash}
                fillOpacity="0.8"
                stroke={palette.success}
                strokeWidth="1.6"
                strokeDasharray="6 4"
              />
              <text
                x="724"
                y="63"
                fill={palette.success}
                fontSize="8.3"
                fontWeight="700"
                fontFamily={MONO_FONT}
                letterSpacing="0.09em"
              >
                1 ACID TRANSACTION · ORDER DB
              </text>

              {/* Edges drawn BEFORE nodes */}
              <path
                d={PATH_RIGHT_SAVE}
                fill="none"
                stroke={palette.success}
                strokeWidth="2"
                markerEnd={`url(#${SLUG}-arrow-success)`}
              />
              {focusMode !== 'problem' && (
                <IsometricPacket
                  path={PATH_RIGHT_SAVE}
                  kind="write"
                  durationMs={1400}
                  isPaused={isPaused}
                  replayTick={replayTick}
                  isDark={isDark}
                />
              )}

              <path
                d={PATH_RIGHT_POLL}
                fill="none"
                stroke={palette.link}
                strokeWidth="2"
                markerEnd={`url(#${SLUG}-arrow-link)`}
              />
              {focusMode !== 'problem' && (
                <IsometricPacket
                  path={PATH_RIGHT_POLL}
                  kind="message"
                  durationMs={1750}
                  delayRatio={0.25}
                  isPaused={isPaused}
                  replayTick={replayTick}
                  isDark={isDark}
                />
              )}
              <IsoFloatingPill x={820} y={180} text="POLL" variant="info" palette={palette} isDark={isDark} />

              <path
                d={PATH_RIGHT_SEND}
                fill="none"
                stroke={palette.link}
                strokeWidth="2"
                markerEnd={`url(#${SLUG}-arrow-link)`}
              />

              <path
                d={PATH_RIGHT_DELIVER}
                fill="none"
                stroke={palette.success}
                strokeWidth="2"
                markerEnd={`url(#${SLUG}-arrow-success)`}
              />
              {focusMode !== 'problem' && (
                <IsometricPacket
                  path={PATH_RIGHT_DELIVER}
                  kind="response"
                  durationMs={1350}
                  delayRatio={0.6}
                  isPaused={isPaused}
                  replayTick={replayTick}
                  isDark={isDark}
                />
              )}
              <IsoFloatingPill x={882} y={286} text="AT-LEAST-ONCE" variant="success" palette={palette} isDark={isDark} />

              {/* True Isometric 2:1 Right Nodes */}
              <IsoHexBlock
                idPrefix="ppd"
                cx={624}
                cy={110}
                rx={52}
                ry={28}
                depth={18}
                toneKey="blue"
                palette={palette}
                isDark={isDark}
                glyph="server"
                title="Order Svc"
                subtitle="1 ACID TX"
                selected={inspectedId === 'right_order'}
                onClick={() => handleInspect('right_order')}
              />
              <IsoCylinder25D
                idPrefix="ppd"
                cx={768}
                cy={112}
                rx={42}
                ry={13}
                bodyH={38}
                toneKey="purple"
                palette={palette}
                isDark={isDark}
                title="orders"
                subtitle="#8842"
                selected={inspectedId === 'right_orders'}
                onClick={() => handleInspect('right_orders')}
              />
              <IsoCylinder25D
                idPrefix="ppd"
                cx={876}
                cy={112}
                rx={42}
                ry={13}
                bodyH={38}
                toneKey="purple"
                palette={palette}
                isDark={isDark}
                title="outbox"
                subtitle="PENDING"
                selected={inspectedId === 'right_outbox'}
                onClick={() => handleInspect('right_outbox')}
              />
              <IsoHexBlock
                idPrefix="ppd"
                cx={766}
                cy={232}
                rx={50}
                ry={27}
                depth={18}
                toneKey="yellow"
                palette={palette}
                isDark={isDark}
                glyph="relay"
                title="Relay"
                subtitle="retry bền"
                selected={inspectedId === 'right_relay'}
                onClick={() => handleInspect('right_relay')}
              />
              <IsoHexBlock
                idPrefix="ppd"
                cx={882}
                cy={232}
                rx={48}
                ry={27}
                depth={18}
                toneKey="orange"
                palette={palette}
                isDark={isDark}
                glyph="broker"
                title="Broker"
                subtitle="JetStream"
                selected={inspectedId === 'right_broker'}
                onClick={() => handleInspect('right_broker')}
              />
              <IsoHexBlock
                idPrefix="ppd"
                cx={824}
                cy={334}
                rx={64}
                ry={28}
                depth={17}
                toneKey="green"
                palette={palette}
                isDark={isDark}
                glyph="shield"
                title="Inventory"
                subtitle="Idempotent · 1x"
                selected={inspectedId === 'right_inv'}
                onClick={() => handleInspect('right_inv')}
              />
            </g>

            {/* Bottom Legend Bar inside SVG */}
            <g transform="translate(0, 396)">
              <rect x="0" y="0" width={CANVAS_WIDTH} height="36" fill={palette.paper} fillOpacity="0.9" />
              <line x1="20" y1="0" x2={CANVAS_WIDTH - 20} y2="0" stroke={palette.rule} strokeWidth="0.9" />
              <text x="24" y="22" fill={palette.muted} fontSize="8.5" fontWeight="700" fontFamily={MONO_FONT} letterSpacing="0.14em">
                CHÚ GIẢI
              </text>
              <line x1="106" y1="19" x2="136" y2="19" stroke={palette.link} strokeWidth="1.8" markerEnd={`url(#${SLUG}-arrow-link)`} />
              <text x="146" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
                Luồng Outbox / Relay
              </text>
              <line x1="304" y1="19" x2="334" y2="19" stroke={palette.danger} strokeWidth="1.8" strokeDasharray="5 4" markerEnd={`url(#${SLUG}-arrow-danger)`} />
              <text x="344" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
                Đứt gãy khi crash
              </text>
              <rect x="492" y="11" width="28" height="16" rx="4" fill={palette.successWash} stroke={palette.success} strokeWidth="1.3" strokeDasharray="5 3" />
              <text x="530" y="22.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
                Cùng commit hoặc cùng rollback
              </text>
            </g>
          </svg>
        </DiagramViewport>
      </div>

      {/* Interactive Click-to-Inspect Card OR Compact Packet Legend */}
      {inspected ? (
        <div className="shrink-0 rounded-xl px-3.5 py-2 bg-[var(--green-tile)] border border-[var(--green-tile-line)] flex items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="tactile-tag tactile-tag--mint font-mono text-[10px]">{inspected.badge}</span>
            <strong className="text-[var(--ink)]">{inspected.title}:</strong>
            <span className="text-[var(--ink-2)]">{inspected.detail}</span>
          </div>
          <button type="button" onClick={() => setInspectedId(null)} aria-label="Đóng" className="tactile-ghost p-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1">
          <IsoPacketLegend isDark={isDark} />
          <span className="text-[11px] font-mono text-[var(--muted)] hidden sm:inline">
            Click bất kỳ khối 2.5D nào để xem vai trò · Nhấn <kbd className="tactile-kbd">N</kbd> mở ghi chú
          </span>
        </div>
      )}
    </div>
  );
};
