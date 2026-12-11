/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shared pure-SVG backdrop for Outbox v2 tactile diagrams: solid paper fill (ensuring opaque
 * standalone PNG 2x exports) layered with a 2:1 isometric diamond grid (28x14) softly vignetted
 * via a radial mask. Uses literal palette colors only (zero CSS var(...), zero <foreignObject>).
 */

import React from 'react';
import type { TalkDiagramPalette } from './talk-diagram-palette';

export interface TactileSvgStageBackdropProps {
  idPrefix: string;
  width: number;
  height: number;
  palette: TalkDiagramPalette;
  x?: number;
  y?: number;
}

export const TactileSvgStageBackdrop: React.FC<TactileSvgStageBackdropProps> = ({
  idPrefix,
  width,
  height,
  palette,
  x = 0,
  y = 0,
}) => {
  const gridPatternId = `${idPrefix}-iso-grid`;
  const gridFadeId = `${idPrefix}-grid-fade`;
  const gridMaskId = `${idPrefix}-grid-mask`;

  return (
    <g aria-hidden="true">
      <defs>
        <pattern id={gridPatternId} patternUnits="userSpaceOnUse" width="28" height="14">
          <path
            d="M0 7 L14 0 L28 7 L14 14 Z"
            fill="none"
            stroke={palette.gridStroke}
            strokeOpacity={palette.gridOpacity}
            strokeWidth="0.8"
          />
        </pattern>
        <radialGradient id={gridFadeId} cx="50%" cy="50%" r="58%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={1} />
          <stop offset="42%" stopColor="#ffffff" stopOpacity={0.9} />
          <stop offset="78%" stopColor="#ffffff" stopOpacity={0.35} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
        <mask id={gridMaskId}>
          <rect x={x} y={y} width={width} height={height} fill={`url(#${gridFadeId})`} />
        </mask>
      </defs>

      <rect x={x} y={y} width={width} height={height} fill={palette.paper} />
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={`url(#${gridPatternId})`}
        mask={`url(#${gridMaskId})`}
      />
    </g>
  );
};
