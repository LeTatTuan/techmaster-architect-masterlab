/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Production Guards Diagram (Page 04 / Slide 04–05):
 *   1. Consumer Inbox (Duplicate Redelivery -> 0x double charge)
 *   2. Multi-Relay Concurrency (SKIP LOCKED + Fencing Token blocks GC-paused worker)
 *   3. Poison Event -> Durable Quarantine BEFORE msg.term()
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
    label: '01 · Consumer Inbox',
    caption: 'Broker gửi trùng #8842 → processed_events (UNIQUE) chặn sạch tác dụng phụ kép',
  },
  {
    id: 'fencing',
    label: '02 · Multi-Relay & Fencing',
    caption: 'SKIP LOCKED tách dòng cho Relay A/B · Fencing Token (gen) chặn Relay cũ sau GC pause',
  },
  {
    id: 'poison',
    label: '03 · Poison → Quarantine',
    caption: 'Sự kiện hỏng schema → ghi bền event_quarantine TRƯỚC khi gọi msg.term() để không tắc queue',
  },
];

export const IsoProductionGuardDiagram: React.FC<{ isDark: boolean }> = ({
  isDark,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'iso-prod-guards';

  return (
    <IsoStage
      ariaLabel="Sơ đồ Isometric 2.5D các lớp bảo vệ Production cho Outbox"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={410}
      isDark={isDark}
      steps={GUARD_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex, playing }) => {
        /* MODE 1: Consumer Inbox */
        if (activeStepIndex === 0) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />

              <IsoPipe
                slug={slug}
                id="g1-b-c1"
                d="M 272 196 L 414 196"
                colorKey="orange"
                playing={playing}
                packetColors={[palette.packets.orange, palette.packets.orange]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g1-c-db"
                d="M 548 164 L 664 114"
                colorKey="green"
                bidirectional
                playing={playing}
                packetColors={[palette.packets.green]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g1-c-inv"
                d="M 548 228 L 664 278"
                colorKey="green"
                playing={playing}
                packetColors={[palette.packets.green]}
                palette={palette}
              />

              <IsoCube
                cx={208}
                cy={196}
                rx={64}
                ry={35}
                depth={26}
                tone="orange"
                icon="broker"
                title="JetStream"
                subtitle="redeliver #8842 (2x)"
                palette={palette}
              />

              <IsoCallout x={342} y={154} text="event_id trùng!" tone="orange" palette={palette} />

              <IsoCube
                cx={486}
                cy={196}
                rx={68}
                ry={37}
                depth={28}
                tone="green"
                icon="shield"
                title="Inventory"
                subtitle="1 TX · Idempotent"
                palette={palette}
              />

              <IsoDatabase cx={726} cy={88} rx={46} ry={20} height={46} tone="purple" palette={palette} />
              <IsoCallout
                x={726}
                y={38}
                text="processed_events · UNIQUE(event_id)"
                tone="purple"
                palette={palette}
              />

              <IsoDatabase cx={726} cy={262} rx={46} ry={20} height={46} tone="green" palette={palette} />
              <IsoCallout
                x={726}
                y={356}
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
                d="M 274 166 L 414 106"
                colorKey="green"
                bidirectional
                playing={playing}
                packetColors={[palette.packets.green]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g2-db-r2"
                d="M 274 206 L 414 206"
                colorKey="cyan"
                bidirectional
                playing={playing}
                packetColors={[palette.packets.cyan]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g2-r3-db"
                d="M 414 316 L 274 246"
                colorKey="red"
                dashed
                playing={playing}
                packetColors={[palette.packets.red]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g2-r1-brk"
                d="M 552 106 L 700 176"
                colorKey="green"
                playing={playing}
                packetColors={[palette.packets.green]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="g2-r2-brk"
                d="M 552 206 L 700 206"
                colorKey="cyan"
                playing={playing}
                packetColors={[palette.packets.cyan]}
                palette={palette}
              />

              <IsoDatabase cx={216} cy={176} rx={48} ry={21} height={50} tone="purple" palette={palette} />
              <IsoCallout x={216} y={118} text="outbox · SKIP LOCKED" tone="purple" palette={palette} />

              <IsoCube
                cx={486}
                cy={96}
                rx={64}
                ry={34}
                depth={24}
                tone="green"
                icon="relay"
                title="Relay A"
                subtitle="gen = 2 · OK"
                palette={palette}
              />

              <IsoCube
                cx={486}
                cy={206}
                rx={64}
                ry={34}
                depth={24}
                tone="blue"
                icon="relay"
                title="Relay B"
                subtitle="gen = 2 · OK"
                palette={palette}
              />

              <IsoCube
                cx={486}
                cy={318}
                rx={64}
                ry={34}
                depth={24}
                tone="red"
                icon="alert"
                title="Stale Relay"
                subtitle="GC pause · gen = 1"
                palette={palette}
              />

              <IsoCallout
                x={272}
                y={332}
                text="✗ WHERE claim_generation = 2 chặn ghi đè"
                tone="red"
                palette={palette}
              />

              <IsoCube
                cx={770}
                cy={196}
                rx={66}
                ry={36}
                depth={26}
                tone="orange"
                icon="broker"
                title="JetStream"
                subtitle="không tranh chấp"
                palette={palette}
              />
            </>
          );
        }

        /* MODE 3: Poison Event -> Durable Quarantine BEFORE msg.term() */
        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />

            <IsoPipe
              slug={slug}
              id="g3-b-c"
              d="M 272 200 L 410 200"
              colorKey="red"
              playing={playing}
              packetColors={[palette.packets.red, palette.packets.green]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="g3-c-q"
              d="M 544 168 L 664 114"
              colorKey="red"
              playing={playing}
              packetColors={[palette.packets.red]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="g3-c-ok"
              d="M 544 232 L 664 282"
              colorKey="green"
              playing={playing}
              packetColors={[palette.packets.green]}
              palette={palette}
            />

            <IsoCube
              cx={208}
              cy={200}
              rx={64}
              ry={35}
              depth={26}
              tone="orange"
              icon="broker"
              title="JetStream"
              subtitle="Poison + Normal"
              palette={palette}
            />

            <IsoCube
              cx={482}
              cy={200}
              rx={68}
              ry={37}
              depth={28}
              tone="blue"
              icon="shield"
              title="Consumer"
              subtitle="Error Classifier"
              palette={palette}
            />

            <IsoDatabase cx={726} cy={88} rx={46} ry={20} height={46} tone="red" palette={palette} />
            <IsoCallout
              x={726}
              y={38}
              text="1. Lưu event_quarantine → 2. msg.term()"
              tone="red"
              palette={palette}
            />

            <IsoCube
              cx={734}
              cy={286}
              rx={64}
              ry={35}
              depth={24}
              tone="green"
              icon="inbox"
              title="Normal Lane"
              subtitle="tiếp tục thông suốt"
              palette={palette}
            />
            <IsoCallout
              x={734}
              y={364}
              text="0 tắc hàng đợi · 0 mất dữ liệu"
              tone="green"
              palette={palette}
            />
          </>
        );
      }}
    </IsoStage>
  );
};
