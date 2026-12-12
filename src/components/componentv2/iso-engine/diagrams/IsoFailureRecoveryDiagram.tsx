/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Failure & Recovery Diagram (Slide 06):
 * 5 interactive failure scenarios on 1 clean stage:
 *   1. Crash -> Standby Relay reclaims after 30s lease
 *   2. Timeout -> Hard deadline protects API DB Pool
 *   3. Broker Down -> API still 200 OK, Outbox buffers backlog
 *   4. Poison -> Durable Quarantine saved BEFORE msg.term()
 *   5. Replay -> Archive Replay Day 45 blocked by 90d Consumer Inbox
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

const RECOVERY_STEPS: IsoStageStep[] = [
  {
    id: 'crash',
    label: '1 · Crash',
    caption: 'Relay A chết giữa chừng → hết lease 30s, Standby Relay reclaim với generation mới',
  },
  {
    id: 'timeout',
    label: '2 · Timeout',
    caption: 'Publish/ACK quá hạn → cắt theo deadline cứng, DB Pool của Order API không hề bị ảnh hưởng',
  },
  {
    id: 'broker-down',
    label: '3 · Broker Down',
    caption: 'Broker sập hoàn toàn → Order API vẫn trả 200 OK, Outbox DB giữ backlog và tự xả khi hồi',
  },
  {
    id: 'poison',
    label: '4 · Poison',
    caption: 'Payload hỏng schema → ghi bền event_quarantine TRƯỚC msg.term(), không làm tắc hàng đợi',
  },
  {
    id: 'replay',
    label: '5 · Replay 90d',
    caption: 'Archive Replay ngày 45 → Consumer Inbox (90 ngày) chặn xử lý kép, 0x side-effect',
  },
];

