/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure SVG Isometric 2.5D Primitives (zero <foreignObject>):
 *   - IsoCube: 6-layer rounded 2.5D architectural block with icon & labels
 *   - IsoDatabase: 3D isometric cylinder with top ellipse highlight & DB glyph
 *   - IsoUsersPlatform: raised 2.5D tile with colorful shopper figures
 *   - IsoLaptopNode: raised 2.5D tile with vector laptop
 *   - IsoPipe: smooth isometric connector with arrowheads & animated packets
 *   - IsoCallout: tactile pill badge with ink border & hard offset shadow
 */

import React from 'react';
import {
  ISO_MONO_FONT,
  ISO_SANS_FONT,
  IsoPalette,
  IsoTone,
} from './palette';

export type IsoIconKind =
  | 'cube'
  | 'balancer'
  | 'server'
  | 'relay'
  | 'broker'
  | 'shield'
  | 'inbox'
  | 'alert'
  | 'database';

function renderGlyph(kind: IsoIconKind, cx: number, cy: number, color: string) {
  switch (kind) {
    case 'balancer':
      return (
        <g transform={`translate(${cx - 12}, ${cy - 10})`} stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="4" cy="10" r="2.2" fill={color} />
          <path d="M 6.5 10 L 12 10 L 17 5 M 12 10 L 18 10 M 12 10 L 17 15" />
          <circle cx="19" cy="4.5" r="1.6" fill={color} />
          <circle cx="20" cy="10" r="1.6" fill={color} />
          <circle cx="19" cy="15.5" r="1.6" fill={color} />
        </g>
      );
    case 'server':
      return (
        <g transform={`translate(${cx - 10}, ${cy - 10})`} stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="2" width="16" height="6.5" rx="1.8" />
          <rect x="2" y="11.5" width="16" height="6.5" rx="1.8" />
          <circle cx="5.5" cy="5.2" r="1" fill={color} />
          <circle cx="5.5" cy="14.7" r="1" fill={color} />
          <line x1="9.5" y1="5.2" x2="14.5" y2="5.2" />
          <line x1="9.5" y1="14.7" x2="14.5" y2="14.7" />
        </g>
      );
    case 'relay':
      return (
        <g transform={`translate(${cx - 10}, ${cy - 10})`} stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 4 7 A 7 7 0 0 1 16.5 6" />
          <polyline points="14 2.5, 17 6, 13.5 8" />
          <path d="M 16 13 A 7 7 0 0 1 3.5 14" />
          <polyline points="6 17.5, 3 14, 6.5 12" />
        </g>
      );
    case 'broker':
      return (
        <g transform={`translate(${cx - 11}, ${cy - 10})`} stroke={color} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="3" width="18" height="4.5" rx="1.5" />
          <rect x="2" y="10" width="18" height="4.5" rx="1.5" />
          <line x1="6" y1="17.5" x2="16" y2="17.5" />
        </g>
      );
    case 'shield':
      return (
        <g transform={`translate(${cx - 10}, ${cy - 10})`} stroke={color} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 10 2 L 17 5 V 10.5 C 17 14.5 13.8 17.3 10 18.5 C 6.2 17.3 3 14.5 3 10.5 V 5 Z" />
          <polyline points="7 10.2, 9.2 12.4, 13.5 8" />
        </g>
      );
    case 'inbox':
      return (
        <g transform={`translate(${cx - 10}, ${cy - 10})`} stroke={color} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 3 11 L 5.5 4 H 14.5 L 17 11 V 16.5 A 1.5 1.5 0 0 1 15.5 18 H 4.5 A 1.5 1.5 0 0 1 3 16.5 Z" />
          <path d="M 3 11 H 7 L 8.5 13.5 H 11.5 L 13 11 H 17" />
        </g>
      );
    case 'alert':
      return (
        <g transform={`translate(${cx - 10}, ${cy - 10})`} stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 10 2.5 L 18 16.5 H 2 Z" />
          <line x1="10" y1="8" x2="10" y2="12" />
          <circle cx="10" cy="14.5" r="0.8" fill={color} />
        </g>
      );
    case 'database':
      return (
        <g transform={`translate(${cx - 8}, ${cy - 8})`} stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round">
          <ellipse cx="8" cy="3.5" rx="6" ry="2.3" />
          <path d="M 2 3.5 V 12.5 C 2 13.8 4.7 14.8 8 14.8 C 11.3 14.8 14 13.8 14 12.5 V 3.5" />
          <path d="M 2 8 C 2 9.3 4.7 10.3 8 10.3 C 11.3 10.3 14 9.3 14 8" />
        </g>
      );
    case 'cube':
    default:
      return (
        <g transform={`translate(${cx - 10}, ${cy - 10})`} stroke={color} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <polygon points="10,2 17.5,6.2 10,10.4 2.5,6.2" />
          <polyline points="2.5,6.2 2.5,14.2 10,18.4 17.5,14.2 17.5,6.2" />
          <line x1="10" y1="10.4" x2="10" y2="18.4" />
        </g>
      );
  }
}

