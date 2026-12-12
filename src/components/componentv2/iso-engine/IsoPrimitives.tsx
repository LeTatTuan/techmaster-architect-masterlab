/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure SVG Isometric 2.5D Primitives (zero <foreignObject>):
 *   - IsoCube: unified single-outline rounded 2.5D hexagon prism (no internal crease collision)
 *   - IsoDatabase: 3D isometric cylinder with top ellipse highlight & DB glyph
 *   - IsoUsersPlatform: raised 2.5D tile with colorful shopper figures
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

/** Builds a mathematically airtight rounded-corner SVG path from any polygon. */
function roundedPolygonPath(points: [number, number][], radius: number): string {
  const n = points.length;
  const segments: string[] = [];

  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];

    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const len1 = Math.hypot(v1x, v1y) || 1;
    const r1 = Math.min(radius, len1 * 0.42);

    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const len2 = Math.hypot(v2x, v2y) || 1;
    const r2 = Math.min(radius, len2 * 0.42);

    const pStartX = curr[0] + (v1x / len1) * r1;
    const pStartY = curr[1] + (v1y / len1) * r1;
    const pEndX = curr[0] + (v2x / len2) * r2;
    const pEndY = curr[1] + (v2y / len2) * r2;

    if (i === 0) {
      segments.push(`M ${pStartX.toFixed(1)} ${pStartY.toFixed(1)}`);
    } else {
      segments.push(`L ${pStartX.toFixed(1)} ${pStartY.toFixed(1)}`);
    }
    segments.push(
      `Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${pEndX.toFixed(1)} ${pEndY.toFixed(1)}`
    );
  }

  segments.push('Z');
  return segments.join(' ');
}

