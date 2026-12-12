/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Reliability & Concurrency Diagram (Slide 05 / Page 04):
 *   1. Idempotency (Consumer Inbox ON CONFLICT DO NOTHING)
 *   2. Multi-Relay Concurrency (SKIP LOCKED + Lease + Fencing Token)
 *   3. Per-Aggregate Ordering (Ordered Lanes + Consumer Version Guard)
 */

import React, { useState } from 'react';
import {
  IsoArrowMarkers,
  IsoCallout,
  IsoCube,
  IsoDatabase,
  IsoPipe,
} from '../IsoPrimitives';
import { IsoStage, IsoStageStep } from '../IsoStage';

const GUARD_STEPS: IsoStageStep[] = [
  {
    id: 'inbox',
    label: '1 · Idempotency',
    caption: 'Broker gửi trùng #8842 → processed_events (UNIQUE) chặn sạch tác dụng phụ kép',
  },
  {
    id: 'fencing',
    label: '2 · Multi-Relay & Fencing',
    caption: 'SKIP LOCKED tách dòng cho Relay A/B · Fencing Token (gen) chặn Relay cũ sau GC pause',
  },
  {
    id: 'ordering',
    label: '3 · Per-Aggregate Ordering',
    caption: 'Chia làn theo aggregate_id (chỉ claim sự kiện cũ nhất) + Consumer kiểm tra version liên tiếp',
  },
];

export const IsoProductionGuardDiagram: React.FC<{ isDark: boolean }> = ({
  isDark,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'iso-prod-guards';

  return (
    <IsoStage
      ariaLabel="Sơ đồ Isometric 2.5D độ tin cậy: Idempotency, Multi-Relay và Ordering"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={405}
      isDark={isDark}
      steps={GUARD_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex, playing, speed }) => {
        /* MODE 1: Consumer Inbox */
        if (activeStepIndex === 0) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />

              <IsoPipe
                slug={slug}
                id="g1-b-c1"
                d="M 292 202 L 394 202"
                colorKey="orange"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.orange, palette.packets.orange]}
                label="redeliver 2x"
                labelX={343}
                labelY={172}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g1-c-db"
                d="M 564 166 L 668 120"
                colorKey="green"
                bidirectional
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                label="UNIQUE check"
                labelX={612}
                labelY={120}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g1-c-inv"
                d="M 564 236 L 668 282"
                colorKey="green"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                label="1x update"
                labelX={612}
                labelY={278}
                palette={palette}
              />

              <IsoCube
                cx={202}
                cy={190}
                tone="orange"
                icon="broker"
                title="JetStream"
                subtitle="At-least-once"
                palette={palette}
              />

              <IsoCube
                cx={484}
                cy={190}
                tone="green"
                icon="shield"
                title="Inventory"
                subtitle="1 TX · Inbox"
                palette={palette}
              />

              <IsoDatabase cx={726} cy={96} rx={46} ry={19} height={46} tone="purple" palette={palette} />
              <IsoDatabase cx={726} cy={268} rx={46} ry={19} height={46} tone="green" palette={palette} />

              <IsoCallout
                x={726}
                y={40}
                text="processed_events · UNIQUE(event_id)"
                tone="purple"
                palette={palette}
              />
              <IsoCallout
                x={726}
                y={368}
                text="ON CONFLICT DO NOTHING → 0x trừ kép"
                tone="green"
                palette={palette}
              />
            </>
          );
        }

        /* MODE 2: Multi-Relay + Fencing Token */
        if (activeStepIndex === 1) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />

              <IsoPipe
                slug={slug}
                id="g2-db-r1"
                d="M 276 170 L 394 112"
                colorKey="green"
                bidirectional
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                label="claim A"
                labelX={334}
                labelY={118}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g2-db-r2"
                d="M 276 206 L 394 206"
                colorKey="cyan"
                bidirectional
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.cyan]}
                label="claim B"
                labelX={336}
                labelY={180}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g2-r3-db"
                d="M 394 308 L 276 246"
                colorKey="red"
                dashed
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.red]}
                label="✗ gen=1 cũ"
                labelX={334}
                labelY={298}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g2-r1-brk"
                d="M 574 112 L 686 170"
                colorKey="green"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g2-r2-brk"
                d="M 574 206 L 684 206"
                colorKey="cyan"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.cyan]}
                palette={palette}
              />

              <IsoDatabase cx={216} cy={176} rx={48} ry={20} height={50} tone="purple" palette={palette} />

              <IsoCube cx={484} cy={88} tone="green" icon="relay" title="Relay A" subtitle="gen = 2" palette={palette} />
              <IsoCube cx={484} cy={196} tone="blue" icon="relay" title="Relay B" subtitle="gen = 2" palette={palette} />
              <IsoCube cx={484} cy={306} tone="red" icon="alert" title="Stale Relay" subtitle="GC · gen=1" palette={palette} />
              <IsoCube cx={774} cy={190} tone="orange" icon="broker" title="JetStream" subtitle="tách dòng OK" palette={palette} />

              <IsoCallout x={216} y={114} text="outbox · SKIP LOCKED" tone="purple" palette={palette} />
              <IsoCallout
                x={226}
                y={366}
                text="WHERE claim_generation = 2 chặn ghi đè"
                tone="red"
                palette={palette}
              />
            </>
          );
        }

        /* MODE 3: Per-Aggregate Ordering */
        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />

            <IsoPipe
              slug={slug}
              id="g3-1"
              d="M 276 164 L 394 126"
              colorKey="cyan"
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.cyan]}
              label="v1 Created → v2 Paid"
              labelX={342}
              labelY={114}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="g3-2"
              d="M 276 226 L 394 264"
              colorKey="green"
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.green]}
              label="v1 Created"
              labelX={342}
              labelY={274}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="g3-3"
              d="M 574 128 L 686 172"
              colorKey="cyan"
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.cyan]}
              label="v == last+1"
              labelX={632}
              labelY={122}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="g3-4"
              d="M 574 262 L 686 218"
              colorKey="green"
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.green]}
              label="v == last+1"
              labelX={632}
              labelY={270}
              palette={palette}
            />

            <IsoDatabase cx={216} cy={166} rx={48} ry={20} height={50} tone="purple" palette={palette} />
            <IsoCube cx={484} cy={112} tone="blue" icon="relay" title="Lane #8842" subtitle="v1 → v2" palette={palette} />
            <IsoCube cx={484} cy={268} tone="green" icon="relay" title="Lane #8843" subtitle="v1" palette={palette} />
            <IsoCube cx={774} cy={186} tone="green" icon="shield" title="Consumer" subtitle="Version Guard" palette={palette} />

            <IsoCallout x={216} y={108} text="GROUP BY aggregate_id" tone="purple" palette={palette} />
            <IsoCallout
              x={484}
              y={368}
              text="version > last + 1 → NAK delay · không bao giờ Hủy trước khi Tạo"
              tone="blue"
              palette={palette}
            />
          </>
        );
      }}
    </IsoStage>
  );
};