export const IsoArrowMarkers: React.FC<{ slug: string; palette: IsoPalette }> = ({
  slug,
  palette,
}) => {
  const entries: [string, string][] = [
    ['default', palette.wire],
    ['green', palette.packets.green],
    ['orange', palette.packets.orange],
    ['red', palette.packets.red],
    ['cyan', palette.packets.cyan],
  ];

  return (
    <defs>
      {entries.map(([key, color]) => (
        <React.Fragment key={key}>
          <marker
            id={`${slug}-end-${key}`}
            markerWidth="8"
            markerHeight="7"
            refX="7"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0.5, 8 3.5, 0 6.5" fill={color} />
          </marker>
          <marker
            id={`${slug}-start-${key}`}
            markerWidth="8"
            markerHeight="7"
            refX="1"
            refY="3.5"
            orient="auto"
          >
            <polygon points="8 0.5, 0 3.5, 8 6.5" fill={color} />
          </marker>
        </React.Fragment>
      ))}
    </defs>
  );
};

interface IsoCubeProps {
  cx: number;
  cy: number;
  rx?: number;
  ry?: number;
  depth?: number;
  tone: IsoTone;
  icon: IsoIconKind;
  title: string;
  subtitle?: string;
  dimmed?: boolean;
  palette: IsoPalette;
}

/**
 * 6-layer rounded 2.5D isometric block matching designed-to-scale.vercel.app.
 */