export const IsoFailureRecoveryDiagram: React.FC<{ isDark: boolean }> = ({
  isDark,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'iso-failure-recovery';

  return (
    <IsoStage
      ariaLabel="Sơ đồ Isometric 2.5D 5 kịch bản sự cố và tự phục hồi"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={390}
      isDark={isDark}
      steps={RECOVERY_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex, playing, speed }) => {
        // 1. Crash
        if (activeStepIndex === 0) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />
              <IsoPipe
                slug={slug}
                id="r1-a"
                d="M 290 166 L 412 118"
                colorKey="red"
                dashed
                dimmed
                playing={playing}
                speed={speed}
                label="chết · gen=1"
                labelX={352}
                labelY={118}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="r1-b"
                d="M 290 224 L 412 272"
                colorKey="green"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                label="reclaim · gen=2"
                labelX={352}
                labelY={272}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="r1-brk"
                d="M 592 262 L 704 212"
                colorKey="green"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                label="Publish OK"
                labelX={648}
                labelY={256}
                palette={palette}
              />
              <IsoDatabase cx={230} cy={166} rx={48} ry={20} height={50} tone="purple" palette={palette} />
              <IsoCube cx={502} cy={104} tone="red" icon="alert" title="Relay A" subtitle="crashed" dimmed palette={palette} />
              <IsoCube cx={502} cy={264} tone="green" icon="relay" title={['Standby', 'Relay']} subtitle="lease > 30s" palette={palette} />
              <IsoCube cx={792} cy={186} tone="orange" icon="broker" title="JetStream" subtitle="không mất tin" palette={palette} />
              <IsoCallout x={230} y={108} text="outbox · lease 30s" tone="purple" palette={palette} />
            </>
          );
        }

        // 2. Timeout
        if (activeStepIndex === 1) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />
              <IsoPipe
                slug={slug}
                id="r2-api"
                d="M 256 196 L 346 196"
                colorKey="green"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                label="200 OK · 8ms"
                labelX={301}
                labelY={164}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="r2-rel"
                d="M 458 196 L 532 196"
                colorKey="orange"
                dashed
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.orange]}
                label="ngoài TX"
                labelX={495}
                labelY={164}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="r2-to"
                d="M 712 196 L 756 196"
                colorKey="red"
                dashed
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.red]}
                label="Timeout 2s"
                labelX={734}
                labelY={164}
                palette={palette}
              />
              <IsoCube cx={166} cy={186} tone="green" icon="server" title="Order API" subtitle="Pool khỏe" palette={palette} />
              <IsoDatabase cx={402} cy={166} rx={44} ry={19} height={46} tone="purple" palette={palette} />
              <IsoCube cx={622} cy={186} tone="orange" icon="relay" title="Relay" subtitle="retry backoff" palette={palette} />
              <IsoCube cx={846} cy={186} tone="red" icon="alert" title="Broker" subtitle="chậm / ACK trễ" palette={palette} />
              <IsoCallout x={480} y={56} text="Deadline cứng ở Relay → DB Connection Pool của API miễn nhiễm 100%" tone="green" palette={palette} />
            </>
          );
        }

        // 3. Broker Down
        if (activeStepIndex === 2) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />
              <IsoPipe
                slug={slug}
                id="r3-1"
                d="M 284 196 L 412 196"
                colorKey="green"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green, palette.packets.cyan]}
                label="API vẫn 200 OK"
                labelX={348}
                labelY={164}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="r3-2"
                d="M 532 196 L 676 196"
                colorKey="red"
                dashed
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.red]}
                label="✗ Broker sập"
                labelX={604}
                labelY={164}
                palette={palette}
              />
              <IsoCube cx={194} cy={186} tone="green" icon="server" title="Order API" subtitle="nhận đơn BT" palette={palette} />
              <IsoDatabase cx={472} cy={166} rx={48} ry={20} height={50} tone="blue" palette={palette} />
              <IsoCube cx={766} cy={186} tone="red" icon="alert" title="JetStream" subtitle="DOWN" palette={palette} />
              <IsoCallout x={472} y={286} text="Outbox DB đệm backlog bền → tự xả khi Broker hồi" tone="blue" palette={palette} />
            </>
          );
        }

        // 4. Poison Event
        if (activeStepIndex === 3) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />
              <IsoPipe
                slug={slug}
                id="r4-1"
                d="M 286 196 L 392 196"
                colorKey="red"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.red, palette.packets.green]}
                label="Bad Schema"
                labelX={339}
                labelY={164}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="r4-2"
                d="M 572 166 L 676 118"
                colorKey="red"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.red]}
                label="1. Save Q"
                labelX={618}
                labelY={118}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="r4-3"
                d="M 572 226 L 656 268"
                colorKey="green"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                label="2. msg.term()"
                labelX={614}
                labelY={272}
                palette={palette}
              />
              <IsoCube cx={196} cy={186} tone="orange" icon="broker" title="JetStream" subtitle="Poison + OK" palette={palette} />
              <IsoCube cx={482} cy={186} tone="blue" icon="shield" title="Consumer" subtitle="Classifier" palette={palette} />
              <IsoDatabase cx={732} cy={88} rx={44} ry={19} height={44} tone="red" palette={palette} />
              <IsoCube cx={746} cy={272} tone="green" icon="inbox" title={['Normal', 'Queue']} subtitle="thông suốt" palette={palette} />
              <IsoCallout x={732} y={40} text="event_quarantine (ghi TRƯỚC term)" tone="red" palette={palette} />
            </>
          );
        }

        // 5. Archive Replay Day 45
        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />
            <IsoPipe
              slug={slug}
              id="r5-1"
              d="M 286 196 L 400 196"
              colorKey="orange"
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.orange, palette.packets.orange]}
              label="Replay ngày 45"
              labelX={343}
              labelY={164}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="r5-2"
              d="M 580 196 L 696 196"
              colorKey="green"
              bidirectional
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.green]}
              label="ON CONFLICT"
              labelX={638}
              labelY={164}
              palette={palette}
            />
            <IsoCube cx={196} cy={186} tone="orange" icon="broker" title="Archive" subtitle="vượt dedup 2m" palette={palette} />
            <IsoCube cx={490} cy={186} tone="green" icon="shield" title="Consumer" subtitle="0x trừ kép" palette={palette} />
            <IsoDatabase cx={756} cy={166} rx={48} ry={20} height={50} tone="purple" palette={palette} />
            <IsoCallout x={756} y={282} text="processed_events (giữ ≥ 90 ngày)" tone="purple" palette={palette} />
          </>
        );
      }}
    </IsoStage>
  );
};
