/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Context Diagram (Page 01 / Slide 01):
 * Contrasts Monolith (1 shared DB, local ACID) vs Microservices (2 separate DBs, no shared ACID).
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

const CONTEXT_STEPS: IsoStageStep[] = [
  {
    id: 'monolith',
    label: '01 · Monolith (1 DB)',
    caption: 'orders + inventory nằm chung 1 PostgreSQL → 1 BEGIN ... COMMIT đảm bảo đồng bộ 100%',
  },
  {
    id: 'split-db',
    label: '02 · Tách 2 Database',
    caption: 'Order Service và Inventory Service có 2 DB riêng → mất ranh giới ACID chung qua mạng',
  },
];

export const IsoContextDiagram: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const slug = 'iso-context';

  return (
    <IsoStage
      ariaLabel="Sơ đồ Isometric 2.5D bối cảnh từ Monolith 1 DB sang tách 2 DB độc lập"
      slug={slug}
      viewBoxWidth={960}
      viewBoxHeight={410}
      isDark={isDark}
      steps={CONTEXT_STEPS}
      activeStepIndex={stepIdx}
      onChangeStep={setStepIdx}
    >
      {({ palette, activeStepIndex, playing, speed }) => {
        const isMonolith = activeStepIndex === 0;

        if (isMonolith) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />

              {/* Pipes with uniform 12px clearance */}
              <IsoPipe
                slug={slug}
                id="m-u-lb"
                d="M 218 268 L 284 234"
                bidirectional
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green, palette.packets.orange]}
                label="HTTPS"
                labelX={246}
                labelY={228}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="m-lb-app1"
                d="M 418 178 L 458 156"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="m-lb-app2"
                d="M 426 244 L 502 286 L 542 266"
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.orange]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="m-app1-db"
                d="M 620 132 L 708 132"
                bidirectional
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green, palette.packets.orange]}
                label="1 ACID TX"
                labelX={664}
                labelY={104}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="m-app2-db"
                d="M 692 222 L 742 186"
                bidirectional
                playing={playing}
                speed={speed}
                packetColors={[palette.packets.green]}
                palette={palette}
              />

              {/* 2.5D Actors */}
              <IsoUsersPlatform cx={154} cy={292} palette={palette} />

              <IsoCube
                cx={360}
                cy={200}
                rx={64}
                ry={34}
                depth={34}
                tone="orange"
                icon="balancer"
                title={['Load', 'Balancer']}
                palette={palette}
              />

              <IsoCube
                cx={534}
                cy={118}
                rx={74}
                ry={36}
                depth={38}
                tone="orange"
                icon="cube"
                title="Monolith"
                subtitle="orders · inv"
                palette={palette}
              />

              <IsoCube
                cx={620}
                cy={246}
                rx={74}
                ry={36}
                depth={38}
                tone="orange"
                icon="cube"
                title="Monolith"
                subtitle="all features"
                palette={palette}
              />

              <IsoDatabase
                cx={768}
                cy={112}
                rx={46}
                ry={20}
                height={48}
                tone="purple"
                palette={palette}
              />

              {/* Callouts ALWAYS on top in open whitespace */}
              <IsoCallout
                x={480}
                y={38}
                text="orders + inventory · chung 1 ACID TX"
                tone="green"
                palette={palette}
              />
              <IsoCallout x={154} y={362} text="khách đặt hàng" palette={palette} />
              <IsoCallout x={862} y={142} text="one database" tone="purple" palette={palette} />
            </>
          );
        }

        // Step 2: Split into 2 independent Services & Databases
        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />

            {/* Pipes with uniform 12px clearance */}
            <IsoPipe
              slug={slug}
              id="s-u-ord"
              d="M 206 262 L 278 226"
              bidirectional
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.cyan]}
              label="POST"
              labelX={236}
              labelY={220}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="s-ord-db"
              d="M 392 146 L 438 122"
              bidirectional
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.purple]}
              label="TX #1"
              labelX={402}
              labelY={106}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="s-gap"
              d="M 448 202 L 594 202"
              colorKey="red"
              dashed
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.red]}
              label="Mạng rời (no ACID)"
              labelX={521}
              labelY={174}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="s-inv-db"
              d="M 750 236 L 784 254"
              bidirectional
              playing={playing}
              speed={speed}
              packetColors={[palette.packets.green]}
              label="TX #2"
              labelX={792}
              labelY={214}
              palette={palette}
            />

            {/* 2.5D Actors */}
            <IsoUsersPlatform cx={142} cy={284} palette={palette} />

            <IsoCube
              cx={362}
              cy={190}
              rx={74}
              ry={36}
              depth={38}
              tone="blue"
              icon="server"
              title={['Order', 'Service']}
              subtitle="#8842"
              palette={palette}
            />

            <IsoDatabase
              cx={492}
              cy={74}
              rx={44}
              ry={19}
              height={44}
              tone="purple"
              palette={palette}
            />

            <IsoCube
              cx={682}
              cy={190}
              rx={74}
              ry={36}
              depth={38}
              tone="green"
              icon="inbox"
              title="Inventory"
              subtitle="giữ tồn kho"
              palette={palette}
            />

            <IsoDatabase
              cx={838}
              cy={248}
              rx={44}
              ry={19}
              height={44}
              tone="purple"
              palette={palette}
            />

            {/* Callouts ALWAYS rendered last in clean open whitespace */}
            <IsoCallout x={142} y={356} text="POST /orders #8842" palette={palette} />
            <IsoCallout x={596} y={96} text="Order DB" tone="purple" palette={palette} />
            <IsoCallout
              x={522}
              y={308}
              text="ranh giới mạng · không còn ACID chung"
              tone="red"
              palette={palette}
            />
            <IsoCallout x={838} y={346} text="Inventory DB" tone="purple" palette={palette} />
          </>
        );
      }}
    </IsoStage>
  );
};
