/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure SVG Transactional Outbox 3-step Core Pattern diagram (Page 03 / Slide 03).
 */

import React, { useState } from 'react';
import {
  V2SvgConnector,
  V2SvgMarkerDefs,
  V2SvgNode,
  V2SvgZone,
} from './V2DiagramPrimitives';
import { V2DiagramStep, V2SvgStage } from './V2SvgStage';

const OUTBOX_STEPS: V2DiagramStep[] = [
  {
    id: 'all',
    label: 'Toàn cảnh',
    caption: 'Ghi 1 nơi (1 ACID TX) → Relay chuyển ngoài TX → Consumer Idempotent',
  },
  {
    id: 'step-1',
    label: '01 · 1 ACID TX',
    caption: 'Order API ghi orders + outbox_events trong cùng 1 transaction PostgreSQL',
  },
  {
    id: 'step-2',
    label: '02 · Relay ngoài TX',
    caption: 'Relay đọc PENDING, publish lên Broker kèm Nats-Msg-Id rồi đánh dấu PUBLISHED',
  },
  {
    id: 'step-3',
    label: '03 · Consumer Inbox',
    caption: 'Inventory ghi processed_events + trừ kho trong 1 TX rồi mới gửi ACK',
  },
];

export const V2OutboxCoreDiagram: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'v2-outbox-core';

  return (
    <V2SvgStage
      ariaLabel="Sơ đồ 3 bước cốt lõi của Transactional Outbox"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={360}
      isDark={isDark}
      steps={OUTBOX_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex }) => {
        const isAll = activeStepIndex === 0;
        const isS1 = activeStepIndex === 1;
        const isS2 = activeStepIndex === 2;
        const isS3 = activeStepIndex === 3;

        return (
          <>
            <V2SvgMarkerDefs slug={slug} palette={palette} />

            {/* Zone 1: Single ACID Transaction in Order DB */}
            <V2SvgZone
              x={216}
              y={34}
              width={216}
              height={292}
              label="1 ACID TX · ORDER DB"
              tone="accent"
              dimmed={!isAll && !isS1}
              palette={palette}
            />

            {/* Zone 2: Consumer Idempotent Transaction */}
            <V2SvgZone
              x={728}
              y={104}
              width={204}
              height={152}
              label="IDEMPOTENT TX"
              tone="success"
              dimmed={!isAll && !isS3}
              palette={palette}
            />

            {/* Step 1 connectors: API -> orders & outbox */}
            <V2SvgConnector
              slug={slug}
              d="M 180 156 L 236 112"
              label="INSERT"
              labelX={206}
              labelY={112}
              tone="accent"
              active={isAll || isS1}
              dimmed={!isAll && !isS1}
              packetPoint={isS1 ? { x: 208, y: 134 } : undefined}
              palette={palette}
            />
            <V2SvgConnector
              slug={slug}
              d="M 180 200 L 236 244"
              label="PENDING"
              labelX={202}
              labelY={248}
              tone="accent"
              active={isAll || isS1}
              dimmed={!isAll && !isS1}
              packetPoint={isS1 ? { x: 208, y: 222 } : undefined}
              palette={palette}
            />

            {/* Step 2 connectors: outbox -> Relay -> Broker */}
            <V2SvgConnector
              slug={slug}
              d="M 412 248 L 484 248"
              label="Poll"
              labelX={448}
              labelY={220}
              tone="warn"
              active={isAll || isS2}
              dimmed={!isAll && !isS2}
              dashed
              packetPoint={isS2 ? { x: 448, y: 248 } : undefined}
              palette={palette}
            />
            <V2SvgConnector
              slug={slug}
              d="M 564 202 L 564 154"
              label="Publish"
              labelX={612}
              labelY={178}
              tone="warn"
              active={isAll || isS2}
              dimmed={!isAll && !isS2}
              packetPoint={isS2 ? { x: 564, y: 178 } : undefined}
              palette={palette}
            />

            {/* Step 3 connector: Broker -> Inventory */}
            <V2SvgConnector
              slug={slug}
              d="M 648 112 L 690 112 L 690 180 L 748 180"
              label="At-least-once"
              labelX={690}
              labelY={76}
              tone="success"
              active={isAll || isS3}
              dimmed={!isAll && !isS3}
              packetPoint={isS3 ? { x: 690, y: 146 } : undefined}
              palette={palette}
            />

            {/* Nodes */}
            <V2SvgNode
              x={24}
              y={132}
              width={156}
              height={92}
              roleTag="API"
              title="Order Service"
              subtitle="Đơn #8842"
              tone="accent"
              active={isAll || isS1}
              dimmed={!isAll && !isS1}
              palette={palette}
            />

            <V2SvgNode
              x={236}
              y={66}
              width={176}
              height={92}
              roleTag="TABLE"
              title="orders"
              subtitle="Lưu đơn hàng"
              tone="accent"
              active={isAll || isS1}
              dimmed={!isAll && !isS1}
              palette={palette}
            />

            <V2SvgNode
              x={236}
              y={202}
              width={176}
              height={92}
              roleTag="TABLE"
              title="outbox_events"
              subtitle="OrderCreated"
              tone="accent"
              active={isAll || isS1 || isS2}
              dimmed={!isAll && !isS1 && !isS2}
              palette={palette}
            />

            <V2SvgNode
              x={484}
              y={202}
              width={164}
              height={92}
              roleTag="WORKER"
              title="Relay"
              subtitle="Ngoài DB TX"
              tone="warn"
              active={isAll || isS2}
              dimmed={!isAll && !isS2}
              palette={palette}
            />

            <V2SvgNode
              x={484}
              y={62}
              width={164}
              height={92}
              roleTag="BROKER"
              title="JetStream"
              subtitle="Nats-Msg-Id"
              tone="warn"
              active={isAll || isS2 || isS3}
              dimmed={!isAll && !isS2 && !isS3}
              palette={palette}
            />

            <V2SvgNode
              x={748}
              y={134}
              width={164}
              height={92}
              roleTag="CONSUMER"
              title="Inventory"
              subtitle="Inbox + ACK"
              tone="success"
              active={isAll || isS3}
              dimmed={!isAll && !isS3}
              palette={palette}
            />
          </>
        );
      }}
    </V2SvgStage>
  );
};
