/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Transactional Outbox 3-Step Core Pattern Diagram (Page 03 / Slide 03).
 */

import React, { useState } from 'react';
import {
  IsoArrowMarkers,
  IsoCallout,
  IsoCube,
  IsoDatabase,
  IsoPipe,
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
      viewBoxHeight={430}
      isDark={isDark}
      steps={OUTBOX_CORE_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex, playing }) => {
        const isAll = activeStepIndex === 0;
        const isS1 = activeStepIndex === 1;
        const isS2 = activeStepIndex === 2;
        const isS3 = activeStepIndex === 3;

        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />

            {/* Pipes */}
            <IsoPipe
              slug={slug}
              id="ob-u-api"
              d="M 164 282 L 222 252"
              dimmed={!isAll && !isS1}
              playing={playing}
              packetColors={[palette.packets.cyan]}
              palette={palette}
            />

            <IsoPipe
              slug={slug}
              id="ob-api-db"
              d="M 326 204 L 388 172"
              colorKey="cyan"
              bidirectional
              dimmed={!isAll && !isS1}
              playing={playing}
              packetColors={[palette.packets.cyan, palette.packets.purple]}
              palette={palette}
            />

            <IsoPipe
              slug={slug}
              id="ob-db-relay"
              d="M 454 176 L 512 206"
              colorKey="orange"
              dashed
              dimmed={!isAll && !isS2}
              playing={playing}
              packetColors={[palette.packets.orange]}
              palette={palette}
            />

            <IsoPipe
              slug={slug}
              id="ob-relay-nats"
              d="M 606 200 L 664 170"
              colorKey="orange"
              dimmed={!isAll && !isS2}
              playing={playing}
              packetColors={[palette.packets.orange, palette.packets.green]}
              palette={palette}
            />

            <IsoPipe
              slug={slug}
              id="ob-nats-inv"
              d="M 734 186 L 774 220"
              colorKey="green"
              dimmed={!isAll && !isS3}
              playing={playing}
              packetColors={[palette.packets.green]}
              palette={palette}
            />

            <IsoPipe
              slug={slug}
              id="ob-inv-db"
              d="M 792 296 L 738 324"
              colorKey="green"
              bidirectional
              dimmed={!isAll && !isS3}
              playing={playing}
              packetColors={[palette.packets.green, palette.packets.purple]}
              palette={palette}
            />

            {/* 2.5D Nodes */}
            <IsoUsersPlatform cx={112} cy={302} dimmed={!isAll && !isS1} palette={palette} />

            <IsoCube
              cx={276}
              cy={228}
              rx={58}
              ry={32}
              depth={24}
              tone="blue"
              icon="server"
              title="Order API"
              subtitle="1 ACID TX"
              dimmed={!isAll && !isS1}
              palette={palette}
            />

            <IsoDatabase
              cx={422}
              cy={122}
              rx={45}
              ry={20}
              height={48}
              tone="purple"
              dimmed={!isAll && !isS1 && !isS2}
              palette={palette}
            />
            <IsoCallout
              x={422}
              y={66}
              text="orders + outbox_events (1 TX)"
              tone="blue"
              dimmed={!isAll && !isS1}
              palette={palette}
            />

            <IsoCube
              cx={560}
              cy={228}
              rx={58}
              ry={32}
              depth={24}
              tone="orange"
              icon="relay"
              title="Relay"
              subtitle="ngoài DB TX"
              dimmed={!isAll && !isS2}
              palette={palette}
            />
            <IsoCallout
              x={560}
              y={308}
              text="SKIP LOCKED · Lease 30s"
              tone="orange"
              dimmed={!isAll && !isS2}
              palette={palette}
            />

            <IsoCube
              cx={714}
              cy={138}
              rx={60}
              ry={33}
              depth={25}
              tone="orange"
              icon="broker"
              title="JetStream"
              subtitle="Nats-Msg-Id"
              dimmed={!isAll && !isS2 && !isS3}
              palette={palette}
            />
            <IsoCallout
              x={714}
              y={66}
              text="At-Least-Once Delivery"
              tone="orange"
              dimmed={!isAll && !isS2 && !isS3}
              palette={palette}
            />

            <IsoCube
              cx={832}
              cy={250}
              rx={58}
              ry={32}
              depth={24}
              tone="green"
              icon="inbox"
              title="Inventory"
              subtitle="Idempotent"
              dimmed={!isAll && !isS3}
              palette={palette}
            />

            <IsoDatabase
              cx={690}
              cy={312}
              rx={42}
              ry={18}
              height={42}
              tone="green"
              dimmed={!isAll && !isS3}
              palette={palette}
            />
            <IsoCallout
              x={826}
              y={366}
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