export const IsoCube: React.FC<IsoCubeProps> = ({
  cx,
  cy,
  rx = 66,
  ry = 36,
  depth = 28,
  tone,
  icon,
  title,
  subtitle,
  dimmed = false,
  palette,
}) => {
  const colors = palette.tones[tone];
  const r = 10;

  // Rounded isometric diamond path helper
  const diamondPath = (centerY: number, scale = 1) => {
    const w = rx * scale;
    const h = ry * scale;
    const dx = r * (w / Math.hypot(w, h));
    const dy = r * (h / Math.hypot(w, h));
    return [
      `M ${cx - dx} ${centerY - h + dy}`,
      `Q ${cx} ${centerY - h} ${cx + dx} ${centerY - h + dy}`,
      `L ${cx + w - dx} ${centerY - dy}`,
      `Q ${cx + w} ${centerY} ${cx + w - dx} ${centerY + dy}`,
      `L ${cx + dx} ${centerY + h - dy}`,
      `Q ${cx} ${centerY + h} ${cx - dx} ${centerY + h - dy}`,
      `L ${cx - w + dx} ${centerY + dy}`,
      `Q ${cx - w} ${centerY} ${cx - w + dx} ${centerY - dy}`,
      'Z',
    ].join(' ');
  };

  // Left extruded wall
  const leftWall = [
    `M ${cx - rx} ${cy}`,
    `L ${cx - rx} ${cy + depth}`,
    `Q ${cx - rx} ${cy + depth + 6} ${cx - rx + 9} ${cy + depth + 11}`,
    `L ${cx - 8} ${cy + ry + depth - 4}`,
    `Q ${cx} ${cy + ry + depth} ${cx} ${cy + ry + depth}`,
    `L ${cx} ${cy + ry}`,
    `L ${cx - rx} ${cy}`,
    'Z',
  ].join(' ');

  // Right extruded wall
  const rightWall = [
    `M ${cx + rx} ${cy}`,
    `L ${cx + rx} ${cy + depth}`,
    `Q ${cx + rx} ${cy + depth + 6} ${cx + rx - 9} ${cy + depth + 11}`,
    `L ${cx + 8} ${cy + ry + depth - 4}`,
    `Q ${cx} ${cy + ry + depth} ${cx} ${cy + ry + depth}`,
    `L ${cx} ${cy + ry}`,
    `L ${cx + rx} ${cy}`,
    'Z',
  ].join(' ');

  // Outer silhouette path for crisp stroke
  const outerBody = [
    `M ${cx - rx} ${cy}`,
    `L ${cx - rx} ${cy + depth}`,
    `Q ${cx - rx} ${cy + depth + 6} ${cx - rx + 9} ${cy + depth + 11}`,
    `L ${cx - 8} ${cy + ry + depth - 4}`,
    `Q ${cx} ${cy + ry + depth + 1} ${cx + 8} ${cy + ry + depth - 4}`,
    `L ${cx + rx - 9} ${cy + depth + 11}`,
    `Q ${cx + rx} ${cy + depth + 6} ${cx + rx} ${cy + depth}`,
    `L ${cx + rx} ${cy}`,
  ].join(' ');

  return (
    <g
      opacity={dimmed ? 0.3 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 220ms ease' }}
    >
      {/* Layer 1: Grounded warm drop shadow */}
      <ellipse
        cx={cx}
        cy={cy + depth + ry * 0.45}
        rx={rx * 0.94}
        ry={ry * 0.72}
        fill={palette.shadow}
        opacity={palette.shadowOpacity}
      />

      {/* Layer 2: Extruded left & right shaded side walls */}
      <path d={leftWall} fill={colors.sideLeft} />
      <path d={rightWall} fill={colors.sideRight} />
      <path
        d={outerBody}
        fill="none"
        stroke={palette.stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Layer 3: Bright top diamond surface */}
      <path
        d={diamondPath(cy)}
        fill={colors.top}
        stroke={palette.stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Layer 4: Subtle inset top-edge highlight */}
      <path
        d={diamondPath(cy, 0.91)}
        fill="none"
        stroke={colors.rim}
        strokeWidth="1.2"
        strokeOpacity="0.55"
      />

      {/* Layer 5: Crisp centered vector icon */}
      {renderGlyph(icon, cx, cy - (subtitle ? 15 : 10), colors.ink)}

      {/* Layer 6: Bold readable typography */}
      <text
        x={cx}
        y={cy + (subtitle ? 9 : 13)}
        textAnchor="middle"
        fill={colors.ink}
        fontSize="14"
        fontWeight="800"
        fontFamily={ISO_SANS_FONT}
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={cx}
          y={cy + 25}
          textAnchor="middle"
          fill={colors.ink}
          opacity="0.78"
          fontSize="11.5"
          fontWeight="600"
          fontFamily={ISO_MONO_FONT}
        >
          {subtitle}
        </text>
      )}
    </g>
  );
};

interface IsoDatabaseProps {
  cx: number;
  cy: number;
  rx?: number;
  ry?: number;
  height?: number;
  tone?: IsoTone;
  title?: string;
  dimmed?: boolean;
  palette: IsoPalette;
}

