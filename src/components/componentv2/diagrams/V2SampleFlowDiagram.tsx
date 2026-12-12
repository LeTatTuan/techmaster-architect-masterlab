/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sample 3-node interactive diagram built with componentv2 SVG primitives.
 * Used to validate Phase 4 typography (>= 13–16px), Light/Dark contrast,
 * step highlighting, and 2x PNG export before Phase 5 real content.
 */

import React, { useState } from 'react';
import {
  V2SvgConnector,
  V2SvgMarkerDefs,
  V2SvgNode,
  V2SvgZone,
} from './V2DiagramPrimitives';
import { V2DiagramStep, V2SvgStage } from './V2SvgStage';

const SAMPLE_STEPS: V2DiagramStep[] = [
  {
    id: 'all',
    label: 'Toàn cảnh',
    caption: 'Mẫu 3 khối thuần SVG · Chữ tối thiểu 13–16px',
  },
  {
    id: 'step-1',
    label: '01 · Ghi DB',
    caption: 'Khối 1 ghi chung 1 ACID Transaction',
  },
  {
    id: 'step-2',
    label: '02 · Chuyển tiếp',
    caption: 'Relay đẩy sự kiện sang Broker ngoài Transaction',
  },
  {
    id: 'step-3',
    label: '03 · Tiêu thụ',
    caption: 'Consumer xử lý idempotent và xác nhận ACK',
  },
];

export const V2SampleFlowDiagram: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'v2-sample-flow';

  return (
    <V2SvgStage
      ariaLabel="Sơ đồ mẫu 3 khối minh họa bộ SVG Primitives của componentv2"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={340}
      isDark={isDark}
      steps={SAMPLE_STEPS}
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

            {/* Dashed ACID Boundary Zone around Service + DB */}
            <V2SvgZone
              x={36}
              y={56}
              width={436}
              height={224}
              label="1 ACID TRANSACTION"
              tone="accent"
              dimmed={!isAll && !isS1}
              palette={palette}
            />

            {/* Connectors rendered before nodes so arrowheads land cleanly */}
            <V2SvgConnector
              slug={slug}
              d="M 228 168 L 284 168"
              label="TX"
              labelX={256}
              labelY={140}
              tone="accent"
              active={isAll || isS1}
              dimmed={!isAll && !isS1}
              packetPoint={isS1 ? { x: 256, y: 168 } : undefined}
              palette={palette}
            />

            <V2SvgConnector
              slug={slug}
              d="M 448 168 L 544 168"
              label="Relay"
              labelX={496}
              labelY={140}
              tone="warn"
              active={isAll || isS2}
              dimmed={!isAll && !isS2}
              dashed
              packetPoint={isS2 ? { x: 496, y: 168 } : undefined}
              palette={palette}
            />

            <V2SvgConnector
              slug={slug}
              d="M 708 168 L 764 168"
              label="ACK"
              labelX={736}
              labelY={140}
              tone="success"
              active={isAll || isS3}
              dimmed={!isAll && !isS3}
              packetPoint={isS3 ? { x: 736, y: 168 } : undefined}
              palette={palette}
            />

            {/* 4 Clean Architectural Nodes */}
            <V2SvgNode
              x={64}
              y={122}
              width={164}
              height={92}
              roleTag="SERVICE"
              title="Order API"
              subtitle="Nhận yêu cầu"
              tone="accent"
              active={isAll || isS1}
              dimmed={!isAll && !isS1}
              palette={palette}
            />

            <V2SvgNode
              x={284}
              y={122}
              width={164}
              height={92}
              roleTag="DATABASE"
              title="Orders + Outbox"
              subtitle="Commit nguyên tử"
              tone="accent"
              active={isAll || isS1 || isS2}
              dimmed={!isAll && !isS1 && !isS2}
              palette={palette}
            />

            <V2SvgNode
              x={544}
              y={122}
              width={164}
              height={92}
              roleTag="BROKER"
              title="Message Bus"
              subtitle="At-least-once"
              tone="warn"
              active={isAll || isS2 || isS3}
              dimmed={!isAll && !isS2 && !isS3}
              palette={palette}
            />

            <V2SvgNode
              x={764}
              y={122}
              width={164}
              height={92}
              roleTag="CONSUMER"
              title="Inventory"
              subtitle="Xử lý idempotent"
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
