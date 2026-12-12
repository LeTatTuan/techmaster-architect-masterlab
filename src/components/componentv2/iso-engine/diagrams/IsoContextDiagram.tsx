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
      {({ palette, activeStepIndex, playing }) => {
        const isMonolith = activeStepIndex === 0;

        if (isMonolith) {
          return (
            <>
              <IsoArrowMarkers slug={slug} palette={palette} />

              {/* Pipes rendered before blocks */}
              <IsoPipe
                slug={slug}
                id="m-u-lb"
                d="M 225 274 L 308 232"
                bidirectional
                playing={playing}
                packetColors={[palette.packets.green, palette.packets.orange]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="m-lb-app1"
                d="M 382 178 L 460 138"
                playing={playing}
                packetColors={[palette.packets.green]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="m-lb-app2"
                d="M 412 224 L 510 274 L 560 248"
                playing={playing}
                packetColors={[palette.packets.orange]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="m-app1-db"
                d="M 594 114 L 692 114 L 722 128"
                bidirectional
                playing={playing}
                packetColors={[palette.packets.green, palette.packets.orange]}
                palette={palette}
              />
              <IsoPipe
                slug={slug}
                id="m-app2-db"
                d="M 672 224 L 748 186"
                bidirectional
                playing={playing}
                packetColors={[palette.packets.green]}
                palette={palette}
              />

              {/* 2.5D Actors */}
              <IsoUsersPlatform cx={166} cy={292} palette={palette} />
              <IsoCallout x={166} y={362} text="khách đặt hàng" palette={palette} />

              <IsoCube
                cx={362}
                cy={206}
                rx={56}
                ry={31}
                depth={24}
                tone="orange"
                icon="balancer"
                title="Load Balancer"
                palette={palette}
              />

              <IsoCube
                cx={528}
                cy={116}
                rx={68}
                ry={37}
                depth={28}
                tone="orange"
                icon="cube"
                title="Monolith"
                subtitle="orders · inventory"
                palette={palette}
              />

              <IsoCube
                cx={620}
                cy={236}
                rx={68}
                ry={37}
                depth={28}
                tone="orange"
                icon="cube"
                title="Monolith"
                subtitle="all features"
                palette={palette}
              />

              <IsoDatabase
                cx={776}
                cy={114}
                rx={46}
                ry={20}
                height={48}
                tone="purple"
                palette={palette}
              />

              {/* Top & Side Callouts */}
              <IsoCallout
                x={480}
                y={40}
                text="orders + inventory · chung 1 ACID TX"
                tone="green"
                palette={palette}
              />
              <IsoCallout x={852} y={144} text="one database" tone="purple" palette={palette} />
            </>
          );
        }

        // Step 2: Split into 2 independent Services & Databases
        return (
          <>
            <IsoArrowMarkers slug={slug} palette={palette} />

            {/* Pipes */}
            <IsoPipe
              slug={slug}
              id="s-u-ord"
              d="M 218 260 L 316 210"
              bidirectional
              playing={playing}
              packetColors={[palette.packets.cyan]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="s-ord-db"
              d="M 382 146 L 444 114"
              bidirectional
              playing={playing}
              packetColors={[palette.packets.purple]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="s-gap"
              d="M 442 204 L 598 204"
              colorKey="red"
              dashed
              playing={playing}
              packetColors={[palette.packets.red]}
              palette={palette}
            />
            <IsoPipe
              slug={slug}
              id="s-inv-db"
              d="M 730 226 L 788 256"
              bidirectional
              playing={playing}
              packetColors={[palette.packets.green]}
              palette={palette}
            />

            {/* Actors */}
            <IsoUsersPlatform cx={154} cy={278} palette={palette} />
            <IsoCallout x={154} y={348} text="POST /orders #8842" palette={palette} />

            <IsoCube
              cx={376}
              cy={196}
              rx={68}
              ry={37}
              depth={28}
              tone="blue"
              icon="server"
              title="Order Service"
              subtitle="lưu đơn #8842"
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
            <IsoCallout x={584} y={96} text="Order DB" tone="purple" palette={palette} />

            <IsoCallout
              x={520}
              y={244}
              text="ranh giới mạng · không còn ACID chung"
              tone="red"
              palette={palette}
            />

            <IsoCube
              cx={676}
              cy={196}
              rx={68}
              ry={37}
              depth={28}
              tone="green"
              icon="inbox"
              title="Inventory"
              subtitle="giữ tồn kho"
              palette={palette}
            />

            <IsoDatabase
              cx={828}
              cy={246}
              rx={44}
              ry={19}
              height={44}
              tone="purple"
              palette={palette}
            />
            <IsoCallout x={828} y={336} text="Inventory DB" tone="purple" palette={palette} />
          </>
        );
      }}
    </IsoStage>
  );
};