/**
 * True 2.5D Isometric Cylinder for PostgreSQL / Order DB / Inventory DB / Outbox DB.
 */
export const IsoDatabase: React.FC<IsoDatabaseProps> = ({
  cx,
  cy,
  rx = 44,
  ry = 20,
  height = 46,
  tone = 'purple',
  title,
  dimmed = false,
  palette,
}) => {
  const colors = palette.tones[tone];
  const gradId = `iso-db-grad-${tone}-${Math.round(cx)}-${Math.round(cy)}`;

  return (
    <g
      opacity={dimmed ? 0.3 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 220ms ease' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={colors.sideLeft} />
          <stop offset="55%" stopColor={colors.top} />
          <stop offset="100%" stopColor={colors.sideRight} />
        </linearGradient>
      </defs>

      {/* Ground shadow */}
      <ellipse
        cx={cx}
        cy={cy + height + 5}
        rx={rx * 1.04}
        ry={ry * 0.92}
        fill={palette.shadow}
        opacity={palette.shadowOpacity}
      />

      {/* Cylinder body */}
      <path
        d={`M ${cx - rx} ${cy} L ${cx - rx} ${cy + height} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy + height} L ${cx + rx} ${cy} Z`}
        fill={`url(#${gradId})`}
        stroke={palette.stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Top bright cap ellipse */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill={colors.top}
        stroke={palette.stroke}
        strokeWidth="1.8"
      />

      {/* Subtle inner rim highlight */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx - 3.5}
        ry={ry - 2.5}
        fill="none"
        stroke={colors.rim}
        strokeWidth="1.2"
        strokeOpacity="0.65"
      />

      {/* Center DB icon on front face */}
      {renderGlyph('database', cx, cy + height * 0.62, colors.ink)}

      {title && (
        <text
          x={cx}
          y={cy + height + ry + 18}
          textAnchor="middle"
          fill={palette.inkPrimary}
          fontSize="13"
          fontWeight="700"
          fontFamily={ISO_SANS_FONT}
        >
          {title}
        </text>
      )}
    </g>
  );
};

/**
 * Raised 2.5D tile with colorful little shopper figures (inspired by screenshot #2).
 */
export const IsoUsersPlatform: React.FC<{
  cx: number;
  cy: number;
  dimmed?: boolean;
  palette: IsoPalette;
}> = ({ cx, cy, dimmed = false, palette }) => {
  const colors = palette.tones.stone;
  const shirtColors = [
    '#9b87f5',
    '#7fc278',
    '#60a5fa',
    '#f59e0b',
    '#fb7185',
    '#38bdf8',
    '#f2a154',
    '#a78bfa',
    '#6bc46d',
  ];

  // 3x3 isometric mini-crowd offsets
  const people: { dx: number; dy: number; color: string }[] = [];
  let cIdx = 0;
  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      people.push({
        dx: (col - row) * 18,
        dy: (col + row) * 9 - 8,
        color: shirtColors[cIdx++ % shirtColors.length],
      });
    }
  }

  return (
    <g opacity={dimmed ? 0.3 : 1} style={{ transition: 'opacity 220ms ease' }}>
      <ellipse
        cx={cx}
        cy={cy + 24}
        rx={72}
        ry={34}
        fill={palette.shadow}
        opacity={palette.shadowOpacity}
      />
      {/* Base 2.5D slab */}
      <polygon
        points={`${cx},${cy - 34} ${cx + 72},${cy} ${cx},${cy + 34} ${cx - 72},${cy}`}
        fill={colors.sideRight}
        transform="translate(0 10)"
        stroke={palette.stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon
        points={`${cx},${cy - 34} ${cx + 72},${cy} ${cx},${cy + 34} ${cx - 72},${cy}`}
        fill={colors.top}
        stroke={palette.stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Little shopper pawns */}
      {people.map((p, idx) => (
        <g key={idx} transform={`translate(${cx + p.dx}, ${cy + p.dy})`}>
          <rect
            x="-5"
            y="-4"
            width="10"
            height="14"
            rx="4.5"
            fill={p.color}
            stroke={palette.stroke}
            strokeWidth="1.3"
          />
          <circle
            cx="0"
            cy="-9"
            r="4.2"
            fill="#fff8ee"
            stroke={palette.stroke}
            strokeWidth="1.3"
          />
        </g>
      ))}
    </g>
  );
};

interface IsoPipeProps {
  slug: string;
  id: string;
  d: string;
  colorKey?: 'default' | 'green' | 'orange' | 'red' | 'cyan';
  bidirectional?: boolean;
  dashed?: boolean;
  dimmed?: boolean;
  playing?: boolean;
  packetColors?: string[];
  durationSec?: number;
  palette: IsoPalette;
}

/**
 * Smooth isometric pipe with arrowheads and animated circular packets via <animateMotion>.
 */
export const IsoPipe: React.FC<IsoPipeProps> = ({
  slug,
  id,
  d,
  colorKey = 'default',
  bidirectional = false,
  dashed = false,
  dimmed = false,
  playing = true,
  packetColors = [],
  durationSec = 2.6,
  palette,
}) => {
  const strokeColor =
    colorKey === 'default'
      ? palette.wire
      : palette.packets[colorKey];

  return (
    <g
      opacity={dimmed ? 0.22 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 220ms ease' }}
    >
      <path
        id={`${slug}-path-${id}`}
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeDasharray={dashed ? '6 5' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
        markerEnd={`url(#${slug}-end-${colorKey})`}
        markerStart={bidirectional ? `url(#${slug}-start-${colorKey})` : undefined}
      />

      {!dimmed &&
        playing &&
        packetColors.map((pktColor, idx) => (
          <circle
            key={`${id}-pkt-${idx}`}
            r="4.8"
            fill={pktColor}
            stroke={palette.stroke}
            strokeWidth="1.4"
            data-viewer-only="true"
          >
            <animateMotion
              dur={`${durationSec}s`}
              begin={`${(idx * durationSec) / Math.max(1, packetColors.length)}s`}
              repeatCount="indefinite"
              path={d}
            />
          </circle>
        ))}
    </g>
  );
};

interface IsoCalloutProps {
  x: number;
  y: number;
  text: string;
  tone?: 'default' | IsoTone;
  dimmed?: boolean;
  palette: IsoPalette;
}

/**
 * Floating pill callout with crisp ink outline & tactile hard offset shadow.
 */
export const IsoCallout: React.FC<IsoCalloutProps> = ({
  x,
  y,
  text,
  tone = 'default',
  dimmed = false,
  palette,
}) => {
  const width = Math.max(82, text.length * 7.4 + 24);
  const height = 26;
  const bg = tone === 'default' ? palette.calloutBg : palette.tones[tone].calloutBg;
  const fg = tone === 'default' ? palette.inkPrimary : palette.tones[tone].calloutText;

  return (
    <g
      opacity={dimmed ? 0.28 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 220ms ease' }}
    >
      {/* Tactile hard offset shadow */}
      <rect
        x={x - width / 2 + 1.5}
        y={y - height / 2 + 2.5}
        width={width}
        height={height}
        rx={height / 2}
        fill={palette.calloutShadow}
        opacity="0.85"
      />
      {/* Pill surface */}
      <rect
        x={x - width / 2}
        y={y - height / 2}
        width={width}
        height={height}
        rx={height / 2}
        fill={bg}
        stroke={palette.stroke}
        strokeWidth="1.5"
      />
      <text
        x={x}
        y={y + 4.2}
        textAnchor="middle"
        fill={fg}
        fontSize="12"
        fontWeight="700"
        fontFamily={ISO_MONO_FONT}
      >
        {text}
      </text>
    </g>
  );
};