function renderGlyph(kind: IsoIconKind, cx: number, cy: number, color: string) {
  switch (kind) {
    case 'balancer':
      return (
        <g
          transform={`translate(${cx - 11}, ${cy - 10})`}
          stroke={color}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="4" cy="10" r="2.2" fill={color} />
          <path d="M 6.5 10 L 12 10 L 17 5 M 12 10 L 18 10 M 12 10 L 17 15" />
          <circle cx="19" cy="4.5" r="1.6" fill={color} />
          <circle cx="20" cy="10" r="1.6" fill={color} />
          <circle cx="19" cy="15.5" r="1.6" fill={color} />
        </g>
      );
    case 'server':
      return (
        <g
          transform={`translate(${cx - 10}, ${cy - 10})`}
          stroke={color}
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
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
        <g
          transform={`translate(${cx - 10}, ${cy - 10})`}
          stroke={color}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M 4 7 A 7 7 0 0 1 16.5 6" />
          <polyline points="14 2.5, 17 6, 13.5 8" />
          <path d="M 16 13 A 7 7 0 0 1 3.5 14" />
          <polyline points="6 17.5, 3 14, 6.5 12" />
        </g>
      );
    case 'broker':
      return (
        <g
          transform={`translate(${cx - 11}, ${cy - 10})`}
          stroke={color}
          strokeWidth="1.7"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="3" width="18" height="4.5" rx="1.5" />
          <rect x="2" y="10" width="18" height="4.5" rx="1.5" />
          <line x1="6" y1="17.5" x2="16" y2="17.5" />
        </g>
      );
    case 'shield':
      return (
        <g
          transform={`translate(${cx - 10}, ${cy - 10})`}
          stroke={color}
          strokeWidth="1.7"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M 10 2 L 17 5 V 10.5 C 17 14.5 13.8 17.3 10 18.5 C 6.2 17.3 3 14.5 3 10.5 V 5 Z" />
          <polyline points="7 10.2, 9.2 12.4, 13.5 8" />
        </g>
      );
    case 'inbox':
      return (
        <g
          transform={`translate(${cx - 10}, ${cy - 10})`}
          stroke={color}
          strokeWidth="1.7"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M 3 11 L 5.5 4 H 14.5 L 17 11 V 16.5 A 1.5 1.5 0 0 1 15.5 18 H 4.5 A 1.5 1.5 0 0 1 3 16.5 Z" />
          <path d="M 3 11 H 7 L 8.5 13.5 H 11.5 L 13 11 H 17" />
        </g>
      );
    case 'alert':
      return (
        <g
          transform={`translate(${cx - 10}, ${cy - 10})`}
          stroke={color}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M 10 2.5 L 18 16.5 H 2 Z" />
          <line x1="10" y1="8" x2="10" y2="12" />
          <circle cx="10" cy="14.5" r="0.8" fill={color} />
        </g>
      );
    case 'database':
      return (
        <g
          transform={`translate(${cx - 8}, ${cy - 8})`}
          stroke={color}
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        >
          <ellipse cx="8" cy="3.5" rx="6" ry="2.3" />
          <path d="M 2 3.5 V 12.5 C 2 13.8 4.7 14.8 8 14.8 C 11.3 14.8 14 13.8 14 12.5 V 3.5" />
          <path d="M 2 8 C 2 9.3 4.7 10.3 8 10.3 C 11.3 10.3 14 9.3 14 8" />
        </g>
      );
    case 'cube':
    default:
      return (
        <g
          transform={`translate(${cx - 10}, ${cy - 10})`}
          stroke={color}
          strokeWidth="1.6"
          fill="none"
          strokeLinejoin="round"
        >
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
  /** Supports 1-line string or 2-line array e.g. ['Load', 'Balancer'] */
  title: string | [string, string];
  subtitle?: string;
  dimmed?: boolean;
  palette: IsoPalette;
}

/**
 * Crisp 3-face 2.5D keycap-style isometric block matching designed-to-scale.vercel.app:
 * flat bright top diamond + specular white front ridge + shaded left/right walls +
 * single outer ink silhouette (zero internal black crease colliding with text).
 */
export const IsoCube: React.FC<IsoCubeProps> = ({
  cx,
  cy,
  rx = 78,
  ry = 43,
  depth = 24,
  tone,
  icon,
  title,
  subtitle,
  dimmed = false,
  palette,
}) => {
  const colors = palette.tones[tone];
  const uid = `iso-cube-${tone}-${Math.round(cx)}-${Math.round(cy)}`;
  const titleLines = Array.isArray(title) ? title : [title];

  // Ensure generous top diamond & crisp compact wall thickness
  const effRx = Math.max(rx, 68);
  const effRy = Math.max(ry, 39);
  const effDepth = Math.min(depth, 26);

  // 6 exact isometric hexagon silhouette vertices
  const hexPoints: [number, number][] = [
    [cx, cy - effRy],
    [cx + effRx, cy],
    [cx + effRx, cy + effDepth],
    [cx, cy + effRy + effDepth],
    [cx - effRx, cy + effDepth],
    [cx - effRx, cy],
  ];
  const outerPath = roundedPolygonPath(hexPoints, 9);

  // Clean 3-face polygons inside the rounded silhouette clip
  const leftWallPts = `${cx - effRx},${cy} ${cx},${cy + effRy} ${cx},${cy + effRy + effDepth} ${cx - effRx},${cy + effDepth}`;
  const rightWallPts = `${cx},${cy + effRy} ${cx + effRx},${cy} ${cx + effRx},${cy + effDepth} ${cx},${cy + effRy + effDepth}`;
  const topFacePts = `${cx},${cy - effRy} ${cx + effRx},${cy} ${cx},${cy + effRy} ${cx - effRx},${cy}`;

  // Specular white ridge along the front-left & front-right edges of the top face
  const frontRidge = `M ${(cx - effRx + 2).toFixed(1)} ${(cy + 1).toFixed(1)} L ${cx} ${(cy + effRy - 0.5).toFixed(1)} L ${(cx + effRx - 2).toFixed(1)} ${(cy + 1).toFixed(1)}`;

  // Center icon + text comfortably inside the flat bright top diamond
  const hasTwoTitleLines = titleLines.length > 1;
  const iconY = cy - (hasTwoTitleLines ? (subtitle ? 22 : 18) : subtitle ? 18 : 13);
  const titleY1 = cy + (hasTwoTitleLines ? (subtitle ? -2 : 3) : subtitle ? 5 : 12);
  const titleY2 = titleY1 + 15.5;
  const subtitleY = (hasTwoTitleLines ? titleY2 : titleY1) + 14.5;

  return (
    <g
      opacity={dimmed ? 0.3 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 220ms ease' }}
    >
      <defs>
        <clipPath id={`${uid}-clip`}>
          <path d={outerPath} />
        </clipPath>
      </defs>

      {/* Layer 1: Grounded soft shadow */}
      <ellipse
        cx={cx}
        cy={cy + effDepth + effRy * 0.62}
        rx={effRx * 0.92}
        ry={effRy * 0.62}
        fill={palette.shadow}
        opacity={palette.shadowOpacity}
      />

      {/* Layer 2: 3 distinct flat 3D faces clipped cleanly to outer silhouette */}
      <g clipPath={`url(#${uid}-clip)`}>
        <polygon points={leftWallPts} fill={colors.sideLeft} />
        <polygon points={rightWallPts} fill={colors.sideRight} />
        {/* Subtle vertical bevel seam between left & right walls */}
        <line
          x1={cx}
          y1={cy + effRy}
          x2={cx}
          y2={cy + effRy + effDepth}
          stroke={palette.stroke}
          strokeWidth="1.2"
          strokeOpacity="0.16"
        />
        {/* Flat bright top diamond face */}
        <polygon points={topFacePts} fill={colors.top} />
        {/* Crisp white specular ridge along front top edges */}
        <path
          d={frontRidge}
          fill="none"
          stroke={colors.rim}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.82"
        />
      </g>

      {/* Layer 3: Single crisp outer ink silhouette */}
      <path
        d={outerPath}
        fill="none"
        stroke={palette.stroke}
        strokeWidth="1.85"
        strokeLinejoin="round"
      />

      {/* Layer 4: Centered icon */}
      {renderGlyph(icon, cx, iconY, colors.ink)}

      {/* Layer 5: Title (1 or 2 clean lines) */}
      <text
        x={cx}
        y={titleY1}
        textAnchor="middle"
        fill={colors.ink}
        fontSize="13.5"
        fontWeight="800"
        fontFamily={ISO_SANS_FONT}
      >
        {titleLines[0]}
      </text>
      {titleLines[1] && (
        <text
          x={cx}
          y={titleY2}
          textAnchor="middle"
          fill={colors.ink}
          fontSize="13.5"
          fontWeight="800"
          fontFamily={ISO_SANS_FONT}
        >
          {titleLines[1]}
        </text>
      )}

      {/* Layer 6: Clean subtitle safely inside top diamond */}
      {subtitle && (
        <text
          x={cx}
          y={subtitleY}
          textAnchor="middle"
          fill={colors.ink}
          opacity="0.78"
          fontSize="10.5"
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
  ry = 19,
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

      <ellipse
        cx={cx}
        cy={cy + height + 6}
        rx={rx * 1.04}
        ry={ry * 0.9}
        fill={palette.shadow}
        opacity={palette.shadowOpacity}
      />

      <path
        d={`M ${cx - rx} ${cy} L ${cx - rx} ${cy + height} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy + height} L ${cx + rx} ${cy} Z`}
        fill={`url(#${gradId})`}
        stroke={palette.stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill={colors.top}
        stroke={palette.stroke}
        strokeWidth="1.8"
      />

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
 * Raised 2.5D tile with colorful little shopper figures.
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

  const people: { dx: number; dy: number; color: string }[] = [];
  let cIdx = 0;
  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      people.push({
        dx: (col - row) * 17,
        dy: (col + row) * 8.5 - 8,
        color: shirtColors[cIdx++ % shirtColors.length],
      });
    }
  }

  const slabPts: [number, number][] = [
    [cx, cy - 32],
    [cx + 68, cy],
    [cx, cy + 32],
    [cx - 68, cy],
  ];
  const slabPath = roundedPolygonPath(slabPts, 8);

  return (
    <g opacity={dimmed ? 0.3 : 1} style={{ transition: 'opacity 220ms ease' }}>
      <ellipse
        cx={cx}
        cy={cy + 24}
        rx={68}
        ry={32}
        fill={palette.shadow}
        opacity={palette.shadowOpacity}
      />
      <path
        d={slabPath}
        fill={colors.sideRight}
        transform="translate(0 9)"
        stroke={palette.stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d={slabPath}
        fill={colors.top}
        stroke={palette.stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {people.map((p, idx) => (
        <g key={idx} transform={`translate(${cx + p.dx}, ${cy + p.dy})`}>
          <rect
            x="-4.8"
            y="-4"
            width="9.6"
            height="13.5"
            rx="4.4"
            fill={p.color}
            stroke={palette.stroke}
            strokeWidth="1.25"
          />
          <circle
            cx="0"
            cy="-8.8"
            r="4"
            fill="#fff8ee"
            stroke={palette.stroke}
            strokeWidth="1.25"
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
  speed?: number;
  packetColors?: string[];
  durationSec?: number;
  /** Optional concise inline label placed cleanly on/beside the arrow */
  label?: string;
  labelX?: number;
  labelY?: number;
  palette: IsoPalette;
}

/**
 * Smooth isometric pipe with arrowheads, speed-aware animated packets,
 * and an optional crisp masked arrow label.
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
  speed = 1,
  packetColors = [],
  durationSec = 2.6,
  label,
  labelX,
  labelY,
  palette,
}) => {
  const strokeColor =
    colorKey === 'default' ? palette.wire : palette.packets[colorKey];
  const effectiveDur = Math.max(0.4, durationSec / Math.max(0.25, speed));
  const labelW = label ? Math.max(54, Math.ceil(label.length * 6.8 + 16)) : 0;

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
            r="4.6"
            fill={pktColor}
            stroke={palette.stroke}
            strokeWidth="1.4"
            data-viewer-only="true"
          >
            <animateMotion
              dur={`${effectiveDur.toFixed(2)}s`}
              begin={`${((idx * effectiveDur) / Math.max(1, packetColors.length)).toFixed(2)}s`}
              repeatCount="indefinite"
              path={d}
            />
          </circle>
        ))}

      {label && labelX !== undefined && labelY !== undefined && (
        <g>
          <rect
            x={labelX - labelW / 2}
            y={labelY - 10}
            width={labelW}
            height="20"
            rx="10"
            fill={palette.canvas}
            stroke={strokeColor}
            strokeWidth="1.1"
          />
          <text
            x={labelX}
            y={labelY + 3.5}
            textAnchor="middle"
            fill={strokeColor}
            fontSize="10.5"
            fontWeight="700"
            fontFamily={ISO_MONO_FONT}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};

export const IsoPipeLabel: React.FC<{
  x: number;
  y: number;
  text: string;
  colorKey?: 'default' | 'green' | 'orange' | 'red' | 'cyan';
  dimmed?: boolean;
  palette: IsoPalette;
}> = ({ x, y, text, colorKey = 'default', dimmed = false, palette }) => {
  const strokeColor =
    colorKey === 'default' ? palette.wire : palette.packets[colorKey];
  const labelW = Math.max(54, Math.ceil(text.length * 7.1 + 18));

  return (
    <g
      opacity={dimmed ? 0.25 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 220ms ease' }}
    >
      <rect
        x={x - labelW / 2}
        y={y - 10.5}
        width={labelW}
        height="21"
        rx="10.5"
        fill={palette.canvas}
        stroke={strokeColor}
        strokeWidth="1.2"
      />
      <text
        x={x}
        y={y + 3.8}
        textAnchor="middle"
        fill={strokeColor}
        fontSize="11"
        fontWeight="700"
        fontFamily={ISO_MONO_FONT}
      >
        {text}
      </text>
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
 * Floating pill callout with generous horizontal padding, ink outline & hard offset shadow.
 * Always render IsoCallout AFTER all cubes/databases so it never gets buried underneath.
 */
export const IsoCallout: React.FC<IsoCalloutProps> = ({
  x,
  y,
  text,
  tone = 'default',
  dimmed = false,
  palette,
}) => {
  const width = Math.max(88, Math.ceil(text.length * 7.8 + 28));
  const height = 27;
  const bg = tone === 'default' ? palette.calloutBg : palette.tones[tone].calloutBg;
  const fg = tone === 'default' ? palette.inkPrimary : palette.tones[tone].calloutText;

  return (
    <g
      opacity={dimmed ? 0.28 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 220ms ease' }}
    >
      <rect
        x={x - width / 2 + 1.5}
        y={y - height / 2 + 2.5}
        width={width}
        height={height}
        rx={height / 2}
        fill={palette.calloutShadow}
        opacity="0.82"
      />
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
