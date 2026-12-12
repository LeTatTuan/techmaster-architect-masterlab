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
      viewBoxHeight={415}
      isDark={isDark}
      steps={DUAL_WRITE_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex, playing, speed }) => {
        const isGhost = activeStepIndex === 0;
        const isPhantom = activeStepIndex === 1;

        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />

            {/* Pipes with uniform 12px clearance */}
            <IsoPipe
              slug={slug}
              id="dw-u-ord"
              d="M 192 262 L 258 228"
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.cyan]}
              label="POST"
              labelX={216}
              labelY={222}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="dw-ord-db"
              d="M 398 150 L 476 112"
              colorKey={isGhost ? 'green' : 'red'}
              dashed={isPhantom}
              playing={playing}
              speed={speed}
              packetColors={[isGhost ? palette.packets.green : palette.packets.red]}
              label={isGhost ? '1. COMMIT' : '2. ROLLBACK'}
              labelX={414}
              labelY={104}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="dw-ord-brk"
              d="M 406 232 L 500 278"
              colorKey={isGhost ? 'red' : 'orange'}
              dashed={isGhost}
              playing={playing}
              speed={speed}
              packetColors={[isGhost ? palette.packets.red : palette.packets.orange]}
              label={isGhost ? '2. ✗ Kill' : '1. Publish'}
              labelX={478}
              labelY={234}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="dw-brk-inv"
              d="M 658 272 L 728 236"
              colorKey={isPhantom ? 'orange' : 'default'}
              dashed={isGhost}
              dimmed={isGhost}
              playing={playing}
              speed={speed}
              packetColors={isPhantom ? [palette.packets.orange, palette.packets.red] : []}
              label={isPhantom ? 'Trừ kho #8843' : 'Không tin'}
              labelX={716}
              labelY={280}
              palette={palette}
            />

            {/* 2.5D Nodes */}
            <IsoUsersPlatform cx={130} cy={284} palette={palette} />

            <IsoCube
              cx={340}
              cy={186}
              rx={72}
              ry={36}
              depth={38}
              tone={isGhost ? 'red' : 'orange'}
              icon={isGhost ? 'alert' : 'server'}
              title={['Order', 'Service']}
              subtitle={isGhost ? 'Pod bị kill!' : 'đảo thứ tự'}
              palette={palette}
            />

            <IsoDatabase
              cx={534}
              cy={76}
              rx={45}
              ry={19}
              height={46}
              tone={isGhost ? 'green' : 'red'}
              palette={palette}
            />

            <IsoCube
              cx={580}
              cy={284}
              rx={72}
              ry={36}
              depth={36}
              tone={isGhost ? 'stone' : 'orange'}
              icon="broker"
              title={['Message', 'Broker']}
              subtitle={isGhost ? 'trống tin' : 'đã phát'}
              dimmed={isGhost}
              palette={palette}
            />

            <IsoCube
              cx={808}
              cy={192}
              rx={72}
              ry={36}
              depth={38}
              tone="red"
              icon="inbox"
              title="Inventory"
              subtitle={isGhost ? 'không biết!' : 'trừ đơn ma!'}
              palette={palette}
            />

            {/* Callouts ALWAYS on top in clean open whitespace */}
            <IsoCallout
              x={130}
              y={356}
              text={isGhost ? 'đặt đơn #8842' : 'đặt đơn #8843'}
              palette={palette}
            />
            <IsoCallout
              x={676}
              y={96}
              text={isGhost ? '1. COMMIT #8842 ✓' : '2. ✗ DB ROLLBACK'}
              tone={isGhost ? 'green' : 'red'}
              palette={palette}
            />
            <IsoCallout
              x={392}
              y={324}
              text={isGhost ? '2. ✗ mất lệnh Publish' : '1. Publish OK ✓'}
              tone={isGhost ? 'red' : 'orange'}
              palette={palette}
            />
            <IsoCallout
              x={808}
              y={114}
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
