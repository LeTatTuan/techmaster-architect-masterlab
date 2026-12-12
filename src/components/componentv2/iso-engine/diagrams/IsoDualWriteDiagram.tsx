/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Dual-Write Trap Diagram (Page 02 / Slide 02):
 * Direction 1 (Ghost Order) vs Direction 2 (Phantom Event).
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

const DUAL_WRITE_STEPS: IsoStageStep[] = [
  {
    id: 'ghost',
    label: 'Chiều 1 · Ghost Order',
    caption: 'DB COMMIT đơn #8842 xong → Pod bị kill trước khi Publish → Kho không bao giờ biết',
  },
  {
    id: 'phantom',
    label: 'Chiều 2 · Phantom Event',
    caption: 'Publish #8843 xong → Kho đã trừ hàng → Lệnh ghi DB gặp lỗi ROLLBACK',
  },
];

export const IsoDualWriteDiagram: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'iso-dual-write';

  return (
    <IsoStage
      ariaLabel="Sơ đồ Isometric 2.5D hai chiều gãy Dual-Write: Ghost Order và Phantom Event"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={410}
      isDark={isDark}
      steps={DUAL_WRITE_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex, playing }) => {
        const isGhost = activeStepIndex === 0;
        const isPhantom = activeStepIndex === 1;

        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />

            {/* Shoppers -> Order Service */}
            <IsoPipe
              slug={slug}
              id="dw-u-ord"
              d="M 200 264 L 278 224"
              playing={playing}
              packetColors={[palette.packets.cyan]}
              palette={palette}
            />

            {/* Order Service -> Order DB */}
            <IsoPipe
              slug={slug}
              id="dw-ord-db"
              d="M 382 156 L 474 110"
              colorKey={isGhost ? 'green' : 'red'}
              dashed={isPhantom}
              playing={playing}
              packetColors={[isGhost ? palette.packets.green : palette.packets.red]}
              palette={palette}
            />

            {/* Order Service -> Message Broker */}
            <IsoPipe
              slug={slug}
              id="dw-ord-brk"
              d="M 400 226 L 516 286"
              colorKey={isGhost ? 'red' : 'orange'}
              dashed={isGhost}
              playing={playing}
              packetColors={[isGhost ? palette.packets.red : palette.packets.orange]}
              palette={palette}
            />

            {/* Message Broker -> Inventory */}
            <IsoPipe
              slug={slug}
              id="dw-brk-inv"
              d="M 642 276 L 732 230"
              colorKey={isPhantom ? 'orange' : 'default'}
              dashed={isGhost}
              dimmed={isGhost}
              playing={playing}
              packetColors={isPhantom ? [palette.packets.orange, palette.packets.red] : []}
              palette={palette}
            />

            {/* 2.5D Nodes */}
            <IsoUsersPlatform cx={138} cy={282} palette={palette} />
            <IsoCallout
              x={138}
              y={352}
              text={isGhost ? 'đặt đơn #8842' : 'đặt đơn #8843'}
              palette={palette}
            />

            <IsoCube
              cx={342}
              cy={196}
              rx={66}
              ry={36}
              depth={28}
              tone={isGhost ? 'red' : 'orange'}
              icon={isGhost ? 'alert' : 'server'}
              title="Order Service"
              subtitle={isGhost ? 'Pod bị kill!' : 'đảo thứ tự ghi'}
              palette={palette}
            />

            <IsoDatabase
              cx={534}
              cy={76}
              rx={45}
              ry={20}
              height={46}
              tone={isGhost ? 'green' : 'red'}
              palette={palette}
            />
            <IsoCallout
              x={656}
              y={96}
              text={isGhost ? '1. COMMIT #8842 ✓' : '2. ✗ DB ROLLBACK'}
              tone={isGhost ? 'green' : 'red'}
              palette={palette}
            />

            <IsoCube
              cx={580}
              cy={296}
              rx={64}
              ry={35}
              depth={26}
              tone={isGhost ? 'stone' : 'orange'}
              icon="broker"
              title="Message Broker"
              subtitle={isGhost ? 'trống sự kiện' : 'đã phát #8843'}
              dimmed={isGhost}
              palette={palette}
            />

            <IsoCallout
              x={448}
              y={292}
              text={isGhost ? '2. ✗ mất lệnh Publish' : '1. Publish OK ✓'}
              tone={isGhost ? 'red' : 'orange'}
              palette={palette}
            />

            <IsoCube
              cx={798}
              cy={206}
              rx={66}
              ry={36}
              depth={28}
              tone="red"
              icon="inbox"
              title="Inventory"
              subtitle={isGhost ? 'không giữ hàng!' : 'trừ kho đơn ma!'}
              palette={palette}
            />

            <IsoCallout
              x={798}
              y={128}
              text={isGhost ? 'GHOST ORDER' : 'PHANTOM EVENT'}
              tone="red"
              palette={palette}
            />
          </>
        );
      }}
    </IsoStage>
  );
};
