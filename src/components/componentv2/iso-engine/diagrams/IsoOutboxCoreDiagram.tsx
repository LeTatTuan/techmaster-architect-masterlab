/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Transactional Outbox 3-Step Core Pattern Diagram (Page 04 / Slide 04).
 * All pipe endpoints trimmed cleanly outside node borders; all pipe labels & callouts
 * rendered in the topmost layer AFTER nodes so nothing is ever overlapped.
 */

import React, { useState } from 'react';
import {
  IsoArrowMarkers,
  IsoCallout,
  IsoCube,
  IsoDatabase,
  IsoPipe,
  IsoPipeLabel,
  IsoUsersPlatform,
} from '../IsoPrimitives';
import { IsoStage, IsoStageStep } from '../IsoStage';

const OUTBOX_CORE_STEPS: IsoStageStep[] = [
  {
    id: 'all',
    label: 'Toàn cảnh',
    caption: 'Ghi 1 nơi (1 ACID TX) → Relay đẩy ngoài TX → Consumer xử lý Idempotent',
  },
  {
    id: 'step-1',
    label: '01 · 1 ACID TX',
    caption: 'Order API ghi bảng orders + outbox_events (PENDING) trong cùng 1 PostgreSQL TX',
  },
  {
    id: 'step-2',
    label: '02 · Relay ngoài TX',
    caption: 'Relay Worker poll PENDING, publish lên NATS JetStream kèm Nats-Msg-Id rồi mark PUBLISHED',
  },
  {
    id: 'step-3',
    label: '03 · Consumer Inbox',
    caption: 'Inventory ghi processed_events + trừ tồn kho trong 1 TX rồi mới gửi ACK',
  },
];

export const IsoOutboxCoreDiagram: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'iso-outbox-core';

  return (
    <IsoStage
      ariaLabel="Sơ đồ Isometric 2.5D cơ chế 3 bước của Transactional Outbox"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={425}
      isDark={isDark}
      steps={OUTBOX_CORE_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex, playing, speed }) => {
        const isAll = activeStepIndex === 0;
        const isS1 = activeStepIndex === 1;
        const isS2 = activeStepIndex === 2;
        const isS3 = activeStepIndex === 3;

        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />

            {/* LAYER 1: Pipes trimmed with uniform 12px clearance outside every node perimeter */}
            <IsoPipe
              slug={slug}
              id="ob-u-api"
              d="M 168 274 L 198 258"
              dimmed={!isAll && !isS1}
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.cyan]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="ob-api-db"
              d="M 334 198 L 368 180"
              colorKey="cyan"
              dimmed={!isAll && !isS1}
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.cyan, palette.packets.purple]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="ob-db-relay"
              d="M 480 180 L 508 194"
              colorKey="orange"
              dashed
              dimmed={!isAll && !isS2}
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.orange]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="ob-relay-nats"
              d="M 622 194 L 652 178"
              colorKey="orange"
              dimmed={!isAll && !isS2}
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.orange, palette.packets.green]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="ob-nats-inv"
              d="M 768 178 L 798 200"
              colorKey="green"
              dimmed={!isAll && !isS3}
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.green]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="ob-inv-db"
              d="M 784 282 L 738 306"
              colorKey="green"
              dimmed={!isAll && !isS3}
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.green, palette.packets.purple]}
              palette={palette}
            />

            {/* LAYER 2: 2.5D Nodes */}
            <IsoUsersPlatform cx={104} cy={298} dimmed={!isAll && !isS1} palette={palette} />

            <IsoCube
              cx={274}
              cy={220}
              rx={70}
              ry={39}
              depth={24}
              tone="blue"
              icon="server"
              title="Order API"
              subtitle="1 ACID TX"
              dimmed={!isAll && !isS1}
              palette={palette}
            />

            <IsoDatabase
              cx={424}
              cy={118}
              rx={44}
              ry={19}
              height={46}
              tone="purple"
              dimmed={!isAll && !isS1 && !isS2}
              palette={palette}
            />

            <IsoCube
              cx={564}
              cy={220}
              rx={70}
              ry={39}
              depth={24}
              tone="orange"
              icon="relay"
              title="Relay"
              subtitle="ngoài TX"
              dimmed={!isAll && !isS2}
              palette={palette}
            />

            <IsoCube
              cx={718}
              cy={124}
              rx={70}
              ry={39}
              depth={24}
              tone="orange"
              icon="broker"
              title="JetStream"
              subtitle="Nats-Msg-Id"
              dimmed={!isAll && !isS2 && !isS3}
              palette={palette}
            />

            <IsoCube
              cx={846}
              cy={236}
              rx={70}
              ry={39}
              depth={24}
              tone="green"
              icon="inbox"
              title="Inventory"
              subtitle="Idempotent"
              dimmed={!isAll && !isS3}
              palette={palette}
            />

            <IsoDatabase
              cx={684}
              cy={310}
              rx={42}
              ry={18}
              height={42}
              tone="green"
              dimmed={!isAll && !isS3}
              palette={palette}
            />

            {/* LAYER 3 (TOPMOST): Pipe Labels & Callouts — ZERO overlap possible */}
            <IsoPipeLabel
              x={338}
              y={150}
              text="1. TX"
              colorKey="cyan"
              dimmed={!isAll && !isS1}
              palette={palette}
            />
            <IsoPipeLabel
              x={510}
              y={152}
              text="2a. Poll"
              colorKey="orange"
              dimmed={!isAll && !isS2}
              palette={palette}
            />
            <IsoPipeLabel
              x={614}
              y={146}
              text="2b. Pub"
              colorKey="orange"
              dimmed={!isAll && !isS2}
              palette={palette}
            />
            <IsoPipeLabel
              x={820}
              y={164}
              text="3a. Push"
              colorKey="green"
              dimmed={!isAll && !isS3}
              palette={palette}
            />
            <IsoPipeLabel
              x={784}
              y={326}
              text="3b. Inbox"
              colorKey="green"
              dimmed={!isAll && !isS3}
              palette={palette}
            />

            <IsoCallout
              x={404}
              y={52}
              text="orders + outbox_events (1 TX)"
              tone="blue"
              dimmed={!isAll && !isS1}
              palette={palette}
            />
            <IsoCallout
              x={718}
              y={44}
              text="At-Least-Once Delivery"
              tone="orange"
              dimmed={!isAll && !isS2 && !isS3}
              palette={palette}
            />
            <IsoCallout
              x={498}
              y={328}
              text="SKIP LOCKED · Lease 30s"
              tone="orange"
              dimmed={!isAll && !isS2}
              palette={palette}
            />
            <IsoCallout
              x={826}
              y={384}
              text="processed_events + ACK"
              tone="green"
              dimmed={!isAll && !isS3}
              palette={palette}
            />
          </>
        );
      }}
    </IsoStage>
  );
};
