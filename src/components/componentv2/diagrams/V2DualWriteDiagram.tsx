/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure SVG Dual-Write Trap diagram (Page 02 / Slide 02):
 * Toggle cleanly between Direction 1 (Ghost Order) and Direction 2 (Phantom Event).
 */

import React, { useState } from 'react';
import {
  V2SvgConnector,
  V2SvgMarkerDefs,
  V2SvgNode,
} from './V2DiagramPrimitives';
import { V2DiagramStep, V2SvgStage } from './V2SvgStage';

const DUAL_WRITE_STEPS: V2DiagramStep[] = [
  {
    id: 'ghost',
    label: 'Chiều 1 · Ghost Order',
    caption: 'DB đã COMMIT #8842 → Pod bị kill trước khi Publish → Kho không biết',
  },
  {
    id: 'phantom',
    label: 'Chiều 2 · Phantom Event',
    caption: 'Publish #8843 xong → Kho đã trừ hàng → DB gặp lỗi ROLLBACK',
  },
];

export const V2DualWriteDiagram: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'v2-dual-write';

  return (
    <V2SvgStage
      ariaLabel="Sơ đồ 2 chiều gãy của Dual-Write: Ghost Order và Phantom Event"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={340}
      isDark={isDark}
      steps={DUAL_WRITE_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex }) => {
        const isGhost = activeStepIndex === 0;
        const isPhantom = activeStepIndex === 1;

        return (
          <>
            <V2SvgMarkerDefs slug={slug} palette={palette} />

            {/* Order Service -> Order DB */}
            <V2SvgConnector
              slug={slug}
              d="M 224 148 L 368 88"
              label={isGhost ? '1. COMMIT OK' : '2. ✗ ROLLBACK'}
              labelX={296}
              labelY={96}
              tone={isGhost ? 'success' : 'danger'}
              active
              dashed={isPhantom}
              packetPoint={isGhost ? { x: 296, y: 118 } : { x: 296, y: 118 }}
              palette={palette}
            />

            {/* Order Service -> Message Broker */}
            <V2SvgConnector
              slug={slug}
              d="M 224 192 L 368 252"
              label={isGhost ? '2. ✗ Pod bị kill' : '1. Publish OK'}
              labelX={296}
              labelY={248}
              tone={isGhost ? 'danger' : 'warn'}
              active
              dashed={isGhost}
              packetPoint={{ x: 296, y: 222 }}
              palette={palette}
            />

            {/* Message Broker -> Inventory */}
            <V2SvgConnector
              slug={slug}
              d="M 556 252 L 728 252"
              label={isGhost ? 'Không có sự kiện' : 'Trừ kho #8843'}
              labelX={642}
              labelY={224}
              tone={isGhost ? 'default' : 'warn'}
              active={isPhantom}
              dimmed={isGhost}
              dashed={isGhost}
              packetPoint={isPhantom ? { x: 642, y: 252 } : undefined}
              palette={palette}
            />

            {/* Nodes */}
            <V2SvgNode
              x={44}
              y={124}
              width={180}
              height={92}
              roleTag="SERVICE"
              title="Order Service"
              subtitle={isGhost ? 'Chết sau COMMIT' : 'Đảo thứ tự ghi'}
              tone={isGhost ? 'danger' : 'warn'}
              active
              palette={palette}
            />

            <V2SvgNode
              x={368}
              y={42}
              width={188}
              height={92}
              roleTag="ORDER DB"
              title="bảng orders"
              subtitle={isGhost ? 'Có đơn #8842 ✓' : 'ROLLBACK — trống ✗'}
              tone={isGhost ? 'success' : 'danger'}
              active
              palette={palette}
            />

            <V2SvgNode
              x={368}
              y={206}
              width={188}
              height={92}
              roleTag="BROKER"
              title="Message Broker"
              subtitle={isGhost ? 'Không nhận được tin' : 'Đã phát đi #8843'}
              tone={isGhost ? 'danger' : 'warn'}
              active
              palette={palette}
            />

            <V2SvgNode
              x={728}
              y={206}
              width={188}
              height={92}
              roleTag="INVENTORY"
              title="Kho hàng"
              subtitle={isGhost ? 'Không giữ hàng!' : 'Trừ kho đơn ma!'}
              tone={isGhost ? 'danger' : 'danger'}
              active
              dimmed={false}
              palette={palette}
            />
          </>
        );
      }}
    </V2SvgStage>
  );
};
